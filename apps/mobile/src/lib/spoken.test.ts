import { createInstance } from 'i18next';
import { describe, expect, it } from 'vitest';

import en from '@/locales/en.json';
import fr from '@/locales/fr.json';

import {
  spokenAmountFcfa,
  spokenCountdown,
  spokenKilograms,
  spokenRank,
  spokenWeeksInARow,
  type SpokenTranslate,
} from './spoken';

// Story 32.8 AC 3 (UX-DR159): spoken forms through the real catalogs, English and French, one and other plural forms. The i18next options are the app's.

function translator(lng: 'en' | 'fr'): SpokenTranslate {
  const i18n = createInstance();
  void i18n.init({
    lng,
    fallbackLng: 'en',
    resources: { en: { translation: en }, fr: { translation: fr } },
    interpolation: { escapeValue: false },
    initAsync: false,
  });
  return (key, options) => i18n.t(key, options as never) as unknown as string;
}

const tEn = translator('en');
const tFr = translator('fr');
const NNBSP = ' ';

describe('spoken forms, English', () => {
  it('weeks in a row, one and other', () => {
    expect(spokenWeeksInARow(tEn, 12)).toBe('12 weeks in a row');
    expect(spokenWeeksInARow(tEn, 1)).toBe('1 week in a row');
  });

  it('a countdown reads minutes and seconds, with the right plural on each', () => {
    expect(spokenCountdown(tEn, 299)).toBe('4 minutes 59 seconds');
    expect(spokenCountdown(tEn, 61)).toBe('1 minute 1 second');
    expect(spokenCountdown(tEn, 120)).toBe('2 minutes');
    expect(spokenCountdown(tEn, 59)).toBe('59 seconds');
    expect(spokenCountdown(tEn, 1)).toBe('1 second');
    expect(spokenCountdown(tEn, 0)).toBe('0 seconds');
  });

  it('a countdown never goes negative or fractional', () => {
    expect(spokenCountdown(tEn, -5)).toBe('0 seconds');
    expect(spokenCountdown(tEn, 59.9)).toBe('59 seconds');
    expect(spokenCountdown(tEn, Number.NaN)).toBe('0 seconds');
  });

  it('kilograms, one and other, one decimal at most', () => {
    expect(spokenKilograms(tEn, 72.4, 'en')).toBe('72.4 kilograms');
    expect(spokenKilograms(tEn, 1, 'en')).toBe('1 kilogram');
    expect(spokenKilograms(tEn, 70, 'en')).toBe('70 kilograms');
    expect(spokenKilograms(tEn, 72.44, 'en')).toBe('72.4 kilograms');
  });

  it('rank', () => {
    expect(spokenRank(tEn, 4, 12)).toBe('Rank 4 of 12');
  });

  it('francs CFA, grouped, no currency symbol', () => {
    expect(spokenAmountFcfa(tEn, 25000, 'en')).toBe('25,000 francs CFA');
    expect(spokenAmountFcfa(tEn, 120000, 'en')).toBe('120,000 francs CFA');
    expect(spokenAmountFcfa(tEn, 1, 'en')).toBe('1 franc CFA');
    expect(spokenAmountFcfa(tEn, 500, 'en')).toBe('500 francs CFA');
  });
});

describe('spoken forms, French', () => {
  it('weeks in a row', () => {
    expect(spokenWeeksInARow(tFr, 12)).toBe("12 semaines d'affilée");
    expect(spokenWeeksInARow(tFr, 1)).toBe("1 semaine d'affilée");
  });

  it('a countdown', () => {
    expect(spokenCountdown(tFr, 299)).toBe('4 minutes 59 secondes');
    expect(spokenCountdown(tFr, 61)).toBe('1 minute 1 seconde');
    expect(spokenCountdown(tFr, 120)).toBe('2 minutes');
    expect(spokenCountdown(tFr, 59)).toBe('59 secondes');
  });

  it('kilograms use the French decimal comma', () => {
    expect(spokenKilograms(tFr, 72.4, 'fr')).toBe('72,4 kilogrammes');
    expect(spokenKilograms(tFr, 1, 'fr')).toBe('1 kilogramme');
  });

  it('rank', () => {
    expect(spokenRank(tFr, 4, 12)).toBe('Rang 4 sur 12');
  });

  it('francs CFA group with a narrow no-break space', () => {
    expect(spokenAmountFcfa(tFr, 25000, 'fr')).toBe(`25${NNBSP}000 francs CFA`);
    expect(spokenAmountFcfa(tFr, 1, 'fr')).toBe('1 franc CFA');
    expect(spokenAmountFcfa(tFr, 120000, 'fr')).toBe(`120${NNBSP}000 francs CFA`);
  });
});

describe('the catalogs', () => {
  const keys = (obj: Record<string, unknown>) => Object.keys(obj).sort();

  it('en and fr carry the same spoken keys, each with one and other for the plural ones', () => {
    expect(keys(en.spoken)).toEqual(keys(fr.spoken));
    for (const base of ['weeksInARow', 'minutes', 'seconds', 'kilograms', 'amountFcfa']) {
      for (const catalog of [en.spoken, fr.spoken] as Record<string, string>[]) {
        expect(catalog[`${base}_one`], base).toBeTruthy();
        expect(catalog[`${base}_other`], base).toBeTruthy();
      }
    }
  });

  it('no spoken string has an exclamation mark', () => {
    for (const value of [...Object.values(en.spoken), ...Object.values(fr.spoken)]) expect(value).not.toContain('!');
  });
});
