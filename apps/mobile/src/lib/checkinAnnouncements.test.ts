import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import { ANNOUNCEMENT_KEYS, checkinAnnouncement, OVERLAY_ANNOUNCEMENT_KEYS, type CheckinAnnouncementEvent } from './checkinAnnouncements';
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
