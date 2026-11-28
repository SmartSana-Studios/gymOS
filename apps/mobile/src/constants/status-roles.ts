import type { ResolvedColors, StatusRole } from '@/lib/themeResolve';

/**
 * Story 32.4 (UX-DR6 to UX-DR9): every named state of the member app mapped
 * to one of the six status roles. This is data, not styling: the roles
 * resolve to colours through `useTheme()` in both themes, and the tests pin
 * the red rule against this table.
 *
 * Red (`danger`) is exactly: an expired or suspended membership, access
 * denied, a destructive action and its confirmation, a payment refused or
 * flagged, and a field validation error. Nothing else is red.
 */

/** `inverse` is not a status role: the bell's unread count is neither red
 * nor the gym accent, it is `inverse-surface` with `inverse-text`. */
export type StateRole = StatusRole | 'inverse';

export const STATE_ROLE = {
  // success
  checked_in: 'success',
  active: 'success',
  verified: 'success',
  paid: 'success',
  today_covered: 'success',
  met_goal: 'success',
  // warning
  expiring_soon: 'warning',
  grace_period: 'warning',
  at_risk: 'warning',
  already_done: 'warning',
  wrong_qr: 'warning',
  recoverable_load_error: 'warning',
  offline: 'warning',
  pending_sync: 'warning',
  failed_save: 'warning',
  pending: 'warning',
  streak_missed: 'warning',
  streak_ended: 'warning',
  // info
  offline_verify: 'info',
  post_sync_denial_notice: 'info',
  guest_no_paid_session: 'info',
  pending_verification: 'info',
  unknown_payment_result: 'info',
  // action
  session_required: 'action',
  approve_on_phone: 'action',
  processing: 'action',
  // neutral
  no_plan: 'neutral',
  locked: 'neutral',
  gate_screen: 'neutral',
  suspended_gym: 'neutral',
  secondary_people_chip: 'neutral',
  // danger: the whole list
  expired: 'danger',
  suspended_membership: 'danger',
  access_denied: 'danger',
  destructive_action: 'danger',
  destructive_confirmation: 'danger',
  payment_refused: 'danger',
  flagged: 'danger',
  field_validation_error: 'danger',
  // not a status role
  bell_unread_count: 'inverse',
} as const satisfies Record<string, StateRole>;

export type StateName = keyof typeof STATE_ROLE;

/** The states that may be red, and no others. */
export const DANGER_STATES = [
  'expired',
  'suspended_membership',
  'access_denied',
  'destructive_action',
  'destructive_confirmation',
  'payment_refused',
  'flagged',
  'field_validation_error',
] as const satisfies readonly StateName[];

/** States that must never be red (DESIGN.md note for UX). */
export const NEVER_DANGER_STATES = [
  'recoverable_load_error',
  'offline',
  'pending',
  'pending_sync',
  'unknown_payment_result',
  'streak_missed',
  'streak_ended',
  'suspended_gym',
  'bell_unread_count',
] as const satisfies readonly StateName[];

/** A chip's three colours: tint background, tint border (the same colour, so
 * no visible border: the spine gives status chips none), status text. */
export interface BadgeColors {
  readonly bg: string;
  readonly border: string;
  readonly text: string;
}

const badgeCache = new WeakMap<ResolvedColors, Readonly<Record<StatusRole, BadgeColors>>>();

/** Chip colours for a role under a resolved colour set. Computed once per
 * colour set (there are two) and cached, so a render allocates nothing. */
export function badgeColors(role: StatusRole, colors: ResolvedColors): BadgeColors {
  let table = badgeCache.get(colors);
  if (!table) {
    const entries = (Object.keys(colors.status) as StatusRole[]).map((r) => {
      const s = colors.status[r];
      return [r, Object.freeze({ bg: s.tint, border: s.tint, text: s.text })] as const;
    });
    table = Object.freeze(Object.fromEntries(entries)) as Readonly<Record<StatusRole, BadgeColors>>;
    badgeCache.set(colors, table);
  }
  return table[role];
}

/** The tint names an `IconChip` takes, other than the gym accent. */
export type ChipTint = 'success' | 'warning' | 'danger' | 'neutral' | 'primary';

export interface ChipColors {
  readonly bg: string;
  readonly border: string;
  readonly icon: string;
}

const chipCache = new WeakMap<ResolvedColors, Readonly<Record<ChipTint, ChipColors>>>();

/** Icon-chip colours: a status tint takes its role (tint, text glyph); the
 * old `primary` tint is `surface-raised` with a `text-primary` glyph and a
 * `border` hairline. Unknown tints fall back to neutral. Cached per colour
 * set like `badgeColors`. */
export function chipColors(tint: ChipTint, colors: ResolvedColors): ChipColors {
  let table = chipCache.get(colors);
  if (!table) {
    const fromRole = (role: StatusRole): ChipColors =>
      Object.freeze({ bg: colors.status[role].tint, border: colors.status[role].tint, icon: colors.status[role].text });
    table = Object.freeze({
      success: fromRole('success'),
      warning: fromRole('warning'),
      danger: fromRole('danger'),
      neutral: fromRole('neutral'),
      primary: Object.freeze({ bg: colors.surfaceRaised, border: colors.border, icon: colors.textPrimary }),
    });
    chipCache.set(colors, table);
  }
  return table[tint] ?? table.neutral;
}
