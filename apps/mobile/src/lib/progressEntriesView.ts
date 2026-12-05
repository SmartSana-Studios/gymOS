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
