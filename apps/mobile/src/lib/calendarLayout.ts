import { FONT_SCALE_STACK } from '@/lib/a11y';
import type { WeekView } from '@/lib/calendarView';

/** Story 35.3 (UX-DR65, UX-DR155; MA-18): the calendar's layout rules, pure. No I/O, no date work: every date, label and state arrives already built in the
 * `weeks` of `lib/calendarView.ts`. The screen files only draw what these functions say. */

/** The screen margin on each side of the grid, in points (`calendar-grid-inset`). */
export const CALENDAR_INSET = 16;
/** The gap the cell arithmetic leaves between two neighbouring cells, and between two rows. */
export const CELL_GAP = 3;
/** The largest and the smallest visual size of a day cell. */
export const CELL_MAX = 40;
export const CELL_MIN = 24;
const DAYS = 7;
/** Below this cell size no corner mark and no hours text is drawn (the closed Epic 32 deferral: the corner glyphs in the narrowest cell). */
export const CORNER_MARKS_MIN_CELL = 32;
/** The swipe distance that moves a month, in points. */
export const SWIPE_DISTANCE = 50;

/** The visual size of a day cell: the smaller of 40 and what seven cells with six 3 pt gaps leave inside a 16 pt inset on each side, never below 24
 * (40 at 360 wide, 38 at 320, 34 at 290, 24 at 150). Story 35.6: `inset` is the margin on each side, default 16; the Streak tab passes its 20 pt screen margin (33 at 290). The hit area is separate: every cell gets a 44 pt (48 on Android) hit through `hitSlopFor`. */
export function calendarCellSize(windowWidth: number, inset: number = CALENDAR_INSET): number {
  const fit = Math.floor((windowWidth - 2 * inset - (DAYS - 1) * CELL_GAP) / DAYS);
  return Math.max(CELL_MIN, Math.min(CELL_MAX, fit));
}

/** Above 130% font scale the grid is replaced by the list of the month's visit days. 1.3 itself keeps the grid. The threshold is the epic's, the same constant
 * Stacking uses (`FONT_SCALE_STACK`); `fontScaleBand().list` (1.95, UX-DR155) is not used here, and the decisions entry of Story 35.3 names the one constant
 * to change. */
export function calendarShowsList(fontScale: number): boolean {
  return fontScale > FONT_SCALE_STACK;
}

export interface VisitDayRow {
  /** `YYYY-MM-DD`. */
  date: string;
  /** The cell's own spoken sentence: the full date and its state ("Tuesday 12 November: visited"). */
  label: string;
  /** 7, 30 or 100 on the day of that visit, else null. */
  milestone: number | null;
}

/** One row per lit day that is not in the future, in the order the grid draws them, from the same `weeks` the grid draws, so the list is as long as the
 * number of lit cells. */
export function visitDayList(weeks: readonly WeekView[]): VisitDayRow[] {
  const rows: VisitDayRow[] = [];
  for (const week of weeks) {
    for (const cell of week.cells) {
      if (cell.kind === 'day' && cell.lit && !cell.faded) rows.push({ date: cell.date, label: cell.accessibilityLabel, milestone: cell.milestone });
    }
  }
  return rows;
}

/** The month shift a horizontal swipe asks for: a swipe toward the start of the screen (dx of -50 or less) is the next month, toward the end (50 or more) the
 * previous one, anything shorter nothing. */
export function swipeToShift(dx: number): -1 | 0 | 1 {
  if (dx <= -SWIPE_DISTANCE) return 1;
  if (dx >= SWIPE_DISTANCE) return -1;
  return 0;
}

/** Whether the corner marks and the hours text are drawn: not in a cell narrower than 32 pt (the fill, the outline and the dash still tell the state, and the
 * cell label and the detail row carry the words). */
export function cornerMarksVisible(cellSize: number): boolean {
  return cellSize >= CORNER_MARKS_MIN_CELL;
}

export type CornerMark = 'check' | 'clock' | 'star' | 'shield' | 'hours';

/** A mark's box in the cell: `start` is the distance from the start edge, `top` from the top edge, in points. */
export interface CornerMarkBox {
  start: number;
  top: number;
  width: number;
  height: number;
}

/** The glyph sizes: the check and the clock and the Shield 12 pt, the milestone star 14 pt. */
export const MARK_SIZE = { check: 12, clock: 12, star: 14, shield: 12 } as const;
const MARK_INSET = 1;
/** The hours text is `caption`: a 16 pt line. */
export const HOURS_LINE = 16;

/** Where each mark sits: the check at the end-top corner, the clock and the star at the start-top, the Shield at the end-bottom, the hours along the bottom from the
 * start to the Shield's edge. The clock and the star never share a cell (the clock is the at-risk cell, which is not lit, the star a lit milestone day), and
 * no other two marks overlap at 32 pt and above (a test pins it). The hours are the only text mark. */
export function cornerMarkBoxes(cellSize: number): Readonly<Record<CornerMark, CornerMarkBox>> {
  const end = (width: number) => cellSize - MARK_INSET - width;
  const bottom = (height: number) => cellSize - MARK_INSET - height;
  return {
    check: { start: end(MARK_SIZE.check), top: MARK_INSET, width: MARK_SIZE.check, height: MARK_SIZE.check },
    clock: { start: MARK_INSET, top: MARK_INSET, width: MARK_SIZE.clock, height: MARK_SIZE.clock },
    star: { start: MARK_INSET, top: MARK_INSET, width: MARK_SIZE.star, height: MARK_SIZE.star },
    shield: { start: end(MARK_SIZE.shield), top: bottom(MARK_SIZE.shield), width: MARK_SIZE.shield, height: MARK_SIZE.shield },
    hours: { start: MARK_INSET, top: bottom(HOURS_LINE), width: end(MARK_SIZE.shield) - MARK_INSET, height: HOURS_LINE },
  };
}
