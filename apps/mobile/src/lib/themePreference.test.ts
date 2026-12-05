import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { designSpineBlock } from '@/lib/designSpine.testsupport';

import { clearBadgesCache, badgesStoreKey } from './badgesView';
import { celebrationStoreKey, clearShown } from './celebrationView';
import { clearShieldNotices, shieldNoticesKey } from '@/services/shieldNotices';
import {
  createThemePreferenceStore,
  loadThemePreference,
  nativeSchemeFor,
  parseThemePreference,
  resolveScheme,
  saveThemePreference,
  THEME_CROSSFADE_MS,
  THEME_PREFERENCE_KEY,
  THEME_PREFERENCE_VALUES,
  THEME_READ_TIMEOUT_MS,
  type ThemePreferenceDeps,
} from './themePreference';

// Mocks the storage the three sign-out clearers use, so the key filters run for real over the preference key.
const { store, storage } = vi.hoisted(() => {
  const store = new Map<string, string>();
  const storage = {
    getItem: vi.fn(async (k: string) => store.get(k) ?? null),
    setItem: vi.fn(async (k: string, v: string) => {
      store.set(k, v);
    }),
    getAllKeys: vi.fn(async () => [...store.keys()]),
    multiRemove: vi.fn(async (keys: string[]) => {
      for (const k of keys) store.delete(k);
    }),
  };
  return { store, storage };
});
vi.mock('@react-native-async-storage/async-storage', () => ({ default: storage }));

const read = (rel: string) => readFileSync(fileURLToPath(new URL(`../${rel}`, import.meta.url)), 'utf8');

function deps(over: Partial<ThemePreferenceDeps> = {}, initial: Record<string, string> = {}) {
  const data = { ...initial };
  const d: ThemePreferenceDeps = {
    getItem: vi.fn(async (k: string) => data[k] ?? null),
    setItem: vi.fn(async (k: string, v: string) => {
      data[k] = v;
    }),
    ...over,
  };
  return { d, data };
}

describe('parseThemePreference (AC 1)', () => {
  it('accepts the three values', () => {
    for (const value of THEME_PREFERENCE_VALUES) expect(parseThemePreference(value)).toBe(value);
  });

  it('null, empty, unknown or corrupted text is System', () => {
    for (const raw of [null, undefined, '', ' ', 'Dark', 'LIGHT', 'auto', 'dark ', '{"a":1}', '\u0000', 42, {}]) {
      expect(parseThemePreference(raw)).toBe('system');
    }
  });
});

describe('resolveScheme (AC 1)', () => {
  it('System follows the device', () => {
    expect(resolveScheme('system', 'light')).toBe('light');
    expect(resolveScheme('system', 'dark')).toBe('dark');
  });

  it('System with no device scheme is dark [ASSUMPTION]', () => {
    expect(resolveScheme('system', null)).toBe('dark');
    expect(resolveScheme('system', undefined)).toBe('dark');
    expect(resolveScheme('system', 'unspecified')).toBe('dark');
  });

  it('an explicit choice wins over the device', () => {
    expect(resolveScheme('dark', 'light')).toBe('dark');
    expect(resolveScheme('light', 'dark')).toBe('light');
    expect(resolveScheme('light', null)).toBe('light');
  });
});

describe('native scheme override', () => {
  it('System resets to the device with auto (React Native 0.88 types the reset as auto), the others pass through', () => {
    expect(nativeSchemeFor('system')).toBe('auto');
    expect(nativeSchemeFor('light')).toBe('light');
    expect(nativeSchemeFor('dark')).toBe('dark');
  });
});

describe('loadThemePreference and saveThemePreference (AC 1)', () => {
  it('reads the one device-wide key', async () => {
    const { d } = deps({}, { [THEME_PREFERENCE_KEY]: 'light' });
    expect(await loadThemePreference(d)).toBe('light');
    expect(d.getItem).toHaveBeenCalledWith('gymos.themePreference');
  });

  it('nothing stored is System; a rejected read is System (the app follows the device)', async () => {
    expect(await loadThemePreference(deps().d)).toBe('system');
    const failing = deps({ getItem: vi.fn(async () => Promise.reject(new Error('disk'))) }).d;
    expect(await loadThemePreference(failing)).toBe('system');
  });

  it('corrupted stored text is System', async () => {
    expect(await loadThemePreference(deps({}, { [THEME_PREFERENCE_KEY]: 'purple' }).d)).toBe('system');
  });

  it('save writes the value and reports it landed; a rejected write never throws', async () => {
    const { d, data } = deps();
    expect(await saveThemePreference('dark', d)).toBe(true);
    expect(data[THEME_PREFERENCE_KEY]).toBe('dark');
    const failing = deps({ setItem: vi.fn(async () => Promise.reject(new Error('full'))) }).d;
    await expect(saveThemePreference('dark', failing)).resolves.toBe(false);
  });
});

describe('the store (AC 1 and 2)', () => {
  it('is System and not ready until the read finishes, then flips both in ONE notification', async () => {
    const { d } = deps({}, { [THEME_PREFERENCE_KEY]: 'dark' });
    const apply = vi.fn();
    const store = createThemePreferenceStore(d, apply);
    const listener = vi.fn();
    store.subscribe(listener);
    expect(store.getPreference()).toBe('system');
    expect(store.isReady()).toBe(false);
    await store.load();
    expect(store.getPreference()).toBe('dark');
    expect(store.isReady()).toBe(true);
    expect(listener).toHaveBeenCalledTimes(1);
    // the stored non-System choice reaches the native scheme before the first frame is shown
    expect(apply).toHaveBeenCalledWith('dark');
  });

  it('launch with System does no native work; load runs the one read however often it is called', async () => {
    const { d } = deps();
    const apply = vi.fn();
    const store = createThemePreferenceStore(d, apply);
    await Promise.all([store.load(), store.load()]);
    await store.load();
    expect(d.getItem).toHaveBeenCalledTimes(1);
    expect(apply).not.toHaveBeenCalled();
    expect(store.isReady()).toBe(true);
  });

  it('a rejected read is still ready (the gate must not wait forever) and System', async () => {
    const store = createThemePreferenceStore(deps({ getItem: vi.fn(async () => Promise.reject(new Error('x'))) }).d, vi.fn());
    await store.load();
    expect(store.isReady()).toBe(true);
    expect(store.getPreference()).toBe('system');
  });

  it('a choice applies at once, tells the native layer, and is saved', async () => {
    const { d, data } = deps();
    const apply = vi.fn();
    const store = createThemePreferenceStore(d, apply);
    await store.load();
    const listener = vi.fn();
    store.subscribe(listener);
    const done = store.set('light');
    // applied before the write has settled
    expect(store.getPreference()).toBe('light');
    expect(apply).toHaveBeenCalledWith('light');
    expect(listener).toHaveBeenCalledTimes(1);
    await done;
    expect(data[THEME_PREFERENCE_KEY]).toBe('light');
    await store.set('system');
    expect(apply).toHaveBeenLastCalledWith('auto');
    expect(data[THEME_PREFERENCE_KEY]).toBe('system');
  });

  it('a rejected write never throws and the choice stays applied for this session', async () => {
    const store = createThemePreferenceStore(deps({ setItem: vi.fn(async () => Promise.reject(new Error('full'))) }).d, vi.fn());
    await store.load();
    await expect(store.set('dark')).resolves.toBeUndefined();
    expect(store.getPreference()).toBe('dark');
  });

  it('a throwing native call does not stop the choice from applying', async () => {
    const store = createThemePreferenceStore(deps().d, () => {
      throw new Error('no native module');
    });
    await store.load();
    await store.set('dark');
    expect(store.getPreference()).toBe('dark');
  });

  it('picking the choice already in force notifies nobody but still saves', async () => {
    const { d } = deps({}, { [THEME_PREFERENCE_KEY]: 'dark' });
    const store = createThemePreferenceStore(d, vi.fn());
    await store.load();
    const listener = vi.fn();
    store.subscribe(listener);
    await store.set('dark');
    expect(listener).not.toHaveBeenCalled();
    expect(d.setItem).toHaveBeenCalledWith(THEME_PREFERENCE_KEY, 'dark');
  });

  it('a choice made while the read is in flight wins over the stored one', async () => {
    let release: (v: string | null) => void = () => {};
    const slow = deps({ getItem: vi.fn(() => new Promise<string | null>((resolve) => (release = resolve))) }).d;
    const store = createThemePreferenceStore(slow, vi.fn());
    const loading = store.load();
    await store.set('light');
    release('dark');
    await loading;
    expect(store.getPreference()).toBe('light');
    expect(store.isReady()).toBe(true);
  });

  it('unsubscribe stops notifications', async () => {
    const store = createThemePreferenceStore(deps().d, vi.fn());
    await store.load();
    const listener = vi.fn();
    const off = store.subscribe(listener);
    off();
    await store.set('dark');
    expect(listener).not.toHaveBeenCalled();
  });
});

describe('the read timeout (Epic 32 review)', () => {
  const never = () => new Promise<string | null>(() => {});

  it('a read that never settles still makes the store ready, in System, after the timeout', async () => {
    vi.useFakeTimers();
    try {
      const apply = vi.fn();
      const store = createThemePreferenceStore(deps({ getItem: vi.fn(never) }).d, apply);
      const listener = vi.fn();
      store.subscribe(listener);
      const loading = store.load();
      await vi.advanceTimersByTimeAsync(THEME_READ_TIMEOUT_MS - 1);
      expect(store.isReady()).toBe(false);
      await vi.advanceTimersByTimeAsync(1);
      await loading;
      expect(store.isReady()).toBe(true);
      expect(store.getPreference()).toBe('system');
      expect(listener).toHaveBeenCalledTimes(1);
      expect(apply).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it('a late result after the timeout is ignored when the member already chose', async () => {
    vi.useFakeTimers();
    try {
      let release: (v: string | null) => void = () => {};
      const slow = deps({ getItem: vi.fn(() => new Promise<string | null>((resolve) => (release = resolve))) }).d;
      const store = createThemePreferenceStore(slow, vi.fn());
      const loading = store.load();
      await vi.advanceTimersByTimeAsync(THEME_READ_TIMEOUT_MS);
      await loading;
      expect(store.isReady()).toBe(true);
      await store.set('light');
      release('dark');
      await vi.advanceTimersByTimeAsync(0);
      expect(store.getPreference()).toBe('light');
    } finally {
      vi.useRealTimers();
    }
  });

  it('a late result after the timeout still applies when the member chose nothing', async () => {
    vi.useFakeTimers();
    try {
      let release: (v: string | null) => void = () => {};
      const slow = deps({ getItem: vi.fn(() => new Promise<string | null>((resolve) => (release = resolve))) }).d;
      const apply = vi.fn();
      const store = createThemePreferenceStore(slow, apply);
      const listener = vi.fn();
      store.subscribe(listener);
      const loading = store.load();
      await vi.advanceTimersByTimeAsync(THEME_READ_TIMEOUT_MS);
      await loading;
      release('dark');
      await vi.advanceTimersByTimeAsync(0);
      expect(store.getPreference()).toBe('dark');
      expect(apply).toHaveBeenCalledWith('dark');
      expect(listener).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it('a normal read is unchanged: one notification, the timer is cleared, nothing fires later', async () => {
    vi.useFakeTimers();
    try {
      const store = createThemePreferenceStore(deps({}, { [THEME_PREFERENCE_KEY]: 'dark' }).d, vi.fn());
      const listener = vi.fn();
      store.subscribe(listener);
      await store.load();
      expect(store.getPreference()).toBe('dark');
      expect(listener).toHaveBeenCalledTimes(1);
      expect(vi.getTimerCount()).toBe(0);
      await vi.advanceTimersByTimeAsync(THEME_READ_TIMEOUT_MS * 2);
      expect(listener).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('the timeout is injectable', async () => {
    vi.useFakeTimers();
    try {
      const store = createThemePreferenceStore(deps({ getItem: vi.fn(never) }).d, vi.fn(), { timeoutMs: 50 });
      const loading = store.load();
      await vi.advanceTimersByTimeAsync(50);
      await loading;
      expect(store.isReady()).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('survives log-out (AC 1)', () => {
  beforeEach(() => {
    store.clear();
  });

  it('the preference key is device-wide, not under a member id', () => {
    expect(THEME_PREFERENCE_KEY).toBe('gymos.themePreference');
  });

  it('the three sign-out clearers leave it alone and still remove member keys', async () => {
    const member = [shieldNoticesKey('u1', 'g1'), badgesStoreKey('u1', 'g1'), celebrationStoreKey('u1', 'g1')];
    store.set(THEME_PREFERENCE_KEY, 'dark');
    for (const key of member) store.set(key, '{}');
    await clearShieldNotices();
    await clearBadgesCache();
    await clearShown();
    expect([...store.keys()]).toEqual([THEME_PREFERENCE_KEY]);
    expect(store.get(THEME_PREFERENCE_KEY)).toBe('dark');
  });
});

describe('wiring pins (no component renderer)', () => {
  it('the cross-fade is DESIGN.md duration-quick', () => {
    expect(THEME_CROSSFADE_MS).toBe(180);
    expect(designSpineBlock('motion')['duration-quick']).toBe('180ms');
  });

  it('the root gate that returns null also waits for the stored choice', () => {
    const layout = read('app/_layout.tsx');
    expect(layout).toContain('const themeReady = useThemePreferenceReady();');
    expect(layout).toMatch(/if \(isLoading \|\| !themeReady \|\| \(!fontsLoaded && !fontsError\)\) \{\s*return null;/);
  });

  it('the provider resolves the scheme from the stored choice and the device, from the store (no useState, no useMemo)', () => {
    const context = read('lib/theme-context.tsx');
    expect(context).toContain('resolveScheme(preference, useColorScheme())');
    expect(context).toContain('useSyncExternalStore(subscribe, getPreference)');
    expect(context).not.toMatch(/useMemo\(|useState\(/);
  });

  it('the store starts its one read at load and drives Appearance.setColorScheme', () => {
    const defaults = read('lib/themePreferenceDefaults.ts');
    expect(defaults).toContain('Appearance.setColorScheme(override)');
    expect(defaults).toContain('void themePreferenceStore.load();');
  });

  it('the cross-fade veil is mounted by the root chrome, never remounts the navigator, and ignores touches', () => {
    expect(read('app/_layout.tsx')).toMatch(/<RootNavigator \/>\s*<ThemeCrossFade \/>/);
    const fade = read('components/ThemeCrossFade.tsx');
    expect(fade).toContain('pointerEvents="none"');
    expect(fade).toContain('useNativeDriver: true');
    expect(fade).toContain('THEME_CROSSFADE_MS');
    expect(fade).toContain('useReduceMotion()');
  });

  it('Profile renders the control with one added line and the language switcher is still there', () => {
    // Story 36.1 retarget: the control and the language row are `components/profile/ProfilePreferences.tsx` (language first, then the control), the screen renders
    // that piece inside the first card and hands it the hook's `handleLanguageChange`.
    const preferences = read('components/profile/ProfilePreferences.tsx');
    expect(preferences.match(/<AppearanceControl withDivider \/>/g)).toHaveLength(1);
    expect(preferences.indexOf("t('profile.language')")).toBeGreaterThan(-1);
    expect(preferences.indexOf("t('profile.language')")).toBeLessThan(preferences.indexOf('<AppearanceControl'));
    const profile = read('app/(tabs)/profile.tsx');
    expect(profile.match(/<ProfilePreferences/g)).toHaveLength(1);
    expect(profile).toContain('profile.handleLanguageChange(code)');
    expect(read('hooks/use-profile.ts')).toContain('async function handleLanguageChange');
  });

  it('the control uses the existing SegmentedControl with the three options from the catalogue', () => {
    const control = read('components/AppearanceControl.tsx');
    expect(control).toContain("from '@/components/ui/SegmentedControl'");
    expect(control).toContain('THEME_PREFERENCE_VALUES');
    expect(control).toContain('profile.appearance.');
    expect(THEME_PREFERENCE_VALUES).toEqual(['system', 'light', 'dark']);
    for (const lang of ['en', 'fr']) {
      const catalogue = JSON.parse(read(`locales/${lang}.json`)).profile.appearance;
      expect(Object.keys(catalogue).sort()).toEqual(['dark', 'light', 'system', 'title']);
    }
  });

  it('SegmentedControl options meet the hit area and wrap instead of clipping', () => {
    const control = read('components/ui/SegmentedControl.tsx');
    expect(control).toContain('minHeight: segmentMinHeight(Platform.OS)');
    expect(control).not.toContain('numberOfLines');
  });

  it('the design check page shows the real control, the stored and resolved choice, and local state to prove no remount', () => {
    const page = read('dev/DesignCheck.tsx');
    expect(page).toContain('<AppearanceControl />');
    expect(page).toContain('resolveScheme(preference, device)');
    expect(page).toContain('<TextInput');
    expect(page).toContain('Counter:');
  });
});
