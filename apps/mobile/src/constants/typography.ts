// Story 32.3 (FR-253, UX-DR20 to UX-DR27): the type scale as data, equal to the
// `typography` block of DESIGN.md (_bmad-output/planning-artifacts/ux-designs/
// ux-gym_os-2026-11-28/DESIGN.md). A test parses that block and fails on any
// drift in size, line height, weight or tracking. English and French only:
// the `-ar` (Tajawal) styles are deferred with Arabic (owner decision
// 2026-11-28). Sizes are density-independent points (the spine writes px).
//
// The table is built once at module load and frozen; nothing here is computed
// per render (the performance reference phone is the weakest supported one).

export type FontWeight = 400 | 500 | 600 | 700 | 800;

export const TYPOGRAPHY_NAMES = [
  'display-numeral',
  'hero-numeral',
  'celebration-numeral',
  'stat-numeral',
  'headline',
  'title',
  'heading',
  'subheading',
  'body',
  'body-strong',
  'body-small',
  'body-small-strong',
  'button',
  'label',
  'caption',
  'tab-label',
] as const;

export type TypographyName = (typeof TYPOGRAPHY_NAMES)[number];

export interface TypographyStyle {
  readonly fontSize: number;
  readonly lineHeight: number;
  readonly fontWeight: FontWeight;
  /** Tracking in em, as the spine writes it; points come from `resolveTypography`. */
  readonly letterSpacingEm: number;
  /** Numeral styles: one line, tabular figures, fit down to 0.6. */
  readonly numeral: boolean;
  /** Font scale cap: a number (1.3 for numerals), `'platform-largest'` (the
   * tab label leans on the OS's own largest size), or `null` for no cap. */
  readonly maxFontScale: number | 'platform-largest' | null;
  /** Non-essential text only (UX-DR25): the only styles allowed below 14. */
  readonly nonEssential: boolean;
  /** Lines the style may take on a 360 wide screen at default scale, where
   * the spine documents it (`headline` 3; `title` and `heading` 2). */
  readonly maxLinesAt360: number | null;
}

function style(
  fontSize: number,
  lineHeight: number,
  fontWeight: FontWeight,
  extra: Partial<Omit<TypographyStyle, 'fontSize' | 'lineHeight' | 'fontWeight'>> = {},
): TypographyStyle {
  return Object.freeze({
    fontSize,
    lineHeight,
    fontWeight,
    letterSpacingEm: 0,
    numeral: false,
    maxFontScale: null,
    nonEssential: false,
    maxLinesAt360: null,
    ...extra,
  });
}

const numeral = { numeral: true, maxFontScale: 1.3 } as const;

export const typographyTokens: Readonly<Record<TypographyName, TypographyStyle>> = Object.freeze({
  'display-numeral': style(72, 72, 800, { ...numeral, letterSpacingEm: -0.01 }),
  'hero-numeral': style(48, 52, 800, numeral),
  'celebration-numeral': style(96, 104, 800, numeral),
  'stat-numeral': style(32, 36, 800, numeral),
  headline: style(32, 38, 700, { letterSpacingEm: -0.005, maxLinesAt360: 3 }),
  title: style(28, 34, 700, { letterSpacingEm: -0.005, maxLinesAt360: 2 }),
  heading: style(22, 28, 700, { maxLinesAt360: 2 }),
  subheading: style(18, 24, 600),
  body: style(16, 24, 400),
  'body-strong': style(16, 24, 600),
  'body-small': style(14, 20, 400),
  'body-small-strong': style(14, 20, 600),
  button: style(16, 20, 700),
  label: style(14, 20, 600, { letterSpacingEm: 0.06 }),
  caption: style(12, 16, 500, { nonEssential: true }),
  'tab-label': style(12, 16, 500, { maxFontScale: 'platform-largest', nonEssential: true }),
});

/** Where `label` may be uppercase (UX-DR23): section headers and stat captions
 * only. Chips, field labels and eyebrows are sentence case. */
export const LABEL_UPPERCASE_CALLERS = ['section-header', 'stat-caption'] as const;
export type LabelUppercaseCaller = (typeof LABEL_UPPERCASE_CALLERS)[number];

/** Numeral fit rule (DESIGN.md Typography, "Fit rule for large numerals"). */
export const NUMERAL_MIN_FONT_SCALE = 0.6;
export const NUMERAL_MAX_FONT_SCALE = 1.3;
