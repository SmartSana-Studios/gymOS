import {
  motionDurations,
  motionEasings,
  PULSE_LIMIT,
  type Bezier,
} from '@/constants/motion';

/**
 * Story 32.8 (UX-DR101, UX-DR102, UX-DR103, UX-DR104): the pure part of motion.
 * No React, no react-native, so it runs under the node test runner.
 *
 * `cubicBezier` and `countUpValue` carry the `'worklet'` directive so
 * Reanimated can call them on the UI thread: the count-up then updates its one
 * text node there with no per-frame JavaScript. They use no outer variable
 * except each other and plain numbers, which is what a worklet may capture.
 */

// ---------------------------------------------------------------------------
// The reduced-motion plan
// ---------------------------------------------------------------------------

export const MOTION_KINDS = ['fade', 'slide', 'scale', 'count-up', 'ring-sweep', 'pulse'] as const;
export type MotionKind = (typeof MOTION_KINDS)[number];

interface Timed {
  readonly durationMs: number;
  readonly easing: Bezier;
}

export type MotionSpec =
  | (Timed & { readonly kind: 'fade' })
  | (Timed & { readonly kind: 'slide'; readonly translateX: number; readonly translateY: number })
  | (Timed & { readonly kind: 'scale'; readonly from: number; readonly to: number })
  | (Timed & { readonly kind: 'count-up'; readonly from: number; readonly to: number })
  | (Timed & { readonly kind: 'ring-sweep'; readonly from: number; readonly to: number })
  | (Timed & { readonly kind: 'pulse'; readonly low: number; readonly cycles: number });

/** What reduced motion turns every kind into: an opacity fade at `duration-quick`, nothing else. */
export interface ReducedPlan extends Timed {
  readonly kind: 'fade';
  readonly reduced: true;
}

const REDUCED_PLAN: ReducedPlan = Object.freeze({
  kind: 'fade',
  durationMs: motionDurations.quick,
  easing: motionEasings.standard,
  reduced: true,
});

/** UX-DR103. Not reduced: the spec itself. Reduced: an opacity fade at `duration-quick` with no translate, scale, count-up, ring sweep or pulse (the
 * caller shows the end state of a count-up, a ring or a pulse at once). The same frozen object for every call. */
export function motionPlan(spec: MotionSpec, reduced: boolean): MotionSpec | ReducedPlan {
  return reduced ? REDUCED_PLAN : spec;
}

// ---------------------------------------------------------------------------
// Easing
// ---------------------------------------------------------------------------

/** The CSS cubic-bezier easing at progress `t` (0 to 1): solve x(s) = t for the curve parameter, then read y(s). */
export function cubicBezier(t: number, x1: number, y1: number, x2: number, y2: number): number {
  'worklet';
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;

  let s = t;
  for (let i = 0; i < 8; i++) {
    const x = ((ax * s + bx) * s + cx) * s - t;
    if (Math.abs(x) < 1e-6) return ((ay * s + by) * s + cy) * s;
    const slope = (3 * ax * s + 2 * bx) * s + cx;
    if (Math.abs(slope) < 1e-6) break;
    s -= x / slope;
  }
  let lo = 0;
  let hi = 1;
  s = t;
  for (let i = 0; i < 40; i++) {
    const x = ((ax * s + bx) * s + cx) * s;
    if (Math.abs(x - t) < 1e-6) break;
    if (x < t) lo = s;
    else hi = s;
    s = (lo + hi) / 2;
  }
  return ((ay * s + by) * s + cy) * s;
}

// ---------------------------------------------------------------------------
// Count-up
// ---------------------------------------------------------------------------

/** UX-DR104: the numeral `elapsedMs` into a count-up from `from` to `to` over `durationMs`, on the `ease-enter` curve (0, 0, 0, 1). Before the start it is
 * `from`, at or after the end `to`; a duration of 0 or less, or `from` equal to `to`, is `to` at once. Not rounded: the caller formats it. */
export function countUpValue(elapsedMs: number, from: number, to: number, durationMs: number): number {
  'worklet';
  // A non-finite input (a NaN from a bad clock or prop) must never reach the screen as the text "NaN": the final value is the safe answer.
  if (!Number.isFinite(elapsedMs) || !Number.isFinite(from) || !Number.isFinite(to) || !Number.isFinite(durationMs)) return to;
  if (durationMs <= 0 || from === to) return to;
  if (elapsedMs <= 0) return from;
  if (elapsedMs >= durationMs) return to;
  return from + (to - from) * cubicBezier(elapsedMs / durationMs, 0, 0, 0, 1);
}

/** What the count-up effect does on a run: `snap` shows the final value at once (Reduce Motion), `play` animates from 0, `skip` does nothing (this `runKey` was
 * already shown). `played` is the key to remember afterwards. Epic 32 review: Reduce Motion used to leave it unset, so turning the setting off later replayed
 * a numeral that had already been shown. */
export function countUpStep(
  played: string | number | null,
  runKey: string | number,
  reduceMotion: boolean,
): { readonly action: 'snap' | 'play' | 'skip'; readonly played: string | number | null } {
  if (reduceMotion) return { action: 'snap', played: runKey };
  if (played === runKey) return { action: 'skip', played };
  return { action: 'play', played: runKey };
}

// ---------------------------------------------------------------------------
// Finite pulse
// ---------------------------------------------------------------------------

export interface PulseLimit {
  readonly cycles: number;
  readonly maxMs: number;
}

export interface PulsePlan {
  /** Whole cycles that fit both limits. */
  readonly cycles: number;
  /** `cycles * cycleMs`; never more than `maxMs`. */
  readonly totalMs: number;
  readonly cycleMs: number;
}

/** UX-DR102 (WCAG 2.2.2): a pulse runs at most `limit.cycles` cycles or `limit.maxMs` ms, whichever is first. Only whole cycles run, so a cycle never stops
 * half way. After that the element holds its static end state. */
export function pulsePlan(limit: PulseLimit = PULSE_LIMIT, cycleMs: number = motionDurations.pulse): PulsePlan {
  const fit = cycleMs > 0 ? Math.floor(limit.maxMs / cycleMs) : 0;
  const cycles = Math.max(0, Math.min(limit.cycles, fit));
  return { cycles, totalMs: cycles * cycleMs, cycleMs };
}

/** The `interpolate` arguments that turn a progress running 0 to `cycles` into an opacity that swings 1, `low`, 1, `low`, ... and ends at 1. One native
 * animation then drives the whole pulse with no JavaScript between frames. */
export function pulseKeyframes(cycles: number, low: number): { inputRange: number[]; outputRange: number[] } {
  const whole = Math.max(0, Math.floor(cycles));
  if (whole === 0) return { inputRange: [0, 1], outputRange: [1, 1] };
  const inputRange: number[] = [];
  const outputRange: number[] = [];
  for (let step = 0; step <= whole * 2; step++) {
    inputRange.push(step / 2);
    outputRange.push(step % 2 === 0 ? 1 : low);
  }
  return { inputRange, outputRange };
}
