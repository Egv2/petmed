import type { TFunction } from 'i18next';

import { createSampleMedications } from '@/core/samples';
import type { Medication } from '@/core/types';

export function createLocalizedSampleMedications(t: TFunction): Medication[] {
  return createSampleMedications((slug) => ({
    name: t(`sample.medications.${slug}.name`),
    dose: t(`sample.medications.${slug}.dose`),
  }));
}
