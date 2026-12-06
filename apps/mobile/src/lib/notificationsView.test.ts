import { createInstance } from 'i18next';
import { describe, expect, it } from 'vitest';

import { STATE_ROLE } from '@/constants/status-roles';
import en from '@/locales/en.json';
import fr from '@/locales/fr.json';

import {
  buildNotificationSections,
  capNoteShown,
  dayKey,
  FALLBACK_NOTIFICATION_ICON,
  NOTIFICATION_ICONS,
  NOTIFICATION_LIMIT,
  notificationIconOf,
  notificationRowLabel,
  notificationsErrorBody,
  notificationsHero,
  notificationsSummary,
  notificationTypeName,
  unreadCount,
  type NotificationRowData,
  type NotificationsT,
} from './notificationsView';

// Story 36.12: the pure rules of the Notifications screen, with the real English and French catalogues (the way `historyView.test.ts` builds its `t`). Dates are built from local
// date parts, so no test depends on the time zone of the machine.

function makeT(lng: 'en' | 'fr'): NotificationsT {
  const i18n = createInstance();
  void i18n.init({ lng, fallbackLng: 'en', resources: { en: { translation: en }, fr: { translation: fr } }, interpolation: { escapeValue: false }, initAsync: false });
  return (key, options) => i18n.t(key, options) as string;
}

const LANGS = ['en', 'fr'] as const;
const iso = (y: number, m: number, d: number, h = 12, min = 0) => new Date(y, m - 1, d, h, min).toISOString();
const NOW = new Date(2026, 9, 20, 10, 0); // 20 October 2026

function row(id: string, createdAt: string, overrides: Partial<NotificationRowData> = {}): NotificationRowData {
  return { id, type: 'N-04', title: 'Payment received', body: 'We received 25,000 FCFA.', createdAt, readAt: null, ...overrides };
}

describe('the type to icon map', () => {
  it('has exactly the eight codes with the glyph and the status role of the spec', () => {
    expect(NOTIFICATION_ICONS).toEqual({
      'N-01': { icon: 'clock', role: 'warning' },
      'N-02': { icon: 'warning', role: 'warning' },
      'N-03': { icon: 'warning-circle', role: 'danger' },
      'N-04': { icon: 'wallet', role: 'success' },
      'N-05': { icon: 'wallet', role: 'danger' },
      'N-06': { icon: 'barbell', role: 'neutral' },
      'N-07': { icon: 'calendar-blank', role: 'neutral' },
      'N-08': { icon: 'bell-ringing', role: 'neutral' },
    });
  });

  it.each(['N-01', 'N-02', 'N-03', 'N-04', 'N-05', 'N-06', 'N-07', 'N-08'])('%s resolves to its own entry', (code) => {
    expect(notificationIconOf(code)).toBe(NOTIFICATION_ICONS[code]);
  });

  it('a code the app does not know, an empty one and an inherited property name fall back to the neutral bell', () => {
    for (const code of ['N-99', '', 'n-01', 'constructor', 'toString', '__proto__']) expect(notificationIconOf(code)).toBe(FALLBACK_NOTIFICATION_ICON);
    expect(FALLBACK_NOTIFICATION_ICON).toEqual({ icon: 'bell', role: 'neutral' });
  });

  it('red is only for a lapsed membership and a failed payment, and no role is the accent', () => {
    const danger = Object.entries(NOTIFICATION_ICONS).filter(([, spec]) => spec.role === 'danger').map(([code]) => code);
    expect(danger).toEqual(['N-03', 'N-05']);
    expect(STATE_ROLE.expired).toBe('danger');
    expect(STATE_ROLE.payment_refused).toBe('danger');
    for (const spec of [...Object.values(NOTIFICATION_ICONS), FALLBACK_NOTIFICATION_ICON]) expect(['success', 'warning', 'danger', 'neutral']).toContain(spec.role);
    // The quiet-gym, class and streak reminders never pressure: neutral, not warning and not the old `primary` tint.
    for (const code of ['N-06', 'N-07', 'N-08']) expect(NOTIFICATION_ICONS[code].role).toBe('neutral');
  });
});

describe.each(LANGS)('the type names and the label (%s)', (lng) => {
  const t = makeT(lng);

  it('every code has its own name and an unknown one reads "Notification"', () => {
    for (const code of Object.keys(NOTIFICATION_ICONS)) {
      const name = notificationTypeName(code, t);
      expect(name).not.toMatch(/^notifications\./);
      expect(name.length).toBeGreaterThan(3);
    }
    expect(notificationTypeName('N-99', t)).toBe('Notification');
    expect(notificationTypeName('constructor', t)).toBe('Notification');
  });

  it('an unread row says so first, a read row does not, and the whole text is in the label', () => {
    const unread = notificationRowLabel(true, 'N-05', 'Payment failed', 'Try again from Plan.', 'Today at 2:30 PM', t);
    const read = notificationRowLabel(false, 'N-05', 'Payment failed', 'Try again from Plan.', 'Today at 2:30 PM', t);
    expect(unread).toBe(lng === 'en' ? 'Unread, Payment failed, Payment failed, Try again from Plan., Today at 2:30 PM' : 'Non lue, Paiement échoué, Payment failed, Try again from Plan., Today at 2:30 PM');
    expect(read.startsWith(lng === 'en' ? 'Payment failed, ' : 'Paiement échoué, ')).toBe(true);
    expect(read).not.toMatch(/Unread|Non lue/);
    for (const part of ['Payment failed', 'Try again from Plan.', 'Today at 2:30 PM']) expect(unread).toContain(part);
  });

  it('a row with no readable date has no trailing separator', () => {
    expect(notificationRowLabel(false, 'N-04', 'Title', 'Body', '', t)).toMatch(/Body$/);
  });
});

describe('the summary line', () => {
  it('says how many are unread, with the plural form of each language', () => {
    const rows = (unread: number, read: number) => [
      ...Array.from({ length: unread }, () => ({ readAt: null })),
      ...Array.from({ length: read }, () => ({ readAt: '2026-10-01T00:00:00Z' })),
    ];
    expect(notificationsSummary(rows(3, 9), makeT('en'))).toBe('3 unread');
    expect(notificationsSummary(rows(1, 9), makeT('en'))).toBe('1 unread');
    expect(notificationsSummary(rows(3, 9), makeT('fr'))).toBe('3 non lues');
    expect(notificationsSummary(rows(1, 0), makeT('fr'))).toBe('1 non lue');
  });

  it('is "You\'re all caught up" when every row is read, and nothing for an empty list', () => {
    expect(notificationsSummary([{ readAt: '2026-10-01T00:00:00Z' }], makeT('en'))).toBe("You're all caught up");
    expect(notificationsSummary([{ readAt: '2026-10-01T00:00:00Z' }], makeT('fr'))).toBe('Vous êtes à jour');
    expect(notificationsSummary([], makeT('en'))).toBeNull();
  });

  it('counts unread rows only', () => {
    expect(unreadCount([])).toBe(0);
    expect(unreadCount([{ readAt: null }, { readAt: 'x' }, { readAt: null }])).toBe(2);
  });
});

describe('the cap and the error sentence', () => {
  it('the cap is the service default of 50 and the note shows at exactly the cap and not below', () => {
    expect(NOTIFICATION_LIMIT).toBe(50);
    expect(capNoteShown(49)).toBe(false);
    expect(capNoteShown(50)).toBe(true);
    expect(capNoteShown(0)).toBe(false);
  });

  it('the note names the number', () => {
    expect(makeT('en')('notifications.capNote', { limit: NOTIFICATION_LIMIT })).toBe('Showing your latest 50 notifications.');
    expect(makeT('fr')('notifications.capNote', { limit: NOTIFICATION_LIMIT })).toContain('50');
  });

  it('the error face says the offline sentence only when offline', () => {
    const t = makeT('en');
    expect(notificationsErrorBody(true, t)).toBe('Check your connection and try again.');
    expect(notificationsErrorBody(false, t)).toBe("You're offline. Reconnect and try again.");
  });
});

describe('dayKey and buildNotificationSections', () => {
  it('names the calendar day on this phone, and nothing for an unreadable date', () => {
    expect(dayKey(iso(2026, 10, 31, 23, 59))).toBe('2026-10-31');
    expect(dayKey(iso(2026, 11, 1, 0, 5))).toBe('2026-11-1');
    expect(dayKey('not a date')).toBeNull();
  });

  it('groups newest-first rows by day under Today, Yesterday and the short date, and keeps the order', () => {
    const t = makeT('en');
    const rows = [
      row('a', iso(2026, 10, 20, 9, 5)),
      row('b', iso(2026, 10, 20, 8, 0)),
      row('c', iso(2026, 10, 19, 18, 30)),
      row('d', iso(2026, 10, 12, 14, 30)),
      row('e', iso(2025, 12, 31, 14, 30)),
    ];
    const sections = buildNotificationSections(rows, 'en', t, NOW);
    expect(sections.map((s) => s.title)).toEqual(['Today', 'Yesterday', '12 Oct', '31 Dec 2025']);
    expect(sections.map((s) => s.data.map((i) => i.id))).toEqual([['a', 'b'], ['c'], ['d'], ['e']]);
    expect(sections[0].data[0].time).toBe('9:05 AM');
  });

  it('writes the French words and the 24-hour time', () => {
    const sections = buildNotificationSections([row('a', iso(2026, 10, 20, 14, 5)), row('b', iso(2026, 10, 19, 9, 0))], 'fr', makeT('fr'), NOW);
    expect(sections.map((s) => s.title)).toEqual(["Aujourd'hui", 'Hier']);
    expect(sections[0].data[0].time).toBe('14:05');
  });

  it('a row whose date cannot be read joins the group before it, or starts an unknown group', () => {
    const t = makeT('en');
    const joined = buildNotificationSections([row('a', iso(2026, 10, 20)), row('b', 'nope')], 'en', t, NOW);
    expect(joined).toHaveLength(1);
    expect(joined[0].data.map((i) => i.id)).toEqual(['a', 'b']);
    expect(joined[0].data[1].time).toBe('');
    const first = buildNotificationSections([row('b', 'nope'), row('a', iso(2026, 10, 20))], 'en', t, NOW);
    expect(first.map((s) => [s.key, s.title])).toEqual([['unknown', ''], ['2026-10-20', 'Today']]);
  });

  it('builds the row view model from the type map, the read state and the spoken label, and never changes the input', () => {
    const t = makeT('en');
    const rows = [row('a', iso(2026, 10, 20, 14, 30), { type: 'N-05', title: 'Payment failed', body: 'Try again.' }), row('b', iso(2026, 10, 20, 8, 0), { type: 'N-99', readAt: '2026-10-20T09:00:00Z' })];
    const frozen = JSON.stringify(rows);
    const [first, second] = buildNotificationSections(rows, 'en', t, NOW)[0].data;
    expect(JSON.stringify(rows)).toBe(frozen);
    expect(first).toEqual({
      id: 'a',
      title: 'Payment failed',
      body: 'Try again.',
      time: '2:30 PM',
      unread: true,
      icon: 'wallet',
      role: 'danger',
      label: 'Unread, Payment failed, Payment failed, Try again., Today at 2:30 PM',
    });
    expect(second.unread).toBe(false);
    expect(second.icon).toBe('bell');
    expect(second.role).toBe('neutral');
    expect(second.label.startsWith('Notification, ')).toBe(true);
  });

  it('shows the server text as stored', () => {
    const t = makeT('fr');
    const [item] = buildNotificationSections([row('a', iso(2026, 10, 20), { title: '  Votre abonnement expire  ', body: 'Line one\nline two' })], 'fr', t, NOW)[0].data;
    expect(item.title).toBe('  Votre abonnement expire  ');
    expect(item.body).toBe('Line one\nline two');
  });
});

describe('the hero card (Ladder cards, 2026-12-06)', () => {
  const unread = { readAt: null };
  const read = { readAt: '2026-10-01T00:00:00Z' };

  it('is the unread count with the existing summary sentence', () => {
    expect(notificationsHero([unread, unread, read], makeT('en'))).toEqual({ count: 2, line: '2 unread' });
    expect(notificationsHero([unread, read], makeT('fr'))).toEqual({ count: 1, line: '1 non lue' });
  });

  it('reads 0 and "all caught up" when everything is read, and for an empty list (where the summary alone is null)', () => {
    expect(notificationsHero([read, read], makeT('en'))).toEqual({ count: 0, line: "You're all caught up" });
    expect(notificationsHero([], makeT('en'))).toEqual({ count: 0, line: "You're all caught up" });
    expect(notificationsHero([], makeT('fr'))).toEqual({ count: 0, line: 'Vous êtes à jour' });
  });
});
