import {
  DEFAULT_TOTAL_DAYS,
  MAX_EXTRA_BLANK_ROWS,
  MAX_PET_NAME_LENGTH,
  MAX_STORED_MEDICATIONS,
  MAX_STORED_PERIODS,
  ROLLOVER_BLANK_ROWS,
  TOTAL_DAYS_OPTIONS,
} from './constants';
import { getNextStartDate, getTodayISO, isValidISODate } from './dates';
import { createId } from './id';
import {
  isCheckableKey,
  pruneCheckedBoxes,
  rolloverMedications,
  sanitizeDraft,
} from './medications';
import type { Medication, MedicationDraft, PeriodSnapshot, SheetState } from './types';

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
  | { type: 'reset' }
  | { type: 'loadSample'; petName: string; medications: Medication[] }
  | { type: 'previousPeriod' }
  | { type: 'nextPeriod' };

export function createInitialSheet(petName: string, medications: Medication[]): SheetState {
  return {
    petName,
    startDate: getTodayISO(),
    totalDays: DEFAULT_TOTAL_DAYS,
    medications,
    checkedBoxes: {},
    showNotesBox: false,
    extraBlankRows: 0,
    pastPeriods: [],
    futurePeriods: [],
  };
}

export function toPeriodSnapshot(state: SheetState): PeriodSnapshot {
  return {
    startDate: state.startDate,
    totalDays: state.totalDays,
    medications: state.medications,
    checkedBoxes: state.checkedBoxes,
    showNotesBox: state.showNotesBox,
    extraBlankRows: state.extraBlankRows,
  };
}

export function isPristineSheet(state: SheetState): boolean {
  return (
    state.petName === '' &&
    state.medications.length === 0 &&
    state.pastPeriods.length === 0 &&
    state.futurePeriods.length === 0 &&
    Object.keys(state.checkedBoxes).length === 0 &&
    !state.showNotesBox &&
    state.extraBlankRows === 0 &&
    state.totalDays === DEFAULT_TOTAL_DAYS &&
    state.startDate === getTodayISO()
  );
}

function withStructuralChange(state: SheetState, changes: Partial<SheetState>): SheetState {
  return { ...state, ...changes, futurePeriods: [] };
}

function advanceToNewPeriod(state: SheetState): SheetState {
  const nextStart = getNextStartDate(state.startDate, state.totalDays);
  if (!nextStart) return state;
  const { surviving } = rolloverMedications(state.medications, state.totalDays);
  return {
    ...state,
    startDate: nextStart,
    medications: surviving,
    checkedBoxes: {},
    extraBlankRows: Math.max(state.extraBlankRows, ROLLOVER_BLANK_ROWS),
    showNotesBox: true,
    pastPeriods: [...state.pastPeriods, toPeriodSnapshot(state)].slice(-MAX_STORED_PERIODS),
    futurePeriods: [],
  };
}

function appendMedications(state: SheetState, drafts: readonly MedicationDraft[]): SheetState {
  const room = MAX_STORED_MEDICATIONS - state.medications.length;
  const added = drafts
    .flatMap((draft) => sanitizeDraft(draft) ?? [])
    .slice(0, Math.max(0, room))
    .map((draft) => ({ ...draft, id: createId() }));
  if (added.length === 0) return state;
  return withStructuralChange(state, { medications: [...state.medications, ...added] });
}

export function sheetReducer(state: SheetState, action: SheetAction): SheetState {
  switch (action.type) {
    case 'replace':
      return action.sheet;
    case 'setPetName':
      return { ...state, petName: action.petName.slice(0, MAX_PET_NAME_LENGTH) };
    case 'setStartDate': {
      const startDate = isValidISODate(action.startDate) ? action.startDate : getTodayISO();
      return startDate === state.startDate ? state : withStructuralChange(state, { startDate });
    }
    case 'setTotalDays':
      return (TOTAL_DAYS_OPTIONS as readonly number[]).includes(action.totalDays) &&
        action.totalDays !== state.totalDays
        ? withStructuralChange(state, {
            totalDays: action.totalDays,
            checkedBoxes: pruneCheckedBoxes(
              state.checkedBoxes,
              state.medications,
              action.totalDays,
            ),
          })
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
      return withStructuralChange(state, {
        medications,
        checkedBoxes: pruneCheckedBoxes(state.checkedBoxes, medications, state.totalDays),
      });
    }
    case 'removeMedication': {
      const medications = state.medications.filter((medication) => medication.id !== action.id);
      if (medications.length === state.medications.length) return state;
      return withStructuralChange(state, {
        medications,
        checkedBoxes: pruneCheckedBoxes(state.checkedBoxes, medications, state.totalDays),
      });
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
    case 'reset':
      return createInitialSheet('', []);
    case 'loadSample':
      return {
        ...state,
        petName: action.petName,
        totalDays: DEFAULT_TOTAL_DAYS,
        medications: action.medications,
        checkedBoxes: {},
        pastPeriods: [],
        futurePeriods: [],
      };
    case 'previousPeriod': {
      const previous = state.pastPeriods.at(-1);
      if (!previous) return state;
      return {
        ...state,
        ...previous,
        pastPeriods: state.pastPeriods.slice(0, -1),
        futurePeriods: [toPeriodSnapshot(state), ...state.futurePeriods].slice(
          0,
          MAX_STORED_PERIODS,
        ),
      };
    }
    case 'nextPeriod': {
      const [next, ...rest] = state.futurePeriods;
      if (!next) return advanceToNewPeriod(state);
      return {
        ...state,
        ...next,
        pastPeriods: [...state.pastPeriods, toPeriodSnapshot(state)].slice(-MAX_STORED_PERIODS),
        futurePeriods: rest,
      };
    }
  }
}
