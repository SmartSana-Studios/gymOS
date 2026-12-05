/**
 * Story 37.2 (FR-256, NFR-030; EXPERIENCE MA-02 "Country picker"): the country picker's search and flag, moved out of the sheet unchanged so a test can reach them. The
 * expressions are the ones the sheet held before: nothing about what matches changed. Pure: no react-native import.
 */

/** The fields the filter reads; the picker's own country type has more. */
export interface SearchableCountry {
  name: string;
  callingCode: string;
}

// Strips accents/diacritics and normalizes curly apostrophes to straight ones so a plain-ASCII search (no accents, straight apostrophe -- what a phone keyboard produces by
// default) still matches French country names like "Côte d'Ivoire" / "Bénin" / "Sénégal".
export function foldForSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u2018\u2019]/g, "'")
    .toLowerCase();
}

/** The countries whose folded name includes the folded query, or whose dial code includes the query as typed. An empty (or spaces-only) query is every country, the same array, in the order given. */
export function filterCountries<T extends SearchableCountry>(countries: readonly T[], query: string): readonly T[] {
  const normalized = foldForSearch(query.trim());
  if (!normalized) return countries;
  return countries.filter((country) => foldForSearch(country.name).includes(normalized) || country.callingCode.includes(normalized));
}

// Unicode regional-indicator flag from an ISO 3166-1 alpha-2 code -- same technique as Story 16.1's web PhoneInput (zero new dependency). Decorative only: Android's
// flag-glyph rendering is device/OS-version dependent (some render the raw two-letter code instead of a flag), but the calling code + name text next to it stay fully legible
// either way.
export function flagEmoji(code: string): string {
  return code
    .toUpperCase()
    .replace(/./g, (char) => String.fromCodePoint(127397 + char.charCodeAt(0)));
}
