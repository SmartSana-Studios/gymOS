import { NUMERAL_MAX_FONT_SCALE, NUMERAL_MIN_FONT_SCALE, typographyTokens } from '@/constants/typography';

/**
 * Story 32.3 (UX-DR24): the fit rule for large numerals, with the metrics
 * DESIGN.md Typography records (measured with fontTools on the static files):
 * in Barlow 800, which the numerals keep, the widest digit is 0.624 em and the
 * separator 0.265 em; "FCFA" is text, so it is drawn in Poppins 700 (loaded
 * under the Barlow 700 family name), 2.593 em. A payment amount is the number
 * in `display-numeral` (72); its currency unit is set in `heading`, on the
 * number's baseline if it fits on the line and on its own line below if not.
 * The unit is measured at the largest `heading` size (22), so it is never
 * judged narrower than it is.
 *
 * Pure. This story does not format numbers: the caller passes the already
 * formatted digit string's counts (`formatFcfa`, Story 33.1, supplies them
 * once it exists). A test reproduces the spine's own worked figures.
 */

export const BARLOW_800_METRICS = Object.freeze({
  digitEm: 0.624,
  separatorEm: 0.265,
});

/** "FCFA" in Poppins 700, the face `heading` is drawn in. */
export const FCFA_UNIT_EM = 2.593;

/** Gap between the number and an inline unit, in points. */
export const UNIT_GAP = 8;

/** Story 36.11: the digit and separator counts of an already formatted amount ("120,000" has 6 digits and 1 separator), so a caller passes only the string. A sign is neither. */
export function amountCounts(value: string): { digits: number; separators: number } {
  return { digits: (value.match(/\d/g) ?? []).length, separators: value.replace(/[\d\-−]/g, '').length };
}

export interface AmountFitInput {
  /** Count of digits in the formatted amount ("120,000" has 6). */
  digits: number;
  /** Count of separators in it ("120,000" has 1). */
  separators: number;
  /** The system font scale (1 at default). The numeral scale is capped at 1.3. */
  fontScale: number;
  /** Width the amount may use, in points. */
  availableWidth: number;
  /** Defaults to the `display-numeral` size. */
  numeralSize?: number;
  /** Defaults to the `heading` size. */
  unitSize?: number;
  /** Width of the unit in em; defaults to "FCFA". */
  unitEm?: number;
}

export interface AmountFit {
  /** The number's width at its (capped) scale, before any shrink. */
  numeralWidth: number;
  /** The unit's width at the system font scale. */
  unitWidth: number;
  /** `inline`: unit on the number's baseline. `below`: on its own line. */
  unitPlacement: 'inline' | 'below';
  /** Multiplier `adjustsFontSizeToFit` ends at, 0.6 to 1. */
  shrink: number;
  /** False when even the 0.6 minimum leaves the number wider than the space. */
  fits: boolean;
}

export function amountFit(input: AmountFitInput): AmountFit {
  const { digits, separators, fontScale, availableWidth } = input;
  const numeralSize = input.numeralSize ?? typographyTokens['display-numeral'].fontSize;
  const unitSize = input.unitSize ?? typographyTokens.heading.fontSize;
  const unitEm = input.unitEm ?? FCFA_UNIT_EM;

  const numeralScale = Math.min(fontScale, NUMERAL_MAX_FONT_SCALE);
  const numeralWidth =
    (digits * BARLOW_800_METRICS.digitEm + separators * BARLOW_800_METRICS.separatorEm) * numeralSize * numeralScale;
  const unitWidth = unitEm * unitSize * fontScale;

  const unitPlacement = numeralWidth + UNIT_GAP + unitWidth <= availableWidth ? 'inline' : 'below';
  const wanted = numeralWidth > 0 ? Math.min(1, availableWidth / numeralWidth) : 1;
  const shrink = Math.max(NUMERAL_MIN_FONT_SCALE, wanted);

  return {
    numeralWidth,
    unitWidth,
    unitPlacement,
    shrink,
    fits: numeralWidth * shrink <= availableWidth,
  };
}
