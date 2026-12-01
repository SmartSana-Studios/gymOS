import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import { useOnForeground } from '@/hooks/use-on-foreground';
import { useSession } from '@/hooks/use-session';
import { resolveAccent, type AccentColors } from '@/lib/accent';
import {
  brandingFromRow,
  createGymAccentCache,
  PLATFORM_BRANDING,
  selectGymBranding,
  type FetchedBranding,
  type GymBranding,
} from '@/lib/gymAccentCache';
import { supabase } from '@/lib/supabase';
import { useScheme } from '@/lib/theme-context';

// Story 8.3: per constants/brand.ts's existing doc comment, the onboarding
// flow is part of the platform shell and always uses the platform accent --
// never a per-gym override. Story 32.6: the context holds the RAW gym hex, or
// null for "the platform accent", and a consumer gets the colours adjusted for
// the theme it is in (lib/accent.ts, computed once per colour and theme).
// Story 34.5: the same context also carries the gym's name and logo address
// (the one `gyms` read), so Home's header needs no query of its own.
// Outside any provider the value is the platform branding, so onboarding
// screens need no special casing: they simply never mount an enabled provider.
const GymBrandingContext = createContext<GymBranding>(PLATFORM_BRANDING);

/** The caller's own gym's branding, or `null` when the read FAILED (offline, an error, no row): a failure is not cached, so the next load asks again. */
async function fetchGymBranding(): Promise<GymBranding | null> {
  try {
    const { data, error } = await supabase.from('gyms').select('primary_color, name, logo_url').maybeSingle();
    return error || !data ? null : brandingFromRow(data);
  } catch {
    return null;
  }
}

// Story 8.3 (Review finding): module-level cache so every independent provider
// mount (the root navigator, the plan modal, the per-route wrappers) reuses the
// same resolved branding instead of each one restarting from the platform accent
// and re-fetching. Story 32.6: keyed by gym id and cleared when the session
// ends (lib/gymAccentCache.ts), so a second gym on the same phone never shows
// the first gym's colour. In memory only.
const gymAccentCache = createGymAccentCache(fetchGymBranding);

/** Wraps authenticated, gym-context screens. The root navigator wraps its whole
 * `Stack` in `<GymAccentColorProvider enabled={isFullyOnboarded}>` (Story 32.6),
 * so every authenticated route reads the gym colour and onboarding, the lockout
 * and the two gates stay platform-coloured; the per-route wrappers that already
 * exist read the same cache. `enabled` false returns the platform accent and
 * fetches nothing. Fetches the caller's own gym's `primary_color`, `name` and
 * `logo_url` once per gym per app session via the existing `read own gym` RLS
 * policy, hex-validates the colour, and falls back to the platform accent when
 * it is unset, malformed, or the fetch fails. A failed fetch is not cached: it
 * is tried again when the app returns to the foreground (Story 34.5). */
export function GymAccentColorProvider({ children, enabled = true }: { children: ReactNode; enabled?: boolean }) {
  const { session, gymId } = useSession();
  const [fetched, setFetched] = useState<FetchedBranding | null>(null);
  // Bumped when the app returns to the foreground: a gym whose branding is not cached (the last read failed) is fetched again.
  const [foregrounds, setForegrounds] = useState(0);
  useOnForeground(() => setForegrounds((count) => count + 1));

  // The session ended: forget the branding (the keyed cache already ignores another gym's entry; this also drops the first gym's, and bumps the generation so
  // this provider's own remembered result from the old session is ignored by a sign-in to the same gym).
  const signedOut = !session;
  useEffect(() => {
    if (signedOut) gymAccentCache.clear();
  }, [signedOut]);

  const activeGymId = enabled && session ? gymId : null;
  const cached = activeGymId ? gymAccentCache.peek(activeGymId) : undefined;

  useEffect(() => {
    if (!activeGymId || gymAccentCache.peek(activeGymId) !== undefined) return;
    let cancelled = false;
    const generation = gymAccentCache.generation();
    gymAccentCache.load(activeGymId).then((branding) => {
      if (!cancelled) setFetched({ gymId: activeGymId, generation, branding });
    });
    return () => {
      cancelled = true;
    };
  }, [activeGymId, foregrounds]);

  const branding = selectGymBranding(activeGymId, cached, fetched, gymAccentCache.generation());

  return <GymBrandingContext.Provider value={branding}>{children}</GymBrandingContext.Provider>;
}

/** The gym's name and logo address from the same one read as the colour (Story 34.5, FR-261): the platform branding (no name, no logo) while it is not
 * known, for another gym, or outside an enabled provider. */
export function useGymBranding(): GymBranding {
  return useContext(GymBrandingContext);
}

/** The accent roles for the gym in force and the theme in force (Story 32.6,
 * UX-DR181): `fill` for a button, selection outline or progress, `text` for
 * accent-coloured text, `onAccent` for a label on a fill, `muted` for the
 * selection wash. The platform accent when there is no gym colour. Computed
 * once per colour and theme; this is a context read and two Map lookups. */
export function useAccent(): AccentColors {
  return resolveAccent(useContext(GymBrandingContext).hex, useScheme());
}

/** The adjusted accent fill as a string (the shape every caller already uses),
 * legible in both themes. */
export function useGymAccentColor(): string {
  return useAccent().fill;
}
