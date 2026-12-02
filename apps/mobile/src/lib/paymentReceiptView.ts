import { isPaymentMethod, isPaymentStatus, PAYMENT_METHOD_LABEL_KEY, PAYMENT_STATUS_COLORS, paymentStatusLabelKey } from '@/constants/payment-status';
import { formatFcfa, formatShortDate, formatTime } from '@/lib/localeFormat';
import type { StatusRole } from '@/lib/themeResolve';
import type { PaymentReceipt } from '@/services/payments';

/**
 * The pure view logic of the payment receipt screen (Story 36.8, MA-14): the amount split for the numeral, the status chip's role and word, and the label-and-value rows, each
 * only when the record has the field. Nothing here reads React, a theme, a service or the network. The amount comes from `formatFcfa` (Story 33.1), the one money formatter;
 * the dates from `formatShortDate` and `formatTime`. The receipt's content and the service that loads it are not touched: this only decides how what is already there is shown.
 */

export type ReceiptT = (key: string, options?: Record<string, unknown>) => string;

/** The receipt fields the rules read (a subset of what `getPaymentReceipt` returns). */
export type ReceiptView = Pick<
  PaymentReceipt,
  | 'amount'
  | 'method'
  | 'createdAt'
  | 'transactionRef'
  | 'actorName'
  | 'status'
  | 'planName'
  | 'memberName'
  | 'isRegistrationFee'
  | 'isSession'
  | 'sessionUsableUntil'
  | 'sessionCoveredDay'
>;

export interface ReceiptRowData {
  key: string;
  label: string;
  value: string;
}

export interface AmountParts {
  /** The grouped digits ("25,000", "25 000"), for the numeral. */
  value: string;
  /** How many digits `value` has, for the fit rule. */
  digits: number;
  /** How many group separators `value` has, for the fit rule. */
  separators: number;
  /** The currency unit ("FCFA"). */
  unit: string;
}

const NO_BREAK_SPACE = ' ';

/**
 * `formatFcfa` split at the no-break space it always puts before the unit, so the numeral and the unit can be set in two sizes while the digits and the unit still come from the
 * one formatter. A non-finite amount (which `formatFcfa` turns into an empty string) gives null: the screen draws no amount block.
 */
export function amountParts(amount: number, language: string): AmountParts | null {
  const text = formatFcfa(amount, language);
  const cut = text.lastIndexOf(NO_BREAK_SPACE);
  if (text === '' || cut < 0) return null;
  const value = text.slice(0, cut);
  const digits = (value.match(/\d/g) ?? []).length;
  return { value, digits, separators: value.replace(/[\d\-−]/g, '').length, unit: text.slice(cut + 1) };
}

export interface ReceiptStatus {
  role: StatusRole;
  label: string;
}

/**
 * The status chip: a flagged SESSION payment reads "Failed" and a flagged SUBSCRIPTION payment "Flagged" (both danger); pending, processing and verified keep their word and role;
 * a status the app does not know shows as itself in the neutral role.
 */
export function receiptStatus(receipt: Pick<ReceiptView, 'status' | 'isSession'>, t: ReceiptT): ReceiptStatus {
  if (receipt.isSession && receipt.status === 'flagged') return { role: PAYMENT_STATUS_COLORS.flagged, label: t('payments.status.failed') };
  if (isPaymentStatus(receipt.status)) return { role: PAYMENT_STATUS_COLORS[receipt.status], label: t(paymentStatusLabelKey[receipt.status]) };
  return { role: 'neutral', label: receipt.status };
}

/** The first row: Plan for a subscription payment; "For" for a registration fee and for a paid session (one catalogue message with the plan name as a parameter). */
function subjectRow(receipt: ReceiptView, t: ReceiptT): ReceiptRowData {
  if (receipt.isRegistrationFee) return { key: 'subject', label: t('paymentDetail.forLabel'), value: t('paymentDetail.registrationFee') };
  if (receipt.isSession) {
    return {
      key: 'subject',
      label: t('paymentDetail.forLabel'),
      value: receipt.planName ? t('paymentDetail.sessionPlan', { plan: receipt.planName }) : t('paymentDetail.sessionFor'),
    };
  }
  return { key: 'subject', label: t('paymentDetail.planLabel'), value: receipt.planName ?? t('paymentDetail.planUnavailable') };
}

/**
 * Plan or For, Method, Date and time, Reference, Recorded by, Use by or Used on, Member, in that order, each only when the record has the field ("No reference" stands in for an
 * empty reference; no "Recorded by" row for a payment nobody recorded; "Use by" for a session not yet used, "Used on" for a used one, the conditions the old screen had).
 */
export function receiptRows(receipt: ReceiptView, language: string, t: ReceiptT): ReceiptRowData[] {
  const date = formatShortDate(receipt.createdAt, language);
  const method = isPaymentMethod(receipt.method) ? t(PAYMENT_METHOD_LABEL_KEY[receipt.method]) : receipt.method;
  const reference = receipt.transactionRef?.trim();
  const rows: ReceiptRowData[] = [
    subjectRow(receipt, t),
    { key: 'method', label: t('paymentDetail.methodLabel'), value: method },
    { key: 'dateTime', label: t('paymentDetail.dateTimeLabel'), value: date === '' ? '' : t('paymentDetail.dateTime', { date, time: formatTime(receipt.createdAt, language) }) },
    { key: 'reference', label: t('paymentDetail.referenceLabel'), value: reference ? reference : t('paymentDetail.noReference') },
    { key: 'actor', label: t('paymentDetail.actorLabel'), value: receipt.actorName ?? '' },
  ];
  if (receipt.isSession && !receipt.sessionCoveredDay && receipt.sessionUsableUntil) {
    rows.push({ key: 'useBy', label: t('paymentDetail.useByLabel'), value: formatShortDate(receipt.sessionUsableUntil, language) });
  }
  if (receipt.isSession && receipt.sessionCoveredDay) {
    rows.push({ key: 'usedOn', label: t('paymentDetail.usedOnLabel'), value: formatShortDate(receipt.sessionCoveredDay, language) });
  }
  rows.push({ key: 'member', label: t('paymentDetail.memberLabel'), value: receipt.memberName });
  return rows.filter((row) => row.value !== '');
}
