import {
  DEFAULT_DURATION_DAYS,
  MAX_DOSE_LENGTH,
  MAX_DURATION_DAYS,
  MAX_NAME_LENGTH,
  TIMING_SLOTS,
} from './constants';
import type { Category, CategoryGroup, Medication, MedicationDraft, Slot, Timing } from './types';
import { UNTIL_FINISHED } from './types';

const CHECK_KEY_PATTERN = /^(.+)_(\d+)_(\d+)$/;

export function getSlotsForTiming(timing: Timing): readonly Slot[] {
  return TIMING_SLOTS[timing];
}

export function groupByCategory(medications: readonly Medication[]): CategoryGroup[] {
  const groups = new Map<Category, Medication[]>();
  for (const medication of medications) {
    const items = groups.get(medication.category);
    if (items) items.push(medication);
    else groups.set(medication.category, [medication]);
  }
  return Array.from(groups, ([category, items]) => ({
    category,
    items,
    totalRows: items.reduce((sum, item) => sum + getSlotsForTiming(item.timing).length, 0),
  }));
}

export function getActiveDays(medication: Medication, totalDays: number): number {
  return medication.duration === UNTIL_FINISHED ? totalDays : medication.duration;
}

export function buildCheckKey(medicationId: string, slotIndex: number, dayIndex: number): string {
  return `${medicationId}_${slotIndex}_${dayIndex}`;
}

export function parseCheckKey(
  key: string,
): { medicationId: string; slotIndex: number; dayIndex: number } | null {
  const match = CHECK_KEY_PATTERN.exec(key);
  if (!match) return null;
  const [, medicationId = '', slot = '', day = ''] = match;
  return { medicationId, slotIndex: Number(slot), dayIndex: Number(day) };
}

export function isCheckableKey(
  key: string,
  medications: readonly Medication[],
  totalDays: number,
): boolean {
  const parsed = parseCheckKey(key);
  if (!parsed) return false;
  const medication = medications.find((item) => item.id === parsed.medicationId);
  if (!medication) return false;
  const lastDay = Math.min(totalDays, getActiveDays(medication, totalDays));
  return (
    parsed.slotIndex < getSlotsForTiming(medication.timing).length &&
    parsed.dayIndex >= 1 &&
    parsed.dayIndex <= lastDay
  );
}

export function pruneCheckedBoxes(
  checkedBoxes: Record<string, true>,
  medications: readonly Medication[],
  totalDays: number,
): Record<string, true> {
  const pruned: Record<string, true> = {};
  for (const key of Object.keys(checkedBoxes)) {
    if (isCheckableKey(key, medications, totalDays)) pruned[key] = true;
  }
  return pruned;
}

export function rolloverMedications(
  medications: readonly Medication[],
  elapsedDays: number,
): { surviving: Medication[]; removedCount: number } {
  const surviving = medications.flatMap((medication) => {
    if (medication.duration === UNTIL_FINISHED) return [medication];
    const remaining = medication.duration - elapsedDays;
    return remaining > 0 ? [{ ...medication, duration: remaining }] : [];
  });
  return { surviving, removedCount: medications.length - surviving.length };
}

export function clampDuration(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_DURATION_DAYS;
  return Math.min(MAX_DURATION_DAYS, Math.max(1, Math.trunc(value)));
}

export function sanitizeDraft(draft: MedicationDraft): MedicationDraft | null {
  const name = draft.name.trim().slice(0, MAX_NAME_LENGTH).trim();
  if (!name) return null;
  return {
    category: draft.category,
    name,
    dose: draft.dose.trim().slice(0, MAX_DOSE_LENGTH).trim(),
    timing: draft.timing,
    duration: draft.duration === UNTIL_FINISHED ? UNTIL_FINISHED : clampDuration(draft.duration),
  };
}

function sameText(left: string, right: string): boolean {
  return left.trim().toLowerCase() === right.trim().toLowerCase();
}

export function isSameTreatment(left: MedicationDraft, right: MedicationDraft): boolean {
  return (
    sameText(left.name, right.name) &&
    sameText(left.dose, right.dose) &&
    left.category === right.category &&
    left.timing === right.timing &&
    left.duration === right.duration
  );
}
