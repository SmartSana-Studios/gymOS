/**
 * The gym colour cache (Story 32.6, AC 3). Before this story the fetched
 * `primary_color` sat in one module variable that was not keyed by gym and was
 * never cleared, so a member who signed out and into a gym of another colour
 * in the same app run kept the first gym's colour (found by reading the code,
 * not reproduced on a device).
 *
 * Now: keyed by gym id, cleared when the session ends, in memory only (the
 * spine's "24 h branding cache" does not exist in the code; the cache has
 * always lasted for the app session, and no persisted cache is added, UX-DR190).
 * The raw hex (or `null` for "use the platform accent") is what is cached; the
 * adjusted colours are memoised separately by `createAccentResolver`.
 *
 * The fetch semantics are unchanged: one fetch per gym per app session,
 * shared by every provider that mounts meanwhile, and a failed or malformed
 * result is cached as `null` (the platform accent) just as it was cached as the
 * platform accent before.
 */
export interface GymAccentCache {
  /** The cached colour for a gym: a hex, `null` for the platform accent, or `undefined` when nothing has been loaded for that gym yet. */
  peek(gymId: string): string | null | undefined;
  /** Loads (once) the colour for a gym. Concurrent callers share one fetch. */
  load(gymId: string): Promise<string | null>;
  /** Forgets everything; a fetch still in flight is dropped when it lands. */
  clear(): void;
}

export function createGymAccentCache(fetchColour: () => Promise<string | null>): GymAccentCache {
  let cached: { gymId: string; hex: string | null } | null = null;
  let inFlight: { gymId: string; promise: Promise<string | null> } | null = null;
  // Bumped by clear(): a fetch that started before it must not fill the cache.
  let generation = 0;

  return {
    peek(gymId) {
      return cached?.gymId === gymId ? cached.hex : undefined;
    },
    load(gymId) {
      if (cached?.gymId === gymId) return Promise.resolve(cached.hex);
      if (inFlight?.gymId === gymId) return inFlight.promise;
      const startedIn = generation;
      const promise = fetchColour()
        .catch(() => null)
        .then((hex) => {
          if (startedIn === generation) cached = { gymId, hex };
          return hex;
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
  };
}
