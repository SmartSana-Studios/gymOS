import { describe, expect, it } from 'vitest';

import {
  EMPTY_TOAST_STATE,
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
