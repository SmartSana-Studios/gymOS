import { resolveColors, type ResolvedColors, type Scheme } from '@/lib/themeResolve';

/**
 * Story 32.4 (UX-DR5): the React Navigation theme, built from the tokens
 * instead of the forced `DarkTheme`. Pure; the root layout passes React
 * Navigation's own `fonts` so this file imports nothing from the navigator
 * (and runs under the node test runner).
 */

export interface NavigationThemeColors {
  readonly primary: string;
  readonly background: string;
  readonly card: string;
  readonly text: string;
  readonly border: string;
  readonly notification: string;
}

export function navigationColors(colors: ResolvedColors): NavigationThemeColors {
  return {
    primary: colors.accentFill,
    background: colors.background,
    card: colors.surface,
    text: colors.textPrimary,
    border: colors.border,
    // The bell badge is neither red nor the gym accent: inverse surface.
    notification: colors.inverseSurface,
  };
}

/** Build both navigation themes once (frozen), so a render allocates nothing. */
export function buildNavigationThemes<Fonts>(fonts: Fonts) {
  const make = (scheme: Scheme) =>
    Object.freeze({
      dark: scheme === 'dark',
      colors: Object.freeze(navigationColors(resolveColors(scheme))),
      fonts,
    });
  return Object.freeze({ dark: make('dark'), light: make('light') });
}

/** The status bar style that stays readable on the theme's background: light
 * icons on dark, dark icons on light. */
export function statusBarStyleFor(scheme: Scheme): 'light' | 'dark' {
  return scheme === 'dark' ? 'light' : 'dark';
}
