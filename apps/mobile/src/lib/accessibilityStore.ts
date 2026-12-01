/**
 * Story 32.8 (UX-DR101, UX-DR162): one app-wide store per system accessibility
 * setting (Reduce Motion, Increase Contrast, Reduce Transparency). It is the
 * `boldTextStore` pattern (Story 32.3) with two additions: an `initial` value
 * for settings that can be read synchronously (Reduce Motion, from Reanimated),
 * and an `enabled` switch for settings that exist on one platform only.
 *
 * One native subscription per setting for the whole app, started when the first
 * component subscribes and stopped when the last one leaves; never one per
 * component (the reference phone is the weakest supported one). Pure and
 * adapter-driven so it runs under the node test runner.
 */

export interface FlagSource {
  /** False when the setting does not exist on this platform: the flag stays `initial` and nothing is read or listened to. */
  enabled: boolean;
  /** The value known before any async read (a synchronous system read, else false). */
  initial: boolean;
  /** The authoritative async read. A rejection leaves the flag as it is. */
  read(): Promise<boolean>;
  /** Subscribes to the system change event; returns the unsubscribe function. */
  onChange(listener: (value: boolean) => void): () => void;
}

export interface FlagStore {
  subscribe(listener: () => void): () => void;
  getSnapshot(): boolean;
  /** Story 34.9: reads the setting again now (a screen that takes focus asks again); a no-op for a disabled setting or while nobody is subscribed. */
  refresh(): void;
}

export function createFlagStore(source: FlagSource): FlagStore {
  const listeners = new Set<() => void>();
  let value = source.initial;
  let stop: (() => void) | null = null;
  let generation = 0;
  // Counts change events: a read that started before the latest event is older than it and must not overwrite it (start() and refresh() both check).
  let events = 0;

  function set(next: boolean) {
    if (next === value) return;
    value = next;
    for (const listener of [...listeners]) listener();
  }

  function start() {
    if (!source.enabled) return;
    const mine = ++generation;
    // A change event that arrives while the first read is still in flight is newer than that read: the late answer must not overwrite it (Epic 32 review).
    const eventsAtStart = events;
    stop = source.onChange((next) => {
      events += 1;
      set(next);
    });
    source
      .read()
      .then((read) => {
        if (mine === generation && stop && events === eventsAtStart) set(read);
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
    getSnapshot: () => value,
    refresh() {
      if (!source.enabled || !stop) return;
      const mine = generation;
      const eventsAtStart = events;
      source
        .read()
        .then((read) => {
          if (mine === generation && stop && events === eventsAtStart) set(read);
        })
        .catch(() => {});
    },
  };
}
