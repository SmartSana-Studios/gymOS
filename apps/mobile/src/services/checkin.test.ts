import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { ChargingContext } from '@/lib/sessionState';

const rpc = vi.fn();
const deleteOfflineCheckIn = vi.fn();
const getOfflineCheckIns = vi.fn();
const refreshChargingContext = vi.fn();
const getCachedChargingContext = vi.fn();
const persistSyncDenials = vi.fn();
const captureEvent = vi.fn();

vi.mock('@/lib/analytics', () => ({ captureEvent: (...a: unknown[]) => captureEvent(...a) }));
const tokenRead = vi.fn();

vi.mock('@/lib/supabase', () => ({
  supabase: {
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: () => tokenRead() }) }) }),
    rpc: (...a: unknown[]) => rpc(...a),
    auth: { getSession: async () => ({ data: { session: { access_token: `h.${btoa(JSON.stringify({ gym_id: 'gym-1' }))}.s` } } }) },
  },
}));
vi.mock('@/lib/sqlite', () => ({
  deleteOfflineCheckIn: (...a: unknown[]) => deleteOfflineCheckIn(...a),
  getOfflineCheckIns: (...a: unknown[]) => getOfflineCheckIns(...a),
  insertOfflineCheckIn: vi.fn(),
}));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'uuid' }));
vi.mock('@/services/sessionCharging', () => ({
  refreshChargingContext: (...a: unknown[]) => refreshChargingContext(...a),
  getCachedChargingContext: (...a: unknown[]) => getCachedChargingContext(...a),
  persistSyncDenials: (...a: unknown[]) => persistSyncDenials(...a),
}));

import { recordCheckIn, syncPendingCheckIns, validateGymToken } from './checkin';

const charged: ChargingContext = {
  chargingEnabled: true,
  planType: 'pay_per_session',
  planPrice: 1000,
  planCurrency: 'XAF',
  subscriptionStatus: 'active',
  timezone: 'Africa/Douala',
};
const expired: ChargingContext = { ...charged, subscriptionStatus: 'expired' };
const exempt: ChargingContext = { ...charged, chargingEnabled: false };

beforeEach(() => {
  vi.clearAllMocks();
  refreshChargingContext.mockResolvedValue(null);
  getCachedChargingContext.mockResolvedValue(null);
  persistSyncDenials.mockResolvedValue(true);
});

describe('recordCheckIn', () => {
  it('maps a null result for a charged member to session_required', async () => {
    rpc.mockResolvedValue({ data: null, error: null });
    refreshChargingContext.mockResolvedValue(charged);
    expect((await recordCheckIn(null)).status).toBe('session_required');
  });

  it('treats an all-null row (PostgREST 14 NULL composite) as a refusal, not a success', async () => {
    rpc.mockResolvedValue({ data: { id: null, checked_in_at: null, member_id: null }, error: null });
    refreshChargingContext.mockResolvedValue(charged);
    expect((await recordCheckIn(null)).status).toBe('session_required');
  });

  it('returns the price of the context that classified the refusal', async () => {
    rpc.mockResolvedValue({ data: null, error: null });
    refreshChargingContext.mockResolvedValue({ ...charged, planPrice: 5000, planCurrency: 'XAF' });
    expect(await recordCheckIn(null)).toEqual({ status: 'session_required', sessionPrice: '5000 XAF' });
  });

  it('classifies from the passed context when the refresh hangs', async () => {
    vi.useFakeTimers();
    try {
      rpc.mockResolvedValue({ data: null, error: null });
      refreshChargingContext.mockReturnValue(new Promise(() => {}));
      const pending = recordCheckIn(charged);
      await vi.advanceTimersByTimeAsync(5000);
      expect((await pending).status).toBe('session_required');
    } finally {
      vi.useRealTimers();
    }
  });

  it('prefers the fresh context over a stale passed one', async () => {
    rpc.mockResolvedValue({ data: null, error: null });
    refreshChargingContext.mockResolvedValue(charged);
    expect((await recordCheckIn(expired)).status).toBe('session_required');
  });

  it('falls back to the passed context when refresh fails', async () => {
    rpc.mockResolvedValue({ data: null, error: null });
    expect((await recordCheckIn(charged)).status).toBe('session_required');
  });

  it('keeps expired for expired and exempt members', async () => {
    rpc.mockResolvedValue({ data: null, error: null });
    refreshChargingContext.mockResolvedValue(expired);
    expect((await recordCheckIn(null)).status).toBe('expired');
    refreshChargingContext.mockResolvedValue(exempt);
    expect((await recordCheckIn(null)).status).toBe('expired');
    refreshChargingContext.mockResolvedValue(null);
    expect((await recordCheckIn(null)).status).toBe('expired');
  });

  it('returns success for a non-null row without consulting the context', async () => {
    rpc.mockResolvedValue({ data: { checked_in_at: 't' }, error: null });
    expect(await recordCheckIn(charged)).toEqual({ status: 'success', checkedInAt: 't' });
    expect(refreshChargingContext).not.toHaveBeenCalled();
  });
});

describe('syncPendingCheckIns', () => {
  const record = { id: 'scan-1', scannedAt: '2026-10-12T08:00:00Z' };

  beforeEach(() => {
    getOfflineCheckIns.mockResolvedValue([record]);
    rpc.mockResolvedValue({ data: null, error: null });
  });

  it('persists a denial before deleting the queue row for a charged member', async () => {
    refreshChargingContext.mockResolvedValue(charged);
    const order: string[] = [];
    persistSyncDenials.mockImplementation(async () => {
      order.push('persist');
      return true;
    });
    deleteOfflineCheckIn.mockImplementation(async () => {
      order.push('delete');
    });
    const denials = await syncPendingCheckIns();
    expect(denials).toEqual([{ scanId: 'scan-1', scannedAt: record.scannedAt }]);
    expect(order).toEqual(['persist', 'delete']);
  });

  it('records a denial for an all-null row too', async () => {
    rpc.mockResolvedValue({ data: { id: null, checked_in_at: null }, error: null });
    refreshChargingContext.mockResolvedValue(charged);
    expect(await syncPendingCheckIns()).toEqual([{ scanId: 'scan-1', scannedAt: record.scannedAt }]);
  });

  it('uses the cached context when the online refresh is unavailable', async () => {
    getCachedChargingContext.mockResolvedValue(charged);
    expect(await syncPendingCheckIns()).toHaveLength(1);
  });

  it('records a denial when the charging context is unknown rather than dropping it silently', async () => {
    expect(await syncPendingCheckIns()).toEqual([{ scanId: 'scan-1', scannedAt: record.scannedAt }]);
    expect(persistSyncDenials).toHaveBeenCalled();
    expect(deleteOfflineCheckIn).toHaveBeenCalledWith('scan-1');
  });

  it('records no denial for expired or exempt members but still deletes the row', async () => {
    for (const ctx of [expired, exempt]) {
      vi.clearAllMocks();
      getOfflineCheckIns.mockResolvedValue([record]);
      rpc.mockResolvedValue({ data: null, error: null });
      refreshChargingContext.mockResolvedValue(ctx);
      expect(await syncPendingCheckIns()).toEqual([]);
      expect(persistSyncDenials).not.toHaveBeenCalled();
      expect(deleteOfflineCheckIn).toHaveBeenCalledWith('scan-1');
    }
  });

  it('keeps the queue row when persisting the denial fails', async () => {
    refreshChargingContext.mockResolvedValue(charged);
    persistSyncDenials.mockResolvedValue(false);
    await syncPendingCheckIns();
    expect(deleteOfflineCheckIn).not.toHaveBeenCalled();
  });

  // supabase-js returns a lost connection as an error, it does not throw: the queued row is the only copy of the visit.
  it.each([
    ['a lost connection', { code: '', message: 'TypeError: Network request failed' }],
    ['an aborted request', { message: 'AbortError: Aborted' }],
    ['a statement timeout', { code: '57014', message: 'canceling statement due to statement timeout' }],
    ['an expired sign-in', { code: 'PGRST301', message: 'JWT expired' }],
    ['a signed-out call', { code: '42501', message: 'permission denied for function check_in' }],
    ['a gateway fault', { message: 'Bad Gateway' }],
    ['the open-visit race', { code: '23505', message: 'duplicate key value violates unique constraint "idx_attendance_events_one_open_per_member"' }],
  ])('keeps the queue row after %s', async (_name, error) => {
    refreshChargingContext.mockResolvedValue(charged);
    rpc.mockResolvedValue({ data: null, error });
    expect(await syncPendingCheckIns()).toEqual([]);
    expect(deleteOfflineCheckIn).not.toHaveBeenCalled();
    expect(persistSyncDenials).not.toHaveBeenCalled();
  });

  it.each([
    ['P0001', 'check_in: no member record found for the caller'],
    ['23514', 'violates check constraint'],
  ])('removes a scan the database refuses for good (%s)', async (code, message) => {
    rpc.mockResolvedValue({ data: null, error: { code, message } });
    await syncPendingCheckIns();
    expect(deleteOfflineCheckIn).toHaveBeenCalledWith('scan-1');
  });

  it('shows nothing for a verified scan', async () => {
    refreshChargingContext.mockResolvedValue(charged);
    rpc.mockResolvedValue({ data: { checked_in_at: 't' }, error: null });
    expect(await syncPendingCheckIns()).toEqual([]);
    expect(persistSyncDenials).not.toHaveBeenCalled();
    expect(deleteOfflineCheckIn).toHaveBeenCalledWith('scan-1');
  });
});

// Story 41.2: a queued scan is counted at sync, once, with its real outcome.
describe('check-in events at sync', () => {
  const record = { id: 'scan-1', scannedAt: '2026-10-12T08:00:00Z' };
  const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
  const sent = () => captureEvent.mock.calls;

  beforeEach(() => {
    getOfflineCheckIns.mockResolvedValue([record]);
    rpc.mockResolvedValue({ data: { checked_in_at: 't' }, error: null });
    deleteOfflineCheckIn.mockResolvedValue(undefined);
  });

  it('a synced scan: one success, flagged offline, gym only', async () => {
    await syncPendingCheckIns();
    await settle();
    expect(sent()).toEqual([['check_in_succeeded', { gymId: 'gym-1', offline: true }]]);
  });

  it.each([
    ['a charged member', charged, 'session_required'],
    ['an expired member', expired, 'expired'],
    ['an unknown context', null, 'other'],
  ])('a refused scan of %s: failed with the fixed reason', async (_name, context, reason) => {
    refreshChargingContext.mockResolvedValue(context);
    rpc.mockResolvedValue({ data: null, error: null });
    await syncPendingCheckIns();
    await settle();
    expect(sent()).toEqual([['check_in_failed', { gymId: 'gym-1', reason, offline: true }]]);
  });

  it('a scan the database refuses sends a fixed word, never the message', async () => {
    rpc.mockResolvedValue({ data: null, error: { code: 'P0001', message: 'member 12 of gym 9 is deactivated' } });
    await syncPendingCheckIns();
    await settle();
    expect(sent()).toEqual([['check_in_failed', { gymId: 'gym-1', reason: 'other', offline: true }]]);
  });

  it('a scan left queued sends nothing', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: 'already has an open check-in' } });
    await syncPendingCheckIns();
    rpc.mockRejectedValue(new Error('offline'));
    await syncPendingCheckIns();
    await settle();
    expect(captureEvent).not.toHaveBeenCalled();
  });

  it('a replay after a failed delete is counted once', async () => {
    deleteOfflineCheckIn.mockRejectedValueOnce(new Error('sqlite busy'));
    await syncPendingCheckIns();
    await syncPendingCheckIns();
    await settle();
    expect(sent()).toHaveLength(1);
  });

  it('a capture that throws changes nothing', async () => {
    captureEvent.mockImplementation(() => {
      throw new Error('analytics');
    });
    await expect(syncPendingCheckIns()).resolves.toEqual([]);
    await settle();
    expect(deleteOfflineCheckIn).toHaveBeenCalledWith('scan-1');
  });

  it('marks only a failed request as a network error on the online path', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: 'TypeError: Network request failed' } });
    expect(await recordCheckIn(null)).toEqual({ status: 'error', networkError: true });
    rpc.mockResolvedValue({ data: null, error: { message: 'boom' } });
    expect(await recordCheckIn(null)).toEqual({ status: 'error' });
  });
});

// Story 41.2
describe('network errors are told apart, returned or thrown', () => {
  it.each([
    ['TypeError: Network request failed', { networkError: true }],
    ['permission denied', {}],
  ])('%s', async (message, flag) => {
    const refused = { matched: false, error: true, ...flag };
    tokenRead.mockResolvedValue({ data: null, error: { message } });
    expect(await validateGymToken('t')).toEqual(refused);
    tokenRead.mockRejectedValue(new Error(message));
    expect(await validateGymToken('t')).toEqual(refused);
    rpc.mockRejectedValue(new Error(message));
    expect(await recordCheckIn(null)).toEqual({ status: 'error', ...flag });
  });
});
