import { describe, expect, it } from 'vitest';

import { filterCountries, flagEmoji, foldForSearch } from '@/lib/countrySearch';

const COUNTRIES = [
  { code: 'BJ', name: 'Bénin', callingCode: '229' },
  { code: 'CM', name: 'Cameroun', callingCode: '237' },
  { code: 'CI', name: "Côte d'Ivoire", callingCode: '225' },
  { code: 'SN', name: 'Sénégal', callingCode: '221' },
  { code: 'NG', name: 'Nigeria', callingCode: '234' },
] as const;

const codes = (list: readonly { code: string }[]) => list.map((country) => country.code);

describe('foldForSearch', () => {
  it('drops accents, straightens curly apostrophes and lowercases', () => {
    expect(foldForSearch("Côte d’Ivoire")).toBe("cote d'ivoire");
    expect(foldForSearch('SÉNÉGAL')).toBe('senegal');
    expect(foldForSearch("Côte d‘Ivoire")).toBe("cote d'ivoire");
  });
});

describe('filterCountries', () => {
  it('finds "Côte d\'Ivoire" by an accented and by a plain query', () => {
    expect(codes(filterCountries(COUNTRIES, 'côte'))).toEqual(['CI']);
    expect(codes(filterCountries(COUNTRIES, 'cote'))).toEqual(['CI']);
    expect(codes(filterCountries(COUNTRIES, "cote d'iv"))).toEqual(['CI']);
  });

  it('finds it with a curly apostrophe typed, and by the accented capitals a French keyboard gives', () => {
    expect(codes(filterCountries(COUNTRIES, 'Côte d’Ivoire'))).toEqual(['CI']);
    expect(codes(filterCountries(COUNTRIES, 'CÔTE'))).toEqual(['CI']);
  });

  it('matches the dial code, as typed', () => {
    expect(codes(filterCountries(COUNTRIES, '225'))).toEqual(['CI']);
    expect(codes(filterCountries(COUNTRIES, '23'))).toEqual(['CM', 'NG']);
  });

  it('matches part of a name anywhere in it, and keeps the order given', () => {
    expect(codes(filterCountries(COUNTRIES, 'n'))).toEqual(['BJ', 'CM', 'SN', 'NG']);
    expect(codes(filterCountries(COUNTRIES, 'gal'))).toEqual(['SN']);
  });

  it('an empty or spaces-only query is every country, the same array', () => {
    expect(filterCountries(COUNTRIES, '')).toBe(COUNTRIES);
    expect(filterCountries(COUNTRIES, '   ')).toBe(COUNTRIES);
  });

  it('trims the query', () => {
    expect(codes(filterCountries(COUNTRIES, '  nigeria '))).toEqual(['NG']);
  });

  it('no match is an empty list', () => {
    expect(filterCountries(COUNTRIES, 'zzz')).toEqual([]);
  });
});

describe('flagEmoji', () => {
  it('draws the regional-indicator pair for the code, in either case', () => {
    expect(flagEmoji('CM')).toBe('\u{1F1E8}\u{1F1F2}');
    expect(flagEmoji('ci')).toBe('\u{1F1E8}\u{1F1EE}');
  });
});
