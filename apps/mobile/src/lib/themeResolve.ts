import { colorTokens } from '@/constants/tokens';

/**
 * Resolves the token file into the colours a screen reads (Story 32.2,
 * DESIGN.md Colors, "How tokens resolve"): every role under its unsuffixed
 * name, no `-dark` or `-light` leaking out, status roles grouped by role.
 *
 * Both schemes are computed ONCE, when this module loads, and frozen.
 * `resolveColors` and `resolveTheme` return the same object for the same
 * scheme every time, so a consumer that compares by reference never
 * re-renders for nothing and a render does no resolving work (the
 * performance reference phone is the weakest supported one).
 */

export type Scheme = 'light' | 'dark';

export const STATUS_ROLES = ['success', 'warning', 'danger', 'info', 'action', 'neutral'] as const;
export type StatusRole = (typeof STATUS_ROLES)[number];

export interface StatusColors {
  /** Text and icon on background, surface and surface-raised. */
  readonly text: string;
  /** Solid fill: overlay, dot, badge. */
  readonly fill: string;
  /** Label on `fill`. */
  readonly onFill: string;
  /** Chip background. */
  readonly tint: string;
}

export interface ResolvedColors {
  readonly background: string;
  readonly surface: string;
  readonly surfaceRaised: string;
  readonly textPrimary: string;
  readonly textSecondary: string;
  readonly textTertiary: string;
  readonly border: string;
  readonly borderStrong: string;
  /** Platform accent; the gym adjustment arrives in Story 32.6. */
  readonly accentFill: string;
  readonly accentText: string;
  readonly onAccent: string;
  readonly accentMuted: string;
  readonly inverseSurface: string;
  readonly inverseText: string;
  readonly scrim: string;
  readonly celebrationScrim: string;
  readonly status: { readonly [R in StatusRole]: StatusColors };
  // Theme-invariant: identical in both schemes.
  readonly platformAccent: string;
  readonly brandNavy: string;
  readonly scannerGround: string;
  readonly scannerFrame: string;
  readonly scannerText: string;
  readonly scannerScrim: string;
}

type ThemedName =
  | 'background'
  | 'surface'
  | 'surface-raised'
  | 'text-primary'
  | 'text-secondary'
  | 'text-tertiary'
  | 'border'
  | 'border-strong'
  | 'accent-fill'
  | 'accent-text'
  | 'on-accent'
  | 'accent-muted'
  | 'inverse-surface'
  | 'inverse-text'
  | 'scrim'
  | 'celebration-scrim';

function themed(name: ThemedName, scheme: Scheme): string {
  return colorTokens[`${name}-${scheme}` as const];
}

function statusColors(role: StatusRole, scheme: Scheme): StatusColors {
  const key = (part: 'text' | 'fill' | 'on-fill' | 'tint') =>
    colorTokens[`status-${role}-${part}-${scheme}` as const];
  return Object.freeze({
    text: key('text'),
    fill: key('fill'),
    onFill: key('on-fill'),
    tint: key('tint'),
  });
}

function buildColors(scheme: Scheme): ResolvedColors {
  return Object.freeze({
    background: themed('background', scheme),
    surface: themed('surface', scheme),
    surfaceRaised: themed('surface-raised', scheme),
    textPrimary: themed('text-primary', scheme),
    textSecondary: themed('text-secondary', scheme),
    textTertiary: themed('text-tertiary', scheme),
    border: themed('border', scheme),
    borderStrong: themed('border-strong', scheme),
    accentFill: themed('accent-fill', scheme),
    accentText: themed('accent-text', scheme),
    onAccent: themed('on-accent', scheme),
    accentMuted: themed('accent-muted', scheme),
    inverseSurface: themed('inverse-surface', scheme),
    inverseText: themed('inverse-text', scheme),
    scrim: themed('scrim', scheme),
    celebrationScrim: themed('celebration-scrim', scheme),
    status: Object.freeze({
      success: statusColors('success', scheme),
      warning: statusColors('warning', scheme),
      danger: statusColors('danger', scheme),
      info: statusColors('info', scheme),
      action: statusColors('action', scheme),
      neutral: statusColors('neutral', scheme),
    }),
    platformAccent: colorTokens['platform-accent'],
    brandNavy: colorTokens['brand-navy'],
    scannerGround: colorTokens['scanner-ground'],
    scannerFrame: colorTokens['scanner-frame'],
    scannerText: colorTokens['scanner-text'],
    scannerScrim: colorTokens['scanner-scrim'],
  });
}

/** The eight keys every existing screen reads from `useTheme()`. */
export interface LegacyColors {
  readonly text: string;
  readonly textSecondary: string;
  readonly background: string;
  readonly surface: string;
  readonly surfaceElevated: string;
  readonly border: string;
  readonly backgroundElement: string;
  readonly backgroundSelected: string;
}

/** What `useTheme()` returns: the resolved colours under `colors`, plus the
 * eight legacy keys as aliases so no screen file needs an edit. */
export interface Theme extends LegacyColors {
  readonly colors: ResolvedColors;
}

/** Alias map (Story 32.2 group 3): `text` is `textPrimary`;
 * `surfaceElevated` and `backgroundElement` are `surfaceRaised`;
 * `backgroundSelected` is `accentMuted`; the rest keep their name. */
export function legacyColors(colors: ResolvedColors): LegacyColors {
  return {
    text: colors.textPrimary,
    textSecondary: colors.textSecondary,
    background: colors.background,
    surface: colors.surface,
    surfaceElevated: colors.surfaceRaised,
    border: colors.border,
    backgroundElement: colors.surfaceRaised,
    backgroundSelected: colors.accentMuted,
  };
}

function buildTheme(colors: ResolvedColors): Theme {
  return Object.freeze({ ...legacyColors(colors), colors });
}

const COLORS: Readonly<Record<Scheme, ResolvedColors>> = Object.freeze({
  dark: buildColors('dark'),
  light: buildColors('light'),
});

const THEMES: Readonly<Record<Scheme, Theme>> = Object.freeze({
  dark: buildTheme(COLORS.dark),
  light: buildTheme(COLORS.light),
});

function assertScheme(scheme: string): asserts scheme is Scheme {
  if (scheme !== 'dark' && scheme !== 'light') {
    throw new Error(`Unknown colour scheme "${String(scheme)}"; expected "light" or "dark"`);
  }
}

/** The resolved colours for a scheme. Same frozen object on every call. */
export function resolveColors(scheme: Scheme): ResolvedColors {
  assertScheme(scheme);
  return COLORS[scheme];
}

/** The full theme (resolved colours plus legacy aliases) for a scheme. Same
 * frozen object on every call. */
export function resolveTheme(scheme: Scheme): Theme {
  assertScheme(scheme);
  return THEMES[scheme];
}

/** Story 32.4: the scheme the device reports (`useColorScheme()`), as one of
 * ours. Until Story 32.5 adds the stored preference the scheme IS the
 * device's; an unknown or missing value ("unspecified", null, undefined)
 * resolves to dark, which is the look the app ships today. */
export function resolveDeviceScheme(raw: string | null | undefined): Scheme {
  return raw === 'light' ? 'light' : 'dark';
}
