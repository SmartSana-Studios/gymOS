/**
 * Story 32.10 (UX-DR140, UX-DR143, UX-DR144): which of the four faces a screen
 * shows, as one pure function every screen story calls instead of nesting its
 * own ternaries. No React, no global offline signal: a screen passes the
 * connectivity flag it already reads (a global one is a follow-up item).
 *
 * - First load, nothing to show yet: `skeleton`.
 * - Later loads keep what is on screen: `content` (a refresh is silent).
 * - An error with nothing to show: `error` (the error face, warning tone).
 * - An error after the screen has loaded once, or with data in hand: `content`,
 *   unless the read is trust-critical (subscription status on Home), which
 *   keeps showing the error.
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
}

export interface ScreenStateResult {
  readonly state: ScreenState;
  /** Show the persistent warning banner under the title row. */
  readonly banner: boolean;
}

export function screenStateOf({ loading, hasLoadedOnce, hasData, error, trustCritical = false, offline = false }: ScreenStateInput): ScreenStateResult {
  return { state: stateOf(loading, hasLoadedOnce, hasData, error, trustCritical), banner: offline };
}

function stateOf(loading: boolean, hasLoadedOnce: boolean, hasData: boolean, error: boolean, trustCritical: boolean): ScreenState {
  const somethingToShow = hasLoadedOnce || hasData;
  if (loading && !somethingToShow) return 'skeleton';
  if (error) return somethingToShow && !trustCritical ? 'content' : 'error';
  if (loading) return 'content';
  return hasData ? 'content' : 'empty';
}
