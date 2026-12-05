import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import { ANNOUNCEMENT_KEYS, announcementPlan, checkinAnnouncement, OVERLAY_ANNOUNCEMENT_KEYS, type CheckinAnnouncementEvent } from './checkinAnnouncements';
import { CHECKIN_OVERLAY_LOOK } from './checkinView';

// Story 34.9 (UX-DR158, NFR-033): what a screen reader is told on Check In. The table is pure; the hook speaks it.

const load = (name: 'en' | 'fr'): Record<string, unknown> =>
  JSON.parse(readFileSync(fileURLToPath(new URL(`../locales/${name}.json`, import.meta.url)), 'utf8'));

function lookup(tree: Record<string, unknown>, key: string): unknown {
  return key.split('.').reduce<unknown>((node, part) => (node && typeof node === 'object' ? (node as Record<string, unknown>)[part] : undefined), tree);
}

describe('checkinAnnouncement', () => {
  it('scanning started, the 15 s nudge and a wrong QR each have their own key', () => {
    expect(checkinAnnouncement({ type: 'scanning' })).toEqual({ key: 'checkin.announce.scanning' });
    expect(checkinAnnouncement({ type: 'nudge' })).toEqual({ key: 'checkin.announce.moveCloser' });
    expect(checkinAnnouncement({ type: 'wrong-qr' })).toEqual({ key: 'checkin.announce.wrongQr' });
  });

  it('checked in online carries the time and no Syncing', () => {
    expect(checkinAnnouncement({ type: 'checked-in', time: '9:41 AM', offline: false })).toEqual({
      key: 'checkin.announce.checkedIn',
      params: { time: '9:41 AM' },
    });
  });

  it('checked in offline carries the time and says Syncing', () => {
    expect(checkinAnnouncement({ type: 'checked-in', time: '9:41 AM', offline: true })).toEqual({
      key: 'checkin.announce.checkedInSyncing',
      params: { time: '9:41 AM' },
    });
  });

  it('checked in with no time still says Checked in, and Syncing only offline', () => {
    expect(checkinAnnouncement({ type: 'checked-in', time: null, offline: false })).toEqual({ key: 'checkin.announce.checkedInNoTime' });
    expect(checkinAnnouncement({ type: 'checked-in', time: null, offline: true })).toEqual({ key: 'checkin.announce.checkedInSyncingNoTime' });
  });

  it('every other overlay announces its own title (or its one line when it has no title)', () => {
    expect(checkinAnnouncement({ type: 'overlay', kind: 'denied-expired' })).toEqual({ key: 'checkin.deniedExpiredTitle' });
    expect(checkinAnnouncement({ type: 'overlay', kind: 'session-required' })).toEqual({ key: 'checkin.sessionRequiredTitle' });
    expect(checkinAnnouncement({ type: 'overlay', kind: 'offline-verify' })).toEqual({ key: 'checkin.offlineVerifyTitle' });
    expect(checkinAnnouncement({ type: 'overlay', kind: 'already-checked-in' })).toEqual({ key: 'checkin.alreadyCheckedInTitle' });
    expect(checkinAnnouncement({ type: 'overlay', kind: 'network-error' })).toEqual({ key: 'checkin.errorNetwork' });
    expect(checkinAnnouncement({ type: 'overlay', kind: 'gym-suspended' })).toEqual({ key: 'common.gymSuspended' });
  });

  it('covers every overlay kind: success and wrong QR through their own events, the rest through overlay', () => {
    const own = new Set(['success', 'success-offline', 'wrong-qr']);
    for (const kind of Object.keys(CHECKIN_OVERLAY_LOOK)) {
      if (!own.has(kind)) expect(Object.keys(OVERLAY_ANNOUNCEMENT_KEYS), kind).toContain(kind);
    }
  });

  it('an unknown event returns null', () => {
    expect(checkinAnnouncement({ type: 'nonsense' } as unknown as CheckinAnnouncementEvent)).toBeNull();
    expect(checkinAnnouncement({ type: 'overlay', kind: 'nonsense' } as unknown as CheckinAnnouncementEvent)).toBeNull();
  });

  it('a repeat of the same event returns null, and a different event does not', () => {
    const events: CheckinAnnouncementEvent[] = [
      { type: 'scanning' },
      { type: 'nudge' },
      { type: 'wrong-qr' },
      { type: 'checked-in', time: '9:41 AM', offline: true },
      { type: 'overlay', kind: 'denied-expired' },
    ];
    for (const event of events) {
      expect(checkinAnnouncement(event, event)).toBeNull();
      expect(checkinAnnouncement(event, { ...event })).toBeNull();
      expect(checkinAnnouncement(event, { type: 'scanning' }) === null).toBe(event.type === 'scanning');
    }
    expect(checkinAnnouncement({ type: 'checked-in', time: '9:42 AM', offline: true }, events[3])).not.toBeNull();
    expect(checkinAnnouncement({ type: 'checked-in', time: '9:41 AM', offline: false }, events[3])).not.toBeNull();
    expect(checkinAnnouncement({ type: 'overlay', kind: 'session-required' }, events[4])).not.toBeNull();
  });

  it.each(['en', 'fr'] as const)('every key it can return exists in %s as a non-empty string, and {{time}} is in the timed ones', (lang) => {
    const catalogue = load(lang);
    for (const key of ANNOUNCEMENT_KEYS) {
      const value = lookup(catalogue, key);
      expect(typeof value, `${lang} ${key}`).toBe('string');
      expect((value as string).trim(), `${lang} ${key}`).not.toBe('');
    }
    expect(lookup(catalogue, 'checkin.announce.checkedIn')).toContain('{{time}}');
    expect(lookup(catalogue, 'checkin.announce.checkedInSyncing')).toContain('{{time}}');
    expect(lookup(catalogue, 'checkin.announce.checkedInSyncing')).toMatch(lang === 'en' ? /Syncing/ : /synchronisation/);
    expect(lookup(catalogue, 'checkin.announce.checkedIn')).not.toMatch(/Syncing|synchronisation/);
  });

  it('every key the table returns is in ANNOUNCEMENT_KEYS', () => {
    const returned = new Set<string>();
    const events: CheckinAnnouncementEvent[] = [
      { type: 'scanning' },
      { type: 'nudge' },
      { type: 'wrong-qr' },
      { type: 'checked-in', time: 't', offline: false },
      { type: 'checked-in', time: 't', offline: true },
      { type: 'checked-in', time: null, offline: false },
      { type: 'checked-in', time: null, offline: true },
      ...(Object.keys(OVERLAY_ANNOUNCEMENT_KEYS) as never[]).map((kind) => ({ type: 'overlay' as const, kind })),
    ];
    for (const event of events) returned.add(checkinAnnouncement(event)!.key);
    expect([...returned].sort()).toEqual([...ANNOUNCEMENT_KEYS].sort());
  });
});

describe('announcementPlan', () => {
  const scanning: CheckinAnnouncementEvent = { type: 'scanning' };
  const wrong: CheckinAnnouncementEvent = { type: 'wrong-qr' };
  const cases = [
    { name: 'scanning, no overlay', event: scanning, other: { type: 'nudge' } as CheckinAnnouncementEvent, overlayShowing: false, key: 'checkin.announce.scanning' },
    { name: 'wrong QR, overlay shown', event: wrong, other: scanning, overlayShowing: true, key: 'checkin.announce.wrongQr' },
  ];

  describe.each(cases)('$name', ({ event, other, overlayShowing, key }) => {
    describe.each(['ios', 'android'])('%s', (os) => {
      // Android reads an overlay through its live region, so it is spoken there only when no overlay shows.
      const spoken = !overlayShowing || os !== 'android';

      it('reader on, new event: speaks (where spoken), focuses only on an overlay, remembers the event', () => {
        const plan = announcementPlan({ event, previous: other, screenReaderOn: true, overlayShowing, os });
        expect(plan.speak).toEqual(spoken ? { key } : null);
        expect(plan.focus).toBe(overlayShowing);
        expect(plan.last).toBe(event);
      });

      it('reader on, repeated event: says nothing, moves nothing, still remembers it', () => {
        const plan = announcementPlan({ event, previous: event, screenReaderOn: true, overlayShowing, os });
        expect(plan).toEqual({ speak: null, focus: false, last: event });
      });

      it('reader off, new event: silent and the remembered event does not advance', () => {
        const plan = announcementPlan({ event, previous: other, screenReaderOn: false, overlayShowing, os });
        expect(plan).toEqual({ speak: null, focus: false, last: other });
      });

      it('reader off, repeated event: silent and unchanged', () => {
        const plan = announcementPlan({ event, previous: event, screenReaderOn: false, overlayShowing, os });
        expect(plan).toEqual({ speak: null, focus: false, last: event });
      });

      it('a reader switched on mid-state hears the current state once', () => {
        const off = announcementPlan({ event, previous: null, screenReaderOn: false, overlayShowing, os });
        const on = announcementPlan({ event, previous: off.last, screenReaderOn: true, overlayShowing, os });
        expect(on.speak).toEqual(spoken ? { key } : null);
        expect(on.focus).toBe(overlayShowing);
        const again = announcementPlan({ event, previous: on.last, screenReaderOn: true, overlayShowing, os });
        expect(again.speak).toBeNull();
      });
    });
  });

  it('no event resets the remembered event, with the reader on or off', () => {
    for (const screenReaderOn of [true, false]) {
      expect(announcementPlan({ event: null, previous: scanning, screenReaderOn, overlayShowing: false, os: 'ios' })).toEqual({ speak: null, focus: false, last: null });
    }
  });

  it('scanning is suppressed while busy (flash or validating) and the remembered event stays put; other events are not', () => {
    expect(announcementPlan({ event: scanning, previous: null, screenReaderOn: true, overlayShowing: false, os: 'ios', busy: true })).toEqual({ speak: null, focus: false, last: null });
    const checkedIn: CheckinAnnouncementEvent = { type: 'checked-in', time: '9:41 AM', offline: false };
    const plan = announcementPlan({ event: checkedIn, previous: scanning, screenReaderOn: true, overlayShowing: true, os: 'ios', busy: true });
    expect(plan.speak).toEqual({ key: 'checkin.announce.checkedIn', params: { time: '9:41 AM' } });
    expect(plan.last).toBe(checkedIn);
  });
});
