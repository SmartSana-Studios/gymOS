import { AccessibilityInfo, Platform } from 'react-native';
import { useSyncExternalStore } from 'react';

import { createBoldTextStore } from '@/lib/boldTextStore';

// Story 32.3 (UX-DR27): the system Bold Text setting. iOS reads it with
// `AccessibilityInfo.isBoldTextEnabled()` and listens to `boldTextChanged`.
// Android is always `false`: React Native 0.88 exposes neither the read nor the
// event there (see lib/boldTextStore.ts and docs/decisions.md).
const store = createBoldTextStore({
  platform: Platform.OS,
  isBoldTextEnabled: () => AccessibilityInfo.isBoldTextEnabled(),
  onChange: (listener) => {
    const subscription = AccessibilityInfo.addEventListener('boldTextChanged', listener);
    return () => subscription.remove();
  },
});

const serverSnapshot = () => false;

export function useBoldText(): boolean {
  return useSyncExternalStore(store.subscribe, store.getSnapshot, serverSnapshot);
}
