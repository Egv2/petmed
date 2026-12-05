import { DEFAULT_DURATION_DAYS, DEFAULT_TIMING, MAX_PARSED_MEDICATIONS } from '@/core/constants';
import { clampDuration } from '@/core/medications';
import type { Category, Duration, MedicationDraft, Timing } from '@/core/types';
import { UNTIL_FINISHED } from '@/core/types';

import { LEXICON } from './lexicon';
import type { AnalysisDefaults } from './types';

const MAX_PARSED_DAYS = 30;

function detectDuration(line: string): Duration {
  if (LEXICON.untilFinished.test(line)) return UNTIL_FINISHED;
  const match = line.match(LEXICON.days);
  const days = match?.[1];
  if (!days) return DEFAULT_DURATION_DAYS;
  return Math.min(MAX_PARSED_DAYS, clampDuration(parseInt(days, 10)));
}

function detectTiming(line: string): Timing {
  const hasMorning = LEXICON.morning.test(line);
  const hasEvening = LEXICON.evening.test(line);
  if (hasMorning && hasEvening) return 'morning_evening';
  if (LEXICON.twiceDaily.test(line)) return 'twice_daily';
  if (hasEvening) return 'evening';
  if (hasMorning) return 'morning';
  return DEFAULT_TIMING;
}

function detectCategory(line: string): Category {
  if (LEXICON.skin.test(line)) return 'skin';
  if (LEXICON.oral.test(line)) return 'oral';
  if (LEXICON.eyeOrEar.test(line) && LEXICON.drops.test(line)) return 'eyeEar';
  if (LEXICON.supplement.test(line)) return 'supplement';
  return 'general';
}

function extractName(line: string, dose: string | undefined): string {
  let name = LEXICON.noise.reduce((text, pattern) => text.replace(pattern, ' '), line);
  if (dose) name = name.replace(dose, ' ');
  return name
    .replace(/[-–:,]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseLine(line: string, defaults: AnalysisDefaults): MedicationDraft {
  const dose = line.match(LEXICON.dose)?.[0].trim();
  return {
    category: detectCategory(line),
    name: extractName(line, dose) || defaults.medicationName,
    dose: dose ?? defaults.dose,
    timing: detectTiming(line),
    duration: detectDuration(line),
  };
}

export function parseMedicationText(text: string, defaults: AnalysisDefaults): MedicationDraft[] {
  return text
    .split(/[\n;]+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, MAX_PARSED_MEDICATIONS)
    .map((line) => parseLine(line, defaults));
}
