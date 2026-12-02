import { motionDurations } from '@/constants/motion';
import { radiusTokens, spacingTokens } from '@/constants/tokens';
import type { TypographyName } from '@/constants/typography';
import { fontScaleBand } from '@/lib/a11y';
import type { ResolvedColors } from '@/lib/themeResolve';
import type { ButtonAccent } from '@/lib/ui/buttonSpec';

/**
 * Story 32.9 (UX-DR46, UX-DR155; DESIGN.md Components, "Segmented control"):
 * what a segmented control looks like. A pill track on `surface` with a
 * `border`; the selected segment is a `surface-raised` thumb with a 2-pt
 * `accent-fill` outline (an outline, not a fill, so a screen with a segmented
 * control and a primary button shows one filled accent element) and a
 * `body-strong` `text-primary` label; unselected segments are `text-secondary`.
 * The selection slides over `duration-quick`. Above a font scale of 1.3 it
 * stacks into radio rows.
 */

export interface SegmentedSpec {
  readonly trackBackground: string;
  readonly trackBorder: string;
  readonly trackRadius: number;
  readonly thumbBackground: string;
  readonly thumbBorder: string;
  readonly thumbBorderWidth: number;
  readonly selectedLabel: string;
  readonly selectedType: TypographyName;
  readonly unselectedLabel: string;
  readonly unselectedType: TypographyName;
  readonly slideMs: number;
  readonly ring: string;
}

export const SEGMENT_MIN_HEIGHT = Object.freeze({ ios: spacingTokens['touch-min'], android: spacingTokens['touch-min-android'] });
/** The track padding (spacing 1). */
export const SEGMENT_INSET = spacingTokens['1'];
/** The gap between side-by-side options: 8 between touch targets (epic 32 review fix; it was the 4-pt inset). */
export const SEGMENT_GAP = spacingTokens['touch-gap'];
/** A stacked radio row is a list row high. */
export const STACKED_ROW_MIN_HEIGHT = spacingTokens['row-min-height'];

export function segmentedSpec(colors: ResolvedColors, accent: Pick<ButtonAccent, 'fill'>): SegmentedSpec {
  return Object.freeze({
    trackBackground: colors.surface,
    trackBorder: colors.border,
    trackRadius: radiusTokens.pill,
    thumbBackground: colors.surfaceRaised,
    thumbBorder: accent.fill,
    thumbBorderWidth: 2,
    selectedLabel: colors.textPrimary,
    selectedType: 'body-strong',
    unselectedLabel: colors.textSecondary,
    unselectedType: 'body',
    slideMs: motionDurations.quick,
    ring: colors.textPrimary,
  });
}

/** The visible option height: 44 on iOS, 48 on Android. Options sit side by side, so the 48-pt Android hit area is the option itself rather than a hit
 * slop that would overlap its neighbours. */
export function segmentMinHeight(platform: string): number {
  return platform === 'android' ? SEGMENT_MIN_HEIGHT.android : SEGMENT_MIN_HEIGHT.ios;
}

/** The width of one option in a row, given the track's frame width: less its 1-pt border, its padding and the gaps. Never negative; 0 with no options. */
export function segmentWidth(trackWidth: number, count: number): number {
  if (!(count > 0) || !Number.isFinite(trackWidth)) return 0;
  const inner = trackWidth - 2 - 2 * SEGMENT_INSET - SEGMENT_GAP * (count - 1);
  return Math.max(0, inner / count);
}

/** The index of the selected option, or -1 when `value` matches none (then nothing is drawn or announced as selected, as before the rewrite). */
export function selectedSegmentIndex(options: readonly { readonly value: string }[], value: string): number {
  return options.findIndex((option) => option.value === value);
}

export type SegmentedLayout = 'row' | 'stack';

/** UX-DR155: above a font scale of 1.3 the options stack into radio rows (1.3 itself does not). */
export function segmentedLayout(fontScale: number): SegmentedLayout {
  return fontScaleBand(fontScale).stack ? 'stack' : 'row';
}

/** A screen reader hears the role (`tab` in a row, `radio` when stacked), the selected state and the position. */
export function segmentRole(layout: SegmentedLayout): 'tab' | 'radio' {
  return layout === 'stack' ? 'radio' : 'tab';
}

/** The container role: a tab list in a row, a radio group when stacked. */
export function segmentedContainerRole(layout: SegmentedLayout): 'tablist' | 'radiogroup' {
  return layout === 'stack' ? 'radiogroup' : 'tablist';
}

/** The 1-based position the "1 of 3" hint speaks. */
export function segmentPosition(index: number, count: number): { index: number; count: number } {
  return { index: index + 1, count };
}

/** Story 36.2: what a segment's accessibility hint says. With the group's name (the label above the control, "Appearance") it is the name, then the position ("Appearance.
 * 1 of 3"), so a screen reader ties each option to its heading; without one it is the position alone, as before. The two parts are separate catalogue strings. */
export function segmentHint(position: string, groupLabel: string | undefined): string {
  return groupLabel ? `${groupLabel}. ${position}` : position;
}

/** The thumb's start offset for an option, in points, given the width of one option. In a right-to-left layout it runs the other way. */
export function thumbOffset(index: number, optionWidth: number, rtl: boolean): number {
  const offset = index * optionWidth;
  return rtl ? 0 - offset : offset;
}
