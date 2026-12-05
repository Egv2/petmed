import { describe, expect, it } from 'vitest';

import {
  buildCheckKey,
  clampDuration,
  getActiveDays,
  groupByCategory,
  isCheckableKey,
  isSameTreatment,
  parseCheckKey,
  pruneCheckedBoxes,
  rolloverMedications,
  sanitizeDraft,
} from './medications';
import type { Medication } from './types';

function med(overrides: Partial<Medication> & { id: string }): Medication {
  return {
    category: 'general',
    name: 'Med',
    dose: '1 ml',
    timing: 'morning',
    duration: 7,
    ...overrides,
  };
}

describe('groupByCategory', () => {
  it('keeps first-seen category order and counts table rows', () => {
    const groups = groupByCategory([
      med({ id: 'a', category: 'oral', timing: 'morning_evening' }),
      med({ id: 'b', category: 'general', timing: 'morning' }),
      med({ id: 'c', category: 'oral', timing: 'twice_daily' }),
    ]);
    expect(groups.map((group) => group.category)).toEqual(['oral', 'general']);
    expect(groups.map((group) => group.totalRows)).toEqual([4, 1]);
    expect(groups[0]?.items.map((item) => item.id)).toEqual(['a', 'c']);
  });

  it('returns no groups for an empty list', () => {
    expect(groupByCategory([])).toEqual([]);
  });
});

describe('rolloverMedications', () => {
  it('drops finished medications, decrements the rest and keeps open-ended ones', () => {
    const { surviving, removedCount } = rolloverMedications(
      [
        med({ id: 'done', duration: 7 }),
        med({ id: 'exact', duration: 10 }),
        med({ id: 'long', duration: 14 }),
        med({ id: 'open', duration: 'until_finished' }),
      ],
      10,
    );
    expect(removedCount).toBe(2);
    expect(surviving.map((item) => [item.id, item.duration])).toEqual([
      ['long', 4],
      ['open', 'until_finished'],
    ]);
  });
});

describe('getActiveDays', () => {
  it('uses the table length for open-ended medications', () => {
    expect(getActiveDays(med({ id: 'a', duration: 'until_finished' }), 14)).toBe(14);
    expect(getActiveDays(med({ id: 'b', duration: 4 }), 14)).toBe(4);
  });
});

describe('buildCheckKey', () => {
  it('is stable and unique per cell', () => {
    expect(buildCheckKey('id', 1, 3)).toBe('id_1_3');
  });
});

describe('parseCheckKey', () => {
  it('round-trips ids that contain underscores', () => {
    const key = buildCheckKey('med_abc_1', 1, 12);
    expect(parseCheckKey(key)).toEqual({ medicationId: 'med_abc_1', slotIndex: 1, dayIndex: 12 });
  });

  it('rejects malformed keys', () => {
    expect(parseCheckKey('nope')).toBeNull();
    expect(parseCheckKey('a_x_1')).toBeNull();
  });
});

describe('isCheckableKey and pruneCheckedBoxes', () => {
  const medications = [
    med({ id: 'a', timing: 'morning_evening', duration: 3 }),
    med({ id: 'b', timing: 'morning', duration: 'until_finished' }),
  ];

  it('limits marks to existing slots and active days', () => {
    expect(isCheckableKey('a_1_3', medications, 10)).toBe(true);
    expect(isCheckableKey('a_1_4', medications, 10)).toBe(false);
    expect(isCheckableKey('a_2_1', medications, 10)).toBe(false);
    expect(isCheckableKey('b_0_10', medications, 10)).toBe(true);
    expect(isCheckableKey('b_0_11', medications, 10)).toBe(false);
    expect(isCheckableKey('zzz_0_1', medications, 10)).toBe(false);
  });

  it('keeps only valid marks', () => {
    expect(
      pruneCheckedBoxes({ a_0_1: true, a_0_9: true, ghost_0_1: true }, medications, 10),
    ).toEqual({ a_0_1: true });
  });
});

describe('sanitizeDraft', () => {
  it('trims, limits lengths and clamps durations', () => {
    const draft = sanitizeDraft({
      category: 'oral',
      name: '  Flagyl  ',
      dose: ` ${'9'.repeat(80)} `,
      timing: 'evening',
      duration: 0,
    });
    expect(draft).toMatchObject({ name: 'Flagyl', timing: 'evening', duration: 1 });
    expect(draft?.dose).toHaveLength(60);
  });

  it('returns null without a name', () => {
    expect(
      sanitizeDraft({ category: 'oral', name: ' ', dose: '1', timing: 'evening', duration: 3 }),
    ).toBeNull();
  });
});

describe('clampDuration', () => {
  it('falls back to the default for non-finite input', () => {
    expect(clampDuration(Number.NaN)).toBe(7);
    expect(clampDuration(200)).toBe(60);
    expect(clampDuration(-4)).toBe(1);
  });
});

describe('isSameTreatment', () => {
  const draft = {
    category: 'general',
    name: 'Flagyl',
    dose: '0.7 ml',
    timing: 'morning',
    duration: 7,
  } as const;

  it('ignores case and surrounding spaces', () => {
    expect(isSameTreatment(draft, { ...draft, name: ' flagyl ', dose: '0.7 ML' })).toBe(true);
  });

  it('tells different schedules apart', () => {
    expect(isSameTreatment(draft, { ...draft, timing: 'evening' })).toBe(false);
    expect(isSameTreatment(draft, { ...draft, duration: 'until_finished' })).toBe(false);
    expect(isSameTreatment(draft, { ...draft, name: 'Implex' })).toBe(false);
  });
});
