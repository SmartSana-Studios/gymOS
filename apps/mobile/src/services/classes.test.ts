import { beforeEach, describe, expect, it, vi } from 'vitest';

const rpc = vi.fn();

const captureEvent = vi.fn();

vi.mock('@/lib/analytics', () => ({ captureEvent: (...a: unknown[]) => captureEvent(...a) }));
vi.mock('@/lib/supabase', () => ({
  supabase: {
    rpc: (...a: unknown[]) => rpc(...a),
    auth: { getSession: async () => ({ data: { session: { access_token: `h.${btoa(JSON.stringify({ gym_id: 'gym-1' }))}.s` } } }) },
  },
}));

import { bookClassSession, cancelClassBooking, listMyClassBookings } from './classes';

beforeEach(() => {
  vi.clearAllMocks();
});

describe('listMyClassBookings', () => {
  it('maps class_cancelled to classCancelled and can_cancel to canCancel', async () => {
    rpc.mockResolvedValue({
      data: [
        { booking_id: 'b1', class_name: 'SPIN', scheduled_at: '2026-12-01T17:00:00+00:00', can_cancel: false, class_cancelled: true },
        { booking_id: 'b2', class_name: 'YOGA', scheduled_at: '2026-12-02T08:00:00+00:00', can_cancel: true, class_cancelled: false },
      ],
      error: null,
    });

    expect(await listMyClassBookings()).toEqual([
      { bookingId: 'b1', className: 'SPIN', scheduledAt: '2026-12-01T17:00:00+00:00', canCancel: false, classCancelled: true },
      { bookingId: 'b2', className: 'YOGA', scheduledAt: '2026-12-02T08:00:00+00:00', canCancel: true, classCancelled: false },
    ]);
    expect(rpc).toHaveBeenCalledWith('list_my_class_bookings');
  });

  it('reads a response without class_cancelled (an older database) as not cancelled', async () => {
    rpc.mockResolvedValue({
      data: [{ booking_id: 'b3', class_name: 'HIIT', scheduled_at: '2026-12-03T17:00:00+00:00', can_cancel: true }],
      error: null,
    });

    const rows = await listMyClassBookings();
    expect(rows?.[0].classCancelled).toBe(false);
  });

  it('is null on an error or a throw, never a partial list', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: 'boom' } });
    expect(await listMyClassBookings()).toBeNull();
    rpc.mockRejectedValue(new Error('offline'));
    expect(await listMyClassBookings()).toBeNull();
  });
});

// Story 41.2
describe('class booking events', () => {
  const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
  const row = { id: 'b1', class_session_id: 's1', member_id: 'm1', created_at: 't' };

  it('one class_booked and one class_cancelled, with the gym only', async () => {
    rpc.mockResolvedValue({ data: row, error: null });
    expect((await bookClassSession('s1')).status).toBe('success');
    rpc.mockResolvedValue({ error: null });
    expect((await cancelClassBooking('b1')).status).toBe('success');
    await settle();
    expect(captureEvent.mock.calls).toEqual([
      ['class_booked', { gymId: 'gym-1' }],
      ['class_cancelled', { gymId: 'gym-1' }],
    ]);
  });

  it('a refused booking or cancellation sends nothing', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: 'class is full' } });
    await bookClassSession('s1');
    rpc.mockResolvedValue({ data: null, error: { message: 'already booked this session' } });
    await bookClassSession('s1');
    rpc.mockResolvedValue({ error: { message: 'cancellation cutoff has passed' } });
    await cancelClassBooking('b1');
    rpc.mockRejectedValue(new Error('offline'));
    await cancelClassBooking('b1');
    await settle();
    expect(captureEvent).not.toHaveBeenCalled();
  });

  it('a capture that throws changes nothing', async () => {
    captureEvent.mockImplementation(() => {
      throw new Error('analytics');
    });
    rpc.mockResolvedValue({ data: row, error: null });
    expect((await bookClassSession('s1')).status).toBe('success');
    await settle();
  });
});
