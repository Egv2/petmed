import type { SheetDay } from './types';

function parseIso(isoDate: string): Date {
  const [year = 0, month = 1, day = 1] = isoDate.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function toIso(date: Date): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function getTodayISO(now: Date = new Date()): string {
  return toIso(now);
}

export function isValidISODate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  return toIso(parseIso(value)) === value;
}

export function addDaysISO(isoDate: string, daysToAdd: number): string {
  const date = parseIso(isoDate);
  date.setDate(date.getDate() + daysToAdd);
  return toIso(date);
}

export function getNextStartDate(startDate: string, totalDays: number): string | null {
  const next = addDaysISO(startDate, totalDays);
  return isValidISODate(next) ? next : null;
}

export function formatDate(isoDate: string, locale: string): string {
  if (!isValidISODate(isoDate)) return '-';
  return parseIso(isoDate).toLocaleDateString(locale, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function generateDays(startIso: string, count: number): SheetDay[] {
  const base = parseIso(startIso);
  return Array.from({ length: count }, (_, i) => {
    const date = new Date(base);
    date.setDate(base.getDate() + i);
    return { dayNum: date.getDate(), index: i + 1 };
  });
}
