import { describe, expect, it } from 'vitest';

import { createGymAccentCache, selectGymHex } from './gymAccentCache';

// Story 32.6 AC 3: the gym colour cache is keyed by gym, cleared when the
// session ends, and shares one fetch between concurrent providers.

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
      return '#12122E';
    });
    expect(cache.peek('gym-a')).toBeUndefined();
    expect(await cache.load('gym-a')).toBe('#12122E');
    expect(cache.peek('gym-a')).toBe('#12122E');
    expect(await cache.load('gym-a')).toBe('#12122E');
    expect(fetches).toBe(1);
  });

  it('concurrent providers for one gym share one fetch', async () => {
    let fetches = 0;
    const gate = deferred<string | null>();
    const cache = createGymAccentCache(() => {
      fetches += 1;
      return gate.promise;
    });
    const a = cache.load('gym-a');
    const b = cache.load('gym-a');
    gate.resolve('#2E8B57');
    expect(await Promise.all([a, b])).toEqual(['#2E8B57', '#2E8B57']);
    expect(fetches).toBe(1);
  });

  it('is keyed by gym: a second gym in the same app run never shows the first gym colour', async () => {
    const colours: Record<string, string | null> = { 'gym-a': '#12122E', 'gym-b': '#FFF3B0' };
    let current = 'gym-a';
    const cache = createGymAccentCache(async () => colours[current]);
    await cache.load('gym-a');
    expect(cache.peek('gym-b')).toBeUndefined();
    current = 'gym-b';
    expect(await cache.load('gym-b')).toBe('#FFF3B0');
    expect(cache.peek('gym-b')).toBe('#FFF3B0');
    expect(cache.peek('gym-a')).toBeUndefined();
  });

  it('clear() forgets the colour, so the same gym is fetched again after a new sign-in', async () => {
    let fetches = 0;
    const cache = createGymAccentCache(async () => {
      fetches += 1;
      return '#1E40AF';
    });
    await cache.load('gym-a');
    cache.clear();
    expect(cache.peek('gym-a')).toBeUndefined();
    await cache.load('gym-a');
    expect(fetches).toBe(2);
  });

  it('a fetch that lands after clear() does not fill the cache (it belonged to the old session)', async () => {
    const gate = deferred<string | null>();
    const cache = createGymAccentCache(() => gate.promise);
    const pending = cache.load('gym-a');
    cache.clear();
    gate.resolve('#12122E');
    await pending;
    expect(cache.peek('gym-a')).toBeUndefined();
  });

  it('a failed fetch is cached as the platform accent (null), as before, and never throws', async () => {
    let fetches = 0;
    const cache = createGymAccentCache(async () => {
      fetches += 1;
      throw new Error('offline');
    });
    expect(await cache.load('gym-a')).toBeNull();
    expect(cache.peek('gym-a')).toBeNull();
    await cache.load('gym-a');
    expect(fetches).toBe(1);
  });

  it('a gym with no colour set caches null, which is not the same as not loaded', async () => {
    const cache = createGymAccentCache(async () => null);
    await cache.load('gym-a');
    expect(cache.peek('gym-a')).toBeNull();
  });
});

// Epic 32 review: the provider's guard against showing another gym's colour, executed.
describe('selectGymHex', () => {
  const fetchedA = { gymId: 'gym-a', hex: '#E0971F' };

  it('is nothing while there is no active gym (signed out, onboarding, not enabled)', () => {
    expect(selectGymHex(null, undefined, fetchedA)).toBeNull();
    expect(selectGymHex(null, '#E0971F', fetchedA)).toBeNull();
  });

  it("uses the cache's answer when it has one, including null for the platform accent", () => {
    expect(selectGymHex('gym-a', '#112233', null)).toBe('#112233');
    expect(selectGymHex('gym-a', null, fetchedA)).toBeNull();
  });

  it('uses the colour just fetched when it was fetched for the active gym', () => {
    expect(selectGymHex('gym-a', undefined, fetchedA)).toBe('#E0971F');
  });

  it("never shows gym A's colour for gym B while B's fetch is in flight (the guard of 32.6 AC 3)", () => {
    expect(selectGymHex('gym-b', undefined, fetchedA)).toBeNull();
  });

  it('is the platform accent when nothing is known yet', () => {
    expect(selectGymHex('gym-a', undefined, null)).toBeNull();
  });
});
