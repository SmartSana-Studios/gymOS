import { formatFcfa, formatShortDate } from '@/lib/localeFormat';
import { SESSION_LAPSE_DAYS } from '@/lib/sessionState';

/**
 * The pure view logic of the membership plan screen (Story 36.8, MA-13): which price sentence a plan reads, the five label-and-value rows in order, the two lines only a
 * pay-per-session plan adds, and which sentence the error face says. Nothing here reads React, a theme, a service or the network; the amount goes through `formatFcfa` and the
 * dates through `formatShortDate` (Story 33.1), so there is one money formatter and no raw date call.
 */

export type PlanViewT = (key: string, options?: Record<string, unknown>) => string;

export type PlanType = 'pay_per_session' | 'monthly' | 'coach_inclusive' | 'class_only';

/** The sentence under "Access" for each plan type (the description the old screen showed, moved here unchanged). Keyed on `PlanType`, so a new enum value is a compile error. */
export const ACCESS_DESCRIPTION_KEY: Record<PlanType, string> = {
  pay_per_session: 'plan.access.payPerSession',
  monthly: 'plan.access.monthly',
  coach_inclusive: 'plan.access.coachInclusive',
  class_only: 'plan.access.classOnly',
};

/** What the rules read of a plan: the fields the screen already loads. */
export interface PlanViewInput {
  planType: PlanType;
  price: number;
  billingInterval: string;
  durationDays: number | null;
  startDate: string;
  expiryDate: string | null;
}

/** One label-and-value row of the plan (or of a receipt), in the order it is drawn. */
export interface DetailRowData {
  key: string;
  label: string;
  value: string;
}

/**
 * The price per period as one sentence with the amount as a parameter ("25,000 FCFA per month", "25 000 FCFA par an"): the interval is folded into the price (Voice: no row
 * labelled "billing"). A pay-per-session plan has no meaningful interval, so it reads per day. `annual` is the year form; anything else the month form, as the old screen did.
 */
export function priceLine(plan: Pick<PlanViewInput, 'planType' | 'price' | 'billingInterval'>, language: string, t: PlanViewT): string {
  const price = formatFcfa(plan.price, language);
  if (plan.planType === 'pay_per_session') return t('plan.pricePerDay', { price });
  return plan.billingInterval === 'annual' ? t('plan.pricePerYear', { price }) : t('plan.pricePerMonth', { price });
}

/** Price per period, Duration, Active from, Expires, Access, in that order, each only when it has a value. A pay-per-session plan reads "Price per day". */
export function planDetailRows(plan: PlanViewInput, language: string, t: PlanViewT): DetailRowData[] {
  const perDay = plan.planType === 'pay_per_session';
  const rows: DetailRowData[] = [
    { key: 'price', label: t(perDay ? 'plan.pricePerDayLabel' : 'plan.pricePerPeriodLabel'), value: priceLine(plan, language, t) },
    {
      key: 'duration',
      label: t('plan.durationLabel'),
      value: perDay || plan.durationDays === null ? t('plan.noFixedDuration') : t('plan.durationDays', { count: plan.durationDays }),
    },
    { key: 'activeFrom', label: t('plan.activeFromLabel'), value: formatShortDate(plan.startDate, language) },
    { key: 'expires', label: t('plan.expiryLabel'), value: plan.expiryDate ? formatShortDate(plan.expiryDate, language) : t('plan.noExpiry') },
    { key: 'access', label: t('plan.accessLabel'), value: t(ACCESS_DESCRIPTION_KEY[plan.planType]) },
  ];
  return rows.filter((row) => row.value !== '');
}

/** The two existing lines only a pay-per-session plan adds under its rows ("Covers the whole day." and the lapse caption); none for any other plan type. No new data: the lapse
 * window is the constant `lib/sessionState.ts` already exports. */
export function sessionNotes(planType: PlanType, t: PlanViewT): string[] {
  return planType === 'pay_per_session' ? [t('paySession.coversDay'), t('home.sessions.lapseCaption', { days: SESSION_LAPSE_DAYS })] : [];
}

/** The body of the plan screen's error face: the offline sentence when connectivity is already known to be down, otherwise the generic one. */
export function planErrorBody(isConnected: boolean, t: PlanViewT): string {
  return isConnected ? t('plan.errorLoadFailed') : t('plan.errorLoadOffline');
}
