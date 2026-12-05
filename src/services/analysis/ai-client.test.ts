import { describe, expect, it, vi } from 'vitest';

import { requestAiAnalysis } from './ai-client';

const draft = { name: 'Flagyl', dose: '1 ml', category: 'general', timing: 'morning', duration: 7 };

describe('requestAiAnalysis', () => {
  it('posts the request and returns validated drafts', async () => {
    const fetcher = vi.fn().mockResolvedValue(Response.json({ medications: [draft], model: 'm' }));
    const drafts = await requestAiAnalysis({ text: 'Flagyl', image: null }, fetcher);
    expect(drafts).toEqual([draft]);
    const [url, init] = fetcher.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/analyze');
    expect(init.method).toBe('POST');
  });

  it.each([
    [429, 'aiRateLimited'],
    [422, 'aiInvalidResponse'],
    [400, 'aiRejected'],
    [413, 'aiRejected'],
    [503, 'aiUnavailable'],
    [502, 'aiUnavailable'],
    [404, 'aiUnavailable'],
  ])('maps HTTP %i to %s', async (status, code) => {
    const fetcher = vi.fn().mockResolvedValue(new Response('{}', { status }));
    await expect(requestAiAnalysis({ text: 'x', image: null }, fetcher)).rejects.toMatchObject({
      code,
    });
  });

  it('treats network errors and non-JSON pages as unavailable', async () => {
    const offline = vi.fn().mockRejectedValue(new TypeError('offline'));
    await expect(requestAiAnalysis({ text: 'x', image: null }, offline)).rejects.toMatchObject({
      code: 'aiUnavailable',
    });
    const html = vi.fn().mockResolvedValue(new Response('<html></html>', { status: 200 }));
    await expect(requestAiAnalysis({ text: 'x', image: null }, html)).rejects.toMatchObject({
      code: 'aiUnavailable',
    });
  });

  it('rejects malformed payloads', async () => {
    const fetcher = vi.fn().mockResolvedValue(Response.json({ medications: [{ name: 5 }] }));
    await expect(requestAiAnalysis({ text: 'x', image: null }, fetcher)).rejects.toMatchObject({
      code: 'aiInvalidResponse',
    });
  });
});
