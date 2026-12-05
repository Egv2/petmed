import type { Duration, Slot, Timing } from './types';
import { UNTIL_FINISHED } from './types';

export const DEFAULT_CATEGORY = 'general' as const;
export const DEFAULT_TIMING: Timing = 'morning_evening';
export const DEFAULT_DURATION_DAYS = 7;
export const DEFAULT_TOTAL_DAYS = 10;
export const MAX_DURATION_DAYS = 60;
export const MAX_EXTRA_BLANK_ROWS = 3;
export const ROLLOVER_BLANK_ROWS = 2;
export const MAX_STORED_PERIODS = 24;

export const TOTAL_DAYS_OPTIONS = [7, 10, 14] as const;
export const EXTRA_BLANK_ROW_OPTIONS = [0, 1, 2, 3] as const;

export const DURATION_PRESETS: readonly Duration[] = [4, 7, 10, UNTIL_FINISHED];

export const TIMING_SLOTS: Record<Timing, readonly Slot[]> = {
  morning: ['morning'],
  evening: ['evening'],
  morning_evening: ['morning', 'evening'],
  twice_daily: ['application1', 'application2'],
};

export const BLANK_ROW_SLOTS: readonly Slot[] = ['morning', 'evening'];

export const TOAST_DURATION_MS = 3400;
export const TOAST_EXIT_MS = 160;
export const MAX_TOASTS = 3;

export const MAX_PET_NAME_LENGTH = 40;
export const MAX_NAME_LENGTH = 60;
export const MAX_DOSE_LENGTH = 60;
export const MAX_STORED_MEDICATIONS = 100;
export const MAX_SMART_FILL_LENGTH = 2000;
export const MAX_PARSED_MEDICATIONS = 20;
export const MAX_IMAGE_SIZE_MB = 8;
