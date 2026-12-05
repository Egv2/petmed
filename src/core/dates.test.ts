import { describe, expect, it } from 'vitest';

import { addDaysISO, formatDate, generateDays, getTodayISO, isValidISODate } from './dates';

describe('dates', () => {
  it('formats the local calendar day as ISO', () => {
    expect(getTodayISO(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });

  it('adds days across month and year boundaries', () => {
    expect(addDaysISO('2026-12-28', 10)).toBe('2027-01-07');
    expect(addDaysISO('2028-02-27', 2)).toBe('2028-02-29');
  });

  it('validates ISO dates strictly', () => {
    expect(isValidISODate('2026-02-30')).toBe(false);
    expect(isValidISODate('26-02-10')).toBe(false);
    expect(isValidISODate(undefined)).toBe(false);
    expect(isValidISODate('2026-02-10')).toBe(true);
  });

  it('generates consecutive day cells', () => {
    expect(generateDays('2026-01-30', 4)).toEqual([
      { dayNum: 30, index: 1 },
      { dayNum: 31, index: 2 },
      { dayNum: 1, index: 3 },
      { dayNum: 2, index: 4 },
    ]);
  });

  it('formats dates per locale and tolerates invalid input', () => {
    expect(formatDate('2026-03-05', 'en')).toBe('March 5, 2026');
    expect(formatDate('2026-03-05', 'tr')).toBe('5 Mart 2026');
    expect(formatDate('2026-03-05', 'es')).toBe('5 de marzo de 2026');
    expect(formatDate('', 'en')).toBe('-');
  });
});
