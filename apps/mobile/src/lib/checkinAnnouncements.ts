import type { CheckInOverlayShown } from '@/lib/checkinView';

// Story 34.9 (UX-DR158, NFR-033): what a screen reader is told as Check In changes state. Pure: an event goes in, a catalogue key and its params (or null) come
// out; the hook formats the time, translates the key and speaks it through `announce`. No i18n, no react-native import.

/** The things Check In can say. `checked-in` carries the already-formatted time (null when the server gave none) and whether the scan was queued offline;
 * `overlay` is every other result overlay, which announces its own title. */
export type CheckinAnnouncementEvent =
  | { type: 'scanning' }
  | { type: 'nudge' }
  | { type: 'wrong-qr' }
  | { type: 'checked-in'; time: string | null; offline: boolean }
  | { type: 'overlay'; kind: Exclude<CheckInOverlayShown, 'success' | 'success-offline' | 'wrong-qr'> };

export interface CheckinAnnouncement {
  /** A key in `en.json` and `fr.json`. */
  key: string;
  params?: Record<string, string>;
}

/** The title each remaining overlay announces. The network-error and gym-suspended overlays have no title, so they announce their one line. */
export const OVERLAY_ANNOUNCEMENT_KEYS: Readonly<Record<Extract<CheckinAnnouncementEvent, { type: 'overlay' }>['kind'], string>> = Object.freeze({
  'already-checked-in': 'checkin.alreadyCheckedInTitle',
  'denied-expired': 'checkin.deniedExpiredTitle',
  'session-required': 'checkin.sessionRequiredTitle',
  'offline-verify': 'checkin.offlineVerifyTitle',
  'network-error': 'checkin.errorNetwork',
  'gym-suspended': 'common.gymSuspended',
});

/** Every catalogue key this module can return, for the key-parity test. */
export const ANNOUNCEMENT_KEYS: readonly string[] = Object.freeze([
  'checkin.announce.scanning',
  'checkin.announce.moveCloser',
  'checkin.announce.wrongQr',
  'checkin.announce.checkedIn',
  'checkin.announce.checkedInNoTime',
  'checkin.announce.checkedInSyncing',
  'checkin.announce.checkedInSyncingNoTime',
  ...Object.values(OVERLAY_ANNOUNCEMENT_KEYS),
]);

function same(a: CheckinAnnouncementEvent, b: CheckinAnnouncementEvent): boolean {
  if (a.type !== b.type) return false;
  if (a.type === 'checked-in' && b.type === 'checked-in') return a.time === b.time && a.offline === b.offline;
  if (a.type === 'overlay' && b.type === 'overlay') return a.kind === b.kind;
  return true;
}

/** The announcement for `event`, or null when there is nothing to say: an event this table does not know, or the same event as `previous` (the one announced
 * last), so a state that has not changed is never said twice. "Syncing" is said only for a scan queued offline. */
export function checkinAnnouncement(event: CheckinAnnouncementEvent, previous: CheckinAnnouncementEvent | null = null): CheckinAnnouncement | null {
  if (previous && same(event, previous)) return null;
  switch (event.type) {
    case 'scanning':
      return { key: 'checkin.announce.scanning' };
    case 'nudge':
      return { key: 'checkin.announce.moveCloser' };
    case 'wrong-qr':
      return { key: 'checkin.announce.wrongQr' };
    case 'checked-in':
      if (event.time) return { key: event.offline ? 'checkin.announce.checkedInSyncing' : 'checkin.announce.checkedIn', params: { time: event.time } };
      return { key: event.offline ? 'checkin.announce.checkedInSyncingNoTime' : 'checkin.announce.checkedInNoTime' };
    case 'overlay': {
      const key = OVERLAY_ANNOUNCEMENT_KEYS[event.kind];
      return key ? { key } : null;
    }
    default:
      return null;
  }
}

export interface CheckinAnnouncementPlan {
  /** What to say through `announce` (key and params), or null for nothing. */
  speak: CheckinAnnouncement | null;
  /** Whether to move the screen reader focus to the overlay's first text. */
  focus: boolean;
  /** The event to remember as announced; pass it back as `previous` next time. */
  last: CheckinAnnouncementEvent | null;
}

/** Story 34.9: the whole announce/focus decision of the Check In hook, pure. `last` advances only while a screen reader is on (a reader switched on mid-state still
 * hears the current state), and resets to null when there is no event. `busy` (the success flash or a validating scan) suppresses the scanning event, so
 * "Scanning" is never spoken right before "Checked in"; `last` stays put then. Android reads an overlay through its live region, so only focus moves there; every other
 * message and every iOS message is spoken. */
export function announcementPlan({
  event,
  previous,
  screenReaderOn,
  overlayShowing,
  os,
  busy = false,
}: {
  event: CheckinAnnouncementEvent | null;
  previous: CheckinAnnouncementEvent | null;
  screenReaderOn: boolean;
  overlayShowing: boolean;
  os: string;
  busy?: boolean;
}): CheckinAnnouncementPlan {
  if (!event) return { speak: null, focus: false, last: null };
  if (!screenReaderOn || (busy && event.type === 'scanning')) return { speak: null, focus: false, last: previous };
  const announcement = checkinAnnouncement(event, previous);
  if (!announcement) return { speak: null, focus: false, last: event };
  return { speak: !overlayShowing || os !== 'android' ? announcement : null, focus: overlayShowing, last: event };
}

/** Story 34.9: how an overlay is announced on Android (its live region): assertive for the two that stop the member (session required, denied), polite for the rest. */
export function overlayPoliteness(kind: CheckInOverlayShown): 'polite' | 'assertive' {
  return kind === 'session-required' || kind === 'denied-expired' ? 'assertive' : 'polite';
}
