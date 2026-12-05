import { createId } from './id';
import type { Category, Duration, Medication, Timing } from './types';
import { UNTIL_FINISHED } from './types';

interface SampleEntry {
  slug: SampleSlug;
  category: Category;
  timing: Timing;
  duration: Duration;
}

export const SAMPLE_SLUGS = [
  'flagyl',
  'implex',
  'fortiflora',
  'diaDogNCat',
  'diasolve',
  'proseptik',
  'fiorce',
  'hydrogenPeroxide',
  'travazol',
] as const;

export type SampleSlug = (typeof SAMPLE_SLUGS)[number];

const SAMPLE_ENTRIES: readonly SampleEntry[] = [
  { slug: 'flagyl', category: 'general', timing: 'morning_evening', duration: 7 },
  { slug: 'implex', category: 'general', timing: 'morning', duration: UNTIL_FINISHED },
  { slug: 'fortiflora', category: 'general', timing: 'morning', duration: 10 },
  { slug: 'diaDogNCat', category: 'general', timing: 'morning', duration: 4 },
  { slug: 'diasolve', category: 'general', timing: 'evening', duration: 4 },
  { slug: 'proseptik', category: 'oral', timing: 'morning_evening', duration: 7 },
  { slug: 'fiorce', category: 'oral', timing: 'morning_evening', duration: 7 },
  { slug: 'hydrogenPeroxide', category: 'skin', timing: 'twice_daily', duration: 7 },
  { slug: 'travazol', category: 'skin', timing: 'twice_daily', duration: 7 },
];

export interface SampleText {
  name: string;
  dose: string;
}

export function createSampleMedications(describe: (slug: SampleSlug) => SampleText): Medication[] {
  return SAMPLE_ENTRIES.map(({ slug, category, timing, duration }) => ({
    id: createId(),
    category,
    timing,
    duration,
    ...describe(slug),
  }));
}
