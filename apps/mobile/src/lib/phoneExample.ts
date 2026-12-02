import { getExampleNumber, type CountryCode } from 'libphonenumber-js';
import examples from 'libphonenumber-js/examples.mobile.json';

/**
 * Story 37.1 (UX-DR51, EXPERIENCE MA-02): the helper example under the phone field, derived from the selected country's own mobile example number (the table
 * `libphonenumber-js` ships), never a hand-written one `[ASSUMPTION]`. The example keeps the calling code and the first national digit and the grouping, and masks the rest
 * with X, so Cameroon reads "+237 6 XX XX XX XX" and Nigeria "+234 8XX XXX XXXX": it shows the shape of a number, never someone's number. A country the table has no mobile
 * example for returns `null`, and the screen shows its generic helper line instead.
 */

const cache = new Map<string, string | null>();

function mask(international: string, callingCode: string): string {
  const prefix = `+${callingCode}`;
  const national = international.startsWith(prefix) ? international.slice(prefix.length).trim() : international;
  let kept = false;
  const masked = national.replace(/\d/g, (digit) => {
    if (!kept) {
      kept = true;
      return digit;
    }
    return 'X';
  });
  return `${prefix} ${masked}`;
}

export function phoneExample(country: string): string | null {
  const cached = cache.get(country);
  if (cached !== undefined) return cached;
  let result: string | null = null;
  try {
    const number = getExampleNumber(country as CountryCode, examples);
    if (number) result = mask(number.formatInternational(), number.countryCallingCode);
  } catch {
    result = null;
  }
  cache.set(country, result);
  return result;
}
