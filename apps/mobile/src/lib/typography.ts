import {
  NUMERAL_MAX_FONT_SCALE,
  NUMERAL_MIN_FONT_SCALE,
  typographyTokens,
  TYPOGRAPHY_NAMES,
  type FontWeight,
  type LabelUppercaseCaller,
  type TypographyName,
} from '@/constants/typography';

/**
 * Story 32.3: resolves the type scale (constants/typography.ts) into what
 * React Native takes. Pure, no react-native import, so it runs under the node
 * test runner. Every table is built once when this module loads and frozen:
 * `resolveTypography`, `typographyBehaviour` and `textTransformFor` return the
 * same object for the same input on every call, and a render does no resolving
 * work (the performance reference phone is the weakest supported one).
 */

/** The Barlow families the root layout loads (app/_layout.tsx `useFonts`). */
export const BARLOW_FAMILY: Readonly<Record<FontWeight, string>> = Object.freeze({
  400: 'Barlow_400Regular',
  500: 'Barlow_500Medium',
  600: 'Barlow_600SemiBold',
  700: 'Barlow_700Bold',
  800: 'Barlow_800ExtraBold',
});

/** Bold Text on (UX-DR27, EXPERIENCE.md accessibility): 400 to 600 and 500 to
 * 700 are the spine's. 600 to 700 and 700 to 800 are `[ASSUMPTION]`: the spine
 * names only 400 and 500. 800 has no heavier file, so it stays. */
export const BOLD_TEXT_WEIGHT: Readonly<Record<FontWeight, FontWeight>> = Object.freeze({
  400: 600,
  500: 700,
  600: 700,
  700: 800,
  800: 800,
});

export function boldTextWeight(weight: FontWeight): FontWeight {
  return BOLD_TEXT_WEIGHT[weight];
}

export interface ResolvedTypography {
  readonly fontFamily: string;
  readonly fontSize: number;
  readonly lineHeight: number;
  /** Points (em tracking times the font size), rounded to four decimals. */
  readonly letterSpacing: number;
  readonly fontVariant?: readonly ['tabular-nums'];
}

/** Em tracking to points: `label` 14 x 0.06 = 0.84; `display-numeral` 72 x -0.01 = -0.72. */
export function trackingPoints(fontSize: number, em: number): number {
  return Math.round(fontSize * em * 10000) / 10000;
}

const TABULAR = Object.freeze(['tabular-nums'] as const);

function build(bold: boolean): Readonly<Record<TypographyName, ResolvedTypography>> {
  const table = {} as Record<TypographyName, ResolvedTypography>;
  for (const name of TYPOGRAPHY_NAMES) {
    const token = typographyTokens[name];
    const weight = bold ? boldTextWeight(token.fontWeight) : token.fontWeight;
    table[name] = Object.freeze({
      fontFamily: BARLOW_FAMILY[weight],
      fontSize: token.fontSize,
      lineHeight: token.lineHeight,
      letterSpacing: trackingPoints(token.fontSize, token.letterSpacingEm),
      ...(token.numeral ? { fontVariant: TABULAR } : null),
    });
  }
  return Object.freeze(table);
}

const NORMAL = build(false);
const BOLD = build(true);

/** The resolved style for one name; pass `bold` when Bold Text is on. Same
 * frozen object on every call. */
export function resolveTypography(name: TypographyName, bold = false): ResolvedTypography {
  const resolved = (bold ? BOLD : NORMAL)[name];
  if (!resolved) throw new Error(`Unknown typography style "${String(name)}"`);
  return resolved;
}

/** The Text props the scale implies besides the style (UX-DR24, UX-DR26). */
export interface TypographyBehaviour {
  readonly numberOfLines?: number;
  readonly adjustsFontSizeToFit?: boolean;
  readonly minimumFontScale?: number;
  readonly maxFontSizeMultiplier?: number;
}

export type Truncate = 'none' | 'two-lines';

const NO_BEHAVIOUR: TypographyBehaviour = Object.freeze({});
const TWO_LINES: TypographyBehaviour = Object.freeze({ numberOfLines: 2 });
const NUMERAL_BEHAVIOUR: TypographyBehaviour = Object.freeze({
  numberOfLines: 1,
  adjustsFontSizeToFit: true,
  minimumFontScale: NUMERAL_MIN_FONT_SCALE,
  maxFontSizeMultiplier: NUMERAL_MAX_FONT_SCALE,
});

/**
 * Numeral styles: one line, fit down to 0.6, scale capped at 1.3, never
 * ellipsised whatever `truncate` says (a number is an essential fact). Other
 * styles: `truncate="none"` (default) adds nothing, so essential facts wrap;
 * `"two-lines"` is for non-essential gym-authored text only and sets two
 * lines. `tab-label` and the other styles with a `'platform-largest'` or
 * `null` cap set no JS cap, so the OS's own largest size is the limit.
 */
export function typographyBehaviour(name: TypographyName, truncate: Truncate = 'none'): TypographyBehaviour {
  if (typographyTokens[name].numeral) return NUMERAL_BEHAVIOUR;
  return truncate === 'two-lines' ? TWO_LINES : NO_BEHAVIOUR;
}

/** `label` is uppercase only for the section-header and stat-caption callers
 * (UX-DR23). Any other style, or `label` without a caller, is sentence case. */
export function textTransformFor(
  name: TypographyName,
  uppercaseFor?: LabelUppercaseCaller,
): 'uppercase' | undefined {
  return name === 'label' && uppercaseFor !== undefined ? 'uppercase' : undefined;
}
