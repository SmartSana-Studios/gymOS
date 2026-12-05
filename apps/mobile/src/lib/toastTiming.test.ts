import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  createMissingHostReporter,
  createToastTimer,
  EMPTY_TOAST_STATE,
  MISSING_HOST_MESSAGE,
  remainingAfterPause,
  TOAST_MIN_MS,
  TOAST_MS_PER_WORD,
  TOAST_QUEUE_MAX,
  TOAST_RESUME_MIN_MS,
  toastDurationMs,
  toastReducer,
  wordCount,
  type ToastState,
} from './toastTiming';

// Story 32.10 AC 2 (UX-DR57, UX-DR164): toast duration, one at a time, and the pause, all pure.

const words = (n: number) => Array.from({ length: n }, (_, i) => `w${i}`).join(' ');

describe('wordCount', () => {
  it('counts whitespace-separated words and ignores extra space', () => {
    expect(wordCount('Goal saved')).toBe(2);
    expect(wordCount('  Goal   saved \n now ')).toBe(3);
    expect(wordCount('')).toBe(0);
    expect(wordCount('   ')).toBe(0);
    expect(wordCount(words(30))).toBe(30);
  });
});

describe('toastDurationMs (UX-DR57, UX-DR164)', () => {
  it('is 5 s for 3 words (0.4 s per word is only 1.2 s)', () => {
    expect(toastDurationMs(words(3))).toBe(5000);
  });

  it('is 12 s for 30 words (0.4 s per word)', () => {
    expect(toastDurationMs(words(30))).toBe(12_000);
    expect(30 * TOAST_MS_PER_WORD).toBe(12_000);
  });

  it('switches from the 5 s floor to the per-word figure at 13 words', () => {
    expect(toastDurationMs(words(12))).toBe(TOAST_MIN_MS);
    expect(toastDurationMs(words(13))).toBe(5200);
  });

  it('is raised to the recommended timeout of 12 s at 3 words', () => {
    expect(toastDurationMs(words(3), 12_000)).toBe(12_000);
  });

  it('keeps its own figure when the recommended one is smaller', () => {
    expect(toastDurationMs(words(30), 12_000)).toBe(12_000);
    expect(toastDurationMs(words(30), 8000)).toBe(12_000);
    expect(toastDurationMs(words(3), 3000)).toBe(5000);
  });

  it('is raised past the per-word figure when the recommended timeout is larger', () => {
    expect(toastDurationMs(words(30), 20_000)).toBe(20_000);
  });

  it('ignores a missing, zero, negative or non-finite recommended timeout', () => {
    for (const bad of [undefined, null, 0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(toastDurationMs(words(3), bad), String(bad)).toBe(5000);
    }
  });
});

describe('remainingAfterPause', () => {
  it('is what was left, but never under the resume floor', () => {
    expect(remainingAfterPause(5000, 1000)).toBe(4000);
    expect(remainingAfterPause(5000, 4900)).toBe(TOAST_RESUME_MIN_MS);
    expect(remainingAfterPause(5000, 9000)).toBe(TOAST_RESUME_MIN_MS);
  });

  it('treats a negative elapsed time as none', () => {
    expect(remainingAfterPause(5000, -50)).toBe(5000);
  });
});

describe('toastReducer: one at a time (UX-DR57)', () => {
  const show = (state: ToastState, message: string, kind?: 'default' | 'error') => toastReducer(state, { type: 'show', message, kind });

  it('shows the first message at once', () => {
    const state = show(EMPTY_TOAST_STATE, 'Goal saved');
    expect(state.current).toMatchObject({ message: 'Goal saved', kind: 'default' });
    expect(state.queue).toHaveLength(0);
  });

  it('queues a second message behind the first and shows it after the first is dismissed', () => {
    let state = show(EMPTY_TOAST_STATE, 'First');
    state = show(state, 'Second');
    expect(state.current?.message).toBe('First');
    expect(state.queue.map((t) => t.message)).toEqual(['Second']);
    state = toastReducer(state, { type: 'dismiss', id: state.current!.id });
    expect(state.current?.message).toBe('Second');
    expect(state.queue).toHaveLength(0);
    state = toastReducer(state, { type: 'dismiss', id: state.current!.id });
    expect(state.current).toBeNull();
  });

  it('keeps the order of waiting messages and gives each its own id', () => {
    let state = show(EMPTY_TOAST_STATE, 'A');
    state = show(state, 'B');
    state = show(state, 'C');
    const ids = [state.current!.id, ...state.queue.map((t) => t.id)];
    expect(new Set(ids).size).toBe(3);
    expect(state.queue.map((t) => t.message)).toEqual(['B', 'C']);
  });

  it('drops a repeat of the visible or the last waiting message', () => {
    let state = show(EMPTY_TOAST_STATE, 'Goal saved');
    expect(show(state, 'Goal saved')).toBe(state);
    state = show(state, 'Other');
    expect(show(state, 'Other')).toBe(state);
    // The same words as an error are a different toast.
    expect(show(state, 'Other', 'error').queue).toHaveLength(2);
  });

  it('queues an equal message that is neither the visible one nor the last waiting one (only those two are repeats)', () => {
    let state = show(EMPTY_TOAST_STATE, 'A');
    state = show(state, 'B');
    state = show(state, 'A');
    expect(state.queue.map((t) => t.message)).toEqual(['B', 'A']);
    // Only the last waiting message counts: 'B' is not the last (that is 'A'), so it is queued again.
    expect(show(state, 'B').queue.map((t) => t.message)).toEqual(['B', 'A', 'B']);
  });

  it('allows four alive at most: one visible and TOAST_QUEUE_MAX waiting', () => {
    let state = show(EMPTY_TOAST_STATE, 'visible');
    for (let i = 0; i < 10; i++) state = show(state, `m${i}`);
    expect(1 + state.queue.length).toBe(TOAST_QUEUE_MAX + 1);
    expect(state.current?.message).toBe('visible');
  });

  it('ignores an empty message', () => {
    expect(show(EMPTY_TOAST_STATE, '   ')).toBe(EMPTY_TOAST_STATE);
  });

  it('keeps at most TOAST_QUEUE_MAX waiting and drops the oldest first', () => {
    let state = show(EMPTY_TOAST_STATE, 'visible');
    for (let i = 0; i < TOAST_QUEUE_MAX + 2; i++) state = show(state, `m${i}`);
    expect(state.queue).toHaveLength(TOAST_QUEUE_MAX);
    expect(state.queue[0].message).toBe('m2');
    expect(state.queue[TOAST_QUEUE_MAX - 1].message).toBe(`m${TOAST_QUEUE_MAX + 1}`);
  });

  it('changes nothing when a stale id is dismissed (a timer that fired after the toast was gone)', () => {
    let state = show(EMPTY_TOAST_STATE, 'A');
    state = show(state, 'B');
    expect(toastReducer(state, { type: 'dismiss', id: 999 })).toBe(state);
    expect(toastReducer(EMPTY_TOAST_STATE, { type: 'dismiss', id: 1 })).toBe(EMPTY_TOAST_STATE);
  });

  it('carries the error kind', () => {
    expect(show(EMPTY_TOAST_STATE, "Couldn't save", 'error').current?.kind).toBe('error');
  });
});

// Story 34.5 (Epic 32 closure item 1): the timer state machine, driven with fake timers.
describe('createToastTimer', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  const clock = {
    now: () => Date.now(),
    setTimeout: (callback: () => void, ms: number) => setTimeout(callback, ms),
    clearTimeout: (handle: unknown) => clearTimeout(handle as ReturnType<typeof setTimeout>),
  };

  it('expires once, after the armed time', () => {
    const expire = vi.fn();
    const timer = createToastTimer(expire, clock);
    timer.arm(5000);
    vi.advanceTimersByTime(4999);
    expect(expire).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(expire).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(60_000);
    expect(expire).toHaveBeenCalledTimes(1);
  });

  it('works on the default clock too', () => {
    const expire = vi.fn();
    createToastTimer(expire).arm(1000);
    vi.advanceTimersByTime(1000);
    expect(expire).toHaveBeenCalledTimes(1);
  });

  it('arming again replaces the running timer (one timer per toast)', () => {
    const expire = vi.fn();
    const timer = createToastTimer(expire, clock);
    timer.arm(5000);
    vi.advanceTimersByTime(3000);
    timer.arm(8000);
    vi.advanceTimersByTime(7999);
    expect(expire).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(expire).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('a touch stops the clock, and releasing it resumes with what was left', () => {
    const expire = vi.fn();
    const timer = createToastTimer(expire, clock);
    timer.arm(5000);
    vi.advanceTimersByTime(1000);
    timer.pause();
    expect(vi.getTimerCount()).toBe(0);
    vi.advanceTimersByTime(60_000);
    expect(expire).not.toHaveBeenCalled();
    timer.resume();
    vi.advanceTimersByTime(3999);
    expect(expire).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(expire).toHaveBeenCalledTimes(1);
  });

  it('after a touch released late in the countdown the toast stays at least TOAST_RESUME_MIN_MS', () => {
    const expire = vi.fn();
    const timer = createToastTimer(expire, clock);
    timer.arm(5000);
    vi.advanceTimersByTime(4900);
    timer.pause();
    timer.resume();
    vi.advanceTimersByTime(TOAST_RESUME_MIN_MS - 1);
    expect(expire).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(expire).toHaveBeenCalledTimes(1);
  });

  it('a second finger (pause twice) does not shorten or lengthen what was left', () => {
    const expire = vi.fn();
    const timer = createToastTimer(expire, clock);
    timer.arm(5000);
    vi.advanceTimersByTime(1000);
    timer.pause();
    vi.advanceTimersByTime(10_000);
    timer.pause();
    timer.resume();
    vi.advanceTimersByTime(4000);
    expect(expire).toHaveBeenCalledTimes(1);
  });

  it('arming while a touch is held waits for the release (the recommended timeout arrived under a finger)', () => {
    const expire = vi.fn();
    const timer = createToastTimer(expire, clock);
    timer.pause();
    timer.arm(5000);
    vi.advanceTimersByTime(60_000);
    expect(expire).not.toHaveBeenCalled();
    timer.resume();
    vi.advanceTimersByTime(4999);
    expect(expire).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(expire).toHaveBeenCalledTimes(1);
  });

  it('a release with nothing remembered arms nothing', () => {
    const expire = vi.fn();
    const timer = createToastTimer(expire, clock);
    timer.resume();
    expect(vi.getTimerCount()).toBe(0);
    expect(expire).not.toHaveBeenCalled();
  });

  it('cancel stops the timer for good: no expiry, and later arm, pause and resume do nothing', () => {
    const expire = vi.fn();
    const timer = createToastTimer(expire, clock);
    timer.arm(5000);
    timer.cancel();
    expect(vi.getTimerCount()).toBe(0);
    timer.arm(5000);
    timer.pause();
    timer.resume();
    vi.advanceTimersByTime(60_000);
    expect(expire).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('a touch released after the toast already expired does not bring it back', () => {
    const expire = vi.fn();
    const timer = createToastTimer(expire, clock);
    timer.arm(1000);
    vi.advanceTimersByTime(1000);
    timer.pause();
    timer.resume();
    vi.advanceTimersByTime(60_000);
    expect(expire).toHaveBeenCalledTimes(1);
  });
});

describe('createMissingHostReporter', () => {
  it('reports once, however many times show() is called outside a host', () => {
    const report = vi.fn();
    const reportMissing = createMissingHostReporter(report);
    reportMissing();
    reportMissing();
    reportMissing();
    expect(report).toHaveBeenCalledTimes(1);
    expect(report).toHaveBeenCalledWith(MISSING_HOST_MESSAGE);
  });

  it('each reporter has its own once', () => {
    const report = vi.fn();
    createMissingHostReporter(report)();
    createMissingHostReporter(report)();
    expect(report).toHaveBeenCalledTimes(2);
  });
});
