/**
 * Story 32.8 (UX-DR159): the spoken label of a numeral. A screen reader reads a
 * formatted figure badly ("120,000" as digits, "4:59" as a time of day), so a
 * numeral carries one static label built here. Every phrase is a catalog key
 * (`spoken.*` in en.json and fr.json, plural-aware through i18next `_one` and
 * `_other`), never assembled from prefix and suffix keys.
 */

import { formatAmountDigits, formatNumberWithLocale } from '@/lib/localeFormat';

/** The shape of `i18n.t` this module needs: a key and its interpolation values. */
export type SpokenTranslate = (key: string, options?: Record<string, unknown>) => string;

/** English and French are the languages; anything else formats as English. */
function localeFor(language: string): string {
  return language === 'fr' ? 'fr-FR' : 'en-US';
}

/** "12 weeks in a row" / "1 week in a row". */
export function spokenWeeksInARow(t: SpokenTranslate, weeks: number): string {
  return t('spoken.weeksInARow', { count: weeks });
}

/** "4 minutes 59 seconds". A zero part is left out ("59 seconds", "4 minutes"); nothing left is "0 seconds". Whole seconds, never negative. */
export function spokenCountdown(t: SpokenTranslate, totalSeconds: number): string {
  const total = Math.max(0, Math.floor(Number.isFinite(totalSeconds) ? totalSeconds : 0));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  const minutesText = t('spoken.minutes', { count: minutes });
  const secondsText = t('spoken.seconds', { count: seconds });
  if (minutes === 0) return secondsText;
  if (seconds === 0) return minutesText;
  return t('spoken.countdown', { minutes: minutesText, seconds: secondsText });
}

/** "72.4 kilograms" (one decimal at most, the language's decimal separator). */
export function spokenKilograms(t: SpokenTranslate, kilograms: number, language: string): string {
  const value = formatNumberWithLocale(kilograms, localeFor(language), { maximumFractionDigits: 1 });
  return t('spoken.kilograms', { count: kilograms, value });
}

/** "Rank 4 of 12". */
export function spokenRank(t: SpokenTranslate, rank: number, total: number): string {
  return t('spoken.rank', { rank, total });
}

/** "25,000 francs CFA" / "25 000 francs CFA". */
export function spokenAmountFcfa(t: SpokenTranslate, amount: number, language: string): string {
  return t('spoken.amountFcfa', { count: Math.round(amount), amount: formatAmountDigits(amount, language) });
}
