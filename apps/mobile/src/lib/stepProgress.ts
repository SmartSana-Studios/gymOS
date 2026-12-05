/**
 * Story 37.5 (UX-DR54; DESIGN "Step progress", EXPERIENCE `step-progress`): what the onboarding step indicator shows, as plain functions. The indicator is four segments and one
 * label "Step n of 4" (one ICU message with `step` and `total`), drawn by `components/ui/ProgressSteps.tsx` on the four step screens only (the profile, goal, experience and
 * plan steps). Pure: no react-native import.
 */

/** DESIGN `step-progress`: the segments are 4 high with a gap of 4 (the `spacing.1` step) and pill caps. */
export const STEP_PROGRESS_SEGMENT_HEIGHT = 4;
export const STEP_PROGRESS_SEGMENT_GAP = 4;

export interface StepProgressModel {
  /** The step, clamped to 1 through `total`. */
  readonly step: number;
  /** The number of segments, at least 1. */
  readonly total: number;
  /** One flag per segment, from the start edge: true up to and including the step. */
  readonly segments: readonly boolean[];
  /** The `progressbar` value for assistive technology: 1 to `total`, now the step. */
  readonly value: { readonly min: 1; readonly max: number; readonly now: number };
}

/** A fraction rounds down, a total below 1 counts as 1, a step below 1 as 1 and one past the total as the total; a value that is not a finite number counts as 1. */
function whole(value: number): number {
  return Number.isFinite(value) ? Math.floor(value) : 1;
}

export function stepProgress(step: number, total: number): StepProgressModel {
  const count = Math.max(1, whole(total));
  const current = Math.min(count, Math.max(1, whole(step)));
  return Object.freeze({
    step: current,
    total: count,
    segments: Object.freeze(Array.from({ length: count }, (_, index) => index < current)),
    value: Object.freeze({ min: 1 as const, max: count, now: current }),
  });
}
