import {
  DEFAULT_TOTAL_DAYS,
  MAX_EXTRA_BLANK_ROWS,
  MAX_PET_NAME_LENGTH,
  MAX_STORED_MEDICATIONS,
  ROLLOVER_BLANK_ROWS,
  TOTAL_DAYS_OPTIONS,
} from './constants';
import { addDaysISO, getTodayISO, isValidISODate } from './dates';
import { createId } from './id';
import {
  isCheckableKey,
  pruneCheckedBoxes,
  rolloverMedications,
  sanitizeDraft,
} from './medications';
import type { Medication, MedicationDraft, SheetState } from './types';

export type SheetAction =
  | { type: 'replace'; sheet: SheetState }
  | { type: 'setPetName'; petName: string }
  | { type: 'setStartDate'; startDate: string }
  | { type: 'setTotalDays'; totalDays: number }
  | { type: 'addMedication'; draft: MedicationDraft }
  | { type: 'addMedications'; drafts: readonly MedicationDraft[] }
  | { type: 'updateMedication'; id: string; draft: MedicationDraft }
  | { type: 'removeMedication'; id: string }
  | { type: 'toggleCheck'; key: string }
  | { type: 'setShowNotesBox'; value: boolean }
  | { type: 'setExtraBlankRows'; value: number }
  | { type: 'clearMedications' }
  | { type: 'loadSample'; petName: string; medications: Medication[] }
  | { type: 'rollover' };

export function createInitialSheet(petName: string, medications: Medication[]): SheetState {
  return {
    petName,
    startDate: getTodayISO(),
    totalDays: DEFAULT_TOTAL_DAYS,
    medications,
    checkedBoxes: {},
    showNotesBox: false,
    extraBlankRows: 0,
  };
}

function appendMedications(state: SheetState, drafts: readonly MedicationDraft[]): SheetState {
  const room = MAX_STORED_MEDICATIONS - state.medications.length;
  const added = drafts
    .flatMap((draft) => sanitizeDraft(draft) ?? [])
    .slice(0, Math.max(0, room))
    .map((draft) => ({ ...draft, id: createId() }));
  if (added.length === 0) return state;
  return { ...state, medications: [...state.medications, ...added] };
}

export function sheetReducer(state: SheetState, action: SheetAction): SheetState {
  switch (action.type) {
    case 'replace':
      return action.sheet;
    case 'setPetName':
      return { ...state, petName: action.petName.slice(0, MAX_PET_NAME_LENGTH) };
    case 'setStartDate':
      return {
        ...state,
        startDate: isValidISODate(action.startDate) ? action.startDate : getTodayISO(),
      };
    case 'setTotalDays':
      return (TOTAL_DAYS_OPTIONS as readonly number[]).includes(action.totalDays)
        ? { ...state, totalDays: action.totalDays }
        : state;
    case 'addMedication':
      return appendMedications(state, [action.draft]);
    case 'addMedications':
      return appendMedications(state, action.drafts);
    case 'updateMedication': {
      const draft = sanitizeDraft(action.draft);
      if (!draft) return state;
      if (!state.medications.some((medication) => medication.id === action.id)) {
        return appendMedications(state, [draft]);
      }
      const medications = state.medications.map((medication) =>
        medication.id === action.id ? { ...draft, id: medication.id } : medication,
      );
      return {
        ...state,
        medications,
        checkedBoxes: pruneCheckedBoxes(state.checkedBoxes, medications, state.totalDays),
      };
    }
    case 'removeMedication': {
      const medications = state.medications.filter((medication) => medication.id !== action.id);
      return {
        ...state,
        medications,
        checkedBoxes: pruneCheckedBoxes(state.checkedBoxes, medications, state.totalDays),
      };
    }
    case 'toggleCheck': {
      if (!isCheckableKey(action.key, state.medications, state.totalDays)) return state;
      const checkedBoxes = { ...state.checkedBoxes };
      if (checkedBoxes[action.key]) delete checkedBoxes[action.key];
      else checkedBoxes[action.key] = true;
      return { ...state, checkedBoxes };
    }
    case 'setShowNotesBox':
      return { ...state, showNotesBox: action.value };
    case 'setExtraBlankRows':
      return {
        ...state,
        extraBlankRows: Math.min(MAX_EXTRA_BLANK_ROWS, Math.max(0, Math.trunc(action.value) || 0)),
      };
    case 'clearMedications':
      return { ...state, medications: [], checkedBoxes: {} };
    case 'loadSample':
      return {
        ...state,
        petName: action.petName,
        totalDays: DEFAULT_TOTAL_DAYS,
        medications: action.medications,
        checkedBoxes: {},
      };
    case 'rollover': {
      const { surviving } = rolloverMedications(state.medications, state.totalDays);
      return {
        ...state,
        startDate: addDaysISO(state.startDate, state.totalDays),
        medications: surviving,
        checkedBoxes: {},
        extraBlankRows: Math.max(state.extraBlankRows, ROLLOVER_BLANK_ROWS),
        showNotesBox: true,
      };
    }
  }
}
