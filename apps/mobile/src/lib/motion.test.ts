import { describe, expect, it } from 'vitest';

import { motionDurations, motionEasings, PULSE_LIMIT, PULSES } from '@/constants/motion';

import { countUpStep, countUpValue, cubicBezier, MOTION_KINDS, motionPlan, pulseKeyframes, pulsePlan, type MotionSpec } from './motion';

// Story 32.8 AC 1 and 2: the reduced-motion plan, the finite pulse and the count-up value, all pure.

const SPECS: Record<(typeof MOTION_KINDS)[number], MotionSpec> = {
  fade: { kind: 'fade', durationMs: motionDurations.base, easing: motionEasings.enter },
  slide: { kind: 'slide', durationMs: motionDurations.base, easing: motionEasings.standard, translateX: 24, translateY: 0 },
  scale: { kind: 'scale', durationMs: motionDurations.base, easing: motionEasings.enter, from: 0.96, to: 1 },
  'count-up': { kind: 'count-up', durationMs: motionDurations['count-up'], easing: motionEasings.enter, from: 0, to: 12 },
  'ring-sweep': { kind: 'ring-sweep', durationMs: motionDurations.slow, easing: motionEasings.standard, from: 0, to: 1 },
  pulse: { kind: 'pulse', durationMs: motionDurations.pulse, easing: motionEasings.standard, low: 0.6, cycles: 3 },
};

describe('motionPlan', () => {
  it('covers every motion kind in the test table', () => {
    expect(Object.keys(SPECS).sort()).toEqual([...MOTION_KINDS].sort());
  });

  for (const kind of MOTION_KINDS) {
    it(`${kind}: not reduced returns the spec itself`, () => {
      expect(motionPlan(SPECS[kind], false)).toBe(SPECS[kind]);
    });

    it(`${kind}: reduced is an opacity fade at duration-quick and nothing else`, () => {
      const plan = motionPlan(SPECS[kind], true);
      expect(plan.kind).toBe('fade');
      expect(plan.durationMs).toBe(motionDurations.quick);
      expect(plan).not.toHaveProperty('translateX');
      expect(plan).not.toHaveProperty('translateY');
      expect(plan).not.toHaveProperty('from');
      expect(plan).not.toHaveProperty('to');
      expect(plan).not.toHaveProperty('low');
      expect(plan).not.toHaveProperty('cycles');
    });
  }

  it('reduced is one frozen object for every call', () => {
    expect(motionPlan(SPECS.slide, true)).toBe(motionPlan(SPECS.pulse, true));
    expect(Object.isFrozen(motionPlan(SPECS.slide, true))).toBe(true);
  });
});

describe('cubicBezier', () => {
  it('is 0 at the start and 1 at the end for every easing', () => {
    for (const [x1, y1, x2, y2] of Object.values(motionEasings)) {
      expect(cubicBezier(0, x1, y1, x2, y2)).toBe(0);
      expect(cubicBezier(1, x1, y1, x2, y2)).toBe(1);
      expect(cubicBezier(-1, x1, y1, x2, y2)).toBe(0);
      expect(cubicBezier(2, x1, y1, x2, y2)).toBe(1);
    }
  });

  it('is monotonic and decelerates for ease-enter (0, 0, 0, 1)', () => {
    let last = 0;
    for (let i = 1; i <= 100; i++) {
      const y = cubicBezier(i / 100, 0, 0, 0, 1);
      expect(y).toBeGreaterThanOrEqual(last);
      last = y;
    }
    // Decelerate: most of the way is covered early. x(s) = s^3 and y(s) = 3s^2 - 2s^3 here, so at x = 0.5 y is 3*0.5^(2/3) - 1 = 0.8899.
    expect(cubicBezier(0.5, 0, 0, 0, 1)).toBeCloseTo(0.88988, 4);
  });

  it('is linear for the identity curve (0.25 ... on the diagonal)', () => {
    expect(cubicBezier(0.3, 1 / 3, 1 / 3, 2 / 3, 2 / 3)).toBeCloseTo(0.3, 4);
  });
});

describe('countUpValue (UX-DR104)', () => {
  it('is `from` at 0 and before, `to` at the end and after', () => {
    expect(countUpValue(0, 0, 12, 700)).toBe(0);
    expect(countUpValue(-50, 0, 12, 700)).toBe(0);
    expect(countUpValue(700, 0, 12, 700)).toBe(12);
    expect(countUpValue(5000, 0, 12, 700)).toBe(12);
  });

  it('is on the ease-enter curve in the middle: 89% of the way at half time', () => {
    expect(countUpValue(350, 0, 12, 700)).toBeCloseTo(12 * 0.88988, 3);
    expect(countUpValue(350, 10, 20, 700)).toBeCloseTo(10 + 10 * 0.88988, 3);
  });

  it('is the final value at once for a duration of 0 (or less)', () => {
    expect(countUpValue(0, 0, 12, 0)).toBe(12);
    expect(countUpValue(100, 0, 12, -5)).toBe(12);
  });

  it('is the final value when from equals to', () => {
    expect(countUpValue(0, 7, 7, 700)).toBe(7);
    expect(countUpValue(350, 7, 7, 700)).toBe(7);
  });

  it('never overshoots', () => {
    for (let ms = 0; ms <= 700; ms += 7) {
      const v = countUpValue(ms, 0, 100, 700);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(100);
    }
  });

  it('is the final value, never NaN, for a non-finite input', () => {
    expect(countUpValue(Number.NaN, 0, 12, 700)).toBe(12);
    expect(countUpValue(100, Number.NaN, 12, 700)).toBe(12);
    expect(countUpValue(100, 0, 12, Number.NaN)).toBe(12);
  });

  // Epic 32 review: a numeral shown under Reduce Motion is a numeral shown; turning the setting off afterwards must not replay it.
  it('countUpStep plays once per run key and skips a re-render of the same key', () => {
    const first = countUpStep(null, 'a', false);
    expect(first).toEqual({ action: 'play', played: 'a' });
    expect(countUpStep(first.played, 'a', false).action).toBe('skip');
    expect(countUpStep('a', 'b', false)).toEqual({ action: 'play', played: 'b' });
  });

  it('countUpStep snaps under Reduce Motion, remembers the key, and does not replay when the setting goes off (the reviewed defect)', () => {
    const reduced = countUpStep(null, 'a', true);
    expect(reduced).toEqual({ action: 'snap', played: 'a' });
    expect(countUpStep(reduced.played, 'a', false).action).toBe('skip');
    expect(countUpStep(reduced.played, 'b', false).action).toBe('play');
  });

  it('carries the worklet directive so it can run on the UI thread', () => {
    expect(countUpValue.toString()).toContain('worklet');
    expect(cubicBezier.toString()).toContain('worklet');
  });
});

describe('pulsePlan (UX-DR102, WCAG 2.2.2)', () => {
  it('the app plan is three cycles of 1600 ms, 4800 ms, inside both limits', () => {
    const plan = pulsePlan();
    expect(plan.cycles).toBe(3);
    expect(plan.cycleMs).toBe(1600);
    expect(plan.totalMs).toBe(4800);
    expect(plan.totalMs).toBeLessThanOrEqual(PULSE_LIMIT.maxMs);
  });

  it('whichever limit comes first wins', () => {
    expect(pulsePlan({ cycles: 3, maxMs: 5000 }, 1000).cycles).toBe(3); // cycle limit first
    expect(pulsePlan({ cycles: 3, maxMs: 5000 }, 2000).cycles).toBe(2); // time limit first, whole cycles only
    expect(pulsePlan({ cycles: 3, maxMs: 5000 }, 6000).cycles).toBe(0); // one cycle would pass 5 s
    expect(pulsePlan({ cycles: 3, maxMs: 5000 }, 0).cycles).toBe(0);
  });

  it('every pulse constant fits the limit with its own cycle length', () => {
    for (const [name, pulse] of Object.entries(PULSES)) {
      const plan = pulsePlan(PULSE_LIMIT, pulse.cycleMs);
      expect(plan.totalMs, name).toBeLessThanOrEqual(PULSE_LIMIT.maxMs);
      expect(plan.cycles, name).toBeLessThanOrEqual(PULSE_LIMIT.cycles);
    }
  });
});

describe('pulseKeyframes', () => {
  it('swings 1, low, 1 per cycle and ends at 1 (the static end state)', () => {
    const { inputRange, outputRange } = pulseKeyframes(3, 0.6);
    expect(inputRange).toEqual([0, 0.5, 1, 1.5, 2, 2.5, 3]);
    expect(outputRange).toEqual([1, 0.6, 1, 0.6, 1, 0.6, 1]);
    expect(outputRange[outputRange.length - 1]).toBe(1);
  });

  it('never goes below the low point', () => {
    for (const pulse of Object.values(PULSES)) {
      expect(Math.min(...pulseKeyframes(3, pulse.low).outputRange)).toBe(pulse.low);
    }
  });

  it('zero cycles is a flat 1 that interpolate still accepts (two points)', () => {
    expect(pulseKeyframes(0, 0.6)).toEqual({ inputRange: [0, 1], outputRange: [1, 1] });
  });
});
