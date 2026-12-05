export const CATEGORIES = ['general', 'oral', 'skin', 'eyeEar', 'supplement'] as const;
export type Category = (typeof CATEGORIES)[number];

export const TIMINGS = ['morning', 'evening', 'morning_evening', 'twice_daily'] as const;
export type Timing = (typeof TIMINGS)[number];

export type Slot = 'morning' | 'evening' | 'application1' | 'application2';

export const UNTIL_FINISHED = 'until_finished';
export type Duration = number | typeof UNTIL_FINISHED;

export interface MedicationDraft {
  category: Category;
  name: string;
  dose: string;
  timing: Timing;
  duration: Duration;
}

export interface Medication extends MedicationDraft {
  id: string;
}

export interface PeriodSnapshot {
  startDate: string;
  totalDays: number;
  medications: Medication[];
  checkedBoxes: Record<string, true>;
  showNotesBox: boolean;
  extraBlankRows: number;
}

export interface SheetState extends PeriodSnapshot {
  petName: string;
  pastPeriods: PeriodSnapshot[];
  futurePeriods: PeriodSnapshot[];
}

export interface CategoryGroup {
  category: Category;
  items: Medication[];
  totalRows: number;
}

export interface SheetDay {
  dayNum: number;
  index: number;
}
