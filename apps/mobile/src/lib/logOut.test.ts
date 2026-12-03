import { beforeEach, describe, expect, it, vi } from 'vitest';

import { confirmLogOut } from './logOut';

// Story 37.10: `confirmLogOut` is shared by the plan step and the two gates. The suite has no renderer, so the alert, the five clears and the sign-out are mocked.

const calls: string[] = [];
const alertSpy = vi.fn();
const signOut = vi.fn();

vi.mock('react-native', () => ({ Alert: { alert: (...args: unknown[]) => alertSpy(...args) } }));
vi.mock('@/lib/badgesView', () => ({ clearBadgesCache: () => calls.push('badges') }));
vi.mock('@/lib/celebrationView', () => ({ clearShown: () => calls.push('shown') }));
vi.mock('@/lib/supabase', () => ({ supabase: { auth: { signOut: () => (calls.push('signOut'), signOut()) } } }));
vi.mock('@/services/progress', () => ({ clearCachedProgressPayload: () => calls.push('progress') }));
vi.mock('@/services/shieldNotices', () => ({ clearShieldNotices: () => calls.push('shield') }));
vi.mock('@/services/workoutPlan', () => ({ clearCachedWorkoutPlan: () => calls.push('plan') }));

type AlertButton = { text: string; style?: string; onPress?: () => void };
const t = (key: string) => key;

function confirmButton(): AlertButton {
  const buttons = alertSpy.mock.calls[0][2] as AlertButton[];
  return buttons.find((button) => button.style === 'destructive')!;
}

const flush = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

beforeEach(() => {
  calls.length = 0;
  alertSpy.mockReset();
  signOut.mockReset();
});

describe('confirmLogOut', () => {
  it('asks to confirm with a destructive Log out and a Cancel, and clears nothing until confirmed', () => {
    confirmLogOut(t);
    expect(alertSpy.mock.calls[0][0]).toBe('profile.logOutConfirmTitle');
    expect((alertSpy.mock.calls[0][2] as AlertButton[]).map((button) => [button.text, button.style])).toEqual([
      ['profile.logOut', 'destructive'],
      ['common.cancel', 'cancel'],
    ]);
    expect(calls).toEqual([]);
  });

  it('clears the five caches in order before signing out', () => {
    signOut.mockResolvedValue(undefined);
    confirmLogOut(t);
    confirmButton().onPress!();
    expect(calls).toEqual(['progress', 'shown', 'badges', 'shield', 'plan', 'signOut']);
  });

  it('calls onSignedOut only after a sign-out that succeeded, and onStart (when given) first of all', async () => {
    signOut.mockResolvedValue(undefined);
    const order: string[] = [];
    confirmLogOut(t, () => order.push('signedOut'), { onStart: () => order.push('start'), onFailed: () => order.push('failed') });
    confirmButton().onPress!();
    expect(order).toEqual(['start']);
    expect(calls[0]).toBe('progress');
    await flush();
    expect(order).toEqual(['start', 'signedOut']);
    expect(alertSpy).toHaveBeenCalledTimes(1);
  });

  it('a failed sign-out calls onFailed and then shows the same failure alert, and never onSignedOut', async () => {
    signOut.mockRejectedValue(new Error('offline'));
    const order: string[] = [];
    confirmLogOut(t, () => order.push('signedOut'), { onFailed: () => order.push('failed') });
    const confirm = confirmButton();
    alertSpy.mockImplementation((title: string) => order.push(`alert:${title}`));
    confirm.onPress!();
    await flush();
    expect(order).toEqual(['failed', 'alert:profile.errorSaveFailed']);
  });

  it('Epic 37 review: a sign-out that RESOLVES with an error (the session stays) is a failure: onFailed, then the failure alert, never onSignedOut', async () => {
    signOut.mockResolvedValue({ error: new Error('revoke failed offline') });
    const order: string[] = [];
    confirmLogOut(t, () => order.push('signedOut'), { onStart: () => order.push('start'), onFailed: () => order.push('failed') });
    const confirm = confirmButton();
    alertSpy.mockImplementation((title: string) => order.push(`alert:${title}`));
    confirm.onPress!();
    await flush();
    expect(order).toEqual(['start', 'failed', 'alert:profile.errorSaveFailed']);
  });

  it('Epic 37 review: a sign-out that resolves with { error: null } is a success', async () => {
    signOut.mockResolvedValue({ error: null });
    const order: string[] = [];
    confirmLogOut(t, () => order.push('signedOut'), { onFailed: () => order.push('failed') });
    confirmButton().onPress!();
    await flush();
    expect(order).toEqual(['signedOut']);
    expect(alertSpy).toHaveBeenCalledTimes(1);
  });

  it('with no options the sequence is the plan step\'s: the same clears, the same sign-out, the same failure alert', async () => {
    signOut.mockRejectedValue(new Error('offline'));
    confirmLogOut(t);
    const confirm = confirmButton();
    confirm.onPress!();
    await flush();
    expect(calls).toEqual(['progress', 'shown', 'badges', 'shield', 'plan', 'signOut']);
    expect(alertSpy).toHaveBeenLastCalledWith('profile.errorSaveFailed');
  });
});
