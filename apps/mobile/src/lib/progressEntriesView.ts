import { groupByMonth } from '@/lib/historyView';
import { formatShortDate } from '@/lib/localeFormat';
import type { ProgressEntryRow } from '@/services/progress';

/**
 * The pure view logic of the Progress entries list and the photo viewer (Story 36.6): the rules the two screens used to hold inline, so a test can pin them and the
 * redesign cannot change one by accident. Nothing here reads React, a theme, a service or the network.
 */

/** The names of the fields an entry recorded, never their values (Story 10.3; moved as the same text from `app/progress/entries.tsx`). */
export function summarizeEntry(entry: ProgressEntryRow, t: (key: string) => string): string {
  const parts: string[] = [];
  if (entry.weightKg != null) parts.push(t('progress.entries.fieldWeight'));
  if (entry.waistCm != null) parts.push(t('progress.entries.fieldWaist'));
  if (entry.chestCm != null) parts.push(t('progress.entries.fieldChest'));
  if (entry.hipsCm != null) parts.push(t('progress.entries.fieldHips'));
  if (entry.armsCm != null) parts.push(t('progress.entries.fieldArms'));
  if (entry.thighsCm != null) parts.push(t('progress.entries.fieldThighs'));
  if (entry.note != null) parts.push(t('progress.entries.fieldNote'));
  return parts.length > 0 ? parts.join(', ') : t('progress.entries.fieldNone');
}

/** The service returns entries ascending by `loggedAt` (for the chart); the list shows the newest first. A reversed copy: the input is never changed. */
export function entriesNewestFirst(entries: ProgressEntryRow[]): ProgressEntryRow[] {
  return [...entries].reverse();
}

export type DeleteState = 'enabled' | 'disabled' | 'deleting';

/** What a row's Delete action looks like and does: the row whose delete is running is `deleting` (a spinner); every row is `disabled` while the phone is offline or while
 * another delete runs (the tap was always ignored then, now the row also looks it); otherwise `enabled`. */
export function deleteStateOf({ isConnected, deletingId, rowId }: { isConnected: boolean; deletingId: string | null; rowId: string }): DeleteState {
  if (deletingId === rowId) return 'deleting';
  if (!isConnected || deletingId !== null) return 'disabled';
  return 'enabled';
}

/** The photo box is the full content width and at most this share of the window height (EXPERIENCE MA-29), the photo contained inside it. */
export const PHOTO_BOX_MAX_RATIO = 0.6;

export function photoBoxHeight(windowHeight: number): number {
  if (!Number.isFinite(windowHeight) || windowHeight <= 0) return 0;
  return Math.round(windowHeight * PHOTO_BOX_MAX_RATIO);
}

export type PhotoViewerState = 'loading' | 'ready' | 'failed';

/** The three faces of the photo box, the same three conditions the screen always had: loading, the photo, or the failure line. */
export function photoViewerState(loading: boolean, signedUrl: string | null): PhotoViewerState {
  if (loading) return 'loading';
  return signedUrl ? 'ready' : 'failed';
}

/** The optional `loggedAt` route param (the entry's date, passed by the Progress grid): the string back when it parses to a date, else null (a restored route has none). */
export function validLoggedAt(value: string | undefined): string | null {
  if (!value) return null;
  return Number.isNaN(new Date(value).getTime()) ? null : value;
}

/** What the entries hero card shows (Ladder look, 2026-12-06): how many entries, the existing summary sentence, and the span of dates. */
export interface EntriesHeroView {
  count: number;
  /** "3 entries, newest first" (the existing `progress.entries.summary`). */
  line: string;
  /** "10 Nov – 3 Dec", or the one date when every entry is on the same day; null with no entry. */
  range: string | null;
  /** The whole card as one sentence for a screen reader. */
  spoken: string;
}

/** The hero of the entries list. The span is the earliest and the latest readable date, whatever the order of the entries; an unreadable date is ignored, and with none readable there is no span. */
export function entriesHero(entries: readonly Pick<ProgressEntryRow, 'loggedAt'>[], language: string, t: (key: string, options?: Record<string, unknown>) => string): EntriesHeroView {
  const count = entries.length;
  const line = t('progress.entries.summary', { count });
  const times = entries.map((entry) => new Date(entry.loggedAt).getTime()).filter((time) => Number.isFinite(time));
  if (times.length === 0) return { count, line, range: null, spoken: line };
  const first = formatShortDate(new Date(Math.min(...times)), language);
  const last = formatShortDate(new Date(Math.max(...times)), language);
  const range = first === '' || last === '' ? null : first === last ? first : `${first} – ${last}`;
  return { count, line, range, spoken: range ? `${line}. ${range}` : line };
}

/** One month of rows, drawn as one card. `key` is the month key ("2026-11"), so a month's card keeps its identity when its first row is deleted. */
export interface EntriesMonth<T> {
  key: string;
  /** "November 2026" / "novembre 2026"; empty for rows whose date cannot be read at the start of the list. */
  title: string;
  /** One list item: the whole month's rows together. */
  data: readonly [readonly T[]];
}

/** The month sections of the entries list: `entries` (newest first) give each row its date, matched by id; `rows` are the row view models in the same order. A row with no matching
 * entry, or an unreadable date, joins the month before it (or, first in the list, gets an untitled section), as History does. An empty list gives no section. */
export function entriesByMonth<T extends { id: string }>(
  entries: readonly Pick<ProgressEntryRow, 'id' | 'loggedAt'>[],
  rows: readonly T[],
  language: string,
): EntriesMonth<T>[] {
  const dateOf = new Map(entries.map((entry) => [entry.id, entry.loggedAt]));
  return groupByMonth(rows, (row) => dateOf.get(row.id) ?? '', language).map((section) => ({ key: section.key, title: section.title, data: [section.data] as const }));
}
