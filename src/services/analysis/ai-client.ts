import type { AnalyzeRequestBody } from '@/core/analysis-contract';
import { ANALYZE_PATH, readDrafts } from '@/core/analysis-contract';
import type { MedicationDraft } from '@/core/types';

import type { AnalysisErrorCode } from './types';
import { AnalysisError } from './types';

export const AI_REQUEST_TIMEOUT_MS = 60_000;

function codeForStatus(status: number): AnalysisErrorCode {
  if (status === 429) return 'aiRateLimited';
  if (status === 422) return 'aiInvalidResponse';
  if (status === 400 || status === 413) return 'aiRejected';
  return 'aiUnavailable';
}

export async function requestAiAnalysis(
  request: AnalyzeRequestBody,
  fetcher: typeof fetch = fetch,
): Promise<MedicationDraft[]> {
  let response: Response;
  try {
    response = await fetcher(ANALYZE_PATH, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
      signal: AbortSignal.timeout(AI_REQUEST_TIMEOUT_MS),
    });
  } catch {
    throw new AnalysisError('aiUnavailable');
  }

  if (!response.ok) throw new AnalysisError(codeForStatus(response.status));

  const isJson = response.headers.get('Content-Type')?.includes('application/json');
  if (!isJson) throw new AnalysisError('aiUnavailable');

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new AnalysisError('aiInvalidResponse');
  }

  const drafts = readDrafts(payload);
  if (!drafts) throw new AnalysisError('aiInvalidResponse');
  return drafts;
}
