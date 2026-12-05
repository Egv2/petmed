import { describe, expect, it, vi } from 'vitest';

import { analyzeWithModels, PipelineError } from './pipeline';

const options = (fetcher: typeof fetch) => ({
  apiKey: 'key',
  models: ['openrouter/free'],
  referer: 'https://patimed.example',
  fetcher,
  sleep: async () => {},
});

const answer = (content: string) =>
  Response.json({ model: 'm', choices: [{ message: { content } }] });

const valid = JSON.stringify({
  medications: [
    {
      name: 'Flagyl',
      dose: '1 ml',
      category: 'general',
      timing: 'morning',
      until_finished: false,
      duration_days: 5,
    },
  ],
});

const bodyOf = (fetcher: ReturnType<typeof vi.fn>, call: number) =>
  JSON.parse(String((fetcher.mock.calls[call] as [string, RequestInit])[1].body));

describe('analyzeWithModels', () => {
  it('retries after malformed JSON and switches to json_object mode', async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(answer('I cannot do that'))
      .mockResolvedValueOnce(answer(`\`\`\`json\n${valid}\n\`\`\``));
    const result = await analyzeWithModels(
      { text: 'Flagyl 5 days', image: null },
      options(fetcher),
    );
    expect(result.medications[0]?.duration).toBe(5);
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(bodyOf(fetcher, 1).response_format).toEqual({ type: 'json_object' });
    expect(bodyOf(fetcher, 1).provider.require_parameters).toBe(false);
  });

  it('falls back to json_object when the schema is unsupported', async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(new Response('{}', { status: 404 }))
      .mockResolvedValueOnce(answer(valid));
    await analyzeWithModels({ text: 'Flagyl', image: null }, options(fetcher));
    expect(bodyOf(fetcher, 1).response_format.type).toBe('json_object');
  });

  it('retries once more when the model finds nothing, then accepts an empty answer', async () => {
    const fetcher = vi.fn().mockImplementation(async () => answer('{"medications":[]}'));
    const result = await analyzeWithModels({ text: 'hello', image: null }, options(fetcher));
    expect(result.medications).toEqual([]);
    expect(fetcher).toHaveBeenCalledTimes(3);
  });

  it('drops answers that are not grounded in the typed text and retries', async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(answer(valid.replace('Flagyl', 'Amoxicillin')))
      .mockResolvedValueOnce(answer(valid));
    const result = await analyzeWithModels(
      { text: 'Flagyl 5 days', image: null },
      options(fetcher),
    );
    expect(result.medications[0]?.name).toBe('Flagyl');
  });

  it('reports rate limiting after exhausting attempts', async () => {
    const fetcher = vi.fn().mockImplementation(async () => new Response('{}', { status: 429 }));
    await expect(
      analyzeWithModels({ text: 'Flagyl', image: null }, options(fetcher)),
    ).rejects.toMatchObject({ failure: 'rate_limited' });
    expect(fetcher).toHaveBeenCalledTimes(3);
  });

  it('stops immediately on authentication problems', async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response('{}', { status: 401 }));
    await expect(
      analyzeWithModels({ text: 'Flagyl', image: null }, options(fetcher)),
    ).rejects.toBeInstanceOf(PipelineError);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('survives network errors', async () => {
    const fetcher = vi
      .fn()
      .mockRejectedValueOnce(new TypeError('network'))
      .mockResolvedValueOnce(answer(valid));
    const result = await analyzeWithModels({ text: 'Flagyl', image: null }, options(fetcher));
    expect(result.medications).toHaveLength(1);
  });
});
