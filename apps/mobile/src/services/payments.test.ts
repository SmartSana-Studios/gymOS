import { beforeEach, describe, expect, it, vi } from 'vitest';

const eq = vi.fn();
const chain: Record<string, unknown> = {};
for (const m of ['select', 'is', 'order', 'limit']) chain[m] = vi.fn(() => chain);
chain.eq = (...a: unknown[]) => {
  eq(...a);
  return chain;
};
chain.maybeSingle = vi.fn(async () => ({ data: { id: 'pay-1', created_at: '2026-12-16T04:49:16+00:00' }, error: null }));

let invokeError: unknown = null;
const rpc = vi.fn();
const invoke = vi.fn(async () => ({ data: null, error: invokeError }));
chain.single = vi.fn(async () => ({ data: { provider: 'taramoney' }, error: null }));

vi.mock('@/lib/supabase', () => ({
  supabase: {
    from: () => chain,
    rpc: (...a: unknown[]) => rpc(...a),
    functions: { invoke: (...a: unknown[]) => invoke(...(a as [])) },
  },
}));

import { FunctionsHttpError } from '@supabase/supabase-js';

import { cancelMemberPayment, getPendingMemberPayment, initiateMemberPayment, initiateSessionPayment } from './payments';

beforeEach(() => eq.mockClear());

describe('getPendingMemberPayment', () => {
  it("defaults to the 'subscription' purpose", async () => {
    expect(await getPendingMemberPayment('m1')).toEqual({ paymentId: 'pay-1', createdAt: '2026-12-16T04:49:16+00:00' });
    expect(eq).toHaveBeenCalledWith('purpose', 'subscription');
  });

  it('asks the database to expire stale requests before it reads what is pending (0196)', async () => {
    rpc.mockReset();
    rpc.mockResolvedValue({ data: null, error: null });
    await getPendingMemberPayment('m1');
    expect(rpc).toHaveBeenCalledWith('expire_stale_member_payments', { p_member_id: 'm1' });
  });

  it('a failed expiry never hides the pending read (0196)', async () => {
    rpc.mockReset();
    rpc.mockImplementation(async () => {
      throw new Error('offline');
    });
    expect(await getPendingMemberPayment('m1')).toEqual({ paymentId: 'pay-1', createdAt: '2026-12-16T04:49:16+00:00' });
  });

  it("filters by 'session' when passed", async () => {
    await getPendingMemberPayment('m1', 'session');
    expect(eq).toHaveBeenCalledWith('purpose', 'session');
    expect(eq).not.toHaveBeenCalledWith('purpose', 'subscription');
  });
});

describe('Story 22.4: a 403 permission_denied from the edge initiate route', () => {
  beforeEach(() => {
    invokeError = new FunctionsHttpError({
      json: async () => ({ error: 'forbidden', code: 'permission_denied' }),
    });
    rpc.mockReset();
  });

  it('initiateMemberPayment returns the permission_denied code, not the generic error', async () => {
    rpc.mockResolvedValue({ data: 'pay-1', error: null });
    expect(await initiateMemberPayment('+237680811041')).toEqual({ paymentId: null, code: 'permission_denied' });
  });

  it('initiateSessionPayment returns the permission_denied code, not the generic error', async () => {
    rpc.mockResolvedValue({ data: [{ payment_id: 'pay-2', provider_key: 'taramoney' }], error: null });
    expect(await initiateSessionPayment('+237680811041')).toEqual({ paymentId: null, code: 'permission_denied' });
  });
});

describe('cancelMemberPayment (0196)', () => {
  beforeEach(() => {
    rpc.mockReset();
  });

  it('calls the database with the payment id and reports success', async () => {
    rpc.mockResolvedValue({ data: null, error: null });
    expect(await cancelMemberPayment('pay-1')).toBe('success');
    expect(rpc).toHaveBeenCalledWith('cancel_pending_payment', { p_payment_id: 'pay-1' });
  });

  it('maps the two named refusals and any other failure', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: 'cancel_pending_payment: payment_too_recent for payment x' } });
    expect(await cancelMemberPayment('pay-1')).toBe('too_recent');
    rpc.mockResolvedValue({ data: null, error: { message: 'cancel_pending_payment: payment_not_pending for payment x' } });
    expect(await cancelMemberPayment('pay-1')).toBe('not_pending');
    rpc.mockResolvedValue({ data: null, error: { message: 'permission denied' } });
    expect(await cancelMemberPayment('pay-1')).toBe('error');
    rpc.mockImplementation(async () => {
      throw new Error('offline');
    });
    expect(await cancelMemberPayment('pay-1')).toBe('error');
  });
});

describe('Story 41.2: an initiate whose outcome is unknown is marked', () => {
  const answer = (body: unknown) =>
    new FunctionsHttpError({
      json: async () => {
        if (body === undefined) throw new Error('empty');
        return body;
      },
    });

  it.each([
    ['the route refused it', answer({ error: 'payment provider initiation failed' }), { code: 'error' }],
    ['a bare 500', answer(undefined), { code: 'error', outcomeUnknown: true }],
    ['a platform timeout', answer({ message: 'timeout' }), { code: 'error', outcomeUnknown: true }],
    ['a lost response', new Error('Failed to send a request'), { code: 'error', outcomeUnknown: true }],
  ])('%s', async (_name, error, expected) => {
    invokeError = error;
    rpc.mockReset();
    rpc.mockResolvedValue({ data: 'pay-1', error: null });
    expect(await initiateMemberPayment('+237680811041')).toEqual({ paymentId: null, ...expected });
  });
});

describe('Story 41.2: outcomeUnknown before the route is called, and on a throw', () => {
  beforeEach(() => {
    rpc.mockReset();
    invoke.mockClear();
  });

  it('marks a lost answer to initiate_member_payment()', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: 'TypeError: Network request failed' } });
    expect(await initiateMemberPayment('+237680811041')).toEqual({ paymentId: null, code: 'error', outcomeUnknown: true });
    expect(invoke).not.toHaveBeenCalled();
  });

  it('marks a created payment whose provider cannot be read', async () => {
    rpc.mockResolvedValue({ data: 'pay-1', error: null });
    vi.mocked(chain.single as () => Promise<unknown>).mockResolvedValueOnce({ data: null, error: { message: 'read failed' } });
    expect(await initiateMemberPayment('+237680811041')).toEqual({ paymentId: null, code: 'error', outcomeUnknown: true });
    expect(invoke).not.toHaveBeenCalled();
  });

  it('marks a thrown call', async () => {
    rpc.mockImplementation(async () => {
      throw new Error('boom');
    });
    expect(await initiateMemberPayment('+237680811041')).toEqual({ paymentId: null, code: 'error', outcomeUnknown: true });
  });

  it.each([
    ['not_eligible_for_renewal', 'not_eligible_for_renewal'],
    ['canceling statement due to statement timeout', 'error'],
  ])('does not mark a server refusal: %s', async (message, code) => {
    rpc.mockResolvedValue({ data: null, error: { message } });
    expect(await initiateMemberPayment('+237680811041')).toEqual({ paymentId: null, code });
  });
});
