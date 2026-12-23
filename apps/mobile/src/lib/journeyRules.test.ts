import { describe, expect, it } from 'vitest';

import {
  initiateFailureReason,
  isNetworkErrorMessage,
  NEW_RENEWAL_TALLY,
  recordScanOutcome,
  renewalStep,
  tokenScanOutcome,
  type RenewalSignal,
} from './journeyRules';

describe('online scan outcomes', () => {
  it.each([
    [{ matched: true, error: false }, null],
    [{ matched: false, error: false }, 'wrong_gym'],
    [{ matched: false, error: true }, 'other'],
    [{ matched: false, error: true, networkError: true }, 'network'],
  ])('gym code %o', (result, outcome) => expect(tokenScanOutcome(result)).toBe(outcome));

  it.each([
    [{ status: 'success' as const }, 'succeeded'],
    [{ status: 'already_checked_in' as const }, 'already_checked_in'],
    [{ status: 'expired' as const }, 'expired'],
    [{ status: 'session_required' as const }, 'session_required'],
    [{ status: 'gym_suspended' as const }, 'gym_suspended'],
    [{ status: 'error' as const }, 'other'],
    [{ status: 'error' as const, networkError: true }, 'network'],
  ])('record %o', (result, outcome) => expect(recordScanOutcome(result)).toBe(outcome));
});

describe('isNetworkErrorMessage', () => {
  it.each([
    ['TypeError: Network request failed', true],
    ['The request timed out.', true],
    ['canceling statement due to statement timeout', false],
    ['canceling statement due to lock timeout', false],
    ['permission denied', false],
  ])('%s', (message, network) => expect(isNetworkErrorMessage(message)).toBe(network));
});

describe('initiateFailureReason', () => {
  it.each([
    ['gym_credentials_unavailable', 'provider_unavailable'],
    ['mobile_money_disabled', 'provider_unavailable'],
    ['permission_denied', 'permission_denied'],
    ['no_active_plan', 'no_active_plan'],
    ['not_eligible_for_renewal', 'not_eligible'],
    ['gym_suspended', 'gym_suspended'],
    ['error', 'other'],
    ['ERROR: row 12 of payments', 'other'],
    ['payment_already_pending', null],
  ])('%s', (code, reason) => expect(initiateFailureReason({ code })).toBe(reason));

  it('says nothing when the outcome is unknown', () => expect(initiateFailureReason({ code: 'error', outcomeUnknown: true })).toBeNull());
});

describe('renewalStep: the watch and the cancel', () => {
  it.each<[string, RenewalSignal[], string[]]>([
    ['paid', ['verified', 'verified'], ['completed']],
    ['not approved', ['flagged', 'flagged'], ['not_approved']],
    ['cancelled', ['cancel_asked', 'cancel_success', 'flagged'], ['cancelled']],
    ['flagged before the cancel succeeds', ['cancel_asked', 'flagged', 'cancel_success'], ['cancelled']],
    ['flagged, then the cancel is too late', ['cancel_asked', 'flagged', 'cancel_not_pending'], ['not_approved']],
    ['flagged, then the cancel is too early', ['cancel_asked', 'flagged', 'cancel_too_recent'], ['not_approved']],
    ['flagged, then the answer is lost', ['cancel_asked', 'flagged', 'cancel_error'], ['cancelled']],
    ['answer lost, flagged later', ['cancel_asked', 'cancel_error', 'flagged'], ['cancelled']],
    ['refused cancel, flagged later', ['cancel_asked', 'cancel_too_recent', 'flagged'], ['not_approved']],
    ['answer lost, retry finds it no longer pending', ['cancel_asked', 'cancel_error', 'cancel_asked', 'cancel_not_pending', 'flagged'], ['cancelled']],
    ['answer lost, flagged during the retry', ['cancel_asked', 'cancel_error', 'cancel_asked', 'flagged', 'cancel_not_pending'], ['cancelled']],
    ['answer lost, retry too early', ['cancel_asked', 'cancel_error', 'cancel_asked', 'cancel_too_recent', 'flagged'], ['cancelled']],
    ['paid while cancelling', ['cancel_asked', 'verified', 'cancel_not_pending'], ['completed']],
    ['nothing learnt yet', ['cancel_asked', 'flagged'], []],
  ])('%s', (_name, signals, sent) => {
    let tally = NEW_RENEWAL_TALLY;
    const out: string[] = [];
    for (const signal of signals) {
      const step = renewalStep(tally, signal);
      tally = step.tally;
      if (step.send) out.push(step.send);
    }
    expect(out).toEqual(sent);
  });
});
