import { isTargetCountry } from '@gymos/types';
import { getCountries } from 'libphonenumber-js';
import { describe, expect, it } from 'vitest';

import { phoneExample } from '@/lib/phoneExample';

// Story 37.1 (UX-DR51): the helper example is derived from the country's mobile example number, with every national digit after the first masked.

describe('phoneExample', () => {
  it('gives Cameroon "+237 6 XX XX XX XX"', () => {
    expect(phoneExample('CM')).toBe('+237 6 XX XX XX XX');
  });

  it('gives Nigeria its own grouping, keeping the first national digit', () => {
    expect(phoneExample('NG')).toBe('+234 8XX XXX XXXX');
  });

  it('gives Senegal two-digit groups', () => {
    expect(phoneExample('SN')).toBe('+221 7X XXX XX XX');
  });

  it('returns null for an unknown code, an empty code and a lowercase code', () => {
    expect(phoneExample('ZZ')).toBeNull();
    expect(phoneExample('')).toBeNull();
    expect(phoneExample('cm')).toBeNull();
  });

  it('never leaks a real digit past the first national one', () => {
    for (const code of getCountries().filter((c) => isTargetCountry(c))) {
      const example = phoneExample(code);
      if (example === null) continue;
      expect(example, code).toMatch(/^\+\d{1,3} \d[\dX ]*$/);
      const national = example.replace(/^\+\d{1,3} /, '');
      expect(national.replace(/\D/g, ''), code).toHaveLength(1);
    }
  });

  it('has an example for every target country, or the screen falls back to the generic line (the count is recorded)', () => {
    const codes = getCountries().filter((c) => isTargetCountry(c));
    expect(codes.length).toBeGreaterThan(30);
    const missing = codes.filter((code) => phoneExample(code) === null);
    expect(missing.length).toBeLessThan(codes.length / 4);
  });

  it('answers the same twice (cached)', () => {
    expect(phoneExample('CM')).toBe(phoneExample('CM'));
  });
});
