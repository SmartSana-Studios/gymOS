import { createContext, useContext, useSyncExternalStore, type ReactNode } from 'react';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { resolveScheme, type ThemePreference } from '@/lib/themePreference';
import { themePreferenceStore } from '@/lib/themePreferenceDefaults';
import type { Scheme } from '@/lib/themeResolve';

/** What the scheme provider hands down. */
export interface SchemeValue {
  readonly scheme: Scheme;
}

// One frozen value per scheme, built once at load. The provider hands the same
// object back for the same scheme, so a consumer re-renders only when the
// scheme really changes (the performance reference phone is the weakest
// supported one; no useMemo, no per-render allocation).
const VALUES: Readonly<Record<Scheme, SchemeValue>> = Object.freeze({
  dark: Object.freeze({ scheme: 'dark' as const }),
  light: Object.freeze({ scheme: 'light' as const }),
});

/** Outside any provider (a test, an unmounted preview) the app's shipped look
 * applies: dark. */
const SchemeContext = createContext<SchemeValue>(VALUES.dark);

const { subscribe, getPreference, isReady } = themePreferenceStore;

/** Story 32.4 (UX-DR5) and Story 32.5 (FR-259): the scheme in force is the
 * member's stored choice (Light, Dark, or System which follows the device).
 * The choice lives in a tiny external store, so the provider re-renders only
 * when the choice or the device scheme changes. Mounted once at the root,
 * above the navigator. */
export function SchemeProvider({ children }: { children: ReactNode }) {
  const preference = useSyncExternalStore(subscribe, getPreference);
  const scheme = resolveScheme(preference, useColorScheme());
  return <SchemeContext.Provider value={VALUES[scheme]}>{children}</SchemeContext.Provider>;
}

/** A nested provider that forces a scheme for its subtree, whatever the
 * device or the outer provider says. The share image uses it (always dark,
 * UX-DR17), and the design check page uses it to show both themes side by
 * side without touching any stored preference. */
export function ThemeScope({ scheme, children }: { scheme: Scheme; children: ReactNode }) {
  return <SchemeContext.Provider value={VALUES[scheme]}>{children}</SchemeContext.Provider>;
}

/** The scheme in force for this part of the tree. */
export function useScheme(): Scheme {
  return useContext(SchemeContext).scheme;
}

/** The member's stored choice (System, Light or Dark). */
export function useThemePreference(): ThemePreference {
  return useSyncExternalStore(subscribe, getPreference);
}

/** True once the stored choice has been read. The root gate waits for it. */
export function useThemePreferenceReady(): boolean {
  return useSyncExternalStore(subscribe, isReady);
}

/** Applies a choice at once (no restart, no remount) and saves it. Never throws. */
export function setThemePreference(value: ThemePreference): void {
  void themePreferenceStore.set(value);
}
