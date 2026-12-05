import { useEffect, useSyncExternalStore } from 'react';
import { AccessibilityInfo } from 'react-native';

import { createFlagStore } from '@/lib/accessibilityStore';

// Story 34.9 (UX-DR160, UX-DR164): whether a screen reader (VoiceOver, TalkBack) is on, for the one Check In rule that depends on it. The same flag-store pattern
// as `use-reduce-motion.ts`: one `isScreenReaderEnabled()` read when the first consumer subscribes, then `screenReaderChanged` keeps it live, one native
// subscription for the whole app. There is no synchronous system read, so it starts false.
const store = createFlagStore({
  enabled: true,
  initial: false,
  read: () => AccessibilityInfo.isScreenReaderEnabled(),
  onChange: (listener) => {
    const subscription = AccessibilityInfo.addEventListener('screenReaderChanged', listener);
    return () => subscription.remove();
  },
});

const serverSnapshot = () => false;

/** The screen reader flag. `focused` is whether the screen has focus: each time it turns true the setting is read again, so a screen that took focus after the
 * reader was switched on elsewhere is right at once. */
export function useScreenReader(focused: boolean = true): boolean {
  const on = useSyncExternalStore(store.subscribe, store.getSnapshot, serverSnapshot);
  useEffect(() => {
    if (focused) store.refresh();
  }, [focused]);
  return on;
}
