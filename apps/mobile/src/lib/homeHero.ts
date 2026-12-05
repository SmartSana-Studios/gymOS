import type { IconName } from '@/constants/icons';
import { STATE_ROLE } from '@/constants/status-roles';
import { STATUS_COLORS, statusLabelKey, type BadgeStatus } from '@/constants/subscription-status';
import type { EngagementGate } from '@/lib/engagementGate';
import { deriveHomeActions, eligibleDayCount, formatDateOnly, type HomeActions } from '@/lib/homeView';
import type { ChargingContext, SessionsLine } from '@/lib/sessionState';
import type { StatusRole } from '@/lib/themeResolve';
import type { TFn } from '@/lib/weeklyGoalSheet';

/**
 * Story 34.4 (MA-09, UX-DR39, UX-DR119): the view model of Home's one hero module. Pure, no I/O: it takes what Home already knows (the badge status, the plan,
 * the expiry and its day count, the charging context, the sessions line, the Mobile Money flag, the engagement gate and the streak weeks) and returns what
 * the hero draws, already worded: the status chip, the plan name, one sentence, the largest element (a numeral with its caption and spoken label, or a status
 * headline), the primary action and at most two quiet actions.
 *
 * The code decides which actions exist (`deriveHomeActions`, unchanged); the spine only decides which one is primary. The quiet actions are every other action
 * that exists in the state, in the order Pay for a session, Renew or See front desk, Check in, View plan, never more than two (a state that would have a
 * third drops View plan first, then Check in).
 */

export type HeroActionId = 'renew' | 'seeFrontDesk' | 'checkIn' | 'viewPlan' | 'paySession';

export interface HeroAction {
  id: HeroActionId;
  label: string;
}

export interface HeroChip {
  role: StatusRole;
  icon: IconName;
  label: string;
}

export type HeroNumeralUnit = 'weeks' | 'days' | 'sessions';

export type HeroLargest =
  | {
      kind: 'numeral';
      unit: HeroNumeralUnit;
      /** Always at least 1: a zero is never drawn. */
      value: number;
      /** The `body-small` unit caption ("weeks in a row"). */
      caption: string;
      /** The static spoken form of the final value, so a count-up never reads intermediate values. */
      spoken: string;
    }
  | { kind: 'headline'; text: string };

export interface HomeHeroView {
  chip: HeroChip;
  /** `body-strong`; null when the plan name is already the headline, or there is none. */
  planName: string | null;
  sentence: string | null;
  largest: HeroLargest;
  primary: HeroAction;
  quiet: HeroAction[];
}

export interface HomeHeroInput {
  badgeStatus: BadgeStatus;
  planName: string | null;
  expiryDate: string | null;
  /** Whole days from today to `expiryDate` (`daysUntil`), or null without an expiry. */
  dayCount: number | null;
  taraMoneyConnected: boolean;
  chargingCtx: ChargingContext | null;
  sessionsLine: SessionsLine | null;
  engagementGate: EngagementGate;
  /** `homeStreakNumeral(view, engagement)`: a whole number of weeks, at least 1, or null. Ignored unless the gate is on. */
  streakWeeks: number | null;
  locale: string;
  t: TFn;
}

/** The chip glyph of each plan status (Story 34.4 table): danger only for expired, and the warning glyph differs between expiring and grace. */
export const HERO_STATUS_ICON: Record<BadgeStatus, IconName> = {
  active: 'check-circle',
  expiring_soon: 'clock',
  grace_period: 'warning',
  expired: 'x-circle',
  no_plan: 'info',
};

export const MAX_QUIET_ACTIONS = 2;

/** A charged member on an active plan reads as a guest (covered today, sessions, or Pay per session); the sessions line exists only for a charged member. */
function isGuestHero(badgeStatus: BadgeStatus, sessionsLine: SessionsLine | null): boolean {
  return sessionsLine !== null && badgeStatus === 'active';
}

function primaryOf(badgeStatus: BadgeStatus, guest: boolean, taraMoneyConnected: boolean, actions: HomeActions): HeroActionId {
  if (guest) return actions.showSessionPay ? 'paySession' : 'checkIn';
  const renewOrDesk: HeroActionId = taraMoneyConnected ? 'renew' : 'seeFrontDesk';
  switch (badgeStatus) {
    case 'expiring_soon':
      return taraMoneyConnected ? 'renew' : 'checkIn';
    case 'grace_period':
    case 'expired':
      return renewOrDesk;
    case 'active':
    case 'no_plan':
      return 'checkIn';
  }
}

function labelOf(id: HeroActionId, t: TFn): string {
  switch (id) {
    case 'paySession':
      return t('home.paySession');
    case 'renew':
      return t('home.renew');
    case 'seeFrontDesk':
      return t('home.seeFrontDesk');
    case 'checkIn':
      return t('home.checkIn');
    case 'viewPlan':
      return t('home.viewPlan');
  }
}

/** The actions that exist in the state, in the quiet order. */
function existingActions(actions: HomeActions, taraMoneyConnected: boolean): HeroActionId[] {
  const found: HeroActionId[] = [];
  if (actions.showSessionPay) found.push('paySession');
  if (actions.showRenewCta) found.push(taraMoneyConnected ? 'renew' : 'seeFrontDesk');
  if (actions.showCheckInAction) found.push('checkIn');
  found.push('viewPlan');
  return found;
}

function chipOf(input: HomeHeroInput, guestLine: SessionsLine | null): HeroChip {
  const { badgeStatus, t } = input;
  if (guestLine) {
    if (guestLine.coveredToday) return { role: STATE_ROLE.today_covered, icon: 'check-circle', label: t('home.sessions.coveredToday') };
    // UX-DR119: neutral while sessions are usable, info when there are none (a recoverable step, never red).
    return {
      role: guestLine.usableCount > 0 ? 'neutral' : STATE_ROLE.guest_no_paid_session,
      icon: 'ticket',
      label: t('home.hero.payPerSession'),
    };
  }
  return { role: STATUS_COLORS[badgeStatus], icon: HERO_STATUS_ICON[badgeStatus], label: t(statusLabelKey[badgeStatus]) };
}

function numeral(unit: HeroNumeralUnit, value: number, t: TFn): HeroLargest {
  const captionKey = { weeks: 'home.hero.weeksCaption', days: 'home.hero.daysCaption', sessions: 'home.hero.sessionsCaption' }[unit];
  const spokenKey = { weeks: 'engage.streak.weeks', days: 'home.expiresInDays', sessions: 'home.hero.sessionsSpoken' }[unit];
  return { kind: 'numeral', unit, value, caption: t(captionKey, { count: value }), spoken: t(spokenKey, { count: value }) };
}

export function buildHomeHero(input: HomeHeroInput): HomeHeroView {
  const { badgeStatus, planName, expiryDate, dayCount, taraMoneyConnected, chargingCtx, sessionsLine, engagementGate, streakWeeks, locale, t } = input;
  const guestLine = sessionsLine !== null && isGuestHero(badgeStatus, sessionsLine) ? sessionsLine : null;
  const actions = deriveHomeActions({ badgeStatus, chargingCtx, taraMoneyConnected, sessionsLine });
  const expiresOn = expiryDate ? t('home.expiresOn', { date: formatDateOnly(expiryDate, locale) }) : null;

  // Largest element, sentence, and whether the plan name is the headline.
  let largest: HeroLargest;
  let sentence: string | null = null;
  let planNameIsHeadline = false;
  const planHeadline = (): HeroLargest => {
    planNameIsHeadline = planName !== null && planName.trim() !== '';
    return { kind: 'headline', text: planNameIsHeadline ? (planName as string) : t(statusLabelKey[badgeStatus]) };
  };

  if (guestLine) {
    largest = guestLine.usableCount > 0 ? numeral('sessions', guestLine.usableCount, t) : { kind: 'headline', text: t('home.hero.payPerSessionHeadline') };
  } else if (badgeStatus === 'expired') {
    largest = { kind: 'headline', text: t('home.expiredNote') };
  } else if (badgeStatus === 'no_plan') {
    largest = { kind: 'headline', text: t('home.noPlanNote') };
  } else if (badgeStatus === 'grace_period') {
    largest = { kind: 'headline', text: t('home.hero.graceHeadline') };
    const graceDays = eligibleDayCount(badgeStatus, dayCount);
    sentence = graceDays !== null ? t('home.expiresInDays', { count: graceDays }) : expiresOn;
  } else {
    // Active or expiring soon: the streak weeks (active only, gate on, at least 1), else the days left, else the plan name as a headline.
    const days = badgeStatus === 'active' ? (dayCount !== null && dayCount > 0 ? dayCount : null) : eligibleDayCount(badgeStatus, dayCount);
    if (badgeStatus === 'active' && engagementGate === 'on' && streakWeeks !== null && Number.isInteger(streakWeeks) && streakWeeks >= 1) largest = numeral('weeks', streakWeeks, t);
    else if (days !== null) largest = numeral('days', days, t);
    else largest = planHeadline();
    sentence = expiresOn;
  }

  const primaryId = primaryOf(badgeStatus, guestLine !== null, taraMoneyConnected, actions);
  const quietIds = existingActions(actions, taraMoneyConnected)
    .filter((id) => id !== primaryId)
    .slice(0, MAX_QUIET_ACTIONS);

  return {
    chip: chipOf(input, guestLine),
    planName: planNameIsHeadline || !planName || planName.trim() === '' ? null : planName,
    sentence,
    largest,
    primary: { id: primaryId, label: labelOf(primaryId, t) },
    quiet: quietIds.map((id) => ({ id, label: labelOf(id, t) })),
  };
}
