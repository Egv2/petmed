import type { MedicationDraft } from '@/core/types';

import { parseMedicationText } from './local-parser';
import type { AnalysisDefaults, AnalysisRequest } from './types';
import { AnalysisError } from './types';

export { AnalysisError } from './types';
export type { AnalysisDefaults, AnalysisRequest } from './types';

export async function analyzePrescription(
  request: AnalysisRequest,
  defaults: AnalysisDefaults,
): Promise<MedicationDraft[]> {
  if (request.imageDataUrl && !request.text) {
    throw new AnalysisError('imageNeedsAi');
  }
  return parseMedicationText(request.text, defaults);
}
