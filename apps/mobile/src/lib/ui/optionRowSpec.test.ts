import { describe, expect, it } from 'vitest';

import { ICON_SIZES } from '@/constants/icons';
import { radiusTokens } from '@/constants/tokens';
import { contrastRatio } from '@/lib/color-contrast';
import { resolveColors, type Scheme } from '@/lib/themeResolve';
import {
  OPTION_GRID_GLYPH_SIZE,
  OPTION_GRID_MIN_HEIGHT,
  OPTION_GRID_SELECTED_BORDER,
  OPTION_LADDER_NODE_WIDTH,
  OPTION_ROW_LANGUAGE_MIN_HEIGHT,
  OPTION_ROW_MIN_HEIGHT,
  OPTION_ROW_UNDERLINE_SLOT,
  optionGridSpec,
  optionLadderSpec,
  optionRowMinHeight,
  optionRowSpec,
} from './optionRowSpec';

// Story 37.1 (UX-DR53; DESIGN "Option row"): the row variant as data, over both themes.

const SCHEMES: readonly Scheme[] = ['dark', 'light'];
const ACCENT = { fill: '#336699' };

describe('option row, row variant', () => {
  it('is 64 high by default and 72 for the language rows', () => {
    expect(OPTION_ROW_MIN_HEIGHT).toBe(64);
    expect(OPTION_ROW_LANGUAGE_MIN_HEIGHT).toBe(72);
    expect(optionRowMinHeight(false)).toBe(64);
    expect(optionRowMinHeight(true)).toBe(72);
  });

  it.each(SCHEMES)('%s: selected is the 2-point accent underline and a check; unselected is the 1-point border divider and no mark', (scheme) => {
    const colors = resolveColors(scheme);
    const on = optionRowSpec(true, colors, ACCENT);
    const off = optionRowSpec(false, colors, ACCENT);
    expect(on.lineHeight).toBe(2);
    expect(on.lineColor).toBe(ACCENT.fill);
    expect(on.showsCheck).toBe(true);
    expect(on.checkColor).toBe('text-primary');
    expect(off.lineHeight).toBe(1);
    expect(off.lineColor).toBe(colors.border);
    expect(off.showsCheck).toBe(false);
  });

  it.each(SCHEMES)('%s: selecting never changes the row height or the slot the line is drawn in', (scheme) => {
    const colors = resolveColors(scheme);
    const on = optionRowSpec(true, colors, ACCENT);
    const off = optionRowSpec(false, colors, ACCENT);
    expect(on.underlineSlot).toBe(OPTION_ROW_UNDERLINE_SLOT);
    expect(off.underlineSlot).toBe(on.underlineSlot);
    expect(off.lineHeight).toBeLessThanOrEqual(off.underlineSlot);
    expect(on.lineHeight).toBeLessThanOrEqual(on.underlineSlot);
    expect(on.paddingHorizontal).toBe(off.paddingHorizontal);
  });

  it.each(SCHEMES)('%s: pressed shows the surface fill, and the check colour reads on the page', (scheme) => {
    const colors = resolveColors(scheme);
    const spec = optionRowSpec(true, colors, ACCENT);
    expect(spec.pressedBackground).toBe(colors.surface);
    expect(contrastRatio(colors.textPrimary, colors.background)).toBeGreaterThanOrEqual(4.5);
  });
});

// Story 37.6 (UX-DR53, UX-DR112, UX-DR113): the grid tile and the ladder rung as data, over both themes.

const GRID_ACCENT = { fill: '#336699', muted: '#CCDDEE' };

describe('option row, grid variant', () => {
  it('is at least 112 high, radius lg, with the 48-point glyph', () => {
    expect(OPTION_GRID_MIN_HEIGHT).toBe(112);
    expect(ICON_SIZES[OPTION_GRID_GLYPH_SIZE]).toBe(48);
    const spec = optionGridSpec(false, resolveColors('light'), GRID_ACCENT);
    expect(spec.minHeight).toBe(112);
    expect(spec.radius).toBe(radiusTokens.lg);
  });

  it.each(SCHEMES)('%s: unselected is a 1-point border-strong outline on no wash with the Regular glyph and no check', (scheme) => {
    const colors = resolveColors(scheme);
    const off = optionGridSpec(false, colors, GRID_ACCENT);
    expect(off.borderWidth).toBe(1);
    expect(off.borderColor).toBe(colors.borderStrong);
    expect(off.background).toBe('transparent');
    expect(off.pressedBackground).toBe(colors.surface);
    expect(off.glyphWeight).toBe('regular');
    expect(off.showsCheck).toBe(false);
  });

  it.each(SCHEMES)('%s: selected is the accent-muted wash, a 2-point accent-fill border, the Fill glyph and a text-primary check', (scheme) => {
    const colors = resolveColors(scheme);
    const on = optionGridSpec(true, colors, GRID_ACCENT);
    expect(on.borderWidth).toBe(OPTION_GRID_SELECTED_BORDER);
    expect(on.borderColor).toBe(GRID_ACCENT.fill);
    expect(on.background).toBe(GRID_ACCENT.muted);
    expect(on.glyphWeight).toBe('fill');
    expect(on.showsCheck).toBe(true);
    expect(on.checkColor).toBe('text-primary');
  });

  it.each(SCHEMES)('%s: selecting changes neither the tile\'s outer size nor where the content starts (border plus padding is constant)', (scheme) => {
    const colors = resolveColors(scheme);
    const on = optionGridSpec(true, colors, GRID_ACCENT);
    const off = optionGridSpec(false, colors, GRID_ACCENT);
    expect(on.borderWidth + on.padding).toBe(off.borderWidth + off.padding);
    expect(on.minHeight).toBe(off.minHeight);
  });

  it('a pressed selected tile keeps its wash (it is already the dominant one)', () => {
    expect(optionGridSpec(true, resolveColors('dark'), GRID_ACCENT).pressedBackground).toBe(GRID_ACCENT.muted);
  });
});

describe('option row, ladder variant', () => {
  it('has a 40-wide node column with a 2-point line through its middle', () => {
    const spec = optionLadderSpec(false, resolveColors('light'), ACCENT);
    expect(OPTION_LADDER_NODE_WIDTH).toBe(40);
    expect(spec.nodeWidth).toBe(40);
    expect(spec.lineWidth).toBe(2);
    expect(spec.lineStart + spec.lineWidth / 2).toBe(spec.nodeWidth / 2);
  });

  it.each(SCHEMES)('%s: the line is border-strong, the glyph\'s ground is the screen ground (surface while pressed) and the line bleeds across the underline slot', (scheme) => {
    const colors = resolveColors(scheme);
    const spec = optionLadderSpec(false, colors, ACCENT);
    expect(spec.lineColor).toBe(colors.borderStrong);
    expect(spec.nodeBackground).toBe(colors.background);
    expect(spec.nodePressedBackground).toBe(colors.surface);
    expect(spec.lineBleed).toBe(spec.row.underlineSlot);
    expect(spec.nodeGap).toBeGreaterThan(0);
  });

  it.each(SCHEMES)('%s: selection is the row variant\'s check and 2-point accent underline in the same slot, so a rung never changes size', (scheme) => {
    const colors = resolveColors(scheme);
    const on = optionLadderSpec(true, colors, ACCENT);
    const off = optionLadderSpec(false, colors, ACCENT);
    expect(on.row.showsCheck).toBe(true);
    expect(on.row.lineHeight).toBe(2);
    expect(on.row.lineColor).toBe(ACCENT.fill);
    expect(off.row.showsCheck).toBe(false);
    expect(off.row.lineHeight).toBe(1);
    expect(on.row.underlineSlot).toBe(off.row.underlineSlot);
  });
});
