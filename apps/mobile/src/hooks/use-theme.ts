/**
 * Learn more about light and dark modes:
 * https://docs.expo.dev/guides/color-schemes/
 */

import { resolveTheme, type Theme } from '@/lib/themeResolve';

// Story 32.2: resolves from the token file (constants/tokens.ts) through
// lib/themeResolve.ts. Dark is still the only scheme served (the scheme
// provider arrives in Story 32.4). The theme is resolved once when
// themeResolve loads and the same frozen object comes back on every call, so
// a render does no work here and a consumer comparing by reference sees no
// change. `colors` holds the resolved roles; the eight legacy keys (text,
// textSecondary, background, surface, surfaceElevated, border,
// backgroundElement, backgroundSelected) are aliases so existing screens
// need no edit.
const darkTheme: Theme = resolveTheme('dark');

export function useTheme(): Theme {
  return darkTheme;
}
