import { FONT_SCALE_STACK } from '@/lib/a11y';

/**
 * Epic 35 code review fixes (DoD-S5, UX-DR155): the three layout rules that decide, from the font scale alone, where the secondary pieces of a row go once the
 * text is large enough to squeeze the primary one. Like `goalPillRows` (35.8) and `shelfColumns` (35.9) they are plain: the font scale comes in as an argument (the
 * component reads it from `useWindowDimensions`), and the threshold is the shared `FONT_SCALE_STACK` (1.3, which is not itself above it). Presentation only: none of
 * them changes a number, a label or a hit area.
 */

/** Classes rows (Available and My bookings): above 130% the trailing Book, Cancel or status control drops onto its own line under the time and the class name, at
 * the start edge, so the name keeps the full row width instead of what is left beside an uncapped time and a button (about nothing at 200%). */
export function classRowStacks(fontScale: number): boolean {
  return fontScale > FONT_SCALE_STACK;
}

/** Leaderboard rows: above 130% the visits text moves under the member's label (the rank and the chip stay in place), so the label keeps the width that the visits
 * text would take beside it. */
export function leaderboardVisitsBelow(fontScale: number): boolean {
  return fontScale > FONT_SCALE_STACK;
}

/** The weekly ring's centre when it has no numeral to show: the "of 3" line is dropped above 130% because it would not fit the 96 pt inner ring beside the
 * primary line; the goal row and the ring's own spoken label already carry it. */
export function goalRingShowsSecondary(fontScale: number): boolean {
  return fontScale <= FONT_SCALE_STACK;
}

/** Progress (Story 36.5): above 130% the "Log" button drops under the current weight (at the start edge) instead of sitting beside it, so the numeral keeps the full row
 * width and stays on one line. */
export function progressHeaderStacks(fontScale: number): boolean {
  return fontScale > FONT_SCALE_STACK;
}

/** Progress entries (Story 36.6): above 130% the Delete action drops under the entry's date and field names, at the start edge, so the field names keep the full row
 * width instead of what is left beside a 44 pt action. */
export function entryRowStacks(fontScale: number): boolean {
  return fontScale > FONT_SCALE_STACK;
}

/** Workout plan (Story 36.7): above 130% the "Mark complete" button drops under the ordinal and the text column, at the start edge, so the exercise name keeps the full row
 * width instead of what is left beside a button whose label wraps. */
export function workoutRowStacks(fontScale: number): boolean {
  return fontScale > FONT_SCALE_STACK;
}

/** History (Story 36.9): above 130% the payment row's status chip drops under the amount and the date, plan and method line, at the start edge, so that line keeps the full row
 * width instead of what is left beside a chip. */
export function historyRowStacks(fontScale: number): boolean {
  return fontScale > FONT_SCALE_STACK;
}

/** Notifications (Story 36.12): above 130% the time drops under the text column, at the start edge, and the body is no longer clamped to two lines, so the title and the body keep
 * the full row width beside the unread dot and the type icon instead of what is left next to a time. */
export function notificationRowStacks(fontScale: number): boolean {
  return fontScale > FONT_SCALE_STACK;
}

/** The phone field (Story 37.1): above 130% the country-code button drops onto its own line above the number field instead of sharing the row, so the number keeps the whole
 * width (at 200% the dial code alone would take about a third of a 360 pt row). */
export function phoneRowStacks(fontScale: number): boolean {
  return fontScale > FONT_SCALE_STACK;
}

/** The country picker's rows (Story 37.2): above 130% the dial code drops under the country name (at the start edge) instead of sharing the line, so a long name such as
 * "Republic of the Congo" keeps the width at 200% beside the flag and the check. */
export function countryRowStacks(fontScale: number): boolean {
  return fontScale > FONT_SCALE_STACK;
}
