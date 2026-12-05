import { describe, expect, it } from 'vitest';

import { bookingRowState, bookRowState, spotsLeft, upcomingClassesForHome, type AvailableRow } from './classBookings';

const b = (id: string, classCancelled: boolean, canCancel = true) => ({ bookingId: id, classCancelled, canCancel });

describe('bookingRowState', () => {
  it('shows a cancelled class as cancelled, whatever can_cancel says', () => {
    expect(bookingRowState({ classCancelled: true, canCancel: true })).toBe('cancelled');
    expect(bookingRowState({ classCancelled: true, canCancel: false })).toBe('cancelled');
  });

  it('keeps the cancel control and the closed state for a live class', () => {
    expect(bookingRowState({ classCancelled: false, canCancel: true })).toBe('cancellable');
    expect(bookingRowState({ classCancelled: false, canCancel: false })).toBe('cancellation_closed');
  });
});

describe('upcomingClassesForHome', () => {
  it('drops cancelled bookings before the limit, so they never take a slot', () => {
    const rows = [b('1', true), b('2', true), b('3', false), b('4', false), b('5', false)];
    expect(upcomingClassesForHome(rows, 3).map((r) => r.bookingId)).toEqual(['3', '4', '5']);
  });

  it('keeps the order and returns fewer than the limit when fewer remain', () => {
    expect(upcomingClassesForHome([b('1', false), b('2', true)], 3).map((r) => r.bookingId)).toEqual(['1']);
    expect(upcomingClassesForHome([], 3)).toEqual([]);
  });
});

const available = (overrides: Partial<AvailableRow> = {}): AvailableRow => ({
  classSessionId: 's1',
  className: 'Yoga',
  description: null,
  coachName: 'Coach',
  scheduledAt: '2026-12-01T10:00:00Z',
  capacity: 10,
  bookedCount: 3,
  myBookingId: null,
  ...overrides,
});

describe('bookRowState', () => {
  it('is booked when the row carries a real booking id', () => {
    expect(bookRowState(available({ myBookingId: 'b1' }))).toBe('booked');
  });

  it('is booked through the local optimisticBooked flag while myBookingId stays null', () => {
    expect(bookRowState(available({ optimisticBooked: true, myBookingId: null }))).toBe('booked');
  });

  it('is full when bookedCount is at or above capacity and the member is not booked', () => {
    expect(bookRowState(available({ bookedCount: 10, capacity: 10 }))).toBe('full');
    expect(bookRowState(available({ bookedCount: 11, capacity: 10 }))).toBe('full');
  });

  it('is book while bookedCount is below capacity and the member is not booked', () => {
    expect(bookRowState(available({ bookedCount: 9, capacity: 10 }))).toBe('book');
  });
});

describe('spotsLeft (Story 35.2)', () => {
  it('is capacity minus bookedCount of the same row', () => {
    expect(spotsLeft(available({ capacity: 10, bookedCount: 3 }))).toBe(7);
    expect(spotsLeft(available({ capacity: 10, bookedCount: 0 }))).toBe(10);
  });

  it('is 0 for a full class and never negative for an overbooked one', () => {
    expect(spotsLeft(available({ capacity: 10, bookedCount: 10 }))).toBe(0);
    expect(spotsLeft(available({ capacity: 10, bookedCount: 12 }))).toBe(0);
  });

  it('is 0 exactly when the row is full for a member who is not booked', () => {
    for (const bookedCount of [0, 5, 9, 10, 11]) {
      const row = available({ capacity: 10, bookedCount });
      expect(spotsLeft(row) === 0).toBe(bookRowState(row) === 'full');
    }
  });
});
