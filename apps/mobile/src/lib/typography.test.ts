import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { TYPOGRAPHY_NAMES, typographyTokens, type FontWeight } from '@/constants/typography';

import {
  BARLOW_FAMILY,
  BOLD_TEXT_WEIGHT,
  boldTextWeight,
  resolveTypography,
  textTransformFor,
  trackingPoints,
  typographyBehaviour,
} from './typography';

// Story 32.3 AC 1 (resolver), AC 3 (numeral behaviour), AC 4 (bold mapping).

describe('resolveTypography', () => {
  it('maps weights to the Barlow families the root layout loads', () => {
    expect(BARLOW_FAMILY).toEqual({
      400: 'Barlow_400Regular',
      500: 'Barlow_500Medium',
      600: 'Barlow_600SemiBold',
      700: 'Barlow_700Bold',
      800: 'Barlow_800ExtraBold',
    });
    expect(resolveTypography('body').fontFamily).toBe('Barlow_400Regular');
    expect(resolveTypography('caption').fontFamily).toBe('Barlow_500Medium');
    expect(resolveTypography('label').fontFamily).toBe('Barlow_600SemiBold');
    expect(resolveTypography('button').fontFamily).toBe('Barlow_700Bold');
    expect(resolveTypography('display-numeral').fontFamily).toBe('Barlow_800ExtraBold');
  });

  it('only resolves to families that the root layout actually loads', () => {
    const layout = readLayout();
    for (const family of Object.values(BARLOW_FAMILY)) expect(layout).toContain(family);
  });

  it('converts em tracking to points', () => {
    // The tracking follows the resolved size: Default first, Extra large (the type scale itself) beside it.
    expect(resolveTypography('label').letterSpacing).toBe(0.66);
    expect(resolveTypography('label', false, 'xlarge').letterSpacing).toBe(0.84);
    expect(resolveTypography('display-numeral').letterSpacing).toBe(-0.72);
    expect(resolveTypography('headline').letterSpacing).toBe(-0.12);
    expect(resolveTypography('headline', false, 'xlarge').letterSpacing).toBe(-0.16);
    expect(resolveTypography('title').letterSpacing).toBe(-0.105);
    expect(resolveTypography('title', false, 'xlarge').letterSpacing).toBe(-0.14);
    expect(resolveTypography('body').letterSpacing).toBe(0);
    expect(trackingPoints(14, 0.06)).toBe(0.84);
  });

  it('carries the type scale through unchanged at Extra large', () => {
    for (const name of TYPOGRAPHY_NAMES) {
      const resolved = resolveTypography(name, false, 'xlarge');
      expect(resolved.fontSize).toBe(typographyTokens[name].fontSize);
      expect(resolved.lineHeight).toBe(typographyTokens[name].lineHeight);
    }
  });

  it('sets tabular figures on numeral styles only', () => {
    for (const name of TYPOGRAPHY_NAMES) {
      const variant = resolveTypography(name).fontVariant;
      if (typographyTokens[name].numeral) expect(variant).toEqual(['tabular-nums']);
      else expect(variant).toBeUndefined();
    }
  });

  it('returns the same frozen object on every call, bold or not', () => {
    for (const name of TYPOGRAPHY_NAMES) {
      expect(resolveTypography(name)).toBe(resolveTypography(name));
      expect(resolveTypography(name, true)).toBe(resolveTypography(name, true));
      expect(Object.isFrozen(resolveTypography(name))).toBe(true);
    }
  });

  it('throws on an unknown name', () => {
    expect(() => resolveTypography('nope' as never)).toThrow(/Unknown typography style/);
  });
});

describe('Bold Text weight mapping (UX-DR27)', () => {
  it('maps 400 to 600 and 500 to 700 (the spine), 600 to 700 and 700 to 800 (assumption)', () => {
    expect(boldTextWeight(400)).toBe(600);
    expect(boldTextWeight(500)).toBe(700);
    expect(boldTextWeight(600)).toBe(700);
    expect(boldTextWeight(700)).toBe(800);
    expect(boldTextWeight(800)).toBe(800);
  });

  it('never lightens a weight and always lands on a bundled weight', () => {
    for (const weight of [400, 500, 600, 700, 800] as FontWeight[]) {
      expect(BOLD_TEXT_WEIGHT[weight]).toBeGreaterThanOrEqual(weight);
      expect(BARLOW_FAMILY[BOLD_TEXT_WEIGHT[weight]]).toBeDefined();
    }
  });

  it('resolves body to the SemiBold family and caption to Bold when Bold Text is on, same size', () => {
    expect(resolveTypography('body', true).fontFamily).toBe('Barlow_600SemiBold');
    expect(resolveTypography('caption', true).fontFamily).toBe('Barlow_700Bold');
    expect(resolveTypography('body', true).fontSize).toBe(13);
    expect(resolveTypography('body', true, 'xlarge').fontSize).toBe(16);
    expect(resolveTypography('display-numeral', true).fontFamily).toBe('Barlow_800ExtraBold');
  });
});

describe('the four text sizes (owner, 2026-12-04)', () => {
  // [size, line height] of the styles the member's text size changes. Every other style, the numerals included, keeps the type scale at every step.
  const SIZES = {
    small: { headline: [22, 29], title: [19, 26], heading: [16, 22], subheading: [14, 20], body: [12, 18], 'body-strong': [12, 18], 'body-small': [11, 16], 'body-small-strong': [11, 16], button: [12, 18], label: [11, 16] },
    standard: { headline: [24, 31], title: [21, 28], heading: [17, 24], subheading: [15, 21], body: [13, 20], 'body-strong': [13, 20], 'body-small': [12, 18], 'body-small-strong': [12, 18], button: [13, 19], label: [11, 16] },
    large: { headline: [26, 34], title: [23, 30], heading: [19, 26], subheading: [16, 22], body: [14, 21], 'body-strong': [14, 21], 'body-small': [13, 19], 'body-small-strong': [13, 19], button: [14, 20], label: [12, 18] },
  } as const;

  it.each(['small', 'standard', 'large'] as const)('%s resolves each style to its recorded size, and the rest to the type scale', (size) => {
    const changed: Partial<Record<string, readonly [number, number]>> = SIZES[size];
    for (const name of TYPOGRAPHY_NAMES) {
      const resolved = resolveTypography(name, false, size);
      const token = typographyTokens[name];
      expect([resolved.fontSize, resolved.lineHeight], name).toEqual(changed[name] ?? [token.fontSize, token.lineHeight]);
    }
  });

  it('Default is the step in force when none is passed, and no style ever shrinks from one step to the next', () => {
    for (const name of TYPOGRAPHY_NAMES) {
      expect(resolveTypography(name)).toBe(resolveTypography(name, false, 'standard'));
      const sizes = (['small', 'standard', 'large', 'xlarge'] as const).map((size) => resolveTypography(name, false, size).fontSize);
      expect([...sizes].sort((a, b) => a - b), name).toEqual(sizes);
    }
    expect(readFileSync(fileURLToPath(new URL('./textSizeStore.ts', import.meta.url)), 'utf8')).toContain("let current: TextSize = 'standard';");
  });

  it('the older ThemedText styles are the Large sizes, scaled for the other three steps', () => {
    const themed = readFileSync(fileURLToPath(new URL('../components/themed-text.tsx', import.meta.url)), 'utf8');
    expect(themed).toContain('const SCALE = { small: 0.86, standard: 0.93, xlarge: 1.12 } as const;');
    expect(themed).toContain("size === 'large' ? null : scaled(styles[type], size)");
  });
});

describe('typographyBehaviour (UX-DR24, UX-DR26)', () => {
  it('numeral styles render one line, fit down to 0.6, cap at 1.3, whatever truncate says', () => {
    for (const name of ['display-numeral', 'hero-numeral', 'celebration-numeral', 'stat-numeral'] as const) {
      const expected = {
        numberOfLines: 1,
        adjustsFontSizeToFit: true,
        minimumFontScale: 0.6,
        maxFontSizeMultiplier: 1.3,
      };
      expect(typographyBehaviour(name)).toEqual(expected);
      expect(typographyBehaviour(name, 'two-lines')).toEqual(expected);
    }
  });

  it('truncate none (the default) adds nothing, so essential facts wrap', () => {
    for (const name of TYPOGRAPHY_NAMES) {
      if (typographyTokens[name].numeral) continue;
      expect(typographyBehaviour(name)).toEqual({});
      expect(typographyBehaviour(name, 'none')).toEqual({});
    }
  });

  it('truncate two-lines sets two lines and nothing else', () => {
    expect(typographyBehaviour('body', 'two-lines')).toEqual({ numberOfLines: 2 });
  });

  it('the tab label sets no JS font cap (the platform largest size is the cap)', () => {
    expect(typographyBehaviour('tab-label').maxFontSizeMultiplier).toBeUndefined();
  });
});

describe('label casing (UX-DR23)', () => {
  it('uppercases label for the section header and the stat caption only', () => {
    expect(textTransformFor('label', 'section-header')).toBe('uppercase');
    expect(textTransformFor('label', 'stat-caption')).toBe('uppercase');
    expect(textTransformFor('label')).toBeUndefined();
  });

  it('never uppercases another style, whoever asks', () => {
    for (const name of TYPOGRAPHY_NAMES) {
      if (name === 'label') continue;
      expect(textTransformFor(name, 'section-header')).toBeUndefined();
    }
  });
});

function readLayout(): string {
  return readFileSync(fileURLToPath(new URL('../app/_layout.tsx', import.meta.url)), 'utf8');
}
