import type { Scheme } from '@/lib/themeResolve';

/** What the scheme provider hands down. */
export interface SchemeValue {
  readonly scheme: Scheme;
  /** Story 32.8: Increase Contrast (iOS) or high-contrast text (Android) is on. */
  readonly highContrast: boolean;
}

// One frozen value per scheme and contrast setting, built once at load. The provider hands the same object back for the same pair, so a consumer re-renders
// only when something really changes (the performance reference phone is the weakest supported one; no useMemo, no per-render allocation).
export const SCHEME_VALUES = Object.freeze({
  dark: Object.freeze({ scheme: 'dark' as const, highContrast: false }),
  light: Object.freeze({ scheme: 'light' as const, highContrast: false }),
  darkHighContrast: Object.freeze({ scheme: 'dark' as const, highContrast: true }),
  lightHighContrast: Object.freeze({ scheme: 'light' as const, highContrast: true }),
});

/** The shared value for a scheme and the system contrast setting. Pure and exported so the four cases are tested (Epic 32 review: swapping two lines here would
 * hand a member with Increase Contrast the wrong scheme, and no test read it). */
export function valueFor(scheme: Scheme, highContrast: boolean): SchemeValue {
  if (highContrast) return scheme === 'light' ? SCHEME_VALUES.lightHighContrast : SCHEME_VALUES.darkHighContrast;
  return scheme === 'light' ? SCHEME_VALUES.light : SCHEME_VALUES.dark;
}

/** The value inside a `ThemeScope`: the scheme is forced; the outer contrast setting is kept (a member who needs Increase Contrast needs it inside the scope too)
 * unless `ignoreHighContrast` is set (the shared image must look the same whoever shares it). */
export function scopedValue(scheme: Scheme, outer: SchemeValue, ignoreHighContrast: boolean): SchemeValue {
  return valueFor(scheme, ignoreHighContrast ? false : outer.highContrast);
}
