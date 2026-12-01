/**
 * Story 32.10 (UX-DR57, UX-DR164): how long a toast stays and which toast is on
 * screen, as pure functions. No React and no react-native, so the node test
 * runner covers it. The host (`components/ui/Toast.tsx`) owns one timer and
 * asks this file what to do.
 *
 * Duration: the larger of 5 s and 0.4 s per word, raised to the platform's
 * recommended accessibility timeout where it exists (Android
 * `AccessibilityInfo.getRecommendedTimeoutMillis`, passed in by the caller).
 * One toast at a time: a second message waits its turn.
 *
 * Story 34.5 (Epic 32 closure item 1): the timer state machine (arm, pause, resume, cancel) lives here too, as `createToastTimer`, over an injectable clock so
 * a fake-timer test drives it. The host component only forwards touches to it.
 *
 * The rules the queue follows (UX-DR57), stated once:
 * - one toast is on screen; a second message waits;
 * - an identical message is dropped when it equals the one on screen, or, with others waiting, the LAST one waiting (same text and same kind), so a double
 *   tap never stacks two copies. An equal message that is neither (an earlier waiting one) is queued: the member did something else in between;
 * - at most `TOAST_QUEUE_MAX` (3) messages wait behind the visible one, so four are alive at most; past that the OLDEST waiting message is dropped, because
 *   the newest is the most relevant;
 * - an empty or blank message is ignored.
 */

export const TOAST_MIN_MS = 5000;
export const TOAST_MS_PER_WORD = 400;
/** Messages waiting behind the visible one; beyond this the oldest waiting message is dropped (the newest is the most relevant). */
export const TOAST_QUEUE_MAX = 3;
/** After a touch is released the toast stays at least this long, so a message the member was holding is never gone at once. */
export const TOAST_RESUME_MIN_MS = 1500;

export function wordCount(message: string): number {
  const trimmed = message.trim();
  return trimmed === '' ? 0 : trimmed.split(/\s+/).length;
}

/** UX-DR164. `recommendedMs` is the platform's own figure (Android only); a missing, non-finite or non-positive one is ignored. */
export function toastDurationMs(message: string, recommendedMs?: number | null): number {
  const own = Math.max(TOAST_MIN_MS, wordCount(message) * TOAST_MS_PER_WORD);
  if (typeof recommendedMs !== 'number' || !Number.isFinite(recommendedMs) || recommendedMs <= 0) return own;
  return Math.max(own, recommendedMs);
}

/** Time left on the timer after a touch pauses it: what was left, never less than `TOAST_RESUME_MIN_MS`. */
export function remainingAfterPause(durationMs: number, elapsedMs: number): number {
  return Math.max(TOAST_RESUME_MIN_MS, durationMs - Math.max(0, elapsedMs));
}

export type ToastKind = 'default' | 'error';

export interface ToastItem {
  readonly id: number;
  readonly message: string;
  readonly kind: ToastKind;
}

export interface ToastState {
  readonly current: ToastItem | null;
  readonly queue: readonly ToastItem[];
  readonly nextId: number;
}

export const EMPTY_TOAST_STATE: ToastState = Object.freeze({ current: null, queue: Object.freeze([]), nextId: 1 });

export type ToastAction =
  | { readonly type: 'show'; readonly message: string; readonly kind?: ToastKind }
  | { readonly type: 'dismiss'; readonly id: number };

/**
 * UX-DR57: one at a time. `show` makes the message current when none is, else
 * queues it (a message equal to the current or the last queued one is dropped,
 * so a double tap does not stack two copies; an empty message is ignored).
 * `dismiss` removes the current toast and promotes the next; a stale id (a timer
 * that fired after the toast was already gone) changes nothing.
 */
export function toastReducer(state: ToastState, action: ToastAction): ToastState {
  if (action.type === 'dismiss') {
    if (state.current === null || state.current.id !== action.id) return state;
    const [next, ...rest] = state.queue;
    return { current: next ?? null, queue: rest, nextId: state.nextId };
  }
  const message = action.message.trim();
  if (message === '') return state;
  const kind = action.kind ?? 'default';
  if (state.current === null) {
    return { current: { id: state.nextId, message, kind }, queue: state.queue, nextId: state.nextId + 1 };
  }
  const last = state.queue.length > 0 ? state.queue[state.queue.length - 1] : state.current;
  if (last.message === message && last.kind === kind) return state;
  const queue = [...state.queue, { id: state.nextId, message, kind }];
  while (queue.length > TOAST_QUEUE_MAX) queue.shift();
  return { current: state.current, queue, nextId: state.nextId + 1 };
}

/** The clock the timer runs on. The defaults are the global ones; a test passes its own (or uses fake timers). */
export interface ToastClock {
  now: () => number;
  setTimeout: (callback: () => void, ms: number) => unknown;
  clearTimeout: (handle: unknown) => void;
}

const SYSTEM_CLOCK: ToastClock = {
  now: () => Date.now(),
  setTimeout: (callback, ms) => setTimeout(callback, ms),
  clearTimeout: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
};

export interface ToastTimer {
  /** Starts the one timer for `ms` (replacing any running one), or, while a touch is held, remembers `ms` until the touch ends. Does nothing once the timer has fired or been cancelled. */
  arm: (ms: number) => void;
  /** A touch began: stops the running timer and remembers what was left (never less than `TOAST_RESUME_MIN_MS`). */
  pause: () => void;
  /** The touch ended: re-arms with what was remembered, if anything. */
  resume: () => void;
  /** The toast is gone (unmounted): stops the timer for good. `onExpire` is not called. */
  cancel: () => void;
}

/**
 * The timer behind one toast (UX-DR57, UX-DR164). `onExpire` is called once, when the armed time runs out with no touch held. There is one timer per toast.
 * A pause before the first `arm` (a touch while the Android recommended timeout is still being read) holds the armed value until the touch ends, so the
 * toast never starts counting under a finger.
 */
export function createToastTimer(onExpire: () => void, clock: ToastClock = SYSTEM_CLOCK): ToastTimer {
  let handle: unknown = null;
  let startedAt = 0;
  let durationMs = 0;
  let touching = false;
  let waitingMs: number | null = null;
  let finished = false;

  function stop() {
    if (handle !== null) clock.clearTimeout(handle);
    handle = null;
  }

  function arm(ms: number) {
    if (finished) return;
    if (touching) {
      waitingMs = ms;
      return;
    }
    stop();
    startedAt = clock.now();
    durationMs = ms;
    handle = clock.setTimeout(() => {
      handle = null;
      finished = true;
      onExpire();
    }, ms);
  }

  return {
    arm,
    pause() {
      if (finished) return;
      touching = true;
      if (handle !== null) {
        stop();
        waitingMs = remainingAfterPause(durationMs, clock.now() - startedAt);
      }
    },
    resume() {
      touching = false;
      const ms = waitingMs;
      waitingMs = null;
      if (ms !== null) arm(ms);
    },
    cancel() {
      finished = true;
      waitingMs = null;
      stop();
    },
  };
}

/**
 * `useToast()` outside a `ToastHost` showed nothing and said nothing in a production build (Epic 32 closure item 1). This builds the one-time report: the first call
 * reports through `report` (the app's error reporting), later calls do not (a screen that calls it on every render must not flood it), and the developer
 * warning, if any, is the caller's own.
 */
export function createMissingHostReporter(report: (message: string) => void): () => void {
  let reported = false;
  return () => {
    if (reported) return;
    reported = true;
    report(MISSING_HOST_MESSAGE);
  };
}

export const MISSING_HOST_MESSAGE = 'useToast().show() was called outside a ToastHost; the message was not shown.';
