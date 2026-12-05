import { describe, expect, it } from 'vitest';

import { STEP_PROGRESS_SEGMENT_GAP, STEP_PROGRESS_SEGMENT_HEIGHT, stepProgress } from './stepProgress';

describe('stepProgress (Story 37.5, UX-DR54)', () => {
  it('fills the segments up to the step, from the start edge, and gives the progressbar value 1 to the total', () => {
    expect(stepProgress(1, 4)).toEqual({ step: 1, total: 4, segments: [true, false, false, false], value: { min: 1, max: 4, now: 1 } });
    expect(stepProgress(2, 4).segments).toEqual([true, true, false, false]);
    expect(stepProgress(3, 4).value).toEqual({ min: 1, max: 4, now: 3 });
    expect(stepProgress(4, 4).segments).toEqual([true, true, true, true]);
  });

  it('draws exactly `total` segments', () => {
    for (const total of [1, 2, 4, 6]) expect(stepProgress(1, total).segments).toHaveLength(total);
  });

  it('clamps a step below 1 or past the total, rounds a fraction down and counts a total below 1 as 1', () => {
    expect(stepProgress(0, 4).step).toBe(1);
    expect(stepProgress(-3, 4).step).toBe(1);
    expect(stepProgress(9, 4).step).toBe(4);
    expect(stepProgress(2.9, 4).step).toBe(2);
    expect(stepProgress(1, 0)).toEqual({ step: 1, total: 1, segments: [true], value: { min: 1, max: 1, now: 1 } });
    expect(stepProgress(1, 4.7).total).toBe(4);
  });

  it('survives a value that is not a number', () => {
    expect(stepProgress(Number.NaN, 4).step).toBe(1);
    expect(stepProgress(2, Number.NaN).total).toBe(1);
    expect(stepProgress(Number.POSITIVE_INFINITY, 4).step).toBe(1);
  });

  it('the segment is 4 high with a gap of 4', () => {
    expect(STEP_PROGRESS_SEGMENT_HEIGHT).toBe(4);
    expect(STEP_PROGRESS_SEGMENT_GAP).toBe(4);
  });
});
