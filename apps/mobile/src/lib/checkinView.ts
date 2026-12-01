import { formatWithLocale } from '@/lib/localeFormat';

// Story 34.7: the view-only rules of the Check In screen, moved out of `app/(tabs)/checkin.tsx` unchanged. Pure; no scan logic and no service import.

/** The check-in time goes through the shared cached formatter (Story 33.1); the tag is the language the screen already passed. */
export function formatCheckInTime(isoString: string, locale: string): string {
  return formatWithLocale(isoString, locale, { hour: 'numeric', minute: '2-digit' });
}

/** The eight result flags the scanner raises; at most one overlay is drawn from them. */
export interface CheckInOverlayFlags {
  wrongQr: boolean;
  networkError: boolean;
  gymSuspended: boolean;
  alreadyCheckedIn: boolean;
  deniedExpired: boolean;
  sessionRequired: boolean;
  offlineVerify: boolean;
  success: boolean;
}

/** The overlay to draw. `wrong-qr`, `network-error` and `gym-suspended` are one warning overlay (one frame, one "Try again" button) that differs only in its text. */
export type CheckInOverlayKind =
  | 'wrong-qr'
  | 'network-error'
  | 'gym-suspended'
  | 'denied-expired'
  | 'offline-verify'
  | 'session-required'
  | 'already-checked-in'
  | 'success'
  | 'none';

/** The one overlay to draw, by the precedence the screen's paint order gave (the overlay later in the JSX covered the earlier ones): wrong QR, network error or
 * gym suspended as a group (wrong QR text first, then gym suspended, then network error), then denied expired, then offline verify, then session required, then
 * already checked in, then success, else none. */
export function resolveCheckInOverlay(flags: CheckInOverlayFlags): CheckInOverlayKind {
  if (flags.wrongQr) return 'wrong-qr';
  if (flags.networkError || flags.gymSuspended) return flags.gymSuspended ? 'gym-suspended' : 'network-error';
  if (flags.deniedExpired) return 'denied-expired';
  if (flags.offlineVerify) return 'offline-verify';
  if (flags.sessionRequired) return 'session-required';
  if (flags.alreadyCheckedIn) return 'already-checked-in';
  if (flags.success) return 'success';
  return 'none';
}

/** The colour family of an overlay: `success` green, `warning` amber (wrong QR, network error, gym suspended, already checked in), `denied` red (expired only) and
 * the platform `info` status (session required, offline verify). */
export type CheckInOverlayTone = 'success' | 'warning' | 'denied' | 'info';

export function checkInOverlayTone(kind: Exclude<CheckInOverlayKind, 'none'>): CheckInOverlayTone {
  switch (kind) {
    case 'success':
      return 'success';
    case 'denied-expired':
      return 'denied';
    case 'session-required':
    case 'offline-verify':
      return 'info';
    default:
      return 'warning';
  }
}
