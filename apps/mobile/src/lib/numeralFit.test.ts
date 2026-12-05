import { describe, expect, it } from 'vitest';

import { designSpineSource } from './designSpineTypography.testsupport';
import { amountCounts, amountFit, BARLOW_800_METRICS, FCFA_UNIT_EM, UNIT_GAP } from './numeralFit';

// Story 32.3 AC 3: the fit rule with the spine's own numbers.

describe('the font metrics', () => {
  it('equal the figures DESIGN.md Typography records', () => {
    const text = designSpineSource();
    expect(text).toContain(`the widest digit is ${BARLOW_800_METRICS.digitEm} em`);
    expect(text).toContain(`the separator ${BARLOW_800_METRICS.separatorEm} em`);
    expect(text).toContain(`"FCFA" ${FCFA_UNIT_EM} em`);
  });
});

describe('amountFit, the spine cases', () => {
  it('"120,000" at 1.0 on 320: 288.6 wide, one line, unit below', () => {
    const fit = amountFit({ digits: 6, separators: 1, fontScale: 1, availableWidth: 320 });
    expect(fit.numeralWidth).toBeCloseTo(288.6, 1);
    expect(fit.unitWidth).toBeCloseTo(57.0, 1);
    expect(fit.numeralWidth + UNIT_GAP + fit.unitWidth).toBeGreaterThan(320);
    expect(fit.unitPlacement).toBe('below');
    expect(fit.shrink).toBe(1);
    expect(fit.fits).toBe(true);
  });

  it('"25,000" at 1.0 on 320: 243.7 wide, unit inline, about 309 together', () => {
    const fit = amountFit({ digits: 5, separators: 1, fontScale: 1, availableWidth: 320 });
    expect(fit.numeralWidth).toBeCloseTo(243.7, 1);
    expect(fit.numeralWidth + UNIT_GAP + fit.unitWidth).toBeCloseTo(308.8, 0);
    expect(fit.unitPlacement).toBe('inline');
    expect(fit.shrink).toBe(1);
  });

  it('"120,000" at 1.3 on 320: shrinks to about 0.85, unit below', () => {
    const fit = amountFit({ digits: 6, separators: 1, fontScale: 1.3, availableWidth: 320 });
    expect(fit.numeralWidth).toBeCloseTo(375.2, 0);
    expect(fit.shrink).toBeCloseTo(0.85, 2);
    expect(fit.unitPlacement).toBe('below');
    expect(fit.fits).toBe(true);
  });
});

describe('amountFit edges', () => {
  it('measures "FCFA" in the face it is drawn in: a width between the old Barlow figure and the real one puts the unit below', () => {
    // 243.7 + 8 + 57.0 = 308.8; with Barlow's 2.42 em it was 305.0 and the unit stayed on the line, where Poppins does not fit.
    expect(amountFit({ digits: 5, separators: 1, fontScale: 1, availableWidth: 307 }).unitPlacement).toBe('below');
  });

  it('caps the numeral scale at 1.3 (a 200% font scale does not widen the number further)', () => {
    const at13 = amountFit({ digits: 6, separators: 1, fontScale: 1.3, availableWidth: 320 });
    const at20 = amountFit({ digits: 6, separators: 1, fontScale: 2, availableWidth: 320 });
    expect(at20.numeralWidth).toBe(at13.numeralWidth);
    expect(at20.unitWidth).toBeGreaterThan(at13.unitWidth);
  });

  it('never shrinks below 0.6 and reports when that is not enough', () => {
    const fit = amountFit({ digits: 9, separators: 2, fontScale: 1.3, availableWidth: 200 });
    expect(fit.shrink).toBe(0.6);
    expect(fit.fits).toBe(false);
  });

  it('fits at the narrowest tested width (280) with the spine amount', () => {
    const fit = amountFit({ digits: 6, separators: 1, fontScale: 1.3, availableWidth: 280 });
    expect(fit.shrink).toBeGreaterThanOrEqual(0.6);
    expect(fit.fits).toBe(true);
    expect(fit.unitPlacement).toBe('below');
  });

  it('handles an empty amount without dividing by zero', () => {
    const fit = amountFit({ digits: 0, separators: 0, fontScale: 1, availableWidth: 320 });
    expect(fit.shrink).toBe(1);
    expect(fit.fits).toBe(true);
  });
});

describe('amountCounts (Story 36.11: the counts come from the formatted string)', () => {
  it('counts digits and separators of the grouped number, in English and French groupings', () => {
    expect(amountCounts('120,000')).toEqual({ digits: 6, separators: 1 });
    expect(amountCounts('25 000')).toEqual({ digits: 5, separators: 1 });
    expect(amountCounts('1,250,000')).toEqual({ digits: 7, separators: 2 });
    expect(amountCounts('500')).toEqual({ digits: 3, separators: 0 });
  });

  it('does not count a sign, and agrees with amountFit for the worked figure', () => {
    expect(amountCounts('-25,000')).toEqual({ digits: 5, separators: 1 });
    expect(amountCounts('−25,000')).toEqual({ digits: 5, separators: 1 });
    const { digits, separators } = amountCounts('120,000');
    expect(amountFit({ digits, separators, fontScale: 1, availableWidth: 500 }).unitPlacement).toBe('inline');
  });
});
