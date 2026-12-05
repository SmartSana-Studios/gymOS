import { describe, expect, it } from 'vitest';

import { designSpineTypography } from '@/lib/designSpineTypography.testsupport';
import { resolveTypography } from '@/lib/typography';

import {
  LABEL_UPPERCASE_CALLERS,
  TYPOGRAPHY_NAMES,
  typographyTokens,
  type TypographyName,
} from './typography';

// Story 32.3 AC 1 and 2: the scale equals the DESIGN.md `typography` block,
// and FR-253, the size floors and truncation are tests, not intentions.

const spine = designSpineTypography();
const px = (value: string) => Number(value.replace('px', ''));
const em = (value: string | undefined) => (value === undefined ? 0 : Number(value.replace('em', '')));

describe('typography table equals the DESIGN.md typography block', () => {
  it('holds the sixteen Latin styles and no others', () => {
    expect(Object.keys(spine).sort()).toEqual([...TYPOGRAPHY_NAMES].sort());
    expect(TYPOGRAPHY_NAMES).toHaveLength(16);
    expect(Object.keys(typographyTokens).sort()).toEqual([...TYPOGRAPHY_NAMES].sort());
  });

  it.each(TYPOGRAPHY_NAMES)('%s matches size, line height, weight and tracking', (name) => {
    const token = typographyTokens[name];
    const row = spine[name];
    expect(token.fontSize).toBe(px(row.fontSize));
    expect(token.lineHeight).toBe(px(row.lineHeight));
    expect(String(token.fontWeight)).toBe(row.fontWeight);
    expect(token.letterSpacingEm).toBe(em(row.letterSpacing));
    expect(row.fontFamily).toBe('Barlow');
  });

  it('carries the spine flags: numerals tabular with maxFontScale 1.3', () => {
    for (const name of TYPOGRAPHY_NAMES) {
      const row = spine[name];
      const token = typographyTokens[name];
      if (row.maxFontScale === '1.3') {
        expect(token.numeral).toBe(true);
        expect(token.maxFontScale).toBe(1.3);
      } else if (name !== 'tab-label') {
        expect(token.maxFontScale).toBeNull();
      }
    }
    expect(TYPOGRAPHY_NAMES.filter((n) => typographyTokens[n].numeral)).toEqual([
      'display-numeral',
      'hero-numeral',
      'celebration-numeral',
      'stat-numeral',
    ]);
  });

  it('caps tab-label at the platform largest size and marks caption and tab-label non-essential', () => {
    expect(spine['tab-label'].maxFontScale).toBe('platform largest accessibility size');
    expect(typographyTokens['tab-label'].maxFontScale).toBe('platform-largest');
    const nonEssential = TYPOGRAPHY_NAMES.filter((n) => typographyTokens[n].nonEssential);
    expect(nonEssential).toEqual(['caption', 'tab-label']);
  });

  it('pins the headline numbers the story names', () => {
    expect(typographyTokens['display-numeral']).toMatchObject({ fontSize: 72, lineHeight: 72, fontWeight: 800 });
    expect(typographyTokens['hero-numeral']).toMatchObject({ fontSize: 48, lineHeight: 52 });
    expect(typographyTokens['celebration-numeral']).toMatchObject({ fontSize: 96, lineHeight: 104 });
    expect(typographyTokens['stat-numeral']).toMatchObject({ fontSize: 32, lineHeight: 36 });
    expect(typographyTokens.label).toMatchObject({ fontSize: 14, lineHeight: 20, fontWeight: 600, letterSpacingEm: 0.06 });
  });

  it('is frozen, so nothing can change it at runtime', () => {
    expect(Object.isFrozen(typographyTokens)).toBe(true);
    for (const name of TYPOGRAPHY_NAMES) expect(Object.isFrozen(typographyTokens[name])).toBe(true);
  });
});

describe('FR-253 and the size floors (UX-DR20, UX-DR25), on the sizes a member sees', () => {
  const SIZES = ['small', 'standard', 'large', 'xlarge'] as const;
  const numerals = TYPOGRAPHY_NAMES.filter((n) => typographyTokens[n].numeral);
  const under14 = (size: (typeof SIZES)[number]) => TYPOGRAPHY_NAMES.filter((n) => resolveTypography(n, false, size).fontSize < 14).sort();

  it('headline over body: exactly 2 at Extra large (32 and 16); 24 over 13 at Default, the owner decision of 2026-12-04, and never under 1.8', () => {
    const ratio = (size: (typeof SIZES)[number]) => resolveTypography('headline', false, size).fontSize / resolveTypography('body', false, size).fontSize;
    expect(ratio('xlarge')).toBe(2);
    expect([resolveTypography('headline').fontSize, resolveTypography('body').fontSize]).toEqual([24, 13]);
    for (const size of SIZES) expect(ratio(size), size).toBeGreaterThanOrEqual(1.8);
  });

  it('every numeral style is at least 2 times body at every text size', () => {
    expect(numerals.map((n) => resolveTypography(n).fontSize)).toEqual([72, 48, 96, 32]);
    for (const size of SIZES) for (const name of numerals) expect(resolveTypography(name, false, size).fontSize).toBeGreaterThanOrEqual(2 * resolveTypography('body', false, size).fontSize);
  });

  it('the 14 floor holds in full only at Extra large; below it, the styles under 14 are exactly the recorded ones and nothing is under 11', () => {
    expect(under14('xlarge')).toEqual(['caption', 'tab-label']);
    expect(under14('large')).toEqual(['body-small', 'body-small-strong', 'caption', 'label', 'tab-label']);
    expect(under14('standard')).toEqual(['body', 'body-small', 'body-small-strong', 'body-strong', 'button', 'caption', 'label', 'tab-label']);
    expect(under14('small')).toEqual(under14('standard'));
    for (const size of SIZES) for (const name of TYPOGRAPHY_NAMES) expect(resolveTypography(name, false, size).fontSize, `${name} ${size}`).toBeGreaterThanOrEqual(11);
    expect(Math.min(...TYPOGRAPHY_NAMES.map((n) => resolveTypography(n).fontSize))).toBe(11);
    for (const name of ['caption', 'tab-label'] as const) {
      expect(typographyTokens[name].fontSize).toBe(12);
      expect(typographyTokens[name].nonEssential).toBe(true);
    }
  });

  it('line height is never below font size at any text size', () => {
    for (const size of SIZES) for (const name of TYPOGRAPHY_NAMES) expect(resolveTypography(name, false, size).lineHeight).toBeGreaterThanOrEqual(resolveTypography(name, false, size).fontSize);
  });
});

describe('documented line limits on a 360 wide screen (UX-DR26)', () => {
  it('headline three lines, title and heading two, nothing else documented', () => {
    const documented = Object.fromEntries(
      TYPOGRAPHY_NAMES.filter((n) => typographyTokens[n].maxLinesAt360 !== null).map((n) => [
        n,
        typographyTokens[n].maxLinesAt360,
      ]),
    );
    expect(documented).toEqual({ headline: 3, title: 2, heading: 2 });
  });
});

describe('label casing (UX-DR23)', () => {
  it('names only the section header and the stat caption as uppercase callers', () => {
    expect([...LABEL_UPPERCASE_CALLERS]).toEqual(['section-header', 'stat-caption']);
  });

  it('no style other than label carries tracking above zero', () => {
    const tracked: TypographyName[] = TYPOGRAPHY_NAMES.filter((n) => typographyTokens[n].letterSpacingEm > 0);
    expect(tracked).toEqual(['label']);
  });
});
