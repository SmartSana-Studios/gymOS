/**
 * Story 32.10 (UX-DR140, UX-DR143, UX-DR144), extended in Story 34.6 (Epic 32
 * closure item 1): which of the four faces a screen shows, as one pure function
 * every screen story calls instead of nesting its own ternaries. No React, no
 * global offline signal: a screen passes the connectivity flag it already reads
 * (a global one is a follow-up item).
 *
 * - First load, nothing to show yet: `skeleton`.
 * - Later loads keep what is on screen: `content` (a refresh is silent). A
 *   reload of a list that is empty shows the empty state, never nothing.
 * - An error with nothing to show: `error` (the error face, warning tone).
 * - An error after the screen has loaded once, or with data in hand: the
 *   content (or the empty state when there is none) with `refreshFailed` set,
 *   so the screen can signal that the refresh did not work; unless the read is
 *   trust-critical (subscription status on Home), which keeps showing the error.
 * - A retry started from the error face keeps the face up (`retrying`), so its
 *   "Try again" spinner is seen instead of the skeleton replacing the face.
 * - No data and no error: `empty`.
 *
 * `offline` only raises the banner flag; it never replaces the content.
 */

export type ScreenState = 'skeleton' | 'content' | 'error' | 'empty';

export interface ScreenStateInput {
  /** A load is in flight. */
  readonly loading: boolean;
  /** A load has completed at some point since the screen opened. */
  readonly hasLoadedOnce: boolean;
  /** There is something to show (loaded, or kept from before). */
  readonly hasData: boolean;
  /** The latest load failed. */
  readonly error: boolean;
  /** A read the screen must not hide a failure of (subscription status on Home). */
  readonly trustCritical?: boolean;
  /** The connectivity flag the screen already reads. */
  readonly offline?: boolean;
  /** A retry started from the error face is still in flight. */
  readonly retrying?: boolean;
}

export interface ScreenStateResult {
  readonly state: ScreenState;
  /** Show the persistent warning banner under the title row. */
  readonly banner: boolean;
  /** The latest load failed but the screen kept what it showed (a failed refresh after a first load, not trust-critical): the screen may say so. */
  readonly refreshFailed: boolean;
}

export function screenStateOf({
  loading,
  hasLoadedOnce,
  hasData,
  error,
  trustCritical = false,
  offline = false,
  retrying = false,
}: ScreenStateInput): ScreenStateResult {
  const somethingToShow = hasLoadedOnce || hasData;
  const kept = error && somethingToShow && !trustCritical;
  return { state: stateOf(loading, somethingToShow, hasData, error, trustCritical, retrying), banner: offline, refreshFailed: kept };
}

function stateOf(loading: boolean, somethingToShow: boolean, hasData: boolean, error: boolean, trustCritical: boolean, retrying: boolean): ScreenState {
  if (retrying) return 'error';
  if (loading && !somethingToShow) return 'skeleton';
  if (error) return somethingToShow && !trustCritical ? shown(hasData) : 'error';
  if (loading) return shown(hasData);
  return hasData ? 'content' : 'empty';
}

/** What a screen that has loaded keeps showing through a refresh or a failed one: its content, or its empty state when it has no content. */
function shown(hasData: boolean): ScreenState {
  return hasData ? 'content' : 'empty';
}
