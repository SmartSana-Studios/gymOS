import { describe, expect, it } from 'vitest';

import { factsForUser, isPreAuthEntryPath, needsEntryRead, signedInEntryStep, type EntryFacts, type SignedInEntryInput } from '@/lib/signedInEntry';

// Fix pass 2026-12-15: a signed-in, not-yet-onboarded member enters onboarding at her first missing step, never at the language step (found in the phone QA of 2026-12-15 when
// an awaiting-registration gate cleared).
const READY: SignedInEntryInput = {
  signedIn: true,
  isLoading: false,
  isOnboarded: false,
  isSuspended: false,
  isAwaitingRegistration: false,
  pathname: '/onboarding/language',
  displayName: null,
};

describe('signedInEntryStep', () => {
  it('sends an unnamed member from the language step to the profile step', () => {
    expect(signedInEntryStep({ ...READY, displayName: null })).toEqual({ kind: 'open', step: '/onboarding/profile' });
    expect(signedInEntryStep({ ...READY, displayName: '' })).toEqual({ kind: 'open', step: '/onboarding/profile' });
  });

  it('sends a named member to the goal step, the same rule as the code step', () => {
    expect(signedInEntryStep({ ...READY, displayName: 'Amina Njoya' })).toEqual({ kind: 'open', step: '/onboarding/goal' });
  });

  it('also moves a member the navigator still reports at the group root, before its first step is drawn', () => {
    expect(signedInEntryStep({ ...READY, pathname: '/onboarding', displayName: null })).toEqual({ kind: 'open', step: '/onboarding/profile' });
  });

  it('also moves a member who is on the phone step', () => {
    expect(signedInEntryStep({ ...READY, pathname: '/onboarding/phone', displayName: 'Amina' })).toEqual({ kind: 'open', step: '/onboarding/goal' });
  });

  it('leaves a signed-out member exactly where today\'s entry puts her', () => {
    expect(signedInEntryStep({ ...READY, signedIn: false })).toEqual({ kind: 'none' });
    expect(signedInEntryStep({ ...READY, signedIn: false, pathname: '/onboarding/phone' })).toEqual({ kind: 'none' });
  });

  it('never sends a finished, suspended or awaiting member into onboarding', () => {
    expect(signedInEntryStep({ ...READY, isOnboarded: true })).toEqual({ kind: 'none' });
    expect(signedInEntryStep({ ...READY, isSuspended: true })).toEqual({ kind: 'none' });
    expect(signedInEntryStep({ ...READY, isAwaitingRegistration: true })).toEqual({ kind: 'none' });
  });

  it('leaves the code, lockout and every later step alone: the code step holds and routes itself', () => {
    for (const pathname of ['/onboarding/otp', '/onboarding/lockout', '/onboarding/profile', '/onboarding/goal', '/onboarding/experience', '/onboarding/plan', '/onboarding/body-profile']) {
      expect(signedInEntryStep({ ...READY, pathname }), pathname).toEqual({ kind: 'none' });
    }
  });

  it('waits, and opens nothing, while the session state or the name is still being read', () => {
    expect(signedInEntryStep({ ...READY, isLoading: true })).toEqual({ kind: 'wait' });
    expect(signedInEntryStep({ ...READY, displayName: undefined })).toEqual({ kind: 'wait' });
  });

  it('a state flag wins over the wait: an awaiting member is not held on a spinner by a name read', () => {
    expect(signedInEntryStep({ ...READY, isAwaitingRegistration: true, displayName: undefined })).toEqual({ kind: 'none' });
  });
});

describe('a read that failed, timed out or found her finished', () => {
  it('leaves her where today\'s entry puts her: not guessed to be new, and not held on a spinner', () => {
    expect(signedInEntryStep({ ...READY, readFailed: true, displayName: null })).toEqual({ kind: 'none' });
    expect(signedInEntryStep({ ...READY, readFailed: true, displayName: undefined })).toEqual({ kind: 'none' });
  });
});

describe('factsForUser', () => {
  const read: EntryFacts = { userId: 'u1', name: 'Amina', failed: false };
  it('returns the read for the same member only', () => {
    expect(factsForUser(read, 'u1')).toBe(read);
    expect(factsForUser(read, 'u2')).toBeNull();
    expect(factsForUser(read, null)).toBeNull();
    expect(factsForUser(null, 'u1')).toBeNull();
  });

  it('a read made for another account is pending for this one, so she waits for her own read', () => {
    const other = factsForUser(read, 'u2');
    expect(signedInEntryStep({ ...READY, displayName: other ? other.name : undefined })).toEqual({ kind: 'wait' });
  });
});

describe('needsEntryRead', () => {
  const { displayName: _unused, ...BASE } = READY;
  it('reads only for a signed-in, unfinished, ungated member on an entry path, once the account state is known', () => {
    expect(needsEntryRead(BASE)).toBe(true);
    expect(needsEntryRead({ ...BASE, signedIn: false })).toBe(false);
    expect(needsEntryRead({ ...BASE, isLoading: true })).toBe(false);
    expect(needsEntryRead({ ...BASE, isOnboarded: true })).toBe(false);
    expect(needsEntryRead({ ...BASE, isSuspended: true })).toBe(false);
    expect(needsEntryRead({ ...BASE, isAwaitingRegistration: true })).toBe(false);
    expect(needsEntryRead({ ...BASE, pathname: '/onboarding/otp' })).toBe(false);
  });
});

describe('isPreAuthEntryPath', () => {
  it('is the group root and the language and phone steps only', () => {
    expect(isPreAuthEntryPath('/onboarding')).toBe(true);
    expect(isPreAuthEntryPath('/onboarding/language')).toBe(true);
    expect(isPreAuthEntryPath('/onboarding/phone')).toBe(true);
    expect(isPreAuthEntryPath('/onboarding/otp')).toBe(false);
    expect(isPreAuthEntryPath('/')).toBe(false);
  });
});
