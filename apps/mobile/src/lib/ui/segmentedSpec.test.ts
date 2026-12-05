import { describe, expect, it, vi } from 'vitest';

import { resolveAccent } from '@/lib/accent';
import { ACCENT_FIXTURES, fixtureHex } from '@/lib/accentFixtures';
import { contrastRatio } from '@/lib/color-contrast';
import { resolveColors, type ResolvedColors, type Scheme } from '@/lib/themeResolve';
import { motionDurations } from '@/constants/motion';
import {
  SEGMENT_GAP,
  SEGMENT_INSET,
  segmentedContainerRole,
  segmentedLayout,
  segmentedSpec,
  segmentMinHeight,
  segmentPosition,
  segmentRole,
  segmentWidth,
  segmentHint,
  selectedSegmentIndex,
  STACKED_ROW_MIN_HEIGHT,
  thumbOffset,
} from './segmentedSpec';

// Story 32.9 AC 4: the segmented control look, the stacking rule and the spoken position. `react-native` is mocked: a11y.ts (fontScaleBand) imports it.
vi.mock('react-native', () => ({ AccessibilityInfo: {}, findNodeHandle: () => null }));

const SCHEMES: readonly Scheme[] = ['dark', 'light'];
const GROUNDS = (c: ResolvedColors) => [c.background, c.surface, c.surfaceRaised];

describe('segmentHint (Story 36.2)', () => {
  it('is the position alone without a group name, and the name then the position with one', () => {
    expect(segmentHint('1 of 3', undefined)).toBe('1 of 3');
    expect(segmentHint('1 of 3', '')).toBe('1 of 3');
    expect(segmentHint('3 of 3', 'Appearance')).toBe('Appearance. 3 of 3');
  });
});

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

  // Epic 32 review: options in a row sit 8 apart (the epic's gap between touch targets), not at the 4-pt track padding.
  it('the gap between side-by-side options is the 8-pt touch gap', () => {
    expect(SEGMENT_GAP).toBe(8);
    expect(SEGMENT_INSET).toBe(4);
  });

  it('one option width is the track less its border, its padding and the gaps, shared by the options', () => {
    // 1-pt border each side (2) + padding each side (8) + two gaps of 8 (16) = 26 off a 326 track, three options.
    expect(segmentWidth(326, 3)).toBe(100);
    expect(segmentWidth(100 + 2 + 8, 1)).toBe(100);
    // The thumb for option i starts i * (width + gap) from the first option.
    expect(thumbOffset(2, segmentWidth(326, 3) + SEGMENT_GAP, false)).toBe(216);
  });

  it('no options, a NaN width or a track too narrow gives a width of 0, never NaN, Infinity or a negative', () => {
    expect(segmentWidth(300, 0)).toBe(0);
    expect(segmentWidth(Number.NaN, 3)).toBe(0);
    expect(segmentWidth(Number.POSITIVE_INFINITY, 3)).toBe(0);
    expect(segmentWidth(10, 4)).toBe(0);
  });

  it('a value that matches no option selects nothing (-1), not the first option', () => {
    const options = [{ value: 'a' }, { value: 'b' }, { value: 'c' }];
    expect(selectedSegmentIndex(options, 'b')).toBe(1);
    expect(selectedSegmentIndex(options, 'zzz')).toBe(-1);
    expect(selectedSegmentIndex([], 'a')).toBe(-1);
  });
});
