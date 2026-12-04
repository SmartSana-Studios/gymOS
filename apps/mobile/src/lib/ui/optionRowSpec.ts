import { radiusTokens, spacingTokens } from '@/constants/tokens';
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

/**
 * Story 37.6 (UX-DR53, UX-DR112, UX-DR113; DESIGN "Option row", grid and ladder variants): the two other variants of the option row, as data. Both keep the row's rules: a tap
 * selects and the caller never deselects, selecting never changes the size of the control or moves its content, and the `check` repeats the selection so colour is never the only
 * signal. The accent is the platform's on the onboarding screens.
 */

/** Grid (MA-06): the tile's least height, its glyph (the 48-point size `xl`), its outline widths and its radius token (`lg`). */
export const OPTION_GRID_MIN_HEIGHT = 112;
export const OPTION_GRID_GLYPH_SIZE = 'xl';
export const OPTION_GRID_REST_BORDER = 1;
export const OPTION_GRID_SELECTED_BORDER = 2;
export const OPTION_GRID_RADIUS = radiusTokens.lg;
export const OPTION_GRID_PADDING = spacingTokens['4'];
/** The check's offset from the tile's end-top corner. */
export const OPTION_GRID_CHECK_INSET = spacingTokens['2'];

export interface OptionGridSpec {
  readonly minHeight: number;
  readonly radius: number;
  readonly background: string;
  readonly pressedBackground: string;
  readonly borderWidth: number;
  readonly borderColor: string;
  /** The tile's inner padding: the 1-point rest border gives its extra point back here, so the content never moves when the border becomes 2 points. */
  readonly padding: number;
  readonly glyphWeight: 'regular' | 'fill';
  readonly showsCheck: boolean;
  readonly checkColor: 'text-primary';
}

export function optionGridSpec(selected: boolean, colors: ResolvedColors, accent: Pick<ButtonAccent, 'fill'> & { readonly muted: string }): OptionGridSpec {
  const borderWidth = selected ? OPTION_GRID_SELECTED_BORDER : OPTION_GRID_REST_BORDER;
  return Object.freeze({
    minHeight: OPTION_GRID_MIN_HEIGHT,
    radius: OPTION_GRID_RADIUS,
    background: selected ? accent.muted : colors.surface,
    pressedBackground: selected ? accent.muted : colors.surfaceRaised,
    borderWidth,
    borderColor: selected ? accent.fill : colors.border,
    padding: OPTION_GRID_PADDING + OPTION_GRID_SELECTED_BORDER - borderWidth,
    glyphWeight: selected ? 'fill' : 'regular',
    showsCheck: selected,
    checkColor: 'text-primary',
  });
}

/** Ladder (MA-07): the node column the glyphs and the line share, the line's width, and how far the line stops short of a glyph. */
export const OPTION_LADDER_NODE_WIDTH = 40;
export const OPTION_LADDER_LINE_WIDTH = 2;
export const OPTION_LADDER_NODE_GAP = 4;
/** The ladder sits in the screen's own column (the form frame already insets it), so a rung adds only a little padding for its pressed ground. */
export const OPTION_LADDER_PADDING_HORIZONTAL = spacingTokens['2'];

export interface OptionLadderSpec {
  readonly paddingHorizontal: number;
  readonly nodeWidth: number;
  readonly lineWidth: number;
  readonly lineColor: string;
  /** The line's offset from the start edge of the node column, so it runs through the middle. */
  readonly lineStart: number;
  /** The quiet ground behind a glyph that the line stops short of, and the padding that makes it stop `OPTION_LADDER_NODE_GAP` away. */
  readonly nodeBackground: string;
  /** The same ground while the rung is pressed (the rung shows the surface colour). */
  readonly nodePressedBackground: string;
  readonly nodeGap: number;
  /** The line runs on past the rung's content into the underline slot, so the line has no gap between two rungs. */
  readonly lineBleed: number;
  /** The same selected and rest look as the row variant: the 2-point accent underline and the check. */
  readonly row: OptionRowSpec;
}

export function optionLadderSpec(selected: boolean, colors: ResolvedColors, accent: Pick<ButtonAccent, 'fill'>): OptionLadderSpec {
  const row = optionRowSpec(selected, colors, accent);
  return Object.freeze({
    paddingHorizontal: OPTION_LADDER_PADDING_HORIZONTAL,
    nodeWidth: OPTION_LADDER_NODE_WIDTH,
    lineWidth: OPTION_LADDER_LINE_WIDTH,
    lineColor: colors.borderStrong,
    lineStart: (OPTION_LADDER_NODE_WIDTH - OPTION_LADDER_LINE_WIDTH) / 2,
    nodeBackground: colors.background,
    nodePressedBackground: colors.surface,
    nodeGap: OPTION_LADDER_NODE_GAP,
    lineBleed: OPTION_ROW_UNDERLINE_SLOT,
    row,
  });
}
