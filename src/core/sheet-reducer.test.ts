import { describe, expect, it } from 'vitest';

import { createInitialSheet, sheetReducer } from './sheet-reducer';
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
      { type: 'rollover' },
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
      { type: 'rollover' },
    );
    expect(state.extraBlankRows).toBe(3);
  });

  it('can roll over into an empty sheet', () => {
    const state = sheetReducer(seeded([{ ...draft, id: 'done', duration: 5 }]), {
      type: 'rollover',
    });
    expect(state.medications).toEqual([]);
  });

  it('clears medications and check marks only', () => {
    const state = sheetReducer(
      { ...seeded([{ ...draft, id: 'x' }]), checkedBoxes: { x_0_1: true } },
      { type: 'clearMedications' },
    );
    expect(state.medications).toEqual([]);
    expect(state.checkedBoxes).toEqual({});
    expect(state.petName).toBe('Pamuk');
  });
});
