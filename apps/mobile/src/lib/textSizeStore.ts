import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

import type { TextSize } from '@/lib/typography';

/** PREVIEW (owner's phone pass, 2026-12-04): the member's text size, Small, Default, Large or Extra large. Device-wide, like the theme choice, so it survives log-out. The system's
 * own font scale still applies on top. */
export const TEXT_SIZE_KEY = 'gymos-text-size';
export const TEXT_SIZE_VALUES: readonly TextSize[] = ['small', 'standard', 'large', 'xlarge'];

let current: TextSize = 'standard';
let chosen = false;
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
const snapshot = () => current;

function apply(value: TextSize) {
  if (value === current) return;
  current = value;
  for (const listener of [...listeners]) listener();
}

/** Applies the choice at once, then saves it. A failed write keeps the choice for this session. */
export function setTextSize(value: TextSize): void {
  chosen = true;
  apply(value);
  void AsyncStorage.setItem(TEXT_SIZE_KEY, value).catch(() => {});
}

export function useTextSize(): TextSize {
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}

// The one read of the stored choice; a tap made before it lands wins.
void AsyncStorage.getItem(TEXT_SIZE_KEY)
  .then((stored) => {
    if (!chosen && TEXT_SIZE_VALUES.includes(stored as TextSize)) apply(stored as TextSize);
  })
  .catch(() => {});
