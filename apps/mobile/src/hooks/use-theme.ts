/**
 * Learn more about light and dark modes:
 * https://docs.expo.dev/guides/color-schemes/
 */

import { useHighContrast, useScheme } from '@/lib/theme-context';
import { resolveTheme, type Theme } from '@/lib/themeResolve';

// Story 32.4: the scheme comes from the provider in lib/theme-context.tsx
// (the device's scheme until Story 32.5; a ThemeScope can force one for a
// subtree). The theme itself is resolved from the token file once, when
// themeResolve loads, and frozen, so this hook does a context read and a
// lookup: the same object comes back for the same scheme, a consumer
// comparing by reference sees no change, and a render does no work here.
// `colors` holds the resolved roles; the eight legacy keys (text,
// textSecondary, background, surface, surfaceElevated, border,
// backgroundElement, backgroundSelected) are aliases so existing screens
// need no edit. Story 32.8: with Increase Contrast on (iOS) or high-contrast
// text (Android) the hairline `border` is `border-strong` and `text-tertiary`
// is `text-secondary`, also precomputed once per scheme and frozen.
export function useTheme(): Theme {
  return resolveTheme(useScheme(), useHighContrast());
}
