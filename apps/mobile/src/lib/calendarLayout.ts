import { FONT_SCALE_STACK } from '@/lib/a11y';
import { typographyTokens } from '@/constants/typography';
import type { DayCellView, WeekView } from '@/lib/calendarView';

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

/** The gap between two rows of the grid (redesign 2026-12-15): airy enough that two bands in neighbouring rows never touch. */
export const ROW_GAP = 6;

/** The width of one of the seven equal columns: the grid's width (the window less the inset on each side) over seven. The cell is centred in it, so (column - cell) / 2
 * is the gutter a joined band bridges. */
export function calendarColumnWidth(windowWidth: number, inset: number = CALENDAR_INSET): number {
  return (windowWidth - 2 * inset) / DAYS;
}

/** Where a visit day sits in a run of visit days side by side in one row: alone (a circle), the first of the run (rounded at the start), inside it (flat both sides) or
 * the last (rounded at the end). Null for every cell that is not a visit day. A run never crosses a row: the week row is the unit, so the rule needs no right-to-left case
 * (start and end are the row's own). */
export type RunPosition = 'single' | 'start' | 'middle' | 'end';

type CellLike = { kind: 'day'; lit: boolean; faded: boolean } | { kind: 'blank' };

const isVisit = (cell: CellLike | undefined): boolean => cell !== undefined && cell.kind === 'day' && cell.lit && !cell.faded;

export function runPositions(cells: readonly CellLike[]): (RunPosition | null)[] {
  return cells.map((cell, index) => {
    if (!isVisit(cell)) return null;
    const before = isVisit(cells[index - 1]);
    const after = isVisit(cells[index + 1]);
    if (before && after) return 'middle';
    if (before) return 'end';
    if (after) return 'start';
    return 'single';
  });
}

/** The band's box inside its column, in points, from the start edge of the column: a run position and the gutter give the inset on each side (the gutter where the cell's
 * own circle ends, nothing where the band joins its neighbour) and which of the four corners are rounded (half the cell size). */
export interface BandBox {
  startInset: number;
  endInset: number;
  roundStart: boolean;
  roundEnd: boolean;
}

export function bandBox(position: RunPosition, cellSize: number, columnWidth: number): BandBox {
  const gutter = Math.max(0, (columnWidth - cellSize) / 2);
  const roundStart = position === 'single' || position === 'start';
  const roundEnd = position === 'single' || position === 'end';
  return { startInset: roundStart ? gutter : 0, endInset: roundEnd ? gutter : 0, roundStart, roundEnd };
}

/** The mark under the numeral (a star, a shield or the at-risk hours): the glyph is 10 pt, the hours text is `caption`. The numeral line is `body-small-strong`'s and
 * both texts scale to 1.3, so the stack must fit the cell at the phone's font scale: a mark is drawn only from a 36 pt cell and only while numeral plus mark line, at
 * the scale (capped at 1.3), still fit it. Otherwise no mark: the shape still tells the state, and the cell label, the detail row and the at-risk line carry the words. */
export const MARK_GLYPH = 10;
export const HOURS_LINE = typographyTokens.caption.lineHeight;
export const NUMERAL_LINE = typographyTokens['body-small-strong'].lineHeight;
export const MARKS_MIN_CELL = 36;
const MAX_CELL_FONT_SCALE = 1.3;

export function marksVisible(cellSize: number, fontScale: number = 1): boolean {
  const scale = Math.min(Math.max(fontScale, 1), MAX_CELL_FONT_SCALE);
  return cellSize >= MARKS_MIN_CELL && (NUMERAL_LINE + HOURS_LINE) * scale <= cellSize;
}

export type MarkKind = 'hours' | 'star' | 'shield' | null;
/** Which single mark a cell draws: the at-risk hours first, then the milestone star, then the Shield. A milestone day that is also the Shield Sunday shows the star
 * (its label still says both). */
export function markKind(cell: Pick<DayCellView, 'hoursText' | 'milestone' | 'shield'>, visible: boolean): MarkKind {
  if (!visible) return null;
  if (cell.hoursText) return 'hours';
  if (cell.milestone !== null) return 'star';
  if (cell.shield) return 'shield';
  return null;
}

export type SelectedLook = 'none' | 'fill' | 'ring';
/** The tapped day: an unlit day gets a soft filled circle, a lit day keeps its accent fill and gets a ring inside it, an untapped day nothing. */
export function selectedLook(cell: Pick<DayCellView, 'selected' | 'lit'>): SelectedLook {
  if (!cell.selected) return 'none';
  return cell.lit ? 'ring' : 'fill';
}
