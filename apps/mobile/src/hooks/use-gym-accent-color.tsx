import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import { useSession } from '@/hooks/use-session';
import { resolveAccent, normaliseHex, type AccentColors } from '@/lib/accent';
import { createGymAccentCache } from '@/lib/gymAccentCache';
import { supabase } from '@/lib/supabase';
import { useScheme } from '@/lib/theme-context';

// Story 8.3: per constants/brand.ts's existing doc comment, the onboarding
// flow is part of the platform shell and always uses the platform accent --
// never a per-gym override. Story 32.6: the context holds the RAW gym hex, or
// null for "the platform accent", and a consumer gets the colours adjusted for
// the theme it is in (lib/accent.ts, computed once per colour and theme).
// Outside any provider the value is null, so onboarding screens need no
// special casing: they simply never mount an enabled provider.
const GymAccentColorContext = createContext<string | null>(null);

async function fetchGymPrimaryColour(): Promise<string | null> {
  try {
    const { data, error } = await supabase.from('gyms').select('primary_color').maybeSingle();
    return error ? null : normaliseHex(data?.primary_color);
  } catch {
    return null;
  }
}

// Story 8.3 (Review finding): module-level cache so every independent provider
// mount (the root navigator, the plan modal, the per-route wrappers) reuses the
// same resolved colour instead of each one restarting from the platform accent
// and re-fetching. Story 32.6: keyed by gym id and cleared when the session
// ends (lib/gymAccentCache.ts), so a second gym on the same phone never shows
// the first gym's colour. In memory only.
const gymAccentCache = createGymAccentCache(fetchGymPrimaryColour);

/** Wraps authenticated, gym-context screens. The root navigator wraps its whole
 * `Stack` in `<GymAccentColorProvider enabled={isFullyOnboarded}>` (Story 32.6),
 * so every authenticated route reads the gym colour and onboarding, the lockout
 * and the two gates stay platform-coloured; the per-route wrappers that already
 * exist read the same cache. `enabled` false returns the platform accent and
 * fetches nothing. Fetches the caller's own gym's `primary_color` once per gym
 * per app session via the existing `read own gym` RLS policy, hex-validates it,
 * and falls back to the platform accent when unset, malformed, or the fetch
 * fails. */
export function GymAccentColorProvider({ children, enabled = true }: { children: ReactNode; enabled?: boolean }) {
  const { session, gymId } = useSession();
  const [fetched, setFetched] = useState<{ gymId: string; hex: string | null } | null>(null);

  // The session ended: forget the colour (the keyed cache already ignores another gym's entry; this also drops the first gym's).
  const signedOut = !session;
  useEffect(() => {
    if (signedOut) gymAccentCache.clear();
  }, [signedOut]);

  const activeGymId = enabled && session ? gymId : null;
  const cachedHex = activeGymId ? gymAccentCache.peek(activeGymId) : undefined;

  useEffect(() => {
    if (!activeGymId || gymAccentCache.peek(activeGymId) !== undefined) return;
    let cancelled = false;
    gymAccentCache.load(activeGymId).then((hex) => {
      if (!cancelled) setFetched({ gymId: activeGymId, hex });
    });
    return () => {
      cancelled = true;
    };
  }, [activeGymId]);

  let hex: string | null = null;
  if (activeGymId) {
    if (cachedHex !== undefined) hex = cachedHex;
    else if (fetched?.gymId === activeGymId) hex = fetched.hex;
  }

  return <GymAccentColorContext.Provider value={hex}>{children}</GymAccentColorContext.Provider>;
}

/** The accent roles for the gym in force and the theme in force (Story 32.6,
 * UX-DR181): `fill` for a button, selection outline or progress, `text` for
 * accent-coloured text, `onAccent` for a label on a fill, `muted` for the
 * selection wash. The platform accent when there is no gym colour. Computed
 * once per colour and theme; this is a context read and two Map lookups. */
export function useAccent(): AccentColors {
  return resolveAccent(useContext(GymAccentColorContext), useScheme());
}

/** The adjusted accent fill as a string (the shape every caller already uses),
 * legible in both themes. */
export function useGymAccentColor(): string {
  return useAccent().fill;
}
