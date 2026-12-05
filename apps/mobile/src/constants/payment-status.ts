import { STATE_ROLE } from '@/constants/status-roles';
import type { StatusRole } from '@/lib/themeResolve';

export type PaymentStatus = 'pending' | 'processing' | 'verified' | 'flagged';

export const PAYMENT_STATUSES: readonly PaymentStatus[] = ['pending', 'processing', 'verified', 'flagged'];
export function isPaymentStatus(value: string): value is PaymentStatus {
  return (PAYMENT_STATUSES as readonly string[]).includes(value);
}

export type PaymentMethod = 'mtn_momo' | 'orange_money' | 'cash' | 'bank_transfer' | 'manual_momo';

export const PAYMENT_METHODS: readonly PaymentMethod[] = [
  'mtn_momo',
  'orange_money',
  'cash',
  'bank_transfer',
  'manual_momo',
];
export function isPaymentMethod(value: string): value is PaymentMethod {
  return (PAYMENT_METHODS as readonly string[]).includes(value);
}

// Story 32.4: each payment status maps to a status role, not to hex (colour AND
// label, never colour alone: UX-DR5). Resolve through `useTheme()`:
// `badgeColors(PAYMENT_STATUS_COLORS[status], theme.colors)`. 4 entries, no
// `failed` (the real payment_status enum has `processing` instead).
// `processing` moves from info blue to the action-required violet (UX-DR9):
// the member approves on their own phone, so it is the member's own step.
export const PAYMENT_STATUS_COLORS: Record<PaymentStatus, StatusRole> = {
  pending: STATE_ROLE.pending,
  processing: STATE_ROLE.processing,
  verified: STATE_ROLE.verified,
  flagged: STATE_ROLE.flagged,
};

export const paymentStatusLabelKey: Record<PaymentStatus, string> = {
  pending: 'payments.status.pending',
  processing: 'payments.status.processing',
  verified: 'payments.status.verified',
  flagged: 'payments.status.flagged',
};

// All 5 real `payment_method` enum values -- unlike the dashboard's
// PAYMENT_METHOD_LABEL_KEY (apps/dashboard/app/(dashboard)/payments/
// paymentLabels.ts), which only maps 3 because its manual-entry form never
// writes mtn_momo/orange_money. A member's own history can show either,
// written by initiatePayment() (Story 4.2)'s online-payment path.
export const PAYMENT_METHOD_LABEL_KEY: Record<PaymentMethod, string> = {
  mtn_momo: 'payments.methods.mtnMomo',
  orange_money: 'payments.methods.orangeMoney',
  cash: 'payments.methods.cash',
  bank_transfer: 'payments.methods.bankTransfer',
  manual_momo: 'payments.methods.manualMomo',
};
