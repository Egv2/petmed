import { describe, expect, it } from 'vitest';

import en from '@/i18n/locales/en.json';
import es from '@/i18n/locales/es.json';
import tr from '@/i18n/locales/tr.json';

import { parseMedicationText } from './local-parser';

const defaults = { medicationName: 'Unnamed', dose: '1 dose' };

describe('parseMedicationText', () => {
  it('parses a Turkish line', () => {
    expect(parseMedicationText('Flagyl sabah akşam 0.7 ml 7 gün', defaults)).toEqual([
      {
        category: 'general',
        name: 'Flagyl',
        dose: '0.7 ml',
        timing: 'morning_evening',
        duration: 7,
      },
    ]);
  });

  it('parses an English line', () => {
    expect(parseMedicationText('Flagyl morning and evening 0.7 ml 7 days', defaults)).toEqual([
      {
        category: 'general',
        name: 'Flagyl',
        dose: '0.7 ml',
        timing: 'morning_evening',
        duration: 7,
      },
    ]);
  });

  it('parses a Spanish line with a decimal comma', () => {
    expect(parseMedicationText('Flagyl mañana y noche 0,7 ml 7 días', defaults)).toEqual([
      {
        category: 'general',
        name: 'Flagyl',
        dose: '0,7 ml',
        timing: 'morning_evening',
        duration: 7,
      },
    ]);
  });

  it.each([
    ['tr', tr.smartFill.examples],
    ['en', en.smartFill.examples],
    ['es', es.smartFill.examples],
  ])('parses the %s quick examples', (_language, examples) => {
    const [implex, travazol] = [examples.second, examples.third].map(
      (text) => parseMedicationText(text, defaults)[0],
    );
    expect(implex).toMatchObject({
      name: 'Implex',
      dose: expect.stringMatching(/^1 ml$/),
      timing: 'morning',
      duration: 'until_finished',
    });
    expect(travazol).toMatchObject({
      category: 'skin',
      timing: 'twice_daily',
      duration: 7,
      dose: expect.stringMatching(/^(ince tabaka|thin layer|capa fina)$/),
    });
    expect(travazol?.name).toMatch(/^Travazol (pomad|ointment|pomada)$/);
  });

  it('removes standalone timing words from the name', () => {
    const [result] = parseMedicationText('Implex sabah 1 ml bitene kadar', defaults);
    expect(result?.name).toBe('Implex');
  });

  it('splits several lines and falls back to defaults', () => {
    const result = parseMedicationText('Vitamin C\n\n;Crema', defaults);
    expect(result).toHaveLength(2);
    expect(result[0]).toMatchObject({
      category: 'supplement',
      dose: '1 dose',
      timing: 'morning_evening',
      duration: 7,
    });
    expect(result[1]?.category).toBe('skin');
  });

  it('uses the default name when only metadata is present', () => {
    const [result] = parseMedicationText('sabah 2 ml 5 gün', defaults);
    expect(result?.name).toBe('Unnamed');
    expect(result?.duration).toBe(5);
  });

  it('classifies eye and ear drops only when drops are mentioned', () => {
    expect(parseMedicationText('göz damlası sabah', defaults)[0]?.category).toBe('eyeEar');
    expect(parseMedicationText('ear drops morning', defaults)[0]?.category).toBe('eyeEar');
    expect(parseMedicationText('gotas oído noche', defaults)[0]?.category).toBe('eyeEar');
    expect(parseMedicationText('kulak temizleme', defaults)[0]?.category).toBe('general');
  });

  it('limits how many lines are parsed', () => {
    const text = Array.from({ length: 50 }, (_, index) => `Med${index} 1 ml`).join('\n');
    expect(parseMedicationText(text, defaults)).toHaveLength(20);
  });

  it('caps the parsed duration', () => {
    expect(parseMedicationText('Test 90 days', defaults)[0]?.duration).toBe(30);
  });
});
