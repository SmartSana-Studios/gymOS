import { describe, expect, it } from 'vitest';

import { contrastRatio } from '@/lib/color-contrast';
import { resolveColors, type Scheme } from '@/lib/themeResolve';
import {
  OPTION_ROW_LANGUAGE_MIN_HEIGHT,
  OPTION_ROW_MIN_HEIGHT,
  OPTION_ROW_UNDERLINE_SLOT,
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
