import { describe, expect, it } from 'vitest';

import {
  isGroundedIn,
  IMAGE_DATA_URL_PATTERN,
  normalizeModelOutput,
  parseModelJson,
  readDrafts,
} from './analysis-contract';

const flagyl = {
  name: 'Flagyl',
  dose: '0.7 ml',
  category: 'general',
  timing: 'morning_evening',
  until_finished: false,
  duration_days: 7,
};

describe('normalizeModelOutput', () => {
  it('maps a well formed model answer to drafts', () => {
    expect(normalizeModelOutput({ medications: [flagyl] })).toEqual([
      {
        name: 'Flagyl',
        dose: '0.7 ml',
        category: 'general',
        timing: 'morning_evening',
        duration: 7,
      },
    ]);
  });

  it('turns until_finished into the open-ended duration', () => {
    const [draft] = normalizeModelOutput({
      medications: [{ ...flagyl, until_finished: true, duration_days: 3 }],
    });
    expect(draft?.duration).toBe('until_finished');
  });

  it('accepts a bare array and string numbers', () => {
    const [draft] = normalizeModelOutput([
      { ...flagyl, duration_days: '10', until_finished: 'false' },
    ]);
    expect(draft?.duration).toBe(10);
  });

  it('clamps the duration and falls back to a default when it is missing', () => {
    const drafts = normalizeModelOutput({
      medications: [
        { ...flagyl, duration_days: 999 },
        { ...flagyl, name: 'Implex', duration_days: -4 },
        { ...flagyl, name: 'Fiorce', duration_days: undefined },
      ],
    });
    expect(drafts.map((draft) => draft.duration)).toEqual([60, 1, 7]);
  });

  it('coerces near-miss enum values and unknown ones to defaults', () => {
    const [near, unknown] = normalizeModelOutput({
      medications: [
        { ...flagyl, category: 'Eye/Ear', timing: 'Morning and Evening' },
        { ...flagyl, name: 'Implex', category: 'weird', timing: 'whenever' },
      ],
    });
    expect(near).toMatchObject({ category: 'eyeEar', timing: 'morning_evening' });
    expect(unknown).toMatchObject({ category: 'general', timing: 'morning_evening' });
  });

  it('drops entries without a name and non-object entries', () => {
    expect(
      normalizeModelOutput({ medications: [null, 'Flagyl', { ...flagyl, name: '  ' }, flagyl] }),
    ).toHaveLength(1);
  });

  it('removes exact duplicates but keeps different schedules', () => {
    const drafts = normalizeModelOutput({
      medications: [flagyl, { ...flagyl }, { ...flagyl, timing: 'morning' }],
    });
    expect(drafts).toHaveLength(2);
  });

  it('caps the number of results', () => {
    const many = Array.from({ length: 40 }, (_, index) => ({ ...flagyl, name: `Drug${index}` }));
    expect(normalizeModelOutput({ medications: many })).toHaveLength(20);
  });

  it('returns an empty list for unusable output', () => {
    expect(normalizeModelOutput(null)).toEqual([]);
    expect(normalizeModelOutput({ foo: 1 })).toEqual([]);
    expect(normalizeModelOutput('text')).toEqual([]);
  });

  it('drops hallucinated names when the source text is known', () => {
    const drafts = normalizeModelOutput(
      { medications: [flagyl, { ...flagyl, name: 'Amoxicillin' }] },
      'Flagyl sabah akşam 0.7 ml 7 gün',
    );
    expect(drafts.map((draft) => draft.name)).toEqual(['Flagyl']);
  });

  it('does not ground names for image-only requests', () => {
    expect(normalizeModelOutput({ medications: [flagyl] }, '')).toHaveLength(1);
  });
});

describe('isGroundedIn', () => {
  it('ignores case and accents', () => {
    expect(isGroundedIn('Ağız Jeli', 'agiz jeli sabah')).toBe(true);
    expect(isGroundedIn('OFTALMOLOSA', 'gotas oftalmolosa 2 veces')).toBe(true);
  });

  it('matches when at least one meaningful word of the name appears', () => {
    expect(isGroundedIn('Flagyl 125/5 ml susp.', 'Flagyl morning')).toBe(true);
    expect(isGroundedIn('Amoxicillin', 'Flagyl morning')).toBe(false);
  });
});

describe('readDrafts', () => {
  const draft = {
    name: 'Flagyl',
    dose: '0.7 ml',
    category: 'general',
    timing: 'morning',
    duration: 7,
  };

  it('accepts valid drafts', () => {
    expect(
      readDrafts({ medications: [draft, { ...draft, duration: 'until_finished' }] }),
    ).toHaveLength(2);
  });

  it('rejects wrong shapes', () => {
    expect(readDrafts(null)).toBeNull();
    expect(readDrafts({ medications: 'x' })).toBeNull();
    expect(readDrafts({ medications: [{ ...draft, category: 'nope' }] })).toBeNull();
    expect(readDrafts({ medications: [{ ...draft, duration: '7' }] })).toBeNull();
  });

  it('sanitizes values and skips blank names', () => {
    const drafts = readDrafts({
      medications: [
        { ...draft, name: '  ' },
        { ...draft, duration: 500 },
      ],
    });
    expect(drafts).toEqual([{ ...draft, duration: 60 }]);
  });
});

describe('parseModelJson', () => {
  it('parses plain, fenced and prefixed JSON', () => {
    expect(parseModelJson('{"a":1}')).toEqual({ a: 1 });
    expect(parseModelJson('```json\n{"a":1}\n```')).toEqual({ a: 1 });
    expect(parseModelJson('Here you go: {"a":1} Hope it helps')).toEqual({ a: 1 });
  });

  it('throws on garbage', () => {
    expect(() => parseModelJson('no json here')).toThrow(SyntaxError);
    expect(() => parseModelJson('{broken')).toThrow(SyntaxError);
  });
});

describe('IMAGE_DATA_URL_PATTERN', () => {
  it('accepts raster images only', () => {
    expect(IMAGE_DATA_URL_PATTERN.test('data:image/jpeg;base64,AAAA')).toBe(true);
    expect(IMAGE_DATA_URL_PATTERN.test('data:image/svg+xml;base64,AAAA')).toBe(false);
    expect(IMAGE_DATA_URL_PATTERN.test('https://example.com/a.png')).toBe(false);
    expect(IMAGE_DATA_URL_PATTERN.test('data:image/png;base64,AA AA')).toBe(false);
  });
});
