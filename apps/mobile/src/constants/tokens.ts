/**
 * Design tokens for the member app (Story 32.2, FR-252, UX-DR11).
 *
 * This file is the ONE place a hex or `rgba()` value may live; the lint rule
 * in `eslint/hex-rule.js` exempts it and nothing else (apart from the
 * shrinking `eslint/hex-allowlist.json`). Names and values are those of the
 * DESIGN.md frontmatter (`_bmad-output/planning-artifacts/ux-designs/
 * ux-gym_os-2026-11-28/DESIGN.md`), kept verbatim -- including the `-dark` and
 * `-light` suffixes -- so that `tokens.test.ts` can compare the two files key
 * by key. A value changed after a device review reaches the app only by
 * editing both on purpose.
 *
 * Screens never read this file directly: `useTheme()` returns the resolved,
 * unsuffixed colours (`lib/themeResolve.ts`).
 */

/** Colour roles. `X-dark` / `X-light` are theme-specific; names with no suffix
 * (`platform-accent`, `brand-navy`, `scanner-*`) are theme-invariant. The
 * `accent-*` values are the PLATFORM accent; a gym's adjusted accent is
 * computed at runtime (Story 32.6), never stored here. */
export const colorTokens = {
  'background-dark': '#0A0F17',
  'surface-dark': '#141F30',
  'surface-raised-dark': '#1B2A41',
  'text-primary-dark': '#F5F6F7',
  'text-secondary-dark': '#9AA5B1',
  'text-tertiary-dark': '#8794A5',
  'border-dark': '#26374F',
  'border-strong-dark': '#6B7F9B',
  'accent-fill-dark': '#E0971F',
  'accent-text-dark': '#E0971F',
  'on-accent-dark': '#000000',
  'accent-muted-dark': '#31302E',
  'inverse-surface-dark': '#F5F6F7',
  'inverse-text-dark': '#0A0F17',
  'scrim-dark': 'rgba(0,0,0,0.60)',
  'celebration-scrim-dark': 'rgba(10,15,23,0.75)',
  'background-light': '#FAFAF7',
  'surface-light': '#F0F0EA',
  'surface-raised-light': '#FFFFFF',
  'text-primary-light': '#14202F',
  'text-secondary-light': '#485468',
  'text-tertiary-light': '#5B6779',
  'border-light': '#DEDFE3',
  'border-strong-light': '#7C8696',
  'accent-fill-light': '#BC7C06',
  'accent-text-light': '#956100',
  'on-accent-light': '#000000',
  'accent-muted-light': '#E9E0CA',
  'inverse-surface-light': '#14202F',
  'inverse-text-light': '#F5F6F7',
  'scrim-light': 'rgba(20,32,47,0.45)',
  'celebration-scrim-light': 'rgba(250,250,247,0.75)',
  'status-success-text-dark': '#4ADE80',
  'status-success-fill-dark': '#22C55E',
  'status-success-tint-dark': '#0F2F1E',
  'status-success-on-fill-dark': '#000000',
  'status-warning-text-dark': '#FBBF24',
  'status-warning-fill-dark': '#F59E0B',
  'status-warning-tint-dark': '#33260D',
  'status-warning-on-fill-dark': '#000000',
  'status-danger-text-dark': '#F87171',
  'status-danger-fill-dark': '#EF4444',
  'status-danger-tint-dark': '#391417',
  'status-danger-on-fill-dark': '#000000',
  'status-info-text-dark': '#60A5FA',
  'status-info-fill-dark': '#3B82F6',
  'status-info-tint-dark': '#10263F',
  'status-info-on-fill-dark': '#000000',
  'status-action-text-dark': '#A78BFA',
  'status-action-fill-dark': '#8B5CF6',
  'status-action-tint-dark': '#241A3F',
  'status-action-on-fill-dark': '#000000',
  'status-neutral-text-dark': '#B0B8C4',
  'status-neutral-fill-dark': '#6B7686',
  'status-neutral-tint-dark': '#1E2530',
  'status-neutral-on-fill-dark': '#000000',
  'status-success-text-light': '#106B2E',
  'status-success-fill-light': '#15803D',
  'status-success-tint-light': '#E2F3E8',
  'status-success-on-fill-light': '#FFFFFF',
  'status-warning-text-light': '#8A5300',
  'status-warning-fill-light': '#B45309',
  'status-warning-tint-light': '#FBEFD6',
  'status-warning-on-fill-light': '#FFFFFF',
  'status-danger-text-light': '#B3261E',
  'status-danger-fill-light': '#C62828',
  'status-danger-tint-light': '#FCE6E4',
  'status-danger-on-fill-light': '#FFFFFF',
  'status-info-text-light': '#1D4ED8',
  'status-info-fill-light': '#2563EB',
  'status-info-tint-light': '#E3ECFC',
  'status-info-on-fill-light': '#FFFFFF',
  'status-action-text-light': '#6D3FD6',
  'status-action-fill-light': '#7C3AED',
  'status-action-tint-light': '#EDE6FB',
  'status-action-on-fill-light': '#FFFFFF',
  'status-neutral-text-light': '#4B5563',
  'status-neutral-fill-light': '#6B7280',
  'status-neutral-tint-light': '#E8E9EC',
  'status-neutral-on-fill-light': '#FFFFFF',
  'platform-accent': '#E0971F',
  'brand-navy': '#1B2A41',
  'scanner-ground': '#000000',
  'scanner-frame': '#FFFFFF',
  'scanner-text': '#FFFFFF',
  'scanner-scrim': 'rgba(0,0,0,0.65)',
} as const;

export type ColorTokenName = keyof typeof colorTokens;

/** Radius scale with its role names (same values, the role is what a screen
 * spec cites). */
export const radiusTokens = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
  'hero-notch': 4,
  chip: 8,
  control: 12,
  sheet: 24,
  pill: 9999,
} as const;

/** Spacing scale 1 to 10 plus the named layout values. Points. */
export const spacingTokens = {
  '1': 4,
  '2': 8,
  '3': 12,
  '4': 16,
  '5': 20,
  '6': 24,
  '7': 32,
  '8': 40,
  '9': 48,
  '10': 64,
  'screen-margin': 20,
  'section-gap': 32,
  'hero-top': 48,
  'row-min-height': 56,
  'touch-min': 44,
  'touch-min-android': 48,
  'control-height': 52,
  'chip-height': 36,
  'option-row-height': 64,
  'touch-gap': 8,
  'calendar-grid-inset': 16,
  'content-max-width': 480,
} as const;

export type ShadowLayer = {
  readonly offsetX: number;
  readonly offsetY: number;
  readonly blur: number;
  readonly color: string;
};

/** Elevation. Dark is flat: a hairline border and a lighter surface, no
 * shadow. Light raised and sheet use the shadows below (DESIGN.md
 * `elevation`: `raised-light` 0 1px 2px / 0 4px 12px, `sheet-light`
 * 0 -8px 24px). Borders and backgrounds name colour roles, resolved per
 * theme by `useTheme()`. */
export const elevationTokens = {
  flat: { border: 'border' },
  'raised-dark': { background: 'surface-raised', border: 'border', shadow: [] as readonly ShadowLayer[] },
  'raised-light': {
    shadow: [
      { offsetX: 0, offsetY: 1, blur: 2, color: 'rgba(20,32,47,0.06)' },
      { offsetX: 0, offsetY: 4, blur: 12, color: 'rgba(20,32,47,0.08)' },
    ] as readonly ShadowLayer[],
  },
  'sheet-light': {
    shadow: [{ offsetX: 0, offsetY: -8, blur: 24, color: 'rgba(20,32,47,0.12)' }] as readonly ShadowLayer[],
  },
  'sheet-dark': { background: 'surface-raised', topBorder: 'border-strong', shadow: [] as readonly ShadowLayer[] },
} as const;
