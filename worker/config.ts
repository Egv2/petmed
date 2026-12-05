export interface RateLimiter {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

export interface Env {
  OPENROUTER_API_KEY?: string;
  OPENROUTER_MODELS?: string;
  ALLOWED_ORIGINS?: string;
  ANALYZE_LIMITER?: RateLimiter;
}

export const DEFAULT_MODELS = ['openrouter/free'];
export const MAX_MODELS = 3;
export const REQUEST_TIMEOUT_MS = 30_000;
export const MAX_ATTEMPTS = 3;
export const RETRY_DELAY_MS = 700;
export const MAX_OUTPUT_TOKENS = 2000;

export function resolveModels(env: Env): string[] {
  const models = (env.OPENROUTER_MODELS ?? '')
    .split(',')
    .map((model) => model.trim())
    .filter(Boolean);
  return (models.length > 0 ? models : DEFAULT_MODELS).slice(0, MAX_MODELS);
}
