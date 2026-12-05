import { describe, expect, it } from 'vitest';

import { getTodayISO } from './dates';
import { createInitialSheet, isPristineSheet, sheetReducer } from './sheet-reducer';
import type { Medication, MedicationDraft } from './types';

const draft: MedicationDraft = {
  category: 'general',
  name: 'Flagyl',
  dose: '0.7 ml',
  timing: 'morning_evening',
  duration: 7,
};

function seeded(medications: Medication[] = []) {
  return { ...createInitialSheet('Pamuk', medications), startDate: '2026-01-01' };
}

describe('sheetReducer', () => {
  it('adds, updates and removes a medication', () => {
    const added = sheetReducer(seeded(), { type: 'addMedication', draft });
    const [first] = added.medications;
    expect(first).toMatchObject(draft);
    expect(first?.id).toBeTruthy();

    const updated = sheetReducer(added, {
      type: 'updateMedication',
      id: first?.id ?? '',
      draft: { ...draft, name: 'Implex' },
    });
    expect(updated.medications[0]).toMatchObject({ id: first?.id, name: 'Implex' });

    const removed = sheetReducer(updated, { type: 'removeMedication', id: first?.id ?? '' });
    expect(removed.medications).toEqual([]);
  });

  it('assigns fresh ids when adding several drafts', () => {
    const state = sheetReducer(seeded(), { type: 'addMedications', drafts: [draft, draft] });
    expect(new Set(state.medications.map((item) => item.id)).size).toBe(2);
  });

  it('toggles check marks on and off', () => {
    const state = seeded([{ ...draft, id: 'a' }]);
    const on = sheetReducer(state, { type: 'toggleCheck', key: 'a_0_1' });
    expect(on.checkedBoxes).toEqual({ a_0_1: true });
    const off = sheetReducer(on, { type: 'toggleCheck', key: 'a_0_1' });
    expect(off.checkedBoxes).toEqual({});
  });

  it('ignores check marks for unknown medications, slots and inactive days', () => {
    const state = seeded([{ ...draft, id: 'a', duration: 3 }]);
    for (const key of ['ghost_0_1', 'a_2_1', 'a_0_4', 'a_0_0', 'garbage']) {
      expect(sheetReducer(state, { type: 'toggleCheck', key })).toBe(state);
    }
  });

  it('prunes check marks that no longer fit after an edit or removal', () => {
    const state = {
      ...seeded([{ ...draft, id: 'a', duration: 7 }]),
      checkedBoxes: { a_0_2: true, a_1_2: true, a_0_6: true } as Record<string, true>,
    };
    const edited = sheetReducer(state, {
      type: 'updateMedication',
      id: 'a',
      draft: { ...draft, timing: 'morning', duration: 4 },
    });
    expect(edited.checkedBoxes).toEqual({ a_0_2: true });
    const removed = sheetReducer(edited, { type: 'removeMedication', id: 'a' });
    expect(removed.checkedBoxes).toEqual({});
  });

  it('adds the draft as a new medication when the edited one no longer exists', () => {
    const state = sheetReducer(seeded(), { type: 'updateMedication', id: 'gone', draft });
    expect(state.medications).toHaveLength(1);
    expect(state.medications[0]?.id).not.toBe('gone');
  });

  it('rejects blank names and trims or clamps drafts', () => {
    const blank = seeded();
    expect(sheetReducer(blank, { type: 'addMedication', draft: { ...draft, name: '   ' } })).toBe(
      blank,
    );
    const state = sheetReducer(blank, {
      type: 'addMedication',
      draft: { ...draft, name: `  ${'x'.repeat(100)}  `, duration: 999 },
    });
    expect(state.medications[0]?.name).toHaveLength(60);
    expect(state.medications[0]?.duration).toBe(60);
  });

  it('only accepts supported sheet lengths and valid start dates', () => {
    const state = seeded();
    expect(sheetReducer(state, { type: 'setTotalDays', totalDays: 5 })).toBe(state);
    expect(sheetReducer(state, { type: 'setTotalDays', totalDays: 14 }).totalDays).toBe(14);
    expect(
      sheetReducer(state, { type: 'setStartDate', startDate: '2026-02-30' }).startDate,
    ).not.toBe('2026-02-30');
  });

  it('replaces the whole sheet', () => {
    const next = { ...seeded(), petName: 'Other' };
    expect(sheetReducer(seeded(), { type: 'replace', sheet: next })).toBe(next);
  });

  it('clamps extra blank rows', () => {
    expect(sheetReducer(seeded(), { type: 'setExtraBlankRows', value: 9 }).extraBlankRows).toBe(3);
    expect(sheetReducer(seeded(), { type: 'setExtraBlankRows', value: -1 }).extraBlankRows).toBe(0);
  });

  it('rolls over to the next period', () => {
    const state = sheetReducer(
      {
        ...seeded([
          { ...draft, id: 'short', duration: 7 },
          { ...draft, id: 'open', duration: 'until_finished' },
        ]),
        checkedBoxes: { short_0_1: true },
      },
      { type: 'nextPeriod' },
    );
    expect(state.startDate).toBe('2026-01-11');
    expect(state.medications.map((item) => item.id)).toEqual(['open']);
    expect(state.checkedBoxes).toEqual({});
    expect(state.extraBlankRows).toBe(2);
    expect(state.showNotesBox).toBe(true);
  });

  it('keeps a larger blank row count when rolling over', () => {
    const state = sheetReducer(
      { ...seeded([{ ...draft, id: 'open', duration: 'until_finished' }]), extraBlankRows: 3 },
      { type: 'nextPeriod' },
    );
    expect(state.extraBlankRows).toBe(3);
  });

  it('can roll over into an empty sheet', () => {
    const state = sheetReducer(seeded([{ ...draft, id: 'done', duration: 5 }]), {
      type: 'nextPeriod',
    });
    expect(state.medications).toEqual([]);
  });

  it('keeps the previous period reachable after rolling over', () => {
    const start = {
      ...seeded([
        { ...draft, id: 'short', duration: 7 },
        { ...draft, id: 'open', duration: 'until_finished' },
      ]),
      checkedBoxes: { short_0_1: true } as Record<string, true>,
    };
    const next = sheetReducer(start, { type: 'nextPeriod' });
    expect(next.pastPeriods).toHaveLength(1);
    const back = sheetReducer(next, { type: 'previousPeriod' });
    expect(back).toMatchObject({
      startDate: '2026-01-01',
      checkedBoxes: { short_0_1: true },
      pastPeriods: [],
    });
    expect(back.medications.map((item) => item.id)).toEqual(['short', 'open']);
    expect(back.futurePeriods).toHaveLength(1);
  });

  it('moves forward through existing periods instead of rolling over again', () => {
    const rolled = sheetReducer(seeded([{ ...draft, id: 'open', duration: 'until_finished' }]), {
      type: 'nextPeriod',
    });
    const checked = sheetReducer(rolled, { type: 'toggleCheck', key: 'open_0_1' });
    const back = sheetReducer(checked, { type: 'previousPeriod' });
    const forward = sheetReducer(back, { type: 'nextPeriod' });
    expect(forward.startDate).toBe('2026-01-11');
    expect(forward.checkedBoxes).toEqual({ open_0_1: true });
    expect(forward.pastPeriods).toHaveLength(1);
    expect(forward.futurePeriods).toEqual([]);
  });

  it('does nothing when there is no previous period', () => {
    const state = seeded();
    expect(sheetReducer(state, { type: 'previousPeriod' })).toBe(state);
  });

  it('keeps later periods when only check marks change', () => {
    const rolled = sheetReducer(seeded([{ ...draft, id: 'open', duration: 'until_finished' }]), {
      type: 'nextPeriod',
    });
    const back = sheetReducer(rolled, { type: 'previousPeriod' });
    const checked = sheetReducer(back, { type: 'toggleCheck', key: 'open_0_1' });
    expect(checked.futurePeriods).toHaveLength(1);
  });

  it('discards later periods when the schedule or medications change', () => {
    const rolled = sheetReducer(seeded([{ ...draft, id: 'open', duration: 'until_finished' }]), {
      type: 'nextPeriod',
    });
    const back = sheetReducer(rolled, { type: 'previousPeriod' });
    const changes = [
      { type: 'setStartDate', startDate: '2026-03-01' },
      { type: 'setTotalDays', totalDays: 14 },
      { type: 'addMedication', draft },
      { type: 'removeMedication', id: 'open' },
      { type: 'updateMedication', id: 'open', draft: { ...draft, name: 'Other' } },
    ] as const;
    for (const action of changes) {
      expect(sheetReducer(back, action).futurePeriods).toEqual([]);
    }
    expect(sheetReducer(back, { type: 'setStartDate', startDate: '2026-01-01' })).toBe(back);
    expect(sheetReducer(back, { type: 'setTotalDays', totalDays: 10 })).toBe(back);
  });

  it('caps stored history and refuses to roll past the supported date range', () => {
    let state = seeded([{ ...draft, id: 'open', duration: 'until_finished' }]);
    for (let i = 0; i < 30; i += 1) state = sheetReducer(state, { type: 'nextPeriod' });
    expect(state.pastPeriods).toHaveLength(24);

    const edge = { ...seeded([{ ...draft, id: 'open', duration: 'until_finished' }]) };
    edge.startDate = '9999-12-28';
    expect(sheetReducer(edge, { type: 'nextPeriod' })).toBe(edge);
  });

  it('reset returns a pristine sheet, including history and start date', () => {
    const rolled = sheetReducer(
      { ...seeded([{ ...draft, id: 'open', duration: 'until_finished' }]), petName: 'Pamuk' },
      { type: 'nextPeriod' },
    );
    const state = sheetReducer(rolled, { type: 'reset' });
    expect(state.startDate).toBe(getTodayISO());
    expect(state.pastPeriods).toEqual([]);
    expect(state.medications).toEqual([]);
    expect(state.petName).toBe('');
    expect(isPristineSheet(state)).toBe(true);
    expect(isPristineSheet(rolled)).toBe(false);
  });

  it('loading the sample starts a fresh history', () => {
    const rolled = sheetReducer(seeded([{ ...draft, id: 'open', duration: 'until_finished' }]), {
      type: 'nextPeriod',
    });
    const state = sheetReducer(rolled, {
      type: 'loadSample',
      petName: 'Pamuk',
      medications: [{ ...draft, id: 's' }],
    });
    expect(state.pastPeriods).toEqual([]);
    expect(state.futurePeriods).toEqual([]);
  });
});
