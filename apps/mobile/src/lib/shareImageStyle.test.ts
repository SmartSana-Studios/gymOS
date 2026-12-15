import { describe, expect, it, vi } from 'vitest';

import { colorTokens } from '@/constants/tokens';
import { typographyTokens } from '@/constants/typography';
import { contrastRatio } from '@/lib/color-contrast';
import type { ShareComposition, ShareNode } from '@/lib/shareImage';

import {
  SHARE_BRAND_NAME,
  SHARE_FOOTER_HEIGHT,
  SHARE_FOOTER_RESERVE,
  SHARE_LOGO_MAX_SIZE,
  SHARE_LOGO_MIN_SIZE,
  shareBudgetedHeight,
  shareColors,
  shareLogoSize,
} from '@/lib/shareImageStyle';

// `lib/celebrationView.ts` (the mini month's cell size) reads the device store: the suite has no storage, so it is mocked, as in celebrationLayout.test.ts.
vi.mock('@react-native-async-storage/async-storage', () => ({ default: { getItem: vi.fn(), setItem: vi.fn(), getAllKeys: vi.fn(), multiRemove: vi.fn() } }));

// Story 35.11: the dark set of the share image and the logo rule, one row of the story's matrix at a time.

describe('shareColors', () => {
  it('is the token set\'s dark values, whatever the gym colour', () => {
    for (const hex of [null, '#FFFF00', '#101820', 'zzz']) {
      const colors = shareColors(hex);
      expect(colors.background).toBe(colorTokens['background-dark']);
      expect(colors.text).toBe(colorTokens['text-primary-dark']);
      expect(colors.textSecondary).toBe(colorTokens['text-secondary-dark']);
      expect(colors.border).toBe(colorTokens['border-dark']);
      expect(colors.logoBackground).toBe(colorTokens['surface-raised-dark']);
    }
  });

  it('uses accent-fill-dark and on-accent-dark when the gym has no colour or a malformed one', () => {
    for (const hex of [null, undefined, '', 'zzz', '#12']) {
      expect(shareColors(hex).lit).toBe(colorTokens['accent-fill-dark']);
      expect(shareColors(hex).onLit).toBe(colorTokens['on-accent-dark']);
    }
  });

  it('adjusts a pale and a dark gym colour for dark: lit days reach 3:1 on background-dark', () => {
    for (const hex of ['#FFFF00', '#101820', '#0000FF', '#E0971F']) {
      const { lit, onLit, background } = shareColors(hex);
      expect(contrastRatio(lit, background)).toBeGreaterThanOrEqual(3);
      expect(contrastRatio(onLit, lit)).toBeGreaterThanOrEqual(4.5);
    }
    // A colour already legible on dark is kept as it is.
    expect(shareColors('#FFFF00').lit).toBe('#FFFF00');
  });

  it('is one frozen object per colour, with the same object for a shorthand or lower-case spelling', () => {
    const first = shareColors('#c0ffee');
    expect(Object.isFrozen(first)).toBe(true);
    expect(shareColors('#C0FFEE')).toBe(first);
    expect(shareColors(' #c0ffee ')).toBe(first);
    expect(shareColors(null)).toBe(shareColors('nope'));
  });

  it('is never the light set', () => {
    const colors = shareColors('#BC7C06');
    expect(colors.background).not.toBe(colorTokens['background-light']);
    expect(colors.text).not.toBe(colorTokens['text-primary-light']);
    expect(contrastRatio(colors.text, colors.background)).toBeGreaterThan(12);
  });
});

function composition(nodes: ShareNode[]): Pick<ShareComposition, 'height' | 'nodes'> {
  return { height: 640, nodes };
}
const text = (role: Extract<ShareNode, { kind: 'text' }>['role']): ShareNode => ({ kind: 'text', role, text: 'x' });
const logo: ShareNode = { kind: 'logo', uri: 'https://cdn.example/a.png' };
const month = (rows: number): ShareNode => ({
  kind: 'calendar',
  rows: Array.from({ length: rows }, () => Array.from({ length: 7 }, () => ({ date: '2026-11-02', lit: false }))),
});
const milestone = (rows: number): ShareNode[] => [
  logo,
  text('gymName'),
  text('numeral'),
  text('unit'),
  text('headline'),
  ...(rows > 0 ? [month(rows)] : []),
  text('caption'),
];
const badge = (rows: number): ShareNode[] => [
  logo,
  text('gymName'),
  { kind: 'glyph', icon: 'medal' },
  text('badgeName'),
  text('date'),
  ...(rows > 0 ? [month(rows)] : []),
  text('caption'),
];

describe('shareLogoSize', () => {
  it('is 120 for a milestone with no month, the cap', () => {
    expect(shareLogoSize(composition(milestone(0)))).toBe(SHARE_LOGO_MAX_SIZE);
    expect(SHARE_LOGO_MAX_SIZE).toBe(120);
  });

  it('gives room back as the month grows: 4 rows, 5 rows, 6 rows', () => {
    const sizes = [4, 5, 6].map((rows) => shareLogoSize(composition(milestone(rows))));
    // Fix pass 2026-12-15: the GymOS footer takes 32 pt (SHARE_FOOTER_RESERVE) off every logo; it was [120, 112, 80].
    expect(sizes).toEqual([112, 80, 48]);
    expect([...sizes].sort((a, b) => b - a)).toEqual(sizes);
  });

  it('never goes below 48, today\'s size, and never above 120', () => {
    expect(shareLogoSize(composition(badge(6)))).toBeGreaterThanOrEqual(SHARE_LOGO_MIN_SIZE);
    expect(SHARE_LOGO_MIN_SIZE).toBe(48);
    for (const nodes of [milestone(0), milestone(4), milestone(6), badge(0), badge(5), badge(6)]) {
      const size = shareLogoSize(composition(nodes));
      expect(size).toBeGreaterThanOrEqual(48);
      expect(size).toBeLessThanOrEqual(120);
      expect(Number.isInteger(size)).toBe(true);
    }
  });

  it('keeps the budgeted composition inside 640 at the worst case, for a milestone and for a badge', () => {
    for (const nodes of [milestone(0), milestone(4), milestone(5), milestone(6), badge(0), badge(4), badge(5)]) {
      expect(shareBudgetedHeight(composition(nodes))).toBeLessThanOrEqual(640);
    }
  });

  it('a badge has no numeral, so a six-week month leaves it 80 (112 before the GymOS footer)', () => {
    expect(shareLogoSize(composition(badge(6)))).toBe(80);
    expect(shareLogoSize(composition(badge(0)))).toBe(120);
  });

  it('holds the 48 floor when something far larger than any real image is asked for (two six-week months)', () => {
    expect(shareLogoSize(composition([...milestone(6), month(6)]))).toBe(48);
  });

  it('a composition with no logo node needs no room for one', () => {
    const without = milestone(6).slice(1);
    expect(shareBudgetedHeight(composition(without))).toBeLessThan(shareBudgetedHeight(composition(milestone(6))));
  });
});

describe('the GymOS footer (fix pass 2026-12-15)', () => {
  it('is the brand word, one line as high as the taller of the icon and the label line, and its room is the footer plus the gap above it', () => {
    expect(SHARE_BRAND_NAME).toBe('GymOS');
    expect(SHARE_FOOTER_HEIGHT).toBe(Math.max(20, typographyTokens.label.lineHeight));
    expect(SHARE_FOOTER_HEIGHT).toBeGreaterThanOrEqual(typographyTokens.label.lineHeight);
    expect(SHARE_FOOTER_RESERVE).toBe(SHARE_FOOTER_HEIGHT + 12);
  });

  it('is budgeted for every composition: with the logo at its size the budget fills 640 exactly where the room binds, so the footer is inside it', () => {
    // A logo between 48 and 120 means the room bound it: the whole budget, footer included, is then within a point of 640. Without the reserve in shareBudgetedHeight it would
    // be 32 points short, and with the reserve only in the logo rule the sum would overshoot.
    for (const rows of [0, 4, 5, 6]) {
      for (const make of [milestone, badge]) {
        const c = composition(make(rows));
        const size = shareLogoSize(c);
        const total = shareBudgetedHeight(c);
        expect(total, `${make.name}(${rows})`).toBeLessThanOrEqual(640);
        if (size > 48 && size < 120) expect(total, `${make.name}(${rows})`).toBeGreaterThanOrEqual(640 - 1);
      }
    }
  });
});
