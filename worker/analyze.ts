import type {
  AnalyzeErrorBody,
  AnalyzeErrorCode,
  AnalyzeSuccessBody,
} from '@/core/analysis-contract';
import { ANALYZE_PATH } from '@/core/analysis-contract';

import type { Env } from './config';
import { resolveModels } from './config';
import { analyzeWithModels, PipelineError } from './pipeline';
import { isAllowedOrigin, readAnalyzeRequest, RequestRejection } from './request';

const STATUS_BY_CODE: Record<AnalyzeErrorCode, number> = {
  not_configured: 503,
  rate_limited: 429,
  bad_request: 400,
  forbidden: 403,
  too_large: 413,
  upstream_unavailable: 502,
  invalid_response: 422,
  not_found: 404,
  method_not_allowed: 405,
};

const BASE_HEADERS = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
};

function respond(body: AnalyzeSuccessBody | AnalyzeErrorBody, status: number, extra?: HeadersInit) {
  return Response.json(body, { status, headers: { ...BASE_HEADERS, ...extra } });
}

function fail(code: AnalyzeErrorCode, extra?: HeadersInit) {
  return respond({ error: code }, STATUS_BY_CODE[code], extra);
}

export async function handleAnalyze(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  if (url.pathname !== ANALYZE_PATH) return fail('not_found');
  if (request.method !== 'POST') return fail('method_not_allowed', { Allow: 'POST' });
  if (!isAllowedOrigin(request, env)) return fail('forbidden');
  if (!env.OPENROUTER_API_KEY) return fail('not_configured');

  if (env.ANALYZE_LIMITER) {
    const key = request.headers.get('CF-Connecting-IP') ?? 'anonymous';
    const { success } = await env.ANALYZE_LIMITER.limit({ key });
    if (!success) return fail('rate_limited', { 'Retry-After': '60' });
  }

  try {
    const input = await readAnalyzeRequest(request);
    const result = await analyzeWithModels(
      { text: input.text, image: input.image },
      {
        apiKey: env.OPENROUTER_API_KEY,
        models: resolveModels(env),
        referer: url.origin,
      },
    );
    return respond(result, 200);
  } catch (error) {
    if (error instanceof RequestRejection) return fail(error.code);
    if (error instanceof PipelineError) return fail(error.failure);
    return fail('upstream_unavailable');
  }
}
