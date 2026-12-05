import { normalizeModelOutput, parseModelJson } from '@/core/analysis-contract';
import type { MedicationDraft } from '@/core/types';

import { MAX_ATTEMPTS, RETRY_DELAY_MS } from './config';
import type { CompletionInput, CompletionOptions, OutputMode } from './openrouter';
import { requestCompletion, UpstreamError } from './openrouter';

export type PipelineFailure = 'rate_limited' | 'upstream_unavailable' | 'invalid_response';

export class PipelineError extends Error {
  readonly failure: PipelineFailure;

  constructor(failure: PipelineFailure) {
    super(failure);
    this.name = 'PipelineError';
    this.failure = failure;
  }
}

export interface PipelineResult {
  medications: MedicationDraft[];
  model: string;
}

type PipelineOptions = Omit<CompletionOptions, 'mode'> & {
  sleep?: (ms: number) => Promise<void>;
};

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export async function analyzeWithModels(
  input: CompletionInput,
  options: PipelineOptions,
): Promise<PipelineResult> {
  const { sleep = defaultSleep, ...completionOptions } = options;
  let mode: OutputMode = 'json_schema';
  let lastFailure: PipelineFailure = 'upstream_unavailable';
  let emptyResult: PipelineResult | null = null;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    if (attempt > 1) await sleep(RETRY_DELAY_MS * (attempt - 1));

    try {
      const completion = await requestCompletion(input, { ...completionOptions, mode });
      const medications = normalizeModelOutput(parseModelJson(completion.content), input.text);
      if (medications.length > 0) return { medications, model: completion.model };
      emptyResult = { medications, model: completion.model };
      lastFailure = 'invalid_response';
    } catch (error) {
      if (error instanceof SyntaxError) {
        lastFailure = 'invalid_response';
        mode = 'json_object';
      } else if (error instanceof UpstreamError) {
        if (error.failure === 'rejected') throw new PipelineError('upstream_unavailable');
        lastFailure = error.failure === 'rate_limited' ? 'rate_limited' : 'upstream_unavailable';
        if (error.failure === 'unsupported') mode = 'json_object';
      } else {
        throw error;
      }
    }
  }

  if (emptyResult) return emptyResult;
  throw new PipelineError(lastFailure);
}
