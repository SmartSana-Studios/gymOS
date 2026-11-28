import { describe, expect, it } from 'vitest';

import { colorTokens } from '@/constants/tokens';

import { applyContrastMode } from './contrastMode';
import { resolveColors, resolveTheme, type Scheme } from './themeResolve';

// Story 32.8 AC 4 (UX-DR162): Increase Contrast strengthens the hairline and the tertiary text, nothing else.

const SCHEMES: readonly Scheme[] = ['dark', 'light'];

describe('applyContrastMode', () => {
  for (const scheme of SCHEMES) {
    const base = resolveColors(scheme);

    it(`${scheme}: off returns the very same object`, () => {
      expect(applyContrastMode(base, false)).toBe(base);
    });

    it(`${scheme}: on makes border border-strong and text-tertiary text-secondary`, () => {
      const on = applyContrastMode(base, true);
      expect(on.border).toBe(base.borderStrong);
      expect(on.textTertiary).toBe(base.textSecondary);
      expect(on.border).not.toBe(base.border);
      expect(on.textTertiary).not.toBe(base.textTertiary);
    });

    it(`${scheme}: on changes only those two roles and is frozen`, () => {
      const on = applyContrastMode(base, true);
      const changed = (Object.keys(base) as (keyof typeof base)[]).filter((key) => on[key] !== base[key]);
      expect(changed.sort()).toEqual(['border', 'textTertiary']);
      expect(Object.isFrozen(on)).toBe(true);
    });

    it(`${scheme}: resolveColors and resolveTheme hand back one frozen object per mode`, () => {
      expect(resolveColors(scheme, true)).toBe(resolveColors(scheme, true));
      expect(resolveColors(scheme, true).border).toBe(base.borderStrong);
      expect(resolveColors(scheme, false)).toBe(base);
      expect(resolveTheme(scheme, true)).toBe(resolveTheme(scheme, true));
      expect(resolveTheme(scheme, true).highContrast).toBe(true);
      expect(resolveTheme(scheme).highContrast).toBe(false);
      // The legacy `border` alias follows the stronger hairline.
      expect(resolveTheme(scheme, true).border).toBe(base.borderStrong);
      expect(resolveTheme(scheme, true).colors).toBe(resolveColors(scheme, true));
      expect(Object.isFrozen(resolveTheme(scheme, true))).toBe(true);
    });
  }
});

describe('Reduce Transparency changes nothing by construction', () => {
  it('only the three scrims are not opaque; every other colour token is a six-digit hex', () => {
    const translucent = Object.keys(colorTokens)
      .filter((key) => !/^#[0-9A-Fa-f]{6}$/.test(colorTokens[key as keyof typeof colorTokens]))
      .sort();
    expect(translucent).toEqual(['celebration-scrim-dark', 'celebration-scrim-light', 'scanner-scrim', 'scrim-dark', 'scrim-light']);
    for (const key of translucent) expect(key).toMatch(/scrim/);
  });
});
