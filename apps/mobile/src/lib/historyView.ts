import { isPaymentStatus, PAYMENT_STATUS_COLORS, paymentStatusLabelKey } from '@/constants/payment-status';
import { formatFcfa, formatMonthYear, formatShortDate, formatTime } from '@/lib/localeFormat';
import { paymentMethodText } from '@/lib/paymentMethodText';
import type { StatusRole } from '@/lib/themeResolve';
import type { PaymentListRow } from '@/services/payments';

/**
 * The pure view logic of History (Story 36.9, MA-11): the summary sentences, the month grouping, the row view models, the payment chip and the spoken row label, so a test can
 * pin them and the redesign cannot change one by accident. Nothing here reads React, a theme, the network or a service (the one service import is a type). Every value comes from
 * the rows the screen already loaded: no query, no count call.
 */

export type HistoryT = (key: string, options?: Record<string, unknown>) => string;

/** A check-in as the screen holds it (the shape of its `attendance_events` page rows). */
export interface HistoryCheckIn {
  id: string;
  checkedInAt: string;
  checkedOutAt: string | null;
}

/** Hours and minutes between check-in and check-out (moved as the same text from `app/history/index.tsx`; the arithmetic of the dashboard's attendance page). */
export function durationParts(checkedInAt: string, checkedOutAt: string): { hours: number; minutes: number } {
  const ms = new Date(checkedOutAt).getTime() - new Date(checkedInAt).getTime();
  const totalMinutes = Math.max(0, Math.round(ms / 60000));
  return { hours: Math.floor(totalMinutes / 60), minutes: totalMinutes % 60 };
}

/** The calendar month of an instant on this phone, "2026-10" (the month number is 1 to 12); an unreadable date gives null. */
export function monthKey(value: string | Date): string | null {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export interface HistorySection<T> {
  /** The month key, or `unknown` for rows whose date cannot be read and that start a list. */
  key: string;
  /** "October 2026" / "octobre 2026" through the locale formatter; empty for the `unknown` group. */
  title: string;
  data: T[];
}

/**
 * Groups rows into month sections in the order they come (the screen's rows are already newest first, so the sections are too). A row whose date cannot be read joins the
 * section before it; one that starts the list gets its own `unknown` section. The input is never changed.
 */
export function groupByMonth<T>(rows: readonly T[], whenOf: (row: T) => string, language: string): HistorySection<T>[] {
  const sections: HistorySection<T>[] = [];
  for (const row of rows) {
    const when = whenOf(row);
    const key = monthKey(when);
    const last = sections[sections.length - 1];
    if (key === null) {
      if (last) last.data.push(row);
      else sections.push({ key: 'unknown', title: '', data: [row] });
      continue;
    }
    if (last && last.key === key) last.data.push(row);
    else sections.push({ key, title: formatMonthYear(when, language), data: [row] });
  }
  return sections;
}

export interface CheckInsSummary {
  count: number;
  /** More pages exist and the oldest loaded row is still this month, so the count is a lower bound ("20+"). */
  atLeast: boolean;
}

/** The count of loaded check-ins in the current calendar month. An empty list gives null (no summary, never "0 check-ins"). */
export function checkInsThisMonth(rows: readonly HistoryCheckIn[], hasMore: boolean, now: Date = new Date()): CheckInsSummary | null {
  if (rows.length === 0) return null;
  const current = monthKey(now);
  const inMonth = (row: HistoryCheckIn) => monthKey(row.checkedInAt) === current;
  const count = rows.filter(inMonth).length;
  const oldest = rows[rows.length - 1];
  return { count, atLeast: hasMore && inMonth(oldest) };
}

/** "12 check-ins this month" (plural), or "20+ check-ins this month" for a lower bound; null for an empty list. */
export function checkInsSummary(rows: readonly HistoryCheckIn[], hasMore: boolean, t: HistoryT, now: Date = new Date()): string | null {
  const summary = checkInsThisMonth(rows, hasMore, now);
  if (!summary) return null;
  return summary.atLeast ? t('history.summary.checkinsAtLeast', { count: summary.count }) : t('history.summary.checkins', { count: summary.count });
}

/** "Last payment 25,000 FCFA on 12 Oct": the most recent loaded payment that is `verified` (a pending, processing or flagged one is not a last payment); null when none is. */
export function paymentsSummary(rows: readonly PaymentListRow[], language: string, t: HistoryT): string | null {
  const last = rows.find((row) => row.status === 'verified');
  if (!last) return null;
  return t('history.summary.lastPayment', { amount: formatFcfa(last.amount, language), date: formatShortDate(last.createdAt, language) });
}

export interface PaymentChip {
  role: StatusRole;
  label: string;
}

/**
 * The status chip of a payment row: a flagged SESSION payment reads "Failed" (it never created a session, so to the member it failed) and a flagged subscription or fee payment
 * "Flagged", both danger; pending, processing and verified keep their word and role; a status the app does not know shows as itself in the neutral role (never styled as
 * pending, which would misstate a financial record). The same rules the screen held inline and the receipt uses.
 */
export function paymentChip(row: Pick<PaymentListRow, 'status' | 'isSession'>, t: HistoryT): PaymentChip {
  if (row.isSession && row.status === 'flagged') return { role: PAYMENT_STATUS_COLORS.flagged, label: t('payments.status.failed') };
  if (isPaymentStatus(row.status)) return { role: PAYMENT_STATUS_COLORS[row.status], label: t(paymentStatusLabelKey[row.status]) };
  return { role: 'neutral', label: row.status };
}

/** "12 Oct at 2:30 PM" / "12 octobre à 14:30": one catalogue message, the date and the time through the locale formatter (12-hour in English, 24-hour in French). */
export function whenText(value: string, language: string, t: HistoryT): string {
  return t('history.dateTime', { date: formatShortDate(value, language), time: formatTime(value, language) });
}

export interface HistoryCheckInItem {
  kind: 'checkin';
  id: string;
  when: string;
  title: string;
  /** Date and time, then the gym name (the date and time alone when the gym is not known). */
  meta: string;
  /** The duration of a closed check-in; null while it is open. */
  value: string | null;
}

export interface HistoryPaymentItem {
  kind: 'payment';
  id: string;
  when: string;
  /** The amount through `formatFcfa`. */
  title: string;
  /** Date and time, then plan and method, one message. */
  meta: string;
  chip: PaymentChip;
  /** One spoken label for the whole row: amount, status word and meta. */
  label: string;
}

export type HistoryItem = HistoryCheckInItem | HistoryPaymentItem;

export function buildCheckInItems(rows: readonly HistoryCheckIn[], gymName: string | null, language: string, t: HistoryT): HistoryCheckInItem[] {
  return rows.map((row) => {
    const when = whenText(row.checkedInAt, language, t);
    return {
      kind: 'checkin',
      id: row.id,
      when: row.checkedInAt,
      title: t('history.checkins.checkedIn'),
      meta: gymName ? t('history.checkins.meta', { when, gym: gymName }) : when,
      value: row.checkedOutAt ? t('history.checkins.durationFormat', durationParts(row.checkedInAt, row.checkedOutAt)) : null,
    };
  });
}

/** What the payment is for: the registration fee, a paid session, or the plan's name ("Plan unavailable" when the payment has no plan). */
function planText(row: PaymentListRow, t: HistoryT): string {
  if (row.isRegistrationFee) return t('history.payments.registrationFee');
  if (row.isSession) return t('history.payments.sessionLabel');
  return row.planName ?? t('history.payments.planUnavailable');
}

export function buildPaymentItems(rows: readonly PaymentListRow[], language: string, t: HistoryT): HistoryPaymentItem[] {
  return rows.map((row) => {
    const chip = paymentChip(row, t);
    const method = paymentMethodText(row.method, t);
    const meta = t('history.payments.meta', { when: whenText(row.createdAt, language, t), plan: planText(row, t), method });
    const amount = formatFcfa(row.amount, language);
    return { kind: 'payment', id: row.id, when: row.createdAt, title: amount, meta, chip, label: paymentRowLabel(amount, chip.label, meta, t) };
  });
}

/** The one spoken label of a payment row, so the chip word is announced inside the button. */
export function paymentRowLabel(amount: string, status: string, meta: string, t: HistoryT): string {
  return t('history.payments.rowLabel', { amount, status, meta });
}

/** The error face's body: the offline sentence when the phone is known to be offline, else the generic one. */
export function historyErrorBody(isConnected: boolean, t: HistoryT): string {
  return isConnected ? t('history.errorLoadBody') : t('history.errorLoadOffline');
}

export interface HistoryHeroView {
  /** The check-ins loaded for the current calendar month (0 for none). */
  count: number;
  /** More pages exist and the oldest loaded row is still this month: draw "20+". */
  atLeast: boolean;
  /** The small tag over the numeral: "check-ins this month" (singular for one). */
  tag: string;
  /** The last verified payment ("Last payment 25,000 FCFA on 12 Oct"), or null when none is loaded. */
  line: string | null;
  /** The whole card as one sentence for a screen reader. */
  spoken: string;
}

/**
 * The hero card of History (Ladder look, 2026-12-06): this month's check-ins as the numeral and the existing last-payment line as its subtitle. An empty check-in list is 0, not
 * "no summary" (the card always shows, the list below says it is empty). The spoken form reuses the two summary sentences, so a screen reader never reads the numeral alone.
 */
export function historyHero(checkIns: readonly HistoryCheckIn[], hasMore: boolean, payments: readonly PaymentListRow[], language: string, t: HistoryT, now: Date = new Date()): HistoryHeroView {
  const summary = checkInsThisMonth(checkIns, hasMore, now);
  const count = summary?.count ?? 0;
  const atLeast = summary?.atLeast ?? false;
  const line = paymentsSummary(payments, language, t);
  const spoken = [checkInsSummary(checkIns, hasMore, t, now) ?? t('history.summary.checkins', { count: 0 }), line].filter((part): part is string => part !== null).join('. ');
  return { count, atLeast, tag: t('history.hero.checkins', { count }), line, spoken };
}
