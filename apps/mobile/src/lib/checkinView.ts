import type { IconName } from '@/constants/icons';
import { contrastRatio } from '@/lib/color-contrast';
import { formatFcfa, formatWithLocale } from '@/lib/localeFormat';
import { STATUS_ROLES, type ResolvedColors, type StatusRole } from '@/lib/themeResolve';

// Story 34.7: the view-only rules of the Check In screen, moved out of `app/(tabs)/checkin.tsx` unchanged. Pure; no scan logic and no service import.
// Story 34.8: the overlay look (tone, glyph, colours) lives here too, and wrong QR, network error and gym suspended each have their own kind and tone.

/** The check-in time goes through the shared cached formatter (Story 33.1); the tag is the language the screen already passed. */
export function formatCheckInTime(isoString: string, locale: string): string {
  return formatWithLocale(isoString, locale, { hour: 'numeric', minute: '2-digit' });
}

/** "{price} {code}" as the scan service words it, for the CFA franc codes only. */
const CFA_PRICE = /^(\d+(?:\.\d+)?) (?:XAF|XOF|FCFA)$/i;

/** Story 38.4 (UX-DR172): the session price of the "paid session needed" overlay as every other screen writes an amount ("5,000 FCFA" / "5 000 FCFA"). The scan
 * service and hook hand over a joined string ("5000 XAF") and are frozen, so it is read back here. Anything else (empty, another currency) shows as it came. */
export function formatSessionPrice(price: string, language: string): string {
  const match = CFA_PRICE.exec(price);
  return match ? formatFcfa(Number(match[1]), language) : price;
}

/** The result flags the scanner raises; at most one overlay is drawn from them. `successOffline` only says which success it is (queued offline, "Syncing"). */
export interface CheckInOverlayFlags {
  wrongQr: boolean;
  networkError: boolean;
  gymSuspended: boolean;
  alreadyCheckedIn: boolean;
  deniedExpired: boolean;
  sessionRequired: boolean;
  offlineVerify: boolean;
  success: boolean;
  successOffline?: boolean;
}

/** The overlay to draw. Each state is its own kind; `success-offline` is the success of a scan queued offline (shown with "Syncing"). */
export type CheckInOverlayKind =
  | 'wrong-qr'
  | 'network-error'
  | 'gym-suspended'
  | 'denied-expired'
  | 'offline-verify'
  | 'session-required'
  | 'already-checked-in'
  | 'success'
  | 'success-offline'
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
  if (flags.success) return flags.successOffline ? 'success-offline' : 'success';
  return 'none';
}

/** The colour family of an overlay: one of the platform status roles (UX-DR9). Success green, warning amber (already checked in, wrong QR, network error),
 * danger red (denied or expired only), action (session required, never danger), info (offline guest, saved and to be verified) and neutral (gym suspended). */
export type CheckInOverlayTone = StatusRole;

export type CheckInOverlayShown = Exclude<CheckInOverlayKind, 'none'>;

/** What an overlay looks like besides its words: the status role its fill comes from and its 48-point Phosphor glyph. */
export interface CheckInOverlayLook {
  readonly tone: CheckInOverlayTone;
  readonly glyph: IconName;
}

export const CHECKIN_OVERLAY_LOOK: Readonly<Record<CheckInOverlayShown, CheckInOverlayLook>> = Object.freeze({
  success: { tone: 'success', glyph: 'check-circle' },
  'success-offline': { tone: 'success', glyph: 'check-circle' },
  'already-checked-in': { tone: 'warning', glyph: 'warning' },
  'wrong-qr': { tone: 'warning', glyph: 'warning' },
  'network-error': { tone: 'warning', glyph: 'warning' },
  'denied-expired': { tone: 'danger', glyph: 'x-circle' },
  'session-required': { tone: 'action', glyph: 'ticket' },
  'offline-verify': { tone: 'info', glyph: 'hourglass' },
  'gym-suspended': { tone: 'neutral', glyph: 'pause' },
});

export function checkInOverlayTone(kind: CheckInOverlayShown): CheckInOverlayTone {
  return CHECKIN_OVERLAY_LOOK[kind].tone;
}

/** The four colours of an overlay, from the active theme's role: the `fill` is the background, the `on-fill` is the glyph, title, body and link; the button
 * swaps them (UX-DR91), so the button is the overlay's `on-fill` with the `fill` as its label. */
export interface CheckInOverlayColors {
  readonly background: string;
  readonly foreground: string;
  readonly buttonBackground: string;
  readonly buttonLabel: string;
}

export function checkInOverlayColors(tone: CheckInOverlayTone, colors: Pick<ResolvedColors, 'status'>): CheckInOverlayColors {
  const { fill, onFill } = colors.status[tone];
  return { background: fill, foreground: onFill, buttonBackground: onFill, buttonLabel: fill };
}

/** The floor for every overlay colour pair (the lowest pair in the token table is 4.56 in dark). */
export const OVERLAY_CONTRAST_FLOOR = 4.56;

/** The overlay colour pairs, over all six roles, that read below `floor`, each named `role: what on what`; empty when every pair holds. */
export function lowOverlayContrastPairs(colors: Pick<ResolvedColors, 'status'>, floor: number = OVERLAY_CONTRAST_FLOOR): string[] {
  const low: string[] = [];
  for (const role of STATUS_ROLES) {
    const look = checkInOverlayColors(role, colors);
    const pairs: [string, string, string][] = [
      [`${role}: on-fill text on fill`, look.foreground, look.background],
      [`${role}: fill label on on-fill button`, look.buttonLabel, look.buttonBackground],
    ];
    for (const [name, foreground, background] of pairs) {
      if (contrastRatio(foreground, background) < floor) low.push(name);
    }
  }
  return low;
}

/** Story 34.9 (UX-DR160, UX-DR164, MA-10): how long the success overlay stays before it dismisses itself. 2500 ms as it always was; with a screen reader on, 5000 ms
 * (the overlay also dismisses when tapped), so the result is not lost before it has been read. The only change to the overlay timing, and only for that case. */
export function successDismissMs(screenReaderOn: boolean): number {
  if (screenReaderOn) return 5000;
  return 2500;
}
