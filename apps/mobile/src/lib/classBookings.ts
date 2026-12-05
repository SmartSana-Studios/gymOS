import type { BookableClassSession, MyClassBooking } from '@/services/classes';

/** Story 29.2 (FR-246, MA-16): what a row of "My Bookings" offers. A booking on a cancelled class stays on record and shows the neutral
 * "Cancelled" badge with no cancel control; otherwise the server's `can_cancel` decides between [Cancel] and "Cancellation closed". */
export type BookingRowState = 'cancelled' | 'cancellable' | 'cancellation_closed';

export function bookingRowState(booking: Pick<MyClassBooking, 'classCancelled' | 'canCancel'>): BookingRowState {
  if (booking.classCancelled) return 'cancelled';
  return booking.canCancel ? 'cancellable' : 'cancellation_closed';
}

/** Home's "Upcoming classes": a cancelled class is dropped BEFORE the limit, so a cancelled booking never takes a slot from a class that
 * will run. */
export function upcomingClassesForHome<T extends Pick<MyClassBooking, 'classCancelled'>>(bookings: readonly T[], limit: number): T[] {
  return bookings.filter((booking) => !booking.classCancelled).slice(0, limit);
}

/** `myBookingId` always holds either `null` or a real `class_bookings.id` --
 * `optimisticBooked` is a local-only UI flag for the `already_booked` result
 * (no real booking id is returned there), kept separate so nothing ever
 * mistakes a session id for a real booking id. */
export type AvailableRow = BookableClassSession & { optimisticBooked?: boolean };

export function bookRowState(session: AvailableRow): 'booked' | 'full' | 'book' {
  if (session.myBookingId !== null || session.optimisticBooked) return 'booked';
  if (session.bookedCount >= session.capacity) return 'full';
  return 'book';
}

/** A row of "My Bookings", re-exported here so the presentation files take their types from this module and not from `@/services/*`. */
export type BookingRow = MyClassBooking;

/** Story 35.2: "N spots left" on a row, `capacity` minus `bookedCount` of the same row and never below 0 (a full class reads "0 spots left"). A row is full exactly when
 * `bookRowState` says so (`bookedCount` at or above `capacity`). */
export function spotsLeft(session: Pick<BookableClassSession, 'capacity' | 'bookedCount'>): number {
  return Math.max(0, session.capacity - session.bookedCount);
}
