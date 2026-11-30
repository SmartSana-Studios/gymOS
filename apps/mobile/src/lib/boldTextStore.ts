/**
 * Story 32.3 (UX-DR27): one app-wide Bold Text flag. Pure and adapter-driven so
 * it runs under the node test runner; `hooks/use-bold-text.ts` wires it to
 * React Native's `AccessibilityInfo` and `useSyncExternalStore`.
 *
 * One subscription for the whole app, started when the first `Text` mounts and
 * stopped when the last one unmounts, never one per `Text` (the reference phone
 * is the weakest supported one).
 *
 * Android: React Native 0.88 cannot read the setting. `isBoldTextEnabled()` is
 * documented `@platform ios` and resolves `false` on Android, and
 * `boldTextChanged` is an iOS-only event, so the flag stays `false` there and
 * no custom native code is added (recorded in docs/decisions.md).
 */

export interface BoldTextSource {
  /** `Platform.OS`. */
  platform: string;
  isBoldTextEnabled(): Promise<boolean>;
  /** Subscribes to `boldTextChanged`; returns the unsubscribe function. */
  onChange(listener: (enabled: boolean) => void): () => void;
}

export interface BoldTextStore {
  subscribe(listener: () => void): () => void;
  getSnapshot(): boolean;
}

export function createBoldTextStore(source: BoldTextSource): BoldTextStore {
  const listeners = new Set<() => void>();
  let enabled = false;
  let stop: (() => void) | null = null;
  let generation = 0;

  function set(next: boolean) {
    if (next === enabled) return;
    enabled = next;
    for (const listener of [...listeners]) listener();
  }

  function start() {
    if (source.platform !== 'ios') return;
    const mine = ++generation;
    // A `boldTextChanged` event that arrives while the first read is still in flight is newer than that read: the late answer must not overwrite it (Epic 32 review).
    let eventSeen = false;
    stop = source.onChange((next) => {
      eventSeen = true;
      set(next);
    });
    source
      .isBoldTextEnabled()
      .then((value) => {
        if (mine === generation && stop && !eventSeen) set(value);
      })
      .catch(() => {});
  }

  return {
    subscribe(listener) {
      listeners.add(listener);
      if (listeners.size === 1) start();
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0 && stop) {
          generation += 1;
          stop();
          stop = null;
        }
      };
    },
    getSnapshot: () => enabled,
  };
}
