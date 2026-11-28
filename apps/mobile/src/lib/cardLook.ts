import { colorTokens, elevationTokens, type ShadowLayer } from '@/constants/tokens';
import { resolveColors, type Scheme } from '@/lib/themeResolve';

/**
 * Story 32.4 (UX-DR13, DESIGN.md Elevation & Depth): what a card looks like
 * in each theme, resolved once at load and frozen (the performance reference
 * phone is the weakest supported one, so a render does no work here).
 *
 * - `flat`: `surface` with a 1-pt `border`, both themes.
 * - `raised`, dark: `surface-raised` with a 1-pt `border`, no shadow.
 * - `raised`, light: white `surface-raised`, the soft two-layer shadow, no border.
 *
 * The shadow comes from `elevationTokens['raised-light']`; no colour literal
 * lives here.
 */

export type CardVariant = 'flat' | 'raised';

export interface CardLook {
  readonly backgroundColor: string;
  readonly borderWidth: number;
  readonly borderColor?: string;
  /** A CSS-style `boxShadow` value (React Native 0.88, new architecture), or
   * undefined when the look has no shadow. */
  readonly boxShadow?: string;
}

export function boxShadowOf(layers: readonly ShadowLayer[]): string | undefined {
  if (layers.length === 0) return undefined;
  return layers.map((l) => `${l.offsetX}px ${l.offsetY}px ${l.blur}px ${l.color}`).join(', ');
}

function build(variant: CardVariant, scheme: Scheme): CardLook {
  const colors = resolveColors(scheme);
  if (variant === 'flat') {
    return Object.freeze({ backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border });
  }
  if (scheme === 'dark') {
    return Object.freeze({
      backgroundColor: colorTokens[`${elevationTokens['raised-dark'].background}-dark`],
      borderWidth: 1,
      borderColor: colors.border,
    });
  }
  return Object.freeze({
    backgroundColor: colors.surfaceRaised,
    borderWidth: 0,
    boxShadow: boxShadowOf(elevationTokens['raised-light'].shadow),
  });
}

const LOOKS: Readonly<Record<Scheme, Readonly<Record<CardVariant, CardLook>>>> = Object.freeze({
  dark: Object.freeze({ flat: build('flat', 'dark'), raised: build('raised', 'dark') }),
  light: Object.freeze({ flat: build('flat', 'light'), raised: build('raised', 'light') }),
});

export function cardLook(variant: CardVariant, scheme: Scheme): CardLook {
  return LOOKS[scheme][variant];
}
