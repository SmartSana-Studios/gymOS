import { describe, expect, it } from 'vitest';

import { designSpineBlock } from '@/lib/designSpine.testsupport';

import { MIN_PULSE_CYCLE_MS, motionDurations, motionEasings, PULSE_LIMIT, PULSES } from './motion';

// Story 32.8 AC 1: the motion constants and the DESIGN.md `motion` block must agree name for name and value for value.

const spine = designSpineBlock('motion');

function ms(value: string): number {
  const match = /^(\d+)ms$/.exec(value);
  if (!match) throw new Error(`Not a ms value: ${value}`);
  return Number(match[1]);
}

function bezier(value: string): number[] {
  const match = /^cubic-bezier\(([^)]*)\)$/.exec(value);
  if (!match) throw new Error(`Not a cubic-bezier: ${value}`);
  return match[1].split(',').map((n) => Number(n.trim()));
}

describe('motion constants match the DESIGN.md frontmatter', () => {
  it('durations: same names and same values, in milliseconds', () => {
    const durations = Object.fromEntries(
      Object.entries(spine)
        .filter(([key]) => key.startsWith('duration-'))
        .map(([key, value]) => [key.slice('duration-'.length), ms(value)]),
    );
    expect(durations).toEqual(motionDurations);
  });

  it('the story values: instant 100, quick 180, base 280, slow 480, skeleton 1200, count-up 700, pulse 1600', () => {
    expect(motionDurations).toEqual({ instant: 100, quick: 180, base: 280, slow: 480, skeleton: 1200, 'count-up': 700, pulse: 1600 });
  });

  it('easings: same names and the same four numbers', () => {
    const easings = Object.fromEntries(
      Object.entries(spine)
        .filter(([key]) => key.startsWith('ease-'))
        .map(([key, value]) => [key.slice('ease-'.length), bezier(value)]),
    );
    expect(easings).toEqual(Object.fromEntries(Object.entries(motionEasings).map(([k, v]) => [k, [...v]])));
    expect(motionEasings.standard).toEqual([0.2, 0, 0, 1]);
    expect(motionEasings.enter).toEqual([0, 0, 0, 1]);
    expect(motionEasings.exit).toEqual([0.3, 0, 1, 1]);
  });

  it('the block has no key this file does not know about', () => {
    const known = new Set([
      ...Object.keys(motionDurations).map((k) => `duration-${k}`),
      ...Object.keys(motionEasings).map((k) => `ease-${k}`),
      'reduced',
      'pulse-limit',
    ]);
    expect(Object.keys(spine).filter((key) => !known.has(key))).toEqual([]);
  });

  it('the reduced rule and the pulse limit read as the code implements them', () => {
    expect(spine.reduced).toContain('opacity only');
    expect(spine.reduced).toContain('duration-quick');
    expect(spine['pulse-limit']).toBe('three cycles or 5 s, then static; re-armed on a state change');
    expect(PULSE_LIMIT).toEqual({ cycles: 3, maxMs: 5000 });
  });
});

describe('pulse constants (UX-DR102)', () => {
  it('the swing lows are the ones DESIGN gives: brackets 0.6, at-risk outline 0.45, skeleton 0.5', () => {
    expect(PULSES.brackets.low).toBe(0.6);
    expect(PULSES.atRiskOutline.low).toBe(0.45);
    expect(PULSES.skeleton.low).toBe(0.5);
    expect(PULSES.node.low).toBe(0.6);
  });

  it('every pulse flashes at most once a second (a full cycle is at least 1000 ms)', () => {
    for (const [name, pulse] of Object.entries(PULSES)) {
      expect(pulse.cycleMs, name).toBeGreaterThanOrEqual(MIN_PULSE_CYCLE_MS);
      expect(1000 / pulse.cycleMs, name).toBeLessThanOrEqual(1);
    }
  });

  it('the skeleton cycle and the pulse cycle are the two DESIGN durations', () => {
    expect(PULSES.skeleton.cycleMs).toBe(motionDurations.skeleton);
    expect(PULSES.brackets.cycleMs).toBe(motionDurations.pulse);
  });
});
