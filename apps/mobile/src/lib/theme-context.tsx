import { createContext, useContext, type ReactNode } from 'react';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { resolveDeviceScheme, type Scheme } from '@/lib/themeResolve';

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

/** Story 32.4 (UX-DR5): reads the device scheme and provides it to the tree.
 * Until Story 32.5 the scheme is the device's; there is no stored preference
 * yet. Mounted once at the root, above the navigator. */
export function SchemeProvider({ children }: { children: ReactNode }) {
  const scheme = resolveDeviceScheme(useColorScheme());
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
