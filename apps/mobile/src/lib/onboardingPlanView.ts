import { formatAmountDigits, formatFcfa, formatShortDate } from '@/lib/localeFormat';
import { spokenAmountFcfa } from '@/lib/spoken';

/**
 * The pure view logic of the onboarding plan step (Story 37.7, MA-08): what the loaded plan reads as on the screen. The name, the price as one string (the shared money formatter
 * of Story 33.1, never a `{price} {currency}` join), the period under it, the spoken form of the two together, and the label-and-value rows. Nothing here reads React, a theme, a
 * service or the network; the dates go through the shared date patterns, so there is no raw date call and a date-only value never shifts a day.
 */

export type OnboardingPlanT = (key: string, options?: Record<string, unknown>) => string;

/** What the rules read of a plan: the fields the screen already loads. */
export interface OnboardingPlanInput {
  planName: string;
  planType: string;
  price: number;
  currency: string;
  billingInterval: string;
  durationDays: number | null;
  startDate: string;
  expiryDate: string | null;
}

export interface OnboardingPlanRow {
  key: string;
  label: string;
  value: string;
}

export interface OnboardingPlanView {
  name: string;
  /** The price as one string ("25,000 FCFA", "25 000 FCFA"), never split at a digit group. */
  price: string;
  /** "per month" or "per year", the line under the price. */
  period: string;
  /** What a screen reader says for the price and its period as one element ("25,000 francs CFA per month"). */
  spoken: string;
  rows: OnboardingPlanRow[];
}

/** U+00A0, so an amount never splits from its currency across two lines. */
const NO_BREAK_SPACE = ' ';

/** The currency codes that are the CFA franc, shown as "FCFA" (Voice, Currency). Anything else keeps its own code. */
const CFA_CODES: ReadonlySet<string> = new Set(['XAF', 'XOF', 'FCFA']);

function isCfa(currency: string): boolean {
  const code = currency.trim().toUpperCase();
  return code === '' || CFA_CODES.has(code);
}

/** One string: "25,000 FCFA" for the CFA franc through `formatFcfa`; any other currency keeps its code ("25,000 USD": grouped digits, a no-break space, the code). */
export function planPrice(price: number, currency: string, language: string): string {
  if (isCfa(currency)) return formatFcfa(price, language);
  if (!Number.isFinite(price)) return '';
  return `${formatAmountDigits(price, language)}${NO_BREAK_SPACE}${currency.trim().toUpperCase()}`;
}

/** `annual` is the year, anything else the month, as the screen has always read it. */
export function isAnnual(billingInterval: string): boolean {
  return billingInterval === 'annual';
}

/** A pay-per-session plan and a plan with no number of days have no fixed duration; any other reads its days. */
export function durationText(planType: string, durationDays: number | null, t: OnboardingPlanT): string {
  if (planType === 'pay_per_session' || durationDays === null) return t('onboarding.plan.noFixedDuration');
  return t('onboarding.plan.durationDays', { count: durationDays });
}

export function onboardingPlanView(plan: OnboardingPlanInput, language: string, t: OnboardingPlanT, now: Date = new Date()): OnboardingPlanView {
  const annual = isAnnual(plan.billingInterval);
  const amount = isCfa(plan.currency) ? spokenAmountFcfa(t, plan.price, language) : planPrice(plan.price, plan.currency, language);
  return {
    name: plan.planName,
    price: planPrice(plan.price, plan.currency, language),
    period: t(annual ? 'onboarding.plan.perYear' : 'onboarding.plan.perMonth'),
    spoken: t(annual ? 'onboarding.plan.priceSpokenPerYear' : 'onboarding.plan.priceSpokenPerMonth', { amount }),
    rows: [
      { key: 'duration', label: t('onboarding.plan.durationLabel'), value: durationText(plan.planType, plan.durationDays, t) },
      { key: 'activeFrom', label: t('onboarding.plan.activeFromLabel'), value: formatShortDate(plan.startDate, language, now) },
      { key: 'expires', label: t('onboarding.plan.expiresLabel'), value: plan.expiryDate ? formatShortDate(plan.expiryDate, language, now) : t('onboarding.plan.noExpiry') },
    ],
  };
}

/** The body of the error face: the offline sentence when connectivity is already known to be down, otherwise the generic one (the same sentences as the plan details screen). */
export function onboardingPlanErrorBody(isConnected: boolean, t: OnboardingPlanT): string {
  return isConnected ? t('plan.errorLoadFailed') : t('plan.errorLoadOffline');
}
