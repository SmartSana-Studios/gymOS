import type { BadgeStatus, SubscriptionStatus } from '@/constants/subscription-status';
import { formatFcfa, formatRelativeDay, formatShortDate, formatTime } from '@/lib/localeFormat';
import { MAX_STAMP_SEGMENTS } from '@/lib/rewards';
import type { TFn } from '@/lib/weeklyGoalSheet';
import {
  homeSessionsOrFilter,
  isChargedMember,
  isHomeActivityPayment,
  resolveRefusal,
  SESSION_LAPSE_DAYS,
  type ChargingContext,
  type CollapsedDenials,
  type SessionsLine,
  type SessionsLineTone,
} from '@/lib/sessionState';
import type { RecentCheckIn } from '@/services/checkin';
import type { MyClassBooking } from '@/services/classes';
import type { OccupancyBand } from '@/services/occupancy';
import type { RecentPayment } from '@/services/payments';

// Story 34.3: the rules Home decides with, moved out of app/(tabs)/index.tsx without a change of behaviour. Pure: the screen's hook (hooks/use-home-data.ts)
// loads, this module decides and words, and the components under components/home/ draw what they are handed.

// Bounds the merged check-in + payment feed (Story 4.9 AC #3) -- renamed
// from RECENT_CHECK_INS_LIMIT now that it no longer bounds check-ins alone.
export const RECENT_ACTIVITY_LIMIT = 3;
// AC #1: "up to 2 nearest sessions," a smaller bound than the general
// activity feed above -- this is a schedule preview, not a feed.
export const UPCOMING_CLASSES_LIMIT = 2;

/** The occupancy bands Home draws (the pill takes the band from here, not from the service). */
export type HomeOccupancyBand = OccupancyBand;

// Tagged union so the render can distinguish a check-in row (existing
// appearance/behavior, unchanged) from a payment row (new, Story 4.9 AC #3)
// after the two feeds are merged and sorted together.
export type ActivityItem =
  | ({ kind: 'checkin' } & RecentCheckIn)
  | ({ kind: 'payment' } & RecentPayment);

// Date-only string ("YYYY-MM-DD") -- same local-Y/M/D construction as
// onboarding/plan.tsx's `formatDateOnly`, duplicated rather than imported
// since no shared date-utils module exists in this app yet.
export function parseDateOnly(value: string): Date {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
}

/** The hero's expiry date (Story 38.4): the short-date pattern of `lib/localeFormat.ts` ("12 Oct" / "12 octobre", the year only when it is not this year), as
 * every other date on Home reads; never a numeric "12/10" (UX-DR171). */
export function formatDateOnly(value: string, language: string): string {
  return formatShortDate(value, language);
}

/** A moment as the feed and the notices show it (Story 34.6): the relative day ("Today", "Yesterday", then the short date) and the time of day, from the
 * patterns of `lib/localeFormat.ts` ("Today, 8:14 AM" / "Aujourd'hui, 08:14"). A value that is not a date reads as empty text. */
export function formatCheckInTimestamp(value: string, language: string, t: TFn): string {
  const day = formatRelativeDay(value, language, t);
  const time = formatTime(value, language);
  return day && time ? `${day}, ${time}` : day || time;
}

/** The date on the sessions line ("N sessions ready, use by <date>"): the short date pattern (the year only when it is not this year). */
export function formatSessionUsableDate(value: string, language: string): string {
  return formatShortDate(value, language);
}

// Epic 15 (Story 15.3): same local-midnight date construction as
// formatDateOnly above -- both operands are local midnight, so the diff is
// normally a whole number of days. `Math.round` isn't a formality: a DST
// transition between `today` and `target` makes the raw ms diff land a few
// minutes off a full day (23h/25h), and rounding is what keeps that an exact
// day count.
export function daysUntil(value: string): number {
  const target = parseDateOnly(value);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - today.getTime()) / 86400000);
}

/** The PostgREST `or` filter for Home's own guest-session rows, for the moment it is asked (the hook has no date arithmetic of its own). */
export function homeSessionsFilterNow(timezone: string | null): string {
  return homeSessionsOrFilter(new Date(), timezone);
}

/** No active plan, then the row's status, else `no_plan`. */
export function resolveBadgeStatus(input: { noActivePlan: boolean; subscriptionStatus: SubscriptionStatus | null }): BadgeStatus {
  return input.noActivePlan ? 'no_plan' : (input.subscriptionStatus ?? 'no_plan');
}

export interface HomeActions {
  /** Story 4.15 (AC #1): all three renewal-eligible statuses. */
  showRenewCta: boolean;
  /** Only `expired` actually blocks gym access: an `expiring_soon` / `grace_period` member keeps the Check In shortcut alongside Renew. */
  showCheckInAction: boolean;
  /** Story 19.11: a charged member, Tara connected, refused for want of a session, with no cover and no usable session. */
  showSessionPay: boolean;
}

export function deriveHomeActions(input: {
  badgeStatus: BadgeStatus;
  chargingCtx: ChargingContext | null;
  taraMoneyConnected: boolean;
  sessionsLine: SessionsLine | null;
}): HomeActions {
  const { badgeStatus, chargingCtx, taraMoneyConnected, sessionsLine } = input;
  const showRenewCta =
    badgeStatus === 'expiring_soon' || badgeStatus === 'grace_period' || badgeStatus === 'expired';
  const showCheckInAction = badgeStatus !== 'expired';
  const charged = isChargedMember(chargingCtx);
  const showSessionPay =
    charged &&
    taraMoneyConnected &&
    resolveRefusal(chargingCtx) === 'session_required' &&
    !!sessionsLine &&
    !sessionsLine.coveredToday &&
    sessionsLine.usableCount === 0;
  return { showRenewCta, showCheckInAction, showSessionPay };
}

/** Epic 15 (Story 15.3): expiring_soon/grace_period get a "days until expiry" framing instead of a plain date -- active is unaffected. A <= 0 day count
 * (expiry lands today, or a data race before status flips to expired) is null, which falls back to the plain-date phrasing. */
export function eligibleDayCount(badgeStatus: BadgeStatus, dayCount: number | null): number | null {
  return (badgeStatus === 'expiring_soon' || badgeStatus === 'grace_period') && dayCount !== null && dayCount > 0
    ? dayCount
    : null;
}

/** Check-ins plus payments (an unconfirmed or flagged session payment is not a payment event on Home), newest first, capped. */
export function mergeRecentActivity(
  checkIns: readonly RecentCheckIn[],
  payments: readonly RecentPayment[],
  limit: number = RECENT_ACTIVITY_LIMIT,
): ActivityItem[] {
  const merged: ActivityItem[] = [
    ...checkIns.map((event) => ({ kind: 'checkin' as const, ...event })),
    // Story 19.11: an unconfirmed/flagged session payment is not a
    // payment event on Home (history shows it as Failed/Processing).
    ...payments
      .filter(isHomeActivityPayment)
      .map((payment) => ({ kind: 'payment' as const, ...payment })),
  ].sort((a, b) => {
    const aTime = a.kind === 'checkin' ? a.checkedInAt : a.createdAt;
    const bTime = b.kind === 'checkin' ? b.checkedInAt : b.createdAt;
    return new Date(bTime).getTime() - new Date(aTime).getTime();
  });
  return merged.slice(0, limit);
}

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Built strings for the components (they take text, never dates or statuses)
// ---------------------------------------------------------------------------------------------------------------------------------------------

export interface HomeSessionsText {
  tone: SessionsLineTone;
  text: string;
  /** The "unused sessions lapse in N days" caption, only while sessions are usable and today is not already covered. */
  lapseCaption: string | null;
}

/** The sessions line of the status card; none for an expired or plan-less member. */
export function buildSessionsText(input: {
  badgeStatus: BadgeStatus;
  sessionsLine: SessionsLine | null;
  locale: string;
  t: TFn;
}): HomeSessionsText | null {
  const { badgeStatus, sessionsLine, locale, t } = input;
  if (!sessionsLine || badgeStatus === 'expired' || badgeStatus === 'no_plan') return null;
  const text = sessionsLine.coveredToday
    ? t('home.sessions.coveredToday')
    : sessionsLine.usableCount > 0 && sessionsLine.soonestUsableUntil
      ? t('home.sessions.ready', {
          count: sessionsLine.usableCount,
          date: formatSessionUsableDate(sessionsLine.soonestUsableUntil, locale),
        })
      : t('home.sessions.none');
  const lapseCaption =
    sessionsLine.usableCount > 0 && !sessionsLine.coveredToday
      ? t('home.sessions.lapseCaption', { days: SESSION_LAPSE_DAYS })
      : null;
  return { tone: sessionsLine.tone, text, lapseCaption };
}

/** The one denial notice: the latest refused scan, and "+N more" when there are others. */
export function buildDenialText(denials: CollapsedDenials, locale: string, t: TFn): string {
  return (
    t('home.sessionDenied', { when: formatCheckInTimestamp(denials.latest.scannedAt, locale, t) }) +
    (denials.more > 0 ? ` ${t('home.sessionDeniedMore', { count: denials.more })}` : '')
  );
}

export interface HomeActivityRow {
  key: string;
  kind: 'checkin' | 'payment';
  id: string;
  title: string;
  meta: string;
}

export function buildActivityRows(items: readonly ActivityItem[], locale: string, t: TFn): HomeActivityRow[] {
  return items.map((item) =>
    item.kind === 'checkin'
      ? {
          key: `checkin-${item.id}`,
          kind: 'checkin' as const,
          id: item.id,
          title: t('home.checkedIn'),
          meta: formatCheckInTimestamp(item.checkedInAt, locale, t),
        }
      : {
          key: `payment-${item.id}`,
          kind: 'payment' as const,
          id: item.id,
          // Story 34.6: amounts go through `formatFcfa` ("25,000 FCFA" / "25 000 FCFA"), which carries the currency word, so the strings take the amount alone.
          title:
            item.purpose === 'session'
              ? t('home.sessionPaymentRecorded', { amount: formatFcfa(item.amount, locale) })
              : t('home.paymentRecorded', { amount: formatFcfa(item.amount, locale) }),
          meta: formatCheckInTimestamp(item.createdAt, locale, t),
        },
  );
}

/** The first word of the display name, or null. */
export function firstNameOf(displayName: string | null): string | null {
  return displayName?.trim().split(/\s+/)[0] ?? null;
}

// Story 34.5: the header's bell badge, its label, its hit area and the front-desk sheet's "show this at the desk" block.

/** The badge counts to this and then reads "9+" (UX-DR83). */
export const BELL_BADGE_CAP = 9;

/** The text in the bell badge: nothing at 0 (or a count that is not a positive whole number), the number up to the cap, "9+" above it. The text is the same in
 * both languages, so it is not a catalogue string. */
export function bellBadgeText(count: number): string | null {
  if (!Number.isFinite(count) || count < 1) return null;
  const whole = Math.floor(count);
  return whole > BELL_BADGE_CAP ? `${BELL_BADGE_CAP}+` : String(whole);
}

/** The bell's accessibility label: the plain title with nothing unread, else the title with the real number (not the capped one: "12 unread", UX-DR83). */
export function bellLabel(count: number, t: TFn): string {
  return Number.isFinite(count) && count >= 1 ? t('home.header.bellUnread', { count: Math.floor(count) }) : t('notifications.title');
}

/** The side of a header control's hit area: 44 on iOS, 48 on Android (UX-DR156; the figures of `TOUCH_MIN` in lib/a11y.ts, restated here because that file imports
 * react-native and this one stays loadable by the node tests). The two controls sit 8 apart (`TOUCH_GAP`). */
export function headerTargetSize(platform: string): number {
  return platform === 'android' ? 48 : 44;
}

export interface FrontDeskDetails {
  readonly gymName: string | null;
  readonly memberName: string | null;
}

/** What the front-desk sheet shows under "Show this at the desk": the gym name and the member's name, each trimmed, nothing for a blank one. No payment
 * method and no member ID (UX-DR45), so nothing else is accepted. Null when there is nothing to show, so the block is left out rather than drawn empty. */
export function frontDeskDetails(gymName: string | null | undefined, memberName: string | null | undefined): FrontDeskDetails | null {
  const gym = gymName?.trim() || null;
  const member = memberName?.trim() || null;
  return gym === null && member === null ? null : { gymName: gym, memberName: member };
}

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Story 34.6: the stack below the hero
// ---------------------------------------------------------------------------------------------------------------------------------------------

/** The occupancy meter has three segments, filled from the start: `low` one, `medium` two, `busy` three (UX-DR63). */
export const OCCUPANCY_SEGMENT_COUNT = 3;

export function occupancySegments(band: HomeOccupancyBand): number {
  return band === 'low' ? 1 : band === 'medium' ? 2 : 3;
}

export interface HomeSectionPresence {
  /** "My workout plan": one row, only when the plan has a name (not null). */
  readonly workoutRow: boolean;
  /** "Upcoming classes": only when there are rows. */
  readonly upcomingClasses: boolean;
  /** "Recent activity" has rows; otherwise the section says "No recent activity". The section itself is always present. */
  readonly activityRows: boolean;
}

/** Which optional blocks of Home's stack have data (each is absent otherwise, UX-DR118). */
export function homeSectionPresence(input: { workoutPlanName: string | null; upcomingCount: number; activityCount: number }): HomeSectionPresence {
  return { workoutRow: input.workoutPlanName !== null, upcomingClasses: input.upcomingCount > 0, activityRows: input.activityCount > 0 };
}

export interface HomeClassRow {
  id: string;
  title: string;
  /** The time, already formatted. */
  meta: string;
}

/** The upcoming class rows: the booking's name and its moment as the feed words it. Display only; the section's "See all" is the one target. */
export function buildClassRows(bookings: readonly MyClassBooking[], language: string, t: TFn): HomeClassRow[] {
  return bookings.map((booking) => ({ id: booking.bookingId, title: booking.className, meta: formatCheckInTimestamp(booking.scheduledAt, language, t) }));
}

/** Loyalty progress is one segment per step up to `MAX_STAMP_SEGMENTS` (12), a continuous bar above (UX-DR68). The filled part is clamped to the total. */
export type LoyaltyShape = { kind: 'segments'; total: number; done: number } | { kind: 'bar'; fraction: number };

export function loyaltyShape(current: number, total: number): LoyaltyShape {
  const safeTotal = Number.isFinite(total) && total > 0 ? Math.floor(total) : 0;
  const done = Number.isFinite(current) ? Math.min(safeTotal, Math.max(0, Math.floor(current))) : 0;
  if (safeTotal > MAX_STAMP_SEGMENTS) return { kind: 'bar', fraction: done / safeTotal };
  return { kind: 'segments', total: safeTotal, done };
}
