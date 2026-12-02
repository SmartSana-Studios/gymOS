import { describe, expect, it } from 'vitest';

import { LANGUAGE_LABEL, LANGUAGE_LABEL_WORDS, LANGUAGE_ROWS, languageRowPosition } from '@/lib/languageRows';
import en from '@/locales/en.json';
import fr from '@/locales/fr.json';

// Story 37.1 (UX-DR33, UX-DR107): the language rows are fixed strings in one list, never translated.

describe('LANGUAGE_ROWS', () => {
  it('is English then Français, in that order, with the two language codes', () => {
    expect(LANGUAGE_ROWS.map((row) => row.code)).toEqual(['en', 'fr']);
  });

  it('writes each name in its own language', () => {
    expect(LANGUAGE_ROWS.map((row) => row.name)).toEqual(['English', 'Français']);
  });

  it('is frozen and has no flag emoji', () => {
    expect(Object.isFrozen(LANGUAGE_ROWS)).toBe(true);
    for (const row of LANGUAGE_ROWS) {
      expect(Object.isFrozen(row)).toBe(true);
      expect(row.name).not.toMatch(/\p{Regional_Indicator}/u);
    }
  });

  it('is not in the catalogues: a name is never translated', () => {
    for (const catalogue of [en, fr]) {
      const keys = Object.keys((catalogue as { onboarding: { language: Record<string, string> } }).onboarding.language);
      expect(keys).not.toContain('english');
      expect(keys).not.toContain('french');
    }
  });
});

describe('the label line', () => {
  it('is "Language / Langue", each word tagged with its own language', () => {
    expect(LANGUAGE_LABEL).toBe('Language / Langue');
    expect(LANGUAGE_LABEL_WORDS.map((word) => [word.text, word.code])).toEqual([
      ['Language', 'en'],
      ['Langue', 'fr'],
    ]);
  });
});

describe('languageRowPosition', () => {
  it('is 1-based in the fixed order', () => {
    expect(languageRowPosition('en')).toBe(1);
    expect(languageRowPosition('fr')).toBe(2);
  });
});
