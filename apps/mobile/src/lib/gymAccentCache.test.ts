import { describe, expect, it } from 'vitest';

import { brandingFromRow, createGymAccentCache, PLATFORM_BRANDING, selectGymBranding, type GymBranding } from './gymAccentCache';

// Story 32.6 AC 3 and Story 34.5: the gym branding cache (colour, name, logo) is keyed by gym, cleared when the session ends, shares one fetch between
// concurrent providers, and does not cache a failed fetch.

const brand = (hex: string | null, name: string | null = 'Iron Temple', logoUrl: string | null = 'https://cdn.example/logo.png'): GymBranding => ({ hex, name, logoUrl });

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('createGymAccentCache', () => {
  it('has nothing for a gym until it loads, then answers from memory without fetching again', async () => {
    let fetches = 0;
    const cache = createGymAccentCache(async () => {
      fetches += 1;
      return brand('#12122E');
    });
    expect(cache.peek('gym-a')).toBeUndefined();
    expect(await cache.load('gym-a')).toEqual(brand('#12122E'));
    expect(cache.peek('gym-a')).toEqual(brand('#12122E'));
    expect(await cache.load('gym-a')).toEqual(brand('#12122E'));
    expect(fetches).toBe(1);
  });

  it('concurrent providers for one gym share one fetch', async () => {
    let fetches = 0;
    const gate = deferred<GymBranding | null>();
    const cache = createGymAccentCache(() => {
      fetches += 1;
      return gate.promise;
    });
    const a = cache.load('gym-a');
    const b = cache.load('gym-a');
    gate.resolve(brand('#2E8B57'));
    expect(await Promise.all([a, b])).toEqual([brand('#2E8B57'), brand('#2E8B57')]);
    expect(fetches).toBe(1);
  });

  it('is keyed by gym: a second gym in the same app run never shows the first gym name, logo or colour', async () => {
    const rows: Record<string, GymBranding> = {
      'gym-a': brand('#12122E', 'Iron Temple', 'https://cdn.example/a.png'),
      'gym-b': brand('#FFF3B0', 'Lotus Fit', null),
    };
    let current = 'gym-a';
    const cache = createGymAccentCache(async () => rows[current]);
    await cache.load('gym-a');
    expect(cache.peek('gym-b')).toBeUndefined();
    current = 'gym-b';
    expect(await cache.load('gym-b')).toEqual(rows['gym-b']);
    expect(cache.peek('gym-b')).toEqual(rows['gym-b']);
    expect(cache.peek('gym-a')).toBeUndefined();
  });

  it('clear() forgets the branding, so the same gym is fetched again after a new sign-in', async () => {
    let fetches = 0;
    const cache = createGymAccentCache(async () => {
      fetches += 1;
      return brand('#1E40AF');
    });
    await cache.load('gym-a');
    cache.clear();
    expect(cache.peek('gym-a')).toBeUndefined();
    await cache.load('gym-a');
    expect(fetches).toBe(2);
  });

  it('clear() bumps the generation, which a provider stamps on what it fetched', () => {
    const cache = createGymAccentCache(async () => brand(null));
    const before = cache.generation();
    cache.clear();
    expect(cache.generation()).toBe(before + 1);
  });

  it('a fetch that lands after clear() does not fill the cache (it belonged to the old session)', async () => {
    const gate = deferred<GymBranding | null>();
    const cache = createGymAccentCache(() => gate.promise);
    const pending = cache.load('gym-a');
    cache.clear();
    gate.resolve(brand('#12122E'));
    await pending;
    expect(cache.peek('gym-a')).toBeUndefined();
  });

  // Epic 32 closure item 4 (Story 34.5): a failed read used to be cached as the platform accent for the whole app session.
  it('a failed fetch (null) gives the platform branding for now and is NOT cached: the next load asks again', async () => {
    let fetches = 0;
    let outcome: GymBranding | null = null;
    const cache = createGymAccentCache(async () => {
      fetches += 1;
      return outcome;
    });
    expect(await cache.load('gym-a')).toBe(PLATFORM_BRANDING);
    expect(cache.peek('gym-a')).toBeUndefined();
    expect(await cache.load('gym-a')).toBe(PLATFORM_BRANDING);
    expect(fetches).toBe(2);
    outcome = brand('#1E40AF');
    expect(await cache.load('gym-a')).toEqual(brand('#1E40AF'));
    expect(cache.peek('gym-a')).toEqual(brand('#1E40AF'));
    await cache.load('gym-a');
    expect(fetches).toBe(3);
  });

  it('a thrown fetch is the same as a failed one: never throws, never cached', async () => {
    let fetches = 0;
    const cache = createGymAccentCache(async () => {
      fetches += 1;
      throw new Error('offline');
    });
    expect(await cache.load('gym-a')).toBe(PLATFORM_BRANDING);
    expect(cache.peek('gym-a')).toBeUndefined();
    await cache.load('gym-a');
    expect(fetches).toBe(2);
  });

  it('a gym that answers with no colour set is cached (hex null), which is not the same as not loaded', async () => {
    let fetches = 0;
    const cache = createGymAccentCache(async () => {
      fetches += 1;
      return brand(null, 'Plain Gym', null);
    });
    await cache.load('gym-a');
    expect(cache.peek('gym-a')).toEqual(brand(null, 'Plain Gym', null));
    await cache.load('gym-a');
    expect(fetches).toBe(1);
  });
});

describe('brandingFromRow', () => {
  it('normalises the colour and trims the name and the logo address', () => {
    expect(brandingFromRow({ primary_color: ' #e0971f ', name: '  Iron Temple ', logo_url: ' https://cdn.example/l.png ' })).toEqual(
      brand('#E0971F', 'Iron Temple', 'https://cdn.example/l.png'),
    );
    expect(brandingFromRow({ primary_color: '#E91', name: 'G', logo_url: null }).hex).toBe('#EE9911');
  });

  it('a malformed or alpha colour is the platform accent, a blank name or logo is null, and a missing row is the platform branding', () => {
    expect(brandingFromRow({ primary_color: '#E0971F80', name: '   ', logo_url: '' })).toEqual({ hex: null, name: null, logoUrl: null });
    expect(brandingFromRow({ primary_color: 12, name: 3, logo_url: {} })).toEqual({ hex: null, name: null, logoUrl: null });
    expect(brandingFromRow(null)).toBe(PLATFORM_BRANDING);
    expect(brandingFromRow(undefined)).toBe(PLATFORM_BRANDING);
  });

  it('accepts only an https logo address, trimmed; anything else is null', () => {
    expect(brandingFromRow({ logo_url: '  https://cdn.example/l.png ' }).logoUrl).toBe('https://cdn.example/l.png');
    for (const logo_url of ['http://cdn.example/l.png', '/logos/l.png', '//cdn.example/l.png', 'ftp://x/l.png', 'javascript:alert(1)', 'https://', 'https:// ', 'cdn.example/l.png', 'data:image/png;base64,AAAA'])
      expect(brandingFromRow({ logo_url }).logoUrl, logo_url).toBeNull();
  });
});

// Epic 32 review: the provider's guards against showing another gym's (or another session's) branding, executed.
describe('selectGymBranding', () => {
  const a = brand('#E0971F', 'Gym A', 'https://cdn.example/a.png');
  const fetchedA = { gymId: 'gym-a', generation: 3, branding: a };

  it('is the platform branding while there is no active gym (signed out, onboarding, not enabled)', () => {
    expect(selectGymBranding(null, undefined, fetchedA, 3)).toBe(PLATFORM_BRANDING);
    expect(selectGymBranding(null, a, fetchedA, 3)).toBe(PLATFORM_BRANDING);
  });

  it("uses the cache's answer when it has one", () => {
    const cached = brand('#112233', 'Cached');
    expect(selectGymBranding('gym-a', cached, null, 3)).toBe(cached);
    expect(selectGymBranding('gym-a', cached, fetchedA, 3)).toBe(cached);
  });

  it('uses the branding just fetched when it was fetched for the active gym in this session', () => {
    expect(selectGymBranding('gym-a', undefined, fetchedA, 3)).toBe(a);
  });

  it("never shows gym A's name, logo or colour for gym B while B's fetch is in flight (the guard of 32.6 AC 3)", () => {
    expect(selectGymBranding('gym-b', undefined, fetchedA, 3)).toBe(PLATFORM_BRANDING);
  });

  it("never shows the previous session's result for the same gym until the new fetch lands (Story 34.5, closure item 4)", () => {
    // Signed out (generation 3 to 4) and back in to gym A: the provider still remembers the old result, stamped 3.
    expect(selectGymBranding('gym-a', undefined, fetchedA, 4)).toBe(PLATFORM_BRANDING);
    expect(selectGymBranding('gym-a', undefined, { ...fetchedA, generation: 4 }, 4)).toBe(a);
  });

  it('is the platform branding when nothing is known yet', () => {
    expect(selectGymBranding('gym-a', undefined, null, 0)).toBe(PLATFORM_BRANDING);
  });
});
