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
    expect(resolveTypography('label').letterSpacing).toBe(0.84);
    expect(resolveTypography('display-numeral').letterSpacing).toBe(-0.72);
    expect(resolveTypography('headline').letterSpacing).toBe(-0.16);
    expect(resolveTypography('title').letterSpacing).toBe(-0.14);
    expect(resolveTypography('body').letterSpacing).toBe(0);
    expect(trackingPoints(14, 0.06)).toBe(0.84);
  });

  it('carries size and line height through unchanged', () => {
    for (const name of TYPOGRAPHY_NAMES) {
      const resolved = resolveTypography(name);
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
    expect(resolveTypography('body', true).fontSize).toBe(16);
    expect(resolveTypography('display-numeral', true).fontFamily).toBe('Barlow_800ExtraBold');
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
