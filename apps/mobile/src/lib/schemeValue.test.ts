import { describe, expect, it } from 'vitest';

import { SCHEME_VALUES, scopedValue, valueFor } from './schemeValue';

// Epic 32 review: the link from the system contrast setting to the value every screen reads, executed and not only grepped.

describe('valueFor', () => {
  it('maps each scheme and contrast setting to its own value', () => {
    expect(valueFor('dark', false)).toEqual({ scheme: 'dark', highContrast: false });
    expect(valueFor('light', false)).toEqual({ scheme: 'light', highContrast: false });
    expect(valueFor('dark', true)).toEqual({ scheme: 'dark', highContrast: true });
    expect(valueFor('light', true)).toEqual({ scheme: 'light', highContrast: true });
  });

  it('hands back the same frozen object for the same pair, so a consumer does not re-render for nothing', () => {
    expect(valueFor('dark', true)).toBe(valueFor('dark', true));
    expect(valueFor('light', false)).toBe(SCHEME_VALUES.light);
    for (const value of Object.values(SCHEME_VALUES)) expect(Object.isFrozen(value)).toBe(true);
  });
});

describe('scopedValue (ThemeScope)', () => {
  it('forces the scheme and keeps the outer Increase Contrast setting', () => {
    expect(scopedValue('dark', valueFor('light', true), false)).toBe(SCHEME_VALUES.darkHighContrast);
    expect(scopedValue('light', valueFor('dark', false), false)).toBe(SCHEME_VALUES.light);
  });

  it('ignoreHighContrast drops the setting, so the shared image is the same for every sharer', () => {
    expect(scopedValue('dark', valueFor('light', true), true)).toBe(SCHEME_VALUES.dark);
    expect(scopedValue('dark', valueFor('dark', false), true)).toBe(SCHEME_VALUES.dark);
  });
});
