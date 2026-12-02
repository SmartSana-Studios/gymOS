/**
 * Story 37.1 (UX-DR33, UX-DR107; DESIGN "Language rows", EXPERIENCE MA-01): the rows of the language screen as data. Each name is written in its own language, so the
 * list is fixed strings and is never translated: a member who cannot read the current language still finds theirs. The order is fixed, English then Francais; Arabic is
 * deferred, so there is no third row. The codes are the two `MobileLocale` values (`lib/i18n.ts`); they are written out here so this module imports nothing and the test
 * needs no mock, and a source test pins that the screen types its handler with `MobileLocale`.
 */

export type LanguageRowCode = 'en' | 'fr';

export interface LanguageRow {
  readonly code: LanguageRowCode;
  /** The language's own name, never translated. */
  readonly name: string;
}

export const LANGUAGE_ROWS: readonly LanguageRow[] = Object.freeze([
  Object.freeze({ code: 'en', name: 'English' }),
  Object.freeze({ code: 'fr', name: 'Français' }),
]);

export interface LanguageLabelWord {
  readonly text: string;
  /** The language the word is spoken in (`accessibilityLanguage`). */
  readonly code: LanguageRowCode;
}

/** The small label line above the rows, "Language / Langue": each word in its own language, so each is tagged with it. */
export const LANGUAGE_LABEL_WORDS: readonly LanguageLabelWord[] = Object.freeze([
  Object.freeze({ text: 'Language', code: 'en' }),
  Object.freeze({ text: 'Langue', code: 'fr' }),
]);

/** The label line as one string, for the group's accessible name. */
export const LANGUAGE_LABEL = LANGUAGE_LABEL_WORDS.map((word) => word.text).join(' / ');

/** The 1-based position of a row in its group, for the spoken "1 of 2". */
export function languageRowPosition(code: LanguageRowCode): number {
  return LANGUAGE_ROWS.findIndex((row) => row.code === code) + 1;
}
