import { spacingTokens } from '@/constants/tokens';
import type { ResolvedColors } from '@/lib/themeResolve';
import type { ButtonAccent } from '@/lib/ui/buttonSpec';

/**
 * Story 37.1 (UX-DR53; DESIGN.md Components, "Option row"): what the row variant of the option row looks like, as data. The row is `min-height` 64 (the language rows ask for
 * 72), inset by `screen-margin`, with a divider in `border`. Selected: a `check` (24, `text-primary`) at the end edge and a 2-point `accent-fill` underline in place of the
 * divider; unselected shows no mark; the check is what survives a monochrome or high-contrast display. Pressed: the `surface` background. The underline always lives in a
 * 2-point slot, so selecting a row changes neither its height nor the width of its border (the epic's rule). The ladder (MA-07) and grid (MA-06) variants are Story 37.6's.
 * Pure: no react-native import.
 */

export const OPTION_ROW_MIN_HEIGHT = spacingTokens['option-row-height'];
/** The language rows (headline names) are at least this high. */
export const OPTION_ROW_LANGUAGE_MIN_HEIGHT = 72;
/** The slot the divider or the underline is drawn in: the selected underline fills it, the 1-point divider sits in it, so nothing moves on selection. */
export const OPTION_ROW_UNDERLINE_SLOT = 2;
export const OPTION_ROW_DIVIDER_WIDTH = 1;
export const OPTION_ROW_UNDERLINE_WIDTH = 2;

export interface OptionRowSpec {
  readonly paddingHorizontal: number;
  readonly underlineSlot: number;
  /** The drawn line's height inside the slot and its colour. */
  readonly lineHeight: number;
  readonly lineColor: string;
  /** The check is drawn only when selected. */
  readonly showsCheck: boolean;
  readonly checkColor: 'text-primary';
  readonly pressedBackground: string;
  readonly background: string;
}

export function optionRowSpec(selected: boolean, colors: ResolvedColors, accent: Pick<ButtonAccent, 'fill'>): OptionRowSpec {
  return Object.freeze({
    paddingHorizontal: spacingTokens['screen-margin'],
    underlineSlot: OPTION_ROW_UNDERLINE_SLOT,
    lineHeight: selected ? OPTION_ROW_UNDERLINE_WIDTH : OPTION_ROW_DIVIDER_WIDTH,
    lineColor: selected ? accent.fill : colors.border,
    showsCheck: selected,
    checkColor: 'text-primary',
    pressedBackground: colors.surface,
    background: 'transparent',
  });
}

/** The row's minimum height: the shared 64 by default, 72 for a row whose title is a headline. */
export function optionRowMinHeight(titleIsHeadline: boolean): number {
  return titleIsHeadline ? OPTION_ROW_LANGUAGE_MIN_HEIGHT : OPTION_ROW_MIN_HEIGHT;
}
