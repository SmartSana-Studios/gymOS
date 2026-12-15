/**
 * Fix pass 2026-12-15 (owner phone QA): where a member who is already signed in enters onboarding.
 *
 * The onboarding group has no session of its own: it opens at the language step, which is right for a member who is not signed in. A member who IS signed in and not yet
 * onboarded reaches the group without having typed a code on this mount: her awaiting-registration gate has just cleared (the root guard swaps the gate for the group, and the
 * group's progress state starts empty), or she relaunched the app part-way through sign-up. She must not be asked for her language, phone and code again. She goes to her first
 * missing step by the rule `otp.tsx` uses after a correct code: the profile step while `users.display_name` is empty, the goal step once she has a name.
 *
 * Pure: no React, no I/O. The layout reads the account state and the name and calls this.
 */

export type SignedInEntryStep = '/onboarding/profile' | '/onboarding/goal';

/** What the layout does: open a step, wait for something still being read, or leave things as they are. */
export type SignedInEntry = { kind: 'none' } | { kind: 'wait' } | { kind: 'open'; step: SignedInEntryStep };

export interface SignedInEntryInput {
  /** True while a session exists. A signed-out member keeps today's entry. */
  signedIn: boolean;
  /** The session state is still being read. */
  isLoading: boolean;
  isOnboarded: boolean;
  isSuspended: boolean;
  isAwaitingRegistration: boolean;
  pathname: string;
  /** `users.display_name`: `undefined` while the read is pending, `null` or empty for a member with no name. */
  displayName: string | null | undefined;
  /** The read of her name and sign-up state failed, timed out, or showed that her sign-up is already finished: she stays where today's entry puts her, and is not guessed to be new. */
  readFailed?: boolean;
}

/** What the layout learned about one member by reading once: her name, and whether the read must not be trusted to move her. */
export interface EntryFacts {
  userId: string;
  name: string | null;
  failed: boolean;
}

/** The facts for THIS member only: a read made for another account (a sign-out and a different sign-in on the same mounted layout) is ignored, so it can neither move her nor stop
 * her waiting for her own read. */
export function factsForUser(read: EntryFacts | null, userId: string | null): EntryFacts | null {
  return read !== null && userId !== null && read.userId === userId ? read : null;
}

/** Whether the layout should read her facts now: only for a signed-in member on an entry path whose account state is known and who is not finished, suspended or awaiting. */
export function needsEntryRead(input: Omit<SignedInEntryInput, 'displayName' | 'readFailed'>): boolean {
  return input.signedIn && !input.isLoading && !input.isOnboarded && !input.isSuspended && !input.isAwaitingRegistration && isPreAuthEntryPath(input.pathname);
}

/** Where a signed-in member must never rest: the group's own root (the path the navigator reports before its first step is drawn) and the language and phone steps, because
 * nobody who has a session needs to give a language or a phone again. The code and lockout steps are left alone: the code step holds its own spinner and routes itself after a
 * correct code. */
export function isPreAuthEntryPath(pathname: string): boolean {
  return pathname === '/onboarding' || pathname === '/onboarding/' || pathname.startsWith('/onboarding/language') || pathname.startsWith('/onboarding/phone');
}

export function signedInEntryStep(input: SignedInEntryInput): SignedInEntry {
  if (!input.signedIn) return { kind: 'none' };
  if (!isPreAuthEntryPath(input.pathname)) return { kind: 'none' };
  // The one rule `otp.tsx` keeps since 2026-07-17: a failed read must not silently default to "new account".
  if (input.readFailed) return { kind: 'none' };
  // A finished, suspended or awaiting member is taken out of onboarding by the root guards; this change never sends one into it.
  if (input.isOnboarded || input.isSuspended || input.isAwaitingRegistration) return { kind: 'none' };
  if (input.isLoading) return { kind: 'wait' };
  if (input.displayName === undefined) return { kind: 'wait' };
  return { kind: 'open', step: input.displayName ? '/onboarding/goal' : '/onboarding/profile' };
}
