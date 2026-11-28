import { describe, expect, it } from 'vitest';

import { blend, contrastRatio, getContrastTextColor, relativeLuminance } from './color-contrast';

describe('relativeLuminance', () => {
  it('is 0 for black and 1 for white', () => {
    expect(relativeLuminance('#000000')).toBe(0);
    expect(relativeLuminance('#FFFFFF')).toBeCloseTo(1, 10);
  });

  it('matches the WCAG value for mid grey', () => {
    expect(relativeLuminance('#808080')).toBeCloseTo(0.2159, 4);
  });

  it('accepts lower-case hex and rejects anything that is not six digits', () => {
    expect(relativeLuminance('#ffffff')).toBeCloseTo(1, 10);
    expect(() => relativeLuminance('#fff')).toThrow();
    expect(() => relativeLuminance('red')).toThrow();
  });
});

describe('contrastRatio', () => {
  it('is 21 for black on white and 1 for the same colour', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 10);
    expect(contrastRatio('#336699', '#336699')).toBe(1);
  });

  it('is the same whichever colour is passed first', () => {
    expect(contrastRatio('#F5F6F7', '#0A0F17')).toBe(contrastRatio('#0A0F17', '#F5F6F7'));
  });

  it('gives the DESIGN.md figure for text-primary on background in dark', () => {
    expect(contrastRatio('#F5F6F7', '#0A0F17')).toBeCloseTo(17.75, 2);
  });
});

describe('blend', () => {
  it('returns the background at alpha 0 and the foreground at alpha 1', () => {
    expect(blend('#FF0000', '#0000FF', 0)).toBe('#0000FF');
    expect(blend('#FF0000', '#0000FF', 1)).toBe('#FF0000');
  });

  it('mixes channel by channel and rounds', () => {
    expect(blend('#000000', '#FFFFFF', 0.65)).toBe('#59' + '59' + '59');
    expect(blend('#FFFFFF', '#000000', 0.5)).toBe('#808080');
  });
});

describe('getContrastTextColor (unchanged)', () => {
  it('still picks black on light and white on dark, and black for a non-hex value', () => {
    expect(getContrastTextColor('#FFFFFF')).toBe('#000000');
    expect(getContrastTextColor('#000000')).toBe('#FFFFFF');
    expect(getContrastTextColor('nope')).toBe('#000000');
  });
});
