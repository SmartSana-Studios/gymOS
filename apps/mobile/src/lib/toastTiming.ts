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
