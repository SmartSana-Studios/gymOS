import { useEffect, useRef } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

import { isForegroundReturn } from '@/lib/appForeground';

/** Story 34.5: calls `callback` each time the app returns to the foreground (`lib/appForeground.ts` decides). The latest callback is used, and the listener is
 * added once. */
export function useOnForeground(callback: () => void): void {
  const latest = useRef(callback);
  useEffect(() => {
    latest.current = callback;
  });
  useEffect(() => {
    // RN types `currentState` as nullable; the first change event always carries a real status.
    let previous = AppState.currentState as AppStateStatus | null | undefined;
    const subscription = AppState.addEventListener('change', (next) => {
      if (isForegroundReturn(previous, next)) latest.current();
      previous = next;
    });
    return () => subscription.remove();
  }, []);
}
