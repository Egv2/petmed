import { describe, expect, it } from 'vitest';

import { analyzePrescription, AnalysisError } from '.';

const defaults = { medicationName: 'Unnamed', dose: '1 dose' };

describe('analyzePrescription', () => {
  it('parses text with the local parser', async () => {
    const result = await analyzePrescription(
      { text: 'Implex morning 1 ml', imageDataUrl: null },
      defaults,
    );
    expect(result).toHaveLength(1);
    expect(result[0]?.name).toBe('Implex');
  });

  it('rejects image-only requests while AI analysis is unavailable', async () => {
    await expect(
      analyzePrescription({ text: '', imageDataUrl: 'data:image/png;base64,AAAA' }, defaults),
    ).rejects.toMatchObject({ code: 'imageNeedsAi' });
    await expect(
      analyzePrescription({ text: '', imageDataUrl: 'data:image/png;base64,AAAA' }, defaults),
    ).rejects.toBeInstanceOf(AnalysisError);
  });

  it('prefers text when both text and image are present', async () => {
    const result = await analyzePrescription(
      { text: 'Flagyl 7 days', imageDataUrl: 'data:image/png;base64,AAAA' },
      defaults,
    );
    expect(result[0]?.name).toBe('Flagyl');
  });
});
