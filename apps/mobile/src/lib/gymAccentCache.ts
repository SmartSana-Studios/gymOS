import { normaliseHex } from '@/lib/accent';

/**
 * The gym branding cache (Story 32.6 AC 3, extended by Story 34.5). It began as the gym colour cache: keyed by gym id, cleared when the session ends, in memory
 * only (no persisted cache, UX-DR190). Story 34.5 widens the one `gyms` read to return the gym's name and logo address with the colour, so Home's header
 * takes its identity from the same cache with no second query (same RLS policy).
 *
 * What is cached is a `GymBranding`: the raw hex (or `null` for "use the platform accent"), the name and the logo address. The adjusted colours are memoised
 * separately by `createAccentResolver`.
 *
 * A fetch that FAILS (offline, a thrown error, no row) is not cached (Epic 32 closure item 4): the caller gets the platform branding for now and the next
 * `load` fetches again, which the accent provider triggers when the app returns to the foreground. Before this, a failed fetch was cached as the platform
 * accent for the whole app session. A fetch that succeeds with no colour set is cached (`hex: null`), because that is the gym's real answer.
 */
export interface GymBranding {
  /** The raw, normalised gym colour, or `null` for the platform accent. */
  readonly hex: string | null;
  readonly name: string | null;
  /** The logo address, or `null` when the gym has none. */
  readonly logoUrl: string | null;
}

/** What shows while nothing is known: the platform accent, no name and no logo. */
export const PLATFORM_BRANDING: GymBranding = Object.freeze({ hex: null, name: null, logoUrl: null });

function cleanText(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
}

/** A logo address: trimmed, and only an `https://` one; anything else (blank, `http://`, a relative path, a non-string) is null. */
function httpsUrl(value: unknown): string | null {
  const text = cleanText(value);
  return text !== null && /^https:\/\/\S/i.test(text) ? text : null;
}

/** A `gyms` row as a branding record: the colour normalised (`normaliseHex`), the name trimmed and the logo trimmed and `https://` only, a blank one `null`. */
export function brandingFromRow(row: { primary_color?: unknown; name?: unknown; logo_url?: unknown } | null | undefined): GymBranding {
  if (!row) return PLATFORM_BRANDING;
  return Object.freeze({
    hex: normaliseHex(typeof row.primary_color === 'string' ? row.primary_color : null),
    name: cleanText(row.name),
    logoUrl: httpsUrl(row.logo_url),
  });
}

export interface GymAccentCache {
  /** The cached branding for a gym, or `undefined` when nothing has been loaded for that gym yet (or the last fetch failed). */
  peek(gymId: string): GymBranding | undefined;
  /** Loads (once) the branding for a gym. Concurrent callers share one fetch. A failed fetch resolves to the platform branding and is NOT cached. */
  load(gymId: string): Promise<GymBranding>;
  /** Forgets everything; a fetch still in flight is dropped when it lands. */
  clear(): void;
  /** Bumped by every `clear()`: a result stamped with an older number belongs to a previous session. */
  generation(): number;
}

/** A fetched result remembered by a provider: which gym it was for and in which session generation. */
export interface FetchedBranding {
  readonly gymId: string;
  readonly generation: number;
  readonly branding: GymBranding;
}

/**
 * The branding the accent provider hands down: the platform branding while there is no active gym; the cache's answer when it has one; otherwise the result
 * just fetched, but only if it was fetched FOR the active gym AND in the current session generation. Two guards in one place, both from the Epic 32 reviews:
 * - the gym check (Story 32.6 AC 3): after a sign-out and a sign-in to another gym in the same app run, gym B never shows gym A's identity while B's fetch is in
 *   flight;
 * - the generation check (Story 34.5): after a sign-out and a sign-in to the SAME gym, the new session never shows the previous session's result until its own
 *   fetch lands (the cache was cleared, but the provider's remembered result was not).
 * Pure so both guards are tested, and shown to fail when removed.
 */
export function selectGymBranding(
  activeGymId: string | null,
  cached: GymBranding | undefined,
  fetched: FetchedBranding | null,
  generation: number,
): GymBranding {
  if (!activeGymId) return PLATFORM_BRANDING;
  if (cached !== undefined) return cached;
  if (fetched !== null && fetched.gymId === activeGymId && fetched.generation === generation) return fetched.branding;
  return PLATFORM_BRANDING;
}

/** `fetchBranding` resolves to the gym's branding, or `null` when the fetch failed (which must not be cached). */
export function createGymAccentCache(fetchBranding: () => Promise<GymBranding | null>): GymAccentCache {
  let cached: { gymId: string; branding: GymBranding } | null = null;
  let inFlight: { gymId: string; promise: Promise<GymBranding> } | null = null;
  // Bumped by clear(): a fetch that started before it must not fill the cache.
  let generation = 0;

  return {
    peek(gymId) {
      return cached?.gymId === gymId ? cached.branding : undefined;
    },
    load(gymId) {
      if (cached?.gymId === gymId) return Promise.resolve(cached.branding);
      if (inFlight?.gymId === gymId) return inFlight.promise;
      const startedIn = generation;
      const promise = fetchBranding()
        .catch(() => null)
        .then((branding) => {
          if (branding === null) return PLATFORM_BRANDING;
          if (startedIn === generation) cached = { gymId, branding };
          return branding;
        })
        .finally(() => {
          if (inFlight?.promise === promise) inFlight = null;
        });
      inFlight = { gymId, promise };
      return promise;
    },
    clear() {
      generation += 1;
      cached = null;
      inFlight = null;
    },
    generation() {
      return generation;
    },
  };
}
