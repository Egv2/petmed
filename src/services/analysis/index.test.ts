import { describe, expect, it, vi } from 'vitest';

import { analyzePrescription, AnalysisError } from '.';

const defaults = { medicationName: 'Unnamed', dose: '1 dose' };
const image = 'data:image/png;base64,AAAA';
const offline = () => vi.fn().mockRejectedValue(new TypeError('offline'));

describe('analyzePrescription', () => {
  it('uses the AI result and fills a missing dose', async () => {
    const fetcher = vi.fn().mockResolvedValue(
      Response.json({
        model: 'm',
        medications: [
          {
            name: 'Implex',
            dose: '',
            category: 'general',
            timing: 'morning',
            duration: 'until_finished',
          },
        ],
      }),
    );
    const result = await analyzePrescription(
      { text: 'Implex', imageDataUrl: null },
      defaults,
      fetcher,
    );
    expect(result).toEqual([
      {
        name: 'Implex',
        dose: '1 dose',
        category: 'general',
        timing: 'morning',
        duration: 'until_finished',
      },
    ]);
  });

  it('falls back to the local parser for text when AI is unavailable', async () => {
    const result = await analyzePrescription(
      { text: 'Implex morning 1 ml', imageDataUrl: null },
      defaults,
      offline(),
    );
    expect(result[0]?.name).toBe('Implex');
  });

  it('falls back to the local parser when the AI is rate limited or answers badly', async () => {
    for (const status of [429, 422]) {
      const fetcher = vi.fn().mockResolvedValue(new Response('{}', { status }));
      const result = await analyzePrescription(
        { text: 'Flagyl 7 days', imageDataUrl: null },
        defaults,
        fetcher,
      );
      expect(result[0]?.name).toBe('Flagyl');
    }
  });

  it('does not hide rejected requests behind the local parser', async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response('{}', { status: 400 }));
    await expect(
      analyzePrescription({ text: 'Flagyl', imageDataUrl: null }, defaults, fetcher),
    ).rejects.toMatchObject({ code: 'aiRejected' });
  });

  it('requires AI for photos and never silently ignores them', async () => {
    await expect(
      analyzePrescription({ text: '', imageDataUrl: image }, defaults, offline()),
    ).rejects.toMatchObject({ code: 'imageNeedsAi' });
    await expect(
      analyzePrescription({ text: 'Flagyl', imageDataUrl: image }, defaults, offline()),
    ).rejects.toBeInstanceOf(AnalysisError);
    const limited = vi.fn().mockResolvedValue(new Response('{}', { status: 429 }));
    await expect(
      analyzePrescription({ text: 'Flagyl', imageDataUrl: image }, defaults, limited),
    ).rejects.toMatchObject({ code: 'aiRateLimited' });
  });
});
