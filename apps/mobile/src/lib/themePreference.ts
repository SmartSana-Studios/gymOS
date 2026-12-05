import { resolveDeviceScheme, type Scheme } from '@/lib/themeResolve';

/**
 * Story 32.5 (FR-259, UX-DR16, UX-DR203): the member's Light, Dark or System
 * choice. Pure and injectable, like `languageSync.ts`: this file imports no
 * React Native and no storage, so the node test runner covers it. The wiring
 * to AsyncStorage and `Appearance` is in `themePreferenceDefaults.ts`.
 *
 * The value is device-wide: one AsyncStorage key, not keyed by member, so it
 * survives log-out (the three sign-out clearers filter by their own member
 * key prefixes and never match it; `themePreference.test.ts` runs their
 * prefixes over this key).
 */

export type ThemePreference = 'system' | 'light' | 'dark';

export const THEME_PREFERENCE_VALUES: readonly ThemePreference[] = ['system', 'light', 'dark'];

export const THEME_PREFERENCE_KEY = 'gymos.themePreference';

/** DESIGN.md `duration-quick`: the cross-fade when the theme changes. */
export const THEME_CROSSFADE_MS = 180;

/** Anything that is not exactly one of the three values (null, empty, unknown, corrupted text) is System: the app follows the device. */
export function parseThemePreference(raw: unknown): ThemePreference {
  return raw === 'light' || raw === 'dark' || raw === 'system' ? raw : 'system';
}

/** The scheme the app shows. System follows the device; a device that reports nothing resolves to dark `[ASSUMPTION]`, the look the app ships today. */
export function resolveScheme(preference: ThemePreference, deviceScheme: string | null | undefined): Scheme {
  if (preference === 'light') return 'light';
  if (preference === 'dark') return 'dark';
  return resolveDeviceScheme(deviceScheme);
}

/** What `Appearance.setColorScheme` takes so keyboards, native alerts and the native tab bar follow the app. React Native 0.88 types the reset value as `'auto'`, not `null`. */
export type NativeSchemeOverride = 'light' | 'dark' | 'auto';

export function nativeSchemeFor(preference: ThemePreference): NativeSchemeOverride {
  return preference === 'system' ? 'auto' : preference;
}

export interface ThemePreferenceDeps {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
}

/** The stored choice, or System when the read rejects (UX-DR16: the app follows the device). Never throws. */
export async function loadThemePreference(deps: ThemePreferenceDeps): Promise<ThemePreference> {
  try {
    return parseThemePreference(await deps.getItem(THEME_PREFERENCE_KEY));
  } catch {
    return 'system';
  }
}

/** True when the write landed. Never throws: a rejected write leaves the in-memory choice applied for this session (the store does not wait for it). */
export async function saveThemePreference(value: ThemePreference, deps: ThemePreferenceDeps): Promise<boolean> {
  try {
    await deps.setItem(THEME_PREFERENCE_KEY, value);
    return true;
  } catch {
    return false;
  }
}

export interface ThemePreferenceStore {
  getPreference: () => ThemePreference;
  /** True once the stored value has been read (success or failure) or the read has taken too long. The root gate waits for it so the first frame is already in the right theme. */
  isReady: () => boolean;
  subscribe: (listener: () => void) => () => void;
  /** Starts the one read. Safe to call more than once: later calls return the same promise. Never rejects, and settles within the read timeout. */
  load: () => Promise<void>;
  /** Applies the choice at once (memory, listeners, native scheme) and then saves it. Never throws. */
  set: (value: ThemePreference) => Promise<void>;
}

/** How long the root gate waits for the stored choice before it shows the app in System (a read that never settles must not leave a blank screen). */
export const THEME_READ_TIMEOUT_MS = 1500;

export interface ThemePreferenceStoreOptions {
  /** The read timeout; tests pass a small value or use fake timers. */
  timeoutMs?: number;
}

/**
 * One tiny store, not React state: a consumer re-renders only when the
 * preference or readiness really changes, and load completion flips both in
 * ONE notification (the performance reference phone is the weakest supported
 * one). `applyNative` is `Appearance.setColorScheme` in the app.
 *
 * The read is raced against `timeoutMs`: when storage never answers, the store
 * becomes ready in System at the timeout. A stored value that arrives after
 * that still applies (the cross-fade covers the change) unless the member has
 * already chosen something, which always wins.
 */
export function createThemePreferenceStore(
  deps: ThemePreferenceDeps,
  applyNative: (override: NativeSchemeOverride) => void,
  options: ThemePreferenceStoreOptions = {},
): ThemePreferenceStore {
  const timeoutMs = options.timeoutMs ?? THEME_READ_TIMEOUT_MS;
  let preference: ThemePreference = 'system';
  let ready = false;
  let readSettled = false;
  let chosenBeforeRead = false;
  let loading: Promise<void> | null = null;
  const listeners = new Set<() => void>();

  const emit = () => {
    for (const listener of [...listeners]) listener();
  };
  const apply = (value: ThemePreference) => {
    try {
      applyNative(nativeSchemeFor(value));
    } catch {
      // The native call is a nicety (keyboards, alerts); the app theme does not depend on it.
    }
  };

  return {
    getPreference: () => preference,
    isReady: () => ready,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    load() {
      loading ??= new Promise<void>((resolve) => {
        const becomeReady = () => {
          if (ready) return;
          ready = true;
          emit();
          resolve();
        };
        const timer = setTimeout(becomeReady, timeoutMs);
        void loadThemePreference(deps).then((stored) => {
          clearTimeout(timer);
          readSettled = true;
          // A choice made while the read was in flight wins over the stored one.
          const changed = !chosenBeforeRead && stored !== preference;
          if (changed) {
            preference = stored;
            // System is the native default, so launch does no native work for it.
            if (stored !== 'system') apply(stored);
          }
          if (ready) {
            // Late result, after the timeout: only a real change needs a notification.
            if (changed) emit();
          } else {
            becomeReady();
          }
        });
      });
      return loading;
    },
    async set(value) {
      if (!readSettled) chosenBeforeRead = true;
      if (value !== preference) {
        preference = value;
        apply(value);
        emit();
      }
      await saveThemePreference(value, deps);
    },
  };
}
