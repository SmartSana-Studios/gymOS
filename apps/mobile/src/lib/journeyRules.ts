import type { CheckInFailureReason, RenewalFailureReason } from '@gymos/types';

/** Story 41.2: the rules that decide which journey event is sent. Pure: no import that reaches a device or a server. */

/** Whether a Supabase error message is a failed request rather than an answer from the server. Only the fixed word it maps to is ever sent. */
export function isNetworkErrorMessage(message: string | undefined): boolean {
  return /network request failed|failed to fetch|fetch failed|timed? ?out|aborted/i.test(message ?? '');
}

export type ScanOutcome = 'succeeded' | CheckInFailureReason | null;

/** What the gym-code check of an online scan settles; null when the scan goes on to be recorded. */
export function tokenScanOutcome(result: { matched: boolean; error: boolean; networkError?: boolean }): ScanOutcome {
  if (result.error) return result.networkError ? 'network' : 'other';
  return result.matched ? null : 'wrong_gym';
}

export function recordScanOutcome(result: {
  status: 'success' | 'already_checked_in' | 'expired' | 'session_required' | 'gym_suspended' | 'error';
  networkError?: boolean;
}): ScanOutcome {
  if (result.status === 'success') return 'succeeded';
  if (result.status === 'error') return result.networkError ? 'network' : 'other';
  return result.status;
}

/** The reason a refused `initiateMemberPayment()` sends, or null when nothing may be said: the request may still have reached the
 * provider (timeout, lost response), or an earlier one is still pending. */
export function initiateFailureReason(result: { code: string; outcomeUnknown?: boolean }): RenewalFailureReason | null {
  if (result.outcomeUnknown || result.code === 'payment_already_pending') return null;
  switch (result.code) {
    case 'gym_credentials_unavailable':
    case 'mobile_money_disabled':
      return 'provider_unavailable';
    case 'not_eligible_for_renewal':
      return 'not_eligible';
    case 'permission_denied':
    case 'no_active_plan':
    case 'gym_suspended':
      return result.code;
    default:
      return 'other';
  }
}

/** One watched payment. `cancel` is 'asked' while the request is in flight and 'unknown' when its answer was lost or unreadable. */
export interface RenewalTally {
  settled: boolean;
  cancel: 'none' | 'asked' | 'unknown';
  /** A flagged report arrived while the cancel was in flight. */
  heldFlagged: boolean;
}

export const NEW_RENEWAL_TALLY: RenewalTally = { settled: false, cancel: 'none', heldFlagged: false };

export type RenewalSignal = 'verified' | 'flagged' | 'cancel_asked' | 'cancel_success' | 'cancel_too_recent' | 'cancel_not_pending' | 'cancel_error';

export type RenewalEnd = 'completed' | 'cancelled' | 'not_approved' | null;

/** The next state of a payment and what to send now. At most one end is ever returned for a payment. */
export function renewalStep(tally: RenewalTally, signal: RenewalSignal): { tally: RenewalTally; send: RenewalEnd } {
  if (tally.settled) return { tally, send: null };
  const settle = (send: RenewalEnd) => ({ tally: { ...tally, settled: true }, send });
  const wait = (change: Partial<RenewalTally>) => ({ tally: { ...tally, ...change }, send: null });
  switch (signal) {
    case 'verified':
      return settle('completed');
    case 'flagged':
      if (tally.cancel === 'asked') return wait({ heldFlagged: true });
      return settle(tally.cancel === 'unknown' ? 'cancelled' : 'not_approved');
    case 'cancel_asked':
      return wait({ cancel: 'asked' });
    case 'cancel_success':
      return settle('cancelled');
    case 'cancel_too_recent':
    case 'cancel_not_pending':
      return tally.heldFlagged ? settle('not_approved') : wait({ cancel: 'none' });
    case 'cancel_error':
      return tally.heldFlagged ? settle('cancelled') : wait({ cancel: 'unknown' });
  }
}
