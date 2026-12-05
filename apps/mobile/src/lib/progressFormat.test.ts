import { describe, expect, it } from 'vitest';

import { formatDelta, formatMeasurement } from './progressFormat';

// Story 33.2 (Epic 33 review): what the Progress screen prints, in both languages.

describe('formatMeasurement', () => {
  it('English reads a dot, French a comma, a whole value stays whole', () => {
    expect(formatMeasurement(72.4, 'kg', 'en')).toBe('72.4 kg');
    expect(formatMeasurement(72.4, 'kg', 'fr')).toBe('72,4 kg');
    expect(formatMeasurement(86, 'cm', 'en')).toBe('86 cm');
    expect(formatMeasurement(86, 'cm', 'fr')).toBe('86 cm');
  });

  it('the unit follows a plain space', () => {
    expect(formatMeasurement(72.4, 'kg', 'fr')).toMatch(/^72,4 kg$/);
  });

  it('a value that is not a number gives an empty string, never a bare unit', () => {
    expect(formatMeasurement(Number.NaN, 'kg', 'en')).toBe('');
    expect(formatMeasurement(Number.POSITIVE_INFINITY, 'cm', 'fr')).toBe('');
  });
});

describe('formatDelta', () => {
  it('a gain has a plus and one digit, in each language', () => {
    expect(formatDelta(1.5, 'kg', 'en')).toBe('+1.5 kg');
    expect(formatDelta(1.5, 'kg', 'fr')).toBe('+1,5 kg');
    expect(formatDelta(2, 'cm', 'fr')).toBe('+2,0 cm');
  });

  it('zero and a loss that rounds to zero have no sign', () => {
    expect(formatDelta(0, 'kg', 'en')).toBe('0.0 kg');
    expect(formatDelta(-0.04, 'kg', 'fr')).toBe('0,0 kg');
  });

  it('a loss has the platform minus sign and the language separator', () => {
    expect(formatDelta(-1.5, 'kg', 'en')).toMatch(/^[-−]1\.5 kg$/);
    expect(formatDelta(-1.5, 'kg', 'fr')).toMatch(/^[-−]1,5 kg$/);
  });

  it('a value that is not a number gives an empty string', () => {
    expect(formatDelta(Number.NaN, 'kg', 'en')).toBe('');
  });
});
