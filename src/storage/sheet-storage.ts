import {
  DEFAULT_CATEGORY,
  DEFAULT_DURATION_DAYS,
  DEFAULT_TIMING,
  DEFAULT_TOTAL_DAYS,
  MAX_DURATION_DAYS,
  MAX_EXTRA_BLANK_ROWS,
  MAX_PET_NAME_LENGTH,
  MAX_STORED_MEDICATIONS,
  MAX_STORED_PERIODS,
  TOTAL_DAYS_OPTIONS,
} from '@/core/constants';
import { getTodayISO, isValidISODate } from '@/core/dates';
import { createId } from '@/core/id';
import { isPristineSheet } from '@/core/sheet-reducer';
import { pruneCheckedBoxes, sanitizeDraft } from '@/core/medications';
import type {
  Category,
  Duration,
  Medication,
  PeriodSnapshot,
  SheetState,
  Timing,
} from '@/core/types';
import { CATEGORIES, TIMINGS, UNTIL_FINISHED } from '@/core/types';

export const STORAGE_KEY = 'patimed:sheet:v3';
export const LEGACY_STORAGE_KEY = 'patimed_react_state_v2';

const LEGACY_CATEGORIES: Record<string, Category> = {
  'Genel / İç Tedavi': 'general',
  'Ağız İçi': 'oral',
  'Mantar / Deri': 'skin',
  'Göz / Kulak': 'eyeEar',
  'Takviye / Vitamin': 'supplement',
};

const LEGACY_TIMINGS: Record<string, Timing> = {
  sabah: 'morning',
  aksam: 'evening',
  sabah_aksam: 'morning_evening',
  gunde_2: 'twice_daily',
};

const LEGACY_UNTIL_FINISHED = 'bitene_kadar';

type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function toCategory(raw: unknown): Category {
  if (typeof raw !== 'string') return DEFAULT_CATEGORY;
  if ((CATEGORIES as readonly string[]).includes(raw)) return raw as Category;
  return LEGACY_CATEGORIES[raw] ?? DEFAULT_CATEGORY;
}

function toTiming(raw: unknown): Timing {
  if (typeof raw !== 'string') return DEFAULT_TIMING;
  if ((TIMINGS as readonly string[]).includes(raw)) return raw as Timing;
  return LEGACY_TIMINGS[raw] ?? DEFAULT_TIMING;
}

function toDuration(raw: unknown): Duration {
  if (raw === UNTIL_FINISHED || raw === LEGACY_UNTIL_FINISHED) return UNTIL_FINISHED;
  const parsed = Number(raw);
  if (Number.isInteger(parsed) && parsed >= 1 && parsed <= MAX_DURATION_DAYS) return parsed;
  return DEFAULT_DURATION_DAYS;
}

function toMedication(raw: unknown, usedIds: Set<string>): Medication | null {
  if (!isRecord(raw)) return null;
  const draft = sanitizeDraft({
    category: toCategory(raw.category),
    name: typeof raw.name === 'string' ? raw.name : '',
    dose: typeof raw.dose === 'string' ? raw.dose : '',
    timing: toTiming(raw.timing),
    duration: toDuration(raw.duration),
  });
  if (!draft) return null;
  const storedId = typeof raw.id === 'string' ? raw.id : '';
  const id = storedId && !usedIds.has(storedId) ? storedId : createId();
  usedIds.add(id);
  return { ...draft, id };
}

function toMedications(raw: unknown): Medication[] {
  if (!Array.isArray(raw)) return [];
  const usedIds = new Set<string>();
  return raw.slice(0, MAX_STORED_MEDICATIONS).flatMap((item) => toMedication(item, usedIds) ?? []);
}

function toCheckedBoxes(raw: unknown): Record<string, true> {
  if (!isRecord(raw)) return {};
  const checked: Record<string, true> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (value) checked[key] = true;
  }
  return checked;
}

function toPeriodSnapshot(raw: unknown): PeriodSnapshot | null {
  if (!isRecord(raw)) return null;
  const totalDays = Number(raw.totalDays);
  const extraBlankRows = Number(raw.extraBlankRows);
  const validTotalDays = (TOTAL_DAYS_OPTIONS as readonly number[]).includes(totalDays)
    ? totalDays
    : DEFAULT_TOTAL_DAYS;
  const medications = toMedications(raw.medications);
  return {
    startDate: isValidISODate(raw.startDate) ? raw.startDate : getTodayISO(),
    totalDays: validTotalDays,
    medications,
    checkedBoxes: pruneCheckedBoxes(toCheckedBoxes(raw.checkedBoxes), medications, validTotalDays),
    showNotesBox: Boolean(raw.showNotesBox),
    extraBlankRows:
      Number.isInteger(extraBlankRows) && extraBlankRows >= 0
        ? Math.min(extraBlankRows, MAX_EXTRA_BLANK_ROWS)
        : 0,
  };
}

function toPeriods(raw: unknown): PeriodSnapshot[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item) => toPeriodSnapshot(item) ?? []);
}

function toSheetState(raw: unknown): SheetState | null {
  const current = toPeriodSnapshot(raw);
  if (!current || !isRecord(raw)) return null;
  return {
    ...current,
    petName: typeof raw.petName === 'string' ? raw.petName.slice(0, MAX_PET_NAME_LENGTH) : '',
    pastPeriods: toPeriods(raw.pastPeriods).slice(-MAX_STORED_PERIODS),
    futurePeriods: toPeriods(raw.futurePeriods).slice(0, MAX_STORED_PERIODS),
  };
}

function readJson(storage: StorageLike, key: string): unknown {
  const raw = storage.getItem(key);
  return raw === null ? null : JSON.parse(raw);
}

function getDefaultStorage(): StorageLike | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function loadSheet(storage: StorageLike | null = getDefaultStorage()): SheetState | null {
  if (!storage) return null;
  try {
    return toSheetState(readJson(storage, STORAGE_KEY) ?? readJson(storage, LEGACY_STORAGE_KEY));
  } catch (error) {
    console.error('Failed to load saved sheet:', error);
    return null;
  }
}

export function clearSavedSheet(storage: StorageLike | null = getDefaultStorage()) {
  if (!storage) return;
  for (const key of [STORAGE_KEY, LEGACY_STORAGE_KEY]) {
    try {
      storage.removeItem(key);
    } catch (error) {
      console.error('Failed to clear saved sheet:', error);
    }
  }
}

export function saveSheet(state: SheetState, storage: StorageLike | null = getDefaultStorage()) {
  if (!storage) return;
  if (isPristineSheet(state)) {
    clearSavedSheet(storage);
    return;
  }
  try {
    const serialized = JSON.stringify(state);
    if (storage.getItem(STORAGE_KEY) === serialized) return;
    storage.setItem(STORAGE_KEY, serialized);
  } catch (error) {
    console.error('Failed to save sheet:', error);
  }
}
