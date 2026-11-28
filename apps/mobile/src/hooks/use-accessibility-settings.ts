import { useSyncExternalStore } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

import { createFlagStore } from '@/lib/accessibilityStore';
import { useBoldText } from '@/hooks/use-bold-text';
import { useReduceMotion } from '@/hooks/use-reduce-motion';

// Story 32.8 (UX-DR162): the system settings the shared components follow, each
// one app-wide store with one native subscription, started when the first
// component reads it.
//
// Increase Contrast: iOS "Increase Contrast" is `isDarkerSystemColorsEnabled`
// with `darkerSystemColorsChanged`; Android "high contrast text" is
// `isHighTextContrastEnabled` with `highTextContrastChanged`. Both exist in the
// React Native 0.88 types. Reduce Transparency is iOS only (no Android
// equivalent, so the flag stays false there). Bold Text is Story 32.3's store.
const highContrastStore = createFlagStore({
  enabled: Platform.OS === 'ios' || Platform.OS === 'android',
  initial: false,
  read: () =>
    Platform.OS === 'ios' ? AccessibilityInfo.isDarkerSystemColorsEnabled() : AccessibilityInfo.isHighTextContrastEnabled(),
  onChange: (listener) => {
    const subscription =
      Platform.OS === 'ios'
        ? AccessibilityInfo.addEventListener('darkerSystemColorsChanged', listener)
        : AccessibilityInfo.addEventListener('highTextContrastChanged', listener);
    return () => subscription.remove();
  },
});

const reduceTransparencyStore = createFlagStore({
  enabled: Platform.OS === 'ios',
  initial: false,
  read: () => AccessibilityInfo.isReduceTransparencyEnabled(),
  onChange: (listener) => {
    const subscription = AccessibilityInfo.addEventListener('reduceTransparencyChanged', listener);
    return () => subscription.remove();
  },
});

const serverSnapshot = () => false;

/** Increase Contrast (iOS) or high-contrast text (Android). */
export function useHighContrast(): boolean {
  return useSyncExternalStore(highContrastStore.subscribe, highContrastStore.getSnapshot, serverSnapshot);
}

/** Reduce Transparency (iOS). Nothing in the app reads it today: only the three scrims are not opaque, so every surface is already opaque (a token-file
 * test confirms it). Kept so a future translucent surface has one place to ask. */
export function useReduceTransparency(): boolean {
  return useSyncExternalStore(reduceTransparencyStore.subscribe, reduceTransparencyStore.getSnapshot, serverSnapshot);
}

export interface AccessibilitySettings {
  highContrast: boolean;
  reduceTransparency: boolean;
  reduceMotion: boolean;
  boldText: boolean;
}

/** All four at once, for the design check page and any screen that wants several. A component that needs one reads that one hook. */
export function useAccessibilitySettings(): AccessibilitySettings {
  return {
    highContrast: useHighContrast(),
    reduceTransparency: useReduceTransparency(),
    reduceMotion: useReduceMotion(),
    boldText: useBoldText(),
  };
}
