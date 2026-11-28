import { STATE_ROLE } from '@/constants/status-roles';
import type { StatusRole } from '@/lib/themeResolve';

export type SubscriptionStatus = 'active' | 'expiring_soon' | 'grace_period' | 'expired';
export type BadgeStatus = SubscriptionStatus | 'no_plan';

export const SUBSCRIPTION_STATUSES: readonly SubscriptionStatus[] = [
  'active',
  'expiring_soon',
  'grace_period',
  'expired',
];
export function isSubscriptionStatus(value: string): value is SubscriptionStatus {
  return (SUBSCRIPTION_STATUSES as readonly string[]).includes(value);
}

// Story 32.4: each status maps to a status role (constants/status-roles.ts), not
// to hex. A screen resolves chip tint and text through `useTheme()`:
// `badgeColors(STATUS_COLORS[status], theme.colors)`. Meaning is unchanged
// (active green, expiring and grace amber, expired red, no plan grey) and now
// holds in both themes.
export const STATUS_COLORS: Record<BadgeStatus, StatusRole> = {
  active: STATE_ROLE.active,
  expiring_soon: STATE_ROLE.expiring_soon,
  grace_period: STATE_ROLE.grace_period,
  expired: STATE_ROLE.expired,
  no_plan: STATE_ROLE.no_plan,
};

export const statusLabelKey: Record<BadgeStatus, string> = {
  active: 'home.status.active',
  expiring_soon: 'home.status.expiringSoon',
  grace_period: 'home.status.gracePeriod',
  expired: 'home.status.expired',
  no_plan: 'home.status.noPlan',
};
