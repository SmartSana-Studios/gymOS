/**
 * Story 35.2 (FR-253, UX-DR55, MA-16): every date step of the Classes screen, as pure functions. The day strip, the day headers and the jump from a cell to a
 * section all work on `YYYY-MM-DD` day keys that name a calendar day on THIS phone (the day of `scheduledAt` in the phone's time zone), so a class at 23:30 local
 * time is on that evening's day whatever the server's zone. No I/O; the only clock read is the default of `todayKeyOf`, and every other function takes its day or instant from the caller, so the file is testable with fixed instants.
 *
 * The presentation files (the two lists and the strip) never build a date; they call these and `lib/localeFormat.ts` (`lib/weeklyRing.source.test.ts` pins that).
 * Day keys compare as strings (`2026-12-31` is before `2027-01-01`), so "before today" is a string comparison.
 *
 * Weeks run Monday to Sunday in every locale, as everywhere else in the app.
 */

/** One day's rows. `rows` keep the order the server sent them in. */
export interface DayGroup<T> {
  readonly dayKey: string;
  readonly rows: readonly T[];
}

export interface StripCell {
  readonly dayKey: string;
  /** The date numeral of the cell, 1 to 31. */
  readonly dayOfMonth: number;
  /** At least one class falls on this day. */
  readonly hasSessions: boolean;
  readonly isToday: boolean;
  readonly isSelected: boolean;
  /** Before today: drawn in `text-secondary`, still tappable. */
  readonly isPast: boolean;
}

const DAY_KEY = /^(\d{4})-(\d{2})-(\d{2})$/;
const NOON = 12;

function pad(value: number, width: number): string {
  return String(value).padStart(width, '0');
}

function keyOfDate(date: Date): string {
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1, 2)}-${pad(date.getDate(), 2)}`;
}

/** The calendar day a key names, at noon local time so no daylight-saving change can move it to another day; null for text that is not a day key. */
function dateOfKey(dayKey: string): Date | null {
  const match = DAY_KEY.exec(dayKey);
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), NOON);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** The phone-local `YYYY-MM-DD` of an instant (an ISO timestamp, epoch milliseconds or a `Date`). An instant that is not a date gives an empty key. */
export function dayKeyOf(instant: Date | number | string): string {
  const date = instant instanceof Date ? instant : new Date(instant);
  return Number.isNaN(date.getTime()) ? '' : keyOfDate(date);
}

/** Today's day key on this phone. `now` is the instant to read it for; it defaults to the clock, which is the one place this file reads it, so a screen asks for "today" without
 * building a date itself and a test passes a fixed instant. */
export function todayKeyOf(now: Date | number = Date.now()): string {
  return dayKeyOf(now);
}

/** The key `days` after `dayKey` (before it when negative), across month and year ends. An empty key for a key that is not a day. */
export function addDays(dayKey: string, days: number): string {
  const date = dateOfKey(dayKey);
  if (!date) return '';
  date.setDate(date.getDate() + days);
  return keyOfDate(date);
}

/**
 * Groups rows under the day of their `scheduledAt`. Each row lands in exactly one group; a group's rows keep the server's order, and the groups come in the
 * order their day first appears (the server sends the schedule oldest first, so that is chronological). A row whose `scheduledAt` is not a date has an empty
 * day key and is kept in a group of its own rather than dropped.
 */
export function groupByDay<T extends { readonly scheduledAt: string }>(rows: readonly T[]): DayGroup<T>[] {
  const byKey = new Map<string, T[]>();
  for (const row of rows) {
    const key = dayKeyOf(row.scheduledAt);
    const bucket = byKey.get(key);
    if (bucket) bucket.push(row);
    else byKey.set(key, [row]);
  }
  return [...byKey].map(([dayKey, groupRows]) => ({ dayKey, rows: groupRows }));
}

/** The seven day keys of the Monday-to-Sunday week that holds `dayKey`; an empty list for a key that is not a day. */
export function weekOf(dayKey: string): string[] {
  const date = dateOfKey(dayKey);
  if (!date) return [];
  const sinceMonday = (date.getDay() + 6) % 7;
  const monday = addDays(dayKey, -sinceMonday);
  return Array.from({ length: 7 }, (_, offset) => addDays(monday, offset));
}

/** The seven cells of a week: which have classes, which is today, which is selected, which are past. */
export function stripCells(week: readonly string[], groupKeys: readonly string[], todayKey: string, selectedKey: string): StripCell[] {
  const withSessions = new Set(groupKeys);
  return week.map((dayKey) => ({
    dayKey,
    dayOfMonth: Number(dayKey.slice(8, 10)),
    hasSessions: withSessions.has(dayKey),
    isToday: dayKey === todayKey,
    isSelected: dayKey === selectedKey,
    isPast: dayKey < todayKey,
  }));
}

/**
 * Where a tap on a cell goes, as an index into `groups`: that day's group; when the day has no classes, the next group after it that has some (the earliest day
 * after the cell's); null when there is none, and the tap does nothing.
 */
export function jumpTarget(cellKey: string, groups: readonly { readonly dayKey: string }[]): number | null {
  let next: number | null = null;
  for (let index = 0; index < groups.length; index += 1) {
    const key = groups[index].dayKey;
    if (key === cellKey) return index;
    if (key > cellKey && (next === null || key < groups[next].dayKey)) next = index;
  }
  return next;
}

/** Which section is at the top of the list, from the section indexes of the rows on screen: the smallest. Null when none is on screen. */
export function sectionAtTop(indexes: readonly number[]): number | null {
  let top: number | null = null;
  for (const index of indexes) {
    if (Number.isInteger(index) && index >= 0 && (top === null || index < top)) top = index;
  }
  return top;
}

export type RelativeDay = 'today' | 'tomorrow' | null;

/** Whether a day header names the day in words ("Today", "Tomorrow") before its date, or only gives the date. */
export function dayHeaderParts(dayKey: string, todayKey: string): { readonly relative: RelativeDay } {
  if (dayKey === '' || todayKey === '') return { relative: null };
  if (dayKey === todayKey) return { relative: 'today' };
  if (dayKey === addDays(todayKey, 1)) return { relative: 'tomorrow' };
  return { relative: null };
}
