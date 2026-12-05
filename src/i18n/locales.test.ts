import { describe, expect, it } from 'vitest';

import { toSupportedLanguage } from './config';
import en from './locales/en.json';
import es from './locales/es.json';
import tr from './locales/tr.json';

function flatten(value: unknown, prefix = ''): string[] {
  if (typeof value !== 'object' || value === null) return [prefix];
  return Object.entries(value).flatMap(([key, child]) =>
    flatten(child, prefix ? `${prefix}.${key}` : key),
  );
}

describe('locales', () => {
  const reference = flatten(en).sort();

  it.each([
    ['tr', tr],
    ['es', es],
  ])('%s has exactly the same keys as en', (_name, locale) => {
    expect(flatten(locale).sort()).toEqual(reference);
  });

  it.each([
    ['tr', tr],
    ['en', en],
    ['es', es],
  ])('%s has no empty strings', (_name, locale) => {
    const empty = flatten(locale).filter((key) => {
      const value = key
        .split('.')
        .reduce<unknown>((node, part) => (node as Record<string, unknown>)[part], locale);
      return typeof value !== 'string' || value.trim() === '';
    });
    expect(empty).toEqual([]);
  });
});

describe('toSupportedLanguage', () => {
  it('maps regional codes to supported languages and falls back to English', () => {
    expect(toSupportedLanguage('tr-TR')).toBe('tr');
    expect(toSupportedLanguage('es-MX')).toBe('es');
    expect(toSupportedLanguage('EN-gb')).toBe('en');
    expect(toSupportedLanguage('de-DE')).toBe('en');
    expect(toSupportedLanguage(undefined)).toBe('en');
  });
});
