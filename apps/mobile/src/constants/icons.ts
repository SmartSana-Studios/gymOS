import { colorTokens, type ColorTokenName } from '@/constants/tokens';
import { ICON_PATHS } from '@/constants/iconPaths';
import type { Scheme } from '@/lib/themeResolve';

/**
 * Story 32.7 (FR-265, UX-DR29 to UX-DR31): the one icon set. Phosphor, Regular by default and Fill for the selected or active state, drawn by
 * `components/ui/Icon.tsx` from the path strings in `iconPaths.ts` (generated from `@phosphor-icons/core`, see scripts/icons/generate-icons.mjs).
 * A glyph name that is not in the registry is a type error. A glyph is drawn as it is: nothing here or in `Icon` handles reading direction.
 */

/** Every registered glyph: UX-DR30 (tabs, navigation, status, domain) and the goal glyphs of UX-DR31. */
export type IconName = keyof typeof ICON_PATHS;

export const ICON_NAMES = Object.freeze(Object.keys(ICON_PATHS) as IconName[]);

export type IconWeight = 'regular' | 'fill';

/** The five sizes in points (DESIGN.md `icon.size-*`). */
export const ICON_SIZES = Object.freeze({ xs: 16, sm: 20, md: 24, lg: 32, xl: 48 } as const);
export type IconSize = keyof typeof ICON_SIZES;

/** The viewBox every Phosphor glyph is drawn in. */
export const ICON_VIEW_BOX = '0 0 256 256';

/** Token names a glyph may take: the text, border and inverse roles, the platform-fixed status text colours, and the two scanner colours of the fixed-dark
 * Check In. Each resolves per theme from `constants/tokens.ts`; a hex never reaches `Icon`. The gym accent is not here: it is adjusted per gym and
 * theme, so a glyph that takes it is handed the resolved colour from `useAccent()` as `tint`. */
const THEMED_COLORS = [
  'background',
  'surface',
  'surface-raised',
  'text-primary',
  'text-secondary',
  'text-tertiary',
  'border-strong',
  'inverse-text',
  'status-success-text',
  'status-warning-text',
  'status-danger-text',
  'status-info-text',
  'status-action-text',
  'status-neutral-text',
] as const;

const FIXED_COLORS = ['scanner-frame', 'scanner-text'] as const;

export type IconColor = (typeof THEMED_COLORS)[number] | (typeof FIXED_COLORS)[number];

export const ICON_COLOR_NAMES: readonly IconColor[] = Object.freeze([...THEMED_COLORS, ...FIXED_COLORS]);

function colorTable(scheme: Scheme): Readonly<Record<IconColor, string>> {
  const table = {} as Record<IconColor, string>;
  for (const name of THEMED_COLORS) table[name] = colorTokens[`${name}-${scheme}` as ColorTokenName];
  for (const name of FIXED_COLORS) table[name] = colorTokens[name];
  return Object.freeze(table);
}

/** Resolved once when this module loads, so a render does a lookup and nothing else. */
export const ICON_COLORS: Readonly<Record<Scheme, Readonly<Record<IconColor, string>>>> = Object.freeze({
  dark: colorTable('dark'),
  light: colorTable('light'),
});

/** The colour a glyph is drawn in. A resolved `tint` (the adjusted gym accent, a status role's text colour) wins over the token name. Under Increase Contrast
 * `text-tertiary` reads as `text-secondary`, as it does for text through `useTheme()` (Story 32.8, UX-DR162): a glyph must not stay at the weaker colour
 * while the words beside it strengthen. Pure, so the rule is tested and not only read (Epic 32 review). */
export function iconFill(scheme: Scheme, color: IconColor, tint: string | undefined, highContrast: boolean): string {
  if (tint !== undefined) return tint;
  const name: IconColor = highContrast && color === 'text-tertiary' ? 'text-secondary' : color;
  return ICON_COLORS[scheme][name];
}

export { ICON_PATHS };
