import { describe, expect, it } from 'vitest';

import { ICON_NAMES, ICON_SIZES } from '@/constants/icons';
import { contrastRatio } from '@/lib/color-contrast';
import { resolveColors, type Scheme } from '@/lib/themeResolve';
import { TIMELINE_GLYPH_SIZE, TIMELINE_LINE_WIDTH, TIMELINE_NODE_SIZE, TIMELINE_NODE_STATES, TIMELINE_PULSE_LOW, timelineLineColor, timelineNodeSpec } from './timelineSpec';

// Story 36.11 (UX-DR61): the timeline node look as data, over both themes.

const SCHEMES: readonly Scheme[] = ['dark', 'light'];

describe('timeline nodes (DESIGN timeline)', () => {
  it('24-point nodes, a 2-point line in border-strong and a 16-point glyph', () => {
    expect(TIMELINE_NODE_SIZE).toBe(24);
    expect(TIMELINE_LINE_WIDTH).toBe(2);
    expect(ICON_SIZES[TIMELINE_GLYPH_SIZE]).toBe(16);
    for (const scheme of SCHEMES) {
      const colors = resolveColors(scheme);
      expect(timelineLineColor(colors)).toBe(colors.borderStrong);
    }
  });

  it('the five states are pending, active, success, failure and neutral', () => {
    expect([...TIMELINE_NODE_STATES]).toEqual(['pending', 'active', 'success', 'failure', 'neutral']);
  });

  it.each(SCHEMES)('%s: pending is an outline with no glyph; the others are filled with a glyph, so a node is never colour alone', (scheme) => {
    const colors = resolveColors(scheme);
    const pending = timelineNodeSpec('pending', colors);
    expect(pending.fill).toBeNull();
    expect(pending.border).toBe(colors.borderStrong);
    expect(pending.glyph).toBeNull();
    for (const state of ['active', 'success', 'failure', 'neutral'] as const) {
      const spec = timelineNodeSpec(state, colors);
      expect(spec.fill, state).not.toBeNull();
      expect(spec.glyph, state).not.toBeNull();
      expect(ICON_NAMES).toContain(spec.glyph);
    }
  });

  it.each(SCHEMES)('%s: the fills are action violet, success green, danger red and neutral, with hourglass, check, x and check', (scheme) => {
    const colors = resolveColors(scheme);
    expect(timelineNodeSpec('active', colors)).toMatchObject({ fill: colors.status.action.fill, glyph: 'hourglass', glyphColor: colors.status.action.onFill });
    expect(timelineNodeSpec('success', colors)).toMatchObject({ fill: colors.status.success.fill, glyph: 'check' });
    expect(timelineNodeSpec('failure', colors)).toMatchObject({ fill: colors.status.danger.fill, glyph: 'x' });
    expect(timelineNodeSpec('neutral', colors)).toMatchObject({ fill: colors.status.neutral.fill, glyph: 'check' });
  });

  it.each(SCHEMES)('%s: only the active node pulses, and the glyph reads on its fill (at least 3:1) and the fill on the background (at least 3:1)', (scheme) => {
    const colors = resolveColors(scheme);
    for (const state of TIMELINE_NODE_STATES) {
      const spec = timelineNodeSpec(state, colors);
      expect(spec.pulses, state).toBe(state === 'active');
      if (spec.fill !== null && spec.glyphColor !== null) {
        expect(contrastRatio(spec.glyphColor, spec.fill), `${state} glyph`).toBeGreaterThanOrEqual(3);
        expect(contrastRatio(spec.fill, colors.background), `${state} fill`).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it('the failure node is the only danger node, and the pulse low point is the shared 0.6', () => {
    const colors = resolveColors('light');
    expect(TIMELINE_NODE_STATES.filter((state) => timelineNodeSpec(state, colors).fill === colors.status.danger.fill)).toEqual(['failure']);
    expect(TIMELINE_PULSE_LOW).toBe(0.6);
  });

  it('returns the same frozen object each time for one colour set', () => {
    const colors = resolveColors('dark');
    expect(timelineNodeSpec('active', colors)).toBe(timelineNodeSpec('active', colors));
    expect(Object.isFrozen(timelineNodeSpec('success', colors))).toBe(true);
  });
});
