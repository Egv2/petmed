import { afterEach, describe, expect, it, vi } from 'vitest';

import { handleAnalyze } from './analyze';
import type { Env } from './config';

const ORIGIN = 'https://patimed.example';
const IMAGE = 'data:image/jpeg;base64,AAAA';

const modelAnswer = {
  medications: [
    {
      name: 'Flagyl',
      dose: '0.7 ml',
      category: 'general',
      timing: 'morning_evening',
      until_finished: false,
      duration_days: 7,
    },
  ],
};

function completion(content: unknown, model = 'test/model') {
  return Response.json({
    model,
    choices: [
      { message: { content: typeof content === 'string' ? content : JSON.stringify(content) } },
    ],
  });
}

function call(body: unknown, init: { env?: Env; origin?: string | null; method?: string } = {}) {
  const { env = { OPENROUTER_API_KEY: 'key' }, origin = ORIGIN, method = 'POST' } = init;
  const headers = new Headers({ 'Content-Type': 'application/json' });
  if (origin) headers.set('Origin', origin);
  const request = new Request(`${ORIGIN}/api/analyze`, {
    method,
    headers,
    body: method === 'POST' ? JSON.stringify(body) : undefined,
  });
  return handleAnalyze(request, env);
}

afterEach(() => vi.unstubAllGlobals());

describe('handleAnalyze', () => {
  it('returns normalized medications and the model name', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(completion(modelAnswer)));
    const response = await call({ text: 'Flagyl sabah akşam 0.7 ml 7 gün' });
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(await response.json()).toEqual({
      model: 'test/model',
      medications: [
        {
          name: 'Flagyl',
          dose: '0.7 ml',
          category: 'general',
          timing: 'morning_evening',
          duration: 7,
        },
      ],
    });
  });

  it('sends the schema, the healing plugin and the image to OpenRouter', async () => {
    const fetchMock = vi.fn().mockResolvedValue(completion(modelAnswer));
    vi.stubGlobal('fetch', fetchMock);
    await call({ text: '', image: IMAGE });
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const body = JSON.parse(String(init.body));
    expect(url).toBe('https://openrouter.ai/api/v1/chat/completions');
    expect(body.model).toBe('openrouter/free');
    expect(body.response_format.type).toBe('json_schema');
    expect(body.response_format.json_schema.strict).toBe(true);
    expect(body.plugins).toEqual([{ id: 'response-healing' }]);
    expect(body.provider.require_parameters).toBe(true);
    expect(body.messages[1].content[1]).toEqual({ type: 'image_url', image_url: { url: IMAGE } });
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer key');
  });

  it('uses the models list when several are configured', async () => {
    const fetchMock = vi.fn().mockResolvedValue(completion(modelAnswer));
    vi.stubGlobal('fetch', fetchMock);
    await call(
      { text: 'Flagyl' },
      { env: { OPENROUTER_API_KEY: 'key', OPENROUTER_MODELS: 'a/one, b/two' } },
    );
    const body = JSON.parse(String((fetchMock.mock.calls[0] as [string, RequestInit])[1].body));
    expect(body.models).toEqual(['a/one', 'b/two']);
    expect(body.model).toBeUndefined();
  });

  it('refuses requests from other origins and requests without an origin', async () => {
    expect((await call({ text: 'Flagyl' }, { origin: 'https://evil.example' })).status).toBe(403);
    expect((await call({ text: 'Flagyl' }, { origin: null })).status).toBe(403);
  });

  it('reports a missing key without calling OpenRouter', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const response = await call({ text: 'Flagyl' }, { env: {} });
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: 'not_configured' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rate limits per client', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const limiter = { limit: vi.fn().mockResolvedValue({ success: false }) };
    const response = await call(
      { text: 'Flagyl' },
      { env: { OPENROUTER_API_KEY: 'key', ANALYZE_LIMITER: limiter } },
    );
    expect(response.status).toBe(429);
    expect(response.headers.get('Retry-After')).toBe('60');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    [{}, 400],
    [{ text: '   ' }, 400],
    [{ text: 5 }, 400],
    [{ text: 'a'.repeat(2001) }, 413],
    [{ text: '', image: 'https://example.com/a.png' }, 400],
    [{ text: '', image: 'data:image/svg+xml;base64,AAAA' }, 400],
  ])('validates the request body %#', async (body, status) => {
    vi.stubGlobal('fetch', vi.fn());
    expect((await call(body)).status).toBe(status);
  });

  it('only accepts POST on the analyze path', async () => {
    const response = await call(null, { method: 'GET' });
    expect(response.status).toBe(405);
    expect(response.headers.get('Allow')).toBe('POST');
  });

  it('does not leak upstream details on failure', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('boom sk-secret', { status: 500 })),
    );
    const response = await call({ text: 'Flagyl' });
    expect(response.status).toBe(502);
    expect(await response.text()).not.toContain('secret');
  });
});
