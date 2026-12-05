import type { MedicationDraft } from '@/core/types';

import { requestAiAnalysis } from './ai-client';
import { parseMedicationText } from './local-parser';
import type { AnalysisDefaults, AnalysisRequest } from './types';
import { AnalysisError } from './types';

export { AnalysisError } from './types';
export type { AnalysisDefaults, AnalysisRequest } from './types';

const RETRYABLE_WITH_LOCAL_PARSER = new Set([
  'aiUnavailable',
  'aiRateLimited',
  'aiInvalidResponse',
]);

function withDefaults(drafts: MedicationDraft[], defaults: AnalysisDefaults): MedicationDraft[] {
  return drafts.map((draft) => ({ ...draft, dose: draft.dose || defaults.dose }));
}

export async function analyzePrescription(
  request: AnalysisRequest,
  defaults: AnalysisDefaults,
  fetcher: typeof fetch = fetch,
): Promise<MedicationDraft[]> {
  try {
    const drafts = await requestAiAnalysis(
      { text: request.text, image: request.imageDataUrl },
      fetcher,
    );
    return withDefaults(drafts, defaults);
  } catch (error) {
    if (!(error instanceof AnalysisError)) throw error;
    if (request.imageDataUrl) {
      throw error.code === 'aiUnavailable' ? new AnalysisError('imageNeedsAi') : error;
    }
    if (RETRYABLE_WITH_LOCAL_PARSER.has(error.code)) {
      return parseMedicationText(request.text, defaults);
    }
    throw error;
  }
}
