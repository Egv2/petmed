import { MODEL_OUTPUT_SCHEMA } from '@/core/analysis-contract';

import { MAX_OUTPUT_TOKENS, REQUEST_TIMEOUT_MS } from './config';
import { buildUserText, SYSTEM_PROMPT } from './prompt';

export type OutputMode = 'json_schema' | 'json_object';

export type UpstreamFailure = 'rate_limited' | 'unsupported' | 'unavailable' | 'rejected';

export class UpstreamError extends Error {
  readonly failure: UpstreamFailure;

  constructor(failure: UpstreamFailure) {
    super(failure);
    this.name = 'UpstreamError';
    this.failure = failure;
  }
}

export interface CompletionInput {
  text: string;
  image: string | null;
}

export interface CompletionOptions {
  apiKey: string;
  models: readonly string[];
  referer: string;
  mode: OutputMode;
  fetcher?: typeof fetch;
}

export interface Completion {
  content: string;
  model: string;
}

const ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions';

function buildMessages({ text, image }: CompletionInput) {
  const userText = buildUserText(text, image !== null);
  const content = image
    ? [
        { type: 'text', text: userText },
        { type: 'image_url', image_url: { url: image } },
      ]
    : userText;
  return [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content },
  ];
}

function buildResponseFormat(mode: OutputMode) {
  if (mode === 'json_object') return { type: 'json_object' };
  return {
    type: 'json_schema',
    json_schema: { name: 'prescription', strict: true, schema: MODEL_OUTPUT_SCHEMA },
  };
}

function classify(status: number): UpstreamFailure {
  if (status === 429) return 'rate_limited';
  if (status === 400 || status === 404 || status === 422) return 'unsupported';
  if (status === 401 || status === 402 || status === 403) return 'rejected';
  return 'unavailable';
}

function readContent(payload: unknown): { content: string; model: string } | null {
  if (typeof payload !== 'object' || payload === null) return null;
  const { choices, model } = payload as { choices?: unknown; model?: unknown };
  if (!Array.isArray(choices)) return null;
  const message = (choices[0] as { message?: { content?: unknown } } | undefined)?.message;
  if (typeof message?.content !== 'string' || !message.content.trim()) return null;
  return { content: message.content, model: typeof model === 'string' ? model : 'unknown' };
}

export async function requestCompletion(
  input: CompletionInput,
  options: CompletionOptions,
): Promise<Completion> {
  const { apiKey, models, referer, mode, fetcher = fetch } = options;
  const [primary] = models;
  const routing = models.length > 1 ? { models } : { model: primary };

  // require_parameters keeps OpenRouter from routing to providers that would silently drop the JSON schema.
  const body = {
    ...routing,
    messages: buildMessages(input),
    response_format: buildResponseFormat(mode),
    provider: { require_parameters: mode === 'json_schema' },
    plugins: [{ id: 'response-healing' }],
    temperature: 0,
    max_tokens: MAX_OUTPUT_TOKENS,
    stream: false,
  };

  let response: Response;
  try {
    response = await fetcher(ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': referer,
        'X-Title': 'Patimed',
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    throw new UpstreamError('unavailable');
  }

  if (!response.ok) throw new UpstreamError(classify(response.status));

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new UpstreamError('unavailable');
  }

  const completion = readContent(payload);
  if (!completion) throw new UpstreamError('unavailable');
  return completion;
}
