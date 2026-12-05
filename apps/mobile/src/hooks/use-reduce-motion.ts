import { useSyncExternalStore } from 'react';
import { AccessibilityInfo } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { createFlagStore } from '@/lib/accessibilityStore';

// Story 32.8 (UX-DR103): the system Reduce Motion setting, right on the first
// render and live after that.
//
// Reanimated 4.7 reads the setting synchronously when it starts
// (`useReducedMotion()` returns that value; it is a plain module constant, so
// calling it here at load costs nothing and needs no render). That value is the
// store's initial value, so the first frame already knows: nothing animates and
// then stops. The store then confirms with one `isReduceMotionEnabled()` read
// and follows `reduceMotionChanged`, because Reanimated's value does not change
// while the app is open. One subscription for the whole app, shared by every
// consumer.
//
// `use-at-risk-pulse.ts` keeps its own copy of this hook (logic-frozen). New
// code uses this one.
// Called outside a component on purpose (it reads a module constant and uses no React state), so it is renamed to keep the hooks lint rule honest.
const readSystemReduceMotion = useReducedMotion;

const store = createFlagStore({
  enabled: true,
  initial: readSystemReduceMotion(),
  read: () => AccessibilityInfo.isReduceMotionEnabled(),
  onChange: (listener) => {
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', listener);
    return () => subscription.remove();
  },
});

const serverSnapshot = () => false;

export function useReduceMotion(): boolean {
  return useSyncExternalStore(store.subscribe, store.getSnapshot, serverSnapshot);
}
