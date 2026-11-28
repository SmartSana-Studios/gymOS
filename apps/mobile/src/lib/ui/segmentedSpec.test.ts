import { describe, expect, it, vi } from 'vitest';

import { resolveAccent } from '@/lib/accent';
import { ACCENT_FIXTURES, fixtureHex } from '@/lib/accentFixtures';
import { contrastRatio } from '@/lib/color-contrast';
import { resolveColors, type ResolvedColors, type Scheme } from '@/lib/themeResolve';
import { motionDurations } from '@/constants/motion';
import {
  segmentedContainerRole,
  segmentedLayout,
  segmentedSpec,
  segmentMinHeight,
  segmentPosition,
  segmentRole,
  STACKED_ROW_MIN_HEIGHT,
  thumbOffset,
} from './segmentedSpec';

// Story 32.9 AC 4: the segmented control look, the stacking rule and the spoken position. `react-native` is mocked: a11y.ts (fontScaleBand) imports it.
vi.mock('react-native', () => ({ AccessibilityInfo: {}, findNodeHandle: () => null }));

const SCHEMES: readonly Scheme[] = ['dark', 'light'];
const GROUNDS = (c: ResolvedColors) => [c.background, c.surface, c.surfaceRaised];

describe('segmentedSpec (UX-DR46)', () => {
  it('is a pill track on surface with a border; the selected thumb is surface-raised with a 2-pt accent-fill outline', () => {
    for (const scheme of SCHEMES) {
      const colors = resolveColors(scheme);
      for (const fixture of ACCENT_FIXTURES) {
        const accent = resolveAccent(fixtureHex(fixture.rgb), scheme);
        const s = segmentedSpec(colors, accent);
        expect(s.trackBackground).toBe(colors.surface);
        expect(s.trackBorder).toBe(colors.border);
        expect(s.trackRadius).toBe(9999);
        expect(s.thumbBackground).toBe(colors.surfaceRaised);
        expect(s.thumbBorder).toBe(accent.fill);
        expect(s.thumbBorderWidth).toBe(2);
      }
    }
  });

  it('selected is text-primary in body-strong, unselected text-secondary', () => {
    for (const scheme of SCHEMES) {
      const colors = resolveColors(scheme);
      const s = segmentedSpec(colors, resolveAccent(null, scheme));
      expect(s.selectedLabel).toBe(colors.textPrimary);
      expect(s.selectedType).toBe('body-strong');
      expect(s.unselectedLabel).toBe(colors.textSecondary);
    }
  });

  it('the selection is an outline, not an accent fill: no part of the spec fills with the accent', () => {
    const colors = resolveColors('dark');
    const accent = resolveAccent('#E0971F', 'dark');
    const s = segmentedSpec(colors, accent);
    expect(s.thumbBackground).not.toBe(accent.fill);
    expect(s.trackBackground).not.toBe(accent.fill);
  });

  it('slides over duration-quick', () => {
    expect(segmentedSpec(resolveColors('dark'), resolveAccent(null, 'dark')).slideMs).toBe(motionDurations.quick);
    expect(motionDurations.quick).toBe(180);
  });

  it('labels and the thumb outline pass the floors in both themes for all ten fixtures', () => {
    for (const scheme of SCHEMES) {
      const colors = resolveColors(scheme);
      for (const fixture of ACCENT_FIXTURES) {
        const s = segmentedSpec(colors, resolveAccent(fixtureHex(fixture.rgb), scheme));
        expect(contrastRatio(s.selectedLabel, s.thumbBackground)).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(s.unselectedLabel, s.trackBackground)).toBeGreaterThanOrEqual(4.5);
        for (const ground of GROUNDS(colors)) expect(contrastRatio(s.thumbBorder, ground), `${fixture.name} ${scheme}`).toBeGreaterThanOrEqual(3);
      }
    }
  });
});

describe('size, stacking and spoken position (UX-DR155, UX-DR156)', () => {
  it('an option is at least 44 on iOS and 48 on Android', () => {
    expect(segmentMinHeight('ios')).toBe(44);
    expect(segmentMinHeight('android')).toBe(48);
    expect(segmentMinHeight('web')).toBe(44);
  });

  it('stacks into radio rows above a font scale of 1.3, not at it', () => {
    expect(segmentedLayout(1)).toBe('row');
    expect(segmentedLayout(1.3)).toBe('row');
    expect(segmentedLayout(1.31)).toBe('stack');
    expect(segmentedLayout(2)).toBe('stack');
    expect(STACKED_ROW_MIN_HEIGHT).toBe(56);
  });

  it('a row is a tab list of tabs and a stack is a radio group of radios', () => {
    expect(segmentedContainerRole('row')).toBe('tablist');
    expect(segmentRole('row')).toBe('tab');
    expect(segmentedContainerRole('stack')).toBe('radiogroup');
    expect(segmentRole('stack')).toBe('radio');
  });

  it('speaks "1 of 3": a 1-based position and the count', () => {
    expect(segmentPosition(0, 3)).toEqual({ index: 1, count: 3 });
    expect(segmentPosition(2, 3)).toEqual({ index: 3, count: 3 });
  });

  it('the thumb offset runs toward the end edge, and the other way in a right-to-left layout', () => {
    expect(thumbOffset(2, 100, false)).toBe(200);
    expect(thumbOffset(2, 100, true)).toBe(-200);
    expect(thumbOffset(0, 100, true)).toBe(0);
  });
});
