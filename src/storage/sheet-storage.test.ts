import { describe, expect, it } from 'vitest';

import { createInitialSheet, sheetReducer } from '@/core/sheet-reducer';

import {
  clearSavedSheet,
  LEGACY_STORAGE_KEY,
  loadSheet,
  saveSheet,
  STORAGE_KEY,
} from './sheet-storage';

function createStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  };
}

describe('sheet storage', () => {
  it('returns null when nothing is saved', () => {
    expect(loadSheet(createStorage())).toBeNull();
    expect(loadSheet(null)).toBeNull();
  });

  it('round-trips a sheet', () => {
    const storage = createStorage();
    const sheet = createInitialSheet('Pamuk', [
      {
        id: 'a',
        category: 'oral',
        name: 'Proseptik',
        dose: '0.5 ml',
        timing: 'evening',
        duration: 'until_finished',
      },
    ]);
    saveSheet(sheet, storage);
    expect(loadSheet(storage)).toEqual(sheet);
  });

  it('migrates the legacy Turkish-keyed format', () => {
    const storage = createStorage({
      [LEGACY_STORAGE_KEY]: JSON.stringify({
        petName: 'Pamuk',
        startDate: '2026-02-01',
        totalDays: 14,
        medications: [
          {
            id: 'x',
            category: 'Mantar / Deri',
            name: 'Travazol Pomad',
            dose: 'İnce tabaka sür',
            timing: 'gunde_2',
            duration: 'bitene_kadar',
          },
          {
            id: 'y',
            category: 'Göz / Kulak',
            name: 'Damla',
            dose: '1',
            timing: 'sabah',
            duration: 4,
          },
        ],
        checkedBoxes: { x_0_1: true, x_0_2: false },
        showNotesBox: true,
        extraBlankRows: 2,
      }),
    });
    expect(loadSheet(storage)).toEqual({
      petName: 'Pamuk',
      startDate: '2026-02-01',
      totalDays: 14,
      medications: [
        {
          id: 'x',
          category: 'skin',
          name: 'Travazol Pomad',
          dose: 'İnce tabaka sür',
          timing: 'twice_daily',
          duration: 'until_finished',
        },
        { id: 'y', category: 'eyeEar', name: 'Damla', dose: '1', timing: 'morning', duration: 4 },
      ],
      checkedBoxes: { x_0_1: true },
      showNotesBox: true,
      extraBlankRows: 2,
      pastPeriods: [],
      futurePeriods: [],
    });
  });

  it('prefers the current key over the legacy one', () => {
    const storage = createStorage({
      [LEGACY_STORAGE_KEY]: JSON.stringify({ petName: 'Old' }),
      [STORAGE_KEY]: JSON.stringify({ petName: 'New' }),
    });
    expect(loadSheet(storage)?.petName).toBe('New');
  });

  it('sanitizes corrupted values instead of crashing', () => {
    const storage = createStorage({
      [STORAGE_KEY]: JSON.stringify({
        petName: 42,
        startDate: 'nope',
        totalDays: -3,
        medications: [null, 'x', { name: '   ' }, { name: 'Ok', timing: 'weird', duration: 999 }],
        checkedBoxes: [],
        extraBlankRows: 50,
      }),
    });
    const sheet = loadSheet(storage);
    expect(sheet?.petName).toBe('');
    expect(sheet?.totalDays).toBe(10);
    expect(sheet?.extraBlankRows).toBe(3);
    expect(sheet?.checkedBoxes).toEqual({});
    expect(sheet?.medications).toHaveLength(1);
    expect(sheet?.medications[0]).toMatchObject({
      name: 'Ok',
      category: 'general',
      timing: 'morning_evening',
      duration: 7,
    });
  });

  it('drops orphaned check marks, duplicate ids and unsupported sheet lengths', () => {
    const storage = createStorage({
      [STORAGE_KEY]: JSON.stringify({
        totalDays: 12,
        medications: [
          { id: 'dup', name: 'One', timing: 'morning', duration: 3 },
          { id: 'dup', name: 'Two', timing: 'morning', duration: 3 },
        ],
        checkedBoxes: { dup_0_1: true, dup_0_5: true, dup_1_1: true, ghost_0_1: true },
      }),
    });
    const sheet = loadSheet(storage);
    expect(sheet?.totalDays).toBe(10);
    expect(sheet?.medications).toHaveLength(2);
    expect(sheet?.medications[0]?.id).toBe('dup');
    expect(sheet?.medications[1]?.id).not.toBe('dup');
    expect(sheet?.checkedBoxes).toEqual({ dup_0_1: true });
  });

  it('does not rewrite identical content', () => {
    const writes: string[] = [];
    const data = new Map<string, string>();
    const storage = {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => {
        writes.push(key);
        data.set(key, value);
      },
      removeItem: (key: string) => void data.delete(key),
    };
    const sheet = createInitialSheet('Pamuk', []);
    saveSheet(sheet, storage);
    saveSheet(sheet, storage);
    expect(writes).toHaveLength(1);
  });

  it('round-trips period history and survives a reload at an earlier period', () => {
    const storage = createStorage();
    const start = createInitialSheet('Pamuk', [
      {
        id: 'a',
        category: 'oral',
        name: 'X',
        dose: '1',
        timing: 'evening',
        duration: 'until_finished',
      },
    ]);
    const second = sheetReducer(start, { type: 'nextPeriod' });
    const back = sheetReducer(second, { type: 'previousPeriod' });
    saveSheet(back, storage);
    const loaded = loadSheet(storage);
    expect(loaded).toEqual(back);
    expect(loaded?.futurePeriods).toHaveLength(1);
  });

  it('loads sheets saved before period history existed', () => {
    const storage = createStorage({
      [STORAGE_KEY]: JSON.stringify({ petName: 'Old', startDate: '2026-01-01', totalDays: 10 }),
    });
    expect(loadSheet(storage)).toMatchObject({ pastPeriods: [], futurePeriods: [] });
  });

  it('ignores malformed history entries', () => {
    const storage = createStorage({
      [STORAGE_KEY]: JSON.stringify({
        petName: 'X',
        pastPeriods: [null, 5, { startDate: '2026-01-01', totalDays: 7, medications: [] }],
        futurePeriods: 'nope',
      }),
    });
    const sheet = loadSheet(storage);
    expect(sheet?.pastPeriods).toHaveLength(1);
    expect(sheet?.pastPeriods[0]?.totalDays).toBe(7);
    expect(sheet?.futurePeriods).toEqual([]);
  });

  it('removes both storage keys when a pristine sheet is saved', () => {
    const storage = createStorage({
      [STORAGE_KEY]: JSON.stringify({ petName: 'Pamuk' }),
      [LEGACY_STORAGE_KEY]: JSON.stringify({ petName: 'Old' }),
    });
    saveSheet(sheetReducer(createInitialSheet('Pamuk', []), { type: 'reset' }), storage);
    expect(storage.getItem(STORAGE_KEY)).toBeNull();
    expect(storage.getItem(LEGACY_STORAGE_KEY)).toBeNull();
    expect(loadSheet(storage)).toBeNull();
  });

  it('keeps a non-pristine empty sheet, and tolerates storage failures when clearing', () => {
    const storage = createStorage();
    saveSheet(createInitialSheet('Pamuk', []), storage);
    expect(storage.getItem(STORAGE_KEY)).not.toBeNull();
    const failing = {
      getItem: () => null,
      setItem: () => undefined,
      removeItem: () => {
        throw new Error('blocked');
      },
    };
    expect(() => clearSavedSheet(failing)).not.toThrow();
  });

  it('returns null for malformed JSON', () => {
    expect(loadSheet(createStorage({ [STORAGE_KEY]: '{not json' }))).toBeNull();
  });
});
