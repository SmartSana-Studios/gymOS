import type { IconName } from '@/constants/icons';
import { formatRelativeDay, formatTime } from '@/lib/localeFormat';
import type { StatusRole } from '@/lib/themeResolve';

/**
 * The pure view logic of Notifications (Story 36.12, MA-25): the type to icon and status map, the summary sentence, the day groups, the row view models and the spoken row
 * label, so a test can pin them and the redesign cannot change one by accident. Nothing here reads React, a theme, the network or a service. Every value comes from the rows the
 * screen already loaded: no query, no count call.
 */

export type NotificationsT = (key: string, options?: Record<string, unknown>) => string;

/** A notification as the screen holds it (the shape of `NotificationHistoryItem`; `type` is a string so a code the app does not know yet still has a row). */
export interface NotificationRowData {
  id: string;
  type: string;
  title: string;
  body: string;
  createdAt: string;
  readAt: string | null;
}

/** How many rows the service returns at most (its default `limit`; a source test pins the two numbers together). Exactly this many loaded rows means older ones may exist. */
export const NOTIFICATION_LIMIT = 50;

export interface NotificationIconSpec {
  icon: IconName;
  /** The status role whose tint is the circle and whose text colour is the glyph. Never the gym accent. */
  role: StatusRole;
}

/** What each notification code draws (DESIGN `notification-icon`): the expiry reminders warning, a lapsed membership and a failed payment danger, a confirmed payment success, and
 * the quiet-gym, class and streak reminders neutral, so a reminder never pressures. */
export const NOTIFICATION_ICONS: Readonly<Record<string, NotificationIconSpec>> = Object.freeze({
  'N-01': { icon: 'clock', role: 'warning' },
  'N-02': { icon: 'warning', role: 'warning' },
  'N-03': { icon: 'warning-circle', role: 'danger' },
  'N-04': { icon: 'wallet', role: 'success' },
  'N-05': { icon: 'wallet', role: 'danger' },
  'N-06': { icon: 'barbell', role: 'neutral' },
  'N-07': { icon: 'calendar-blank', role: 'neutral' },
  'N-08': { icon: 'bell-ringing', role: 'neutral' },
});

/** The neutral bell a code outside the map falls back to (a crashed render on a future code is a worse failure than one generic icon). */
export const FALLBACK_NOTIFICATION_ICON: NotificationIconSpec = Object.freeze({ icon: 'bell', role: 'neutral' });

export function notificationIconOf(type: string): NotificationIconSpec {
  return Object.prototype.hasOwnProperty.call(NOTIFICATION_ICONS, type) ? NOTIFICATION_ICONS[type] : FALLBACK_NOTIFICATION_ICON;
}

const TYPE_NAME_KEYS: Readonly<Record<string, string>> = Object.freeze({
  'N-01': 'notifications.type.n01',
  'N-02': 'notifications.type.n02',
  'N-03': 'notifications.type.n03',
  'N-04': 'notifications.type.n04',
  'N-05': 'notifications.type.n05',
  'N-06': 'notifications.type.n06',
  'N-07': 'notifications.type.n07',
  'N-08': 'notifications.type.n08',
});

/** The short name of a notification type, read before its title ("Payment confirmed"); a code the app does not know reads "Notification". */
export function notificationTypeName(type: string, t: NotificationsT): string {
  return t(Object.prototype.hasOwnProperty.call(TYPE_NAME_KEYS, type) ? TYPE_NAME_KEYS[type] : 'notifications.type.unknown');
}

export function isUnread(row: Pick<NotificationRowData, 'readAt'>): boolean {
  return row.readAt === null;
}

/** How many of the loaded rows are unread. */
export function unreadCount(rows: readonly Pick<NotificationRowData, 'readAt'>[]): number {
  let count = 0;
  for (const row of rows) if (row.readAt === null) count += 1;
  return count;
}

/** "3 unread" (plural message) or "You're all caught up"; null for an empty list (the empty state speaks, never "0 unread"). */
export function notificationsSummary(rows: readonly Pick<NotificationRowData, 'readAt'>[], t: NotificationsT): string | null {
  if (rows.length === 0) return null;
  const count = unreadCount(rows);
  return count === 0 ? t('notifications.summary.allRead') : t('notifications.summary.unread', { count });
}

/** The hero card's two values (Ladder look, 2026-12-06): the unread count as the numeral and the existing summary sentence under it. An empty list reads 0 and "You're all caught up"
 * (the empty state below it speaks too), where `notificationsSummary` gives null. */
export function notificationsHero(rows: readonly Pick<NotificationRowData, 'readAt'>[], t: NotificationsT): { count: number; line: string } {
  return { count: unreadCount(rows), line: notificationsSummary(rows, t) ?? t('notifications.summary.allRead') };
}

/** The one-line "only the latest 50 are listed" note shows when exactly the cap is loaded. */
export function capNoteShown(loadedRows: number): boolean {
  return loadedRows >= NOTIFICATION_LIMIT;
}

/** The error face's sentence: the offline one when the phone is known to be offline, else the generic one. */
export function notificationsErrorBody(isConnected: boolean, t: NotificationsT): string {
  return isConnected ? t('notifications.errorLoadBody') : t('notifications.errorLoadOffline');
}

/** The calendar day of an instant on this phone, "2026-9-20"; an unreadable date gives null. */
export function dayKey(value: string): string | null {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
}

/** One row as the list draws it: primitives only, so a memoised row skips a render when only another row changed. */
export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  /** The time of day ("2:30 PM" / "14:30"); the day is the header above. */
  time: string;
  unread: boolean;
  icon: IconName;
  role: StatusRole;
  /** One spoken label for the whole row: unread state, type, title, body and the day and time. */
  label: string;
}

export interface NotificationSection {
  /** The calendar day key, or `unknown` for rows whose date cannot be read and that start a list. */
  key: string;
  /** "Today", "Yesterday" or the short date through the locale formatter; empty for the `unknown` group. */
  title: string;
  data: NotificationItem[];
}

/** The spoken label of a row: one catalogue message per state (never a concatenation of parts), a trailing separator trimmed when the date is unreadable. */
export function notificationRowLabel(unread: boolean, type: string, title: string, body: string, when: string, t: NotificationsT): string {
  const key = unread ? 'notifications.row.labelUnread' : 'notifications.row.labelRead';
  return t(key, { type: notificationTypeName(type, t), title, body, when }).replace(/[,\s]+$/, '');
}

/**
 * Groups the rows, in the order they come (newest first from the service), into local calendar days with a relative-day title (Today, Yesterday, then the short date), and builds
 * each row's view model. A row whose date cannot be read joins the group before it; one that starts the list gets its own `unknown` group. The input is never changed.
 */
export function buildNotificationSections(rows: readonly NotificationRowData[], language: string, t: NotificationsT, now: Date = new Date()): NotificationSection[] {
  const sections: NotificationSection[] = [];
  for (const row of rows) {
    const key = dayKey(row.createdAt);
    const title = key === null ? '' : formatRelativeDay(row.createdAt, language, t, now);
    const time = key === null ? '' : formatTime(row.createdAt, language);
    const when = title && time ? t('notifications.row.when', { day: title, time }) : title || time;
    const unread = isUnread(row);
    const { icon, role } = notificationIconOf(row.type);
    const item: NotificationItem = {
      id: row.id,
      title: row.title,
      body: row.body,
      time,
      unread,
      icon,
      role,
      label: notificationRowLabel(unread, row.type, row.title, row.body, when, t),
    };
    const last = sections[sections.length - 1];
    if (key === null) {
      if (last) last.data.push(item);
      else sections.push({ key: 'unknown', title: '', data: [item] });
    } else if (last && last.key === key) {
      last.data.push(item);
    } else {
      sections.push({ key, title, data: [item] });
    }
  }
  return sections;
}
