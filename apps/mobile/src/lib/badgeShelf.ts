import { FONT_SCALE_STACK } from '@/lib/a11y';
import { BADGE_CODES, type BadgeCode, type BadgeRow } from '@/lib/badgeCodes';

/** Story 35.9 (MA-21, UX-DR44, UX-DR135): the three pure rules of the badge shelf's layout. Which badge is the hero, how the other four fall into rows, and
 * how many columns a font scale allows. Nothing here awards, counts or words a badge: the rows come from `useBadges().rows` and the tiles from
 * `lib/badgesView.ts`, both unchanged; no I/O and no date work (an `earnedOn` is a gym-local `YYYY-MM-DD`, which compares correctly as text). */

/** The hero: the earned badge with the latest `earnedOn`. A null `earnedOn` (an earned row without a date) ranks below any date; a tie (badges written by the
 * release back-fill on one day) goes to the later code in `BADGE_CODES`. With nothing earned, or no rows yet, the first visit badge, always the nearest. */
export function heroCodeOf(rows: readonly BadgeRow[] | null | undefined): BadgeCode {
  let best: BadgeRow | null = null;
  for (const row of rows ?? []) {
    if (!row.earned) continue;
    if (best === null || beats(row, best)) best = row;
  }
  return best ? best.code : BADGE_CODES[0];
}

function beats(row: BadgeRow, best: BadgeRow): boolean {
  const a = row.earnedOn ?? '';
  const b = best.earnedOn ?? '';
  if (a !== b) return a > b;
  return BADGE_CODES.indexOf(row.code) > BADGE_CODES.indexOf(best.code);
}

export interface ShelfLayout<T extends { code: BadgeCode }> {
  /** The hero tile. */
  hero: T;
  /** The other tiles in fixed order, never the hero. */
  grid: T[];
  /** `grid` cut into rows of `columns`; an odd last tile is alone in its row, in the first column. */
  gridRows: T[][];
  /** The "2 of 5 earned" sentence shows once at least one badge is earned, never at "0 of N". */
  showSummary: boolean;
}

/** `null` while there are no tiles (loading, error). `tiles` are in fixed shelf order; the hero is lifted out of them. */
export function shelfLayout<T extends { code: BadgeCode }>(
  tiles: readonly T[],
  rows: readonly BadgeRow[] | null | undefined,
  columns: number,
): ShelfLayout<T> | null {
  if (tiles.length === 0) return null;
  const code = heroCodeOf(rows);
  const hero = tiles.find((tile) => tile.code === code) ?? tiles[0];
  const grid = tiles.filter((tile) => tile !== hero);
  const per = Math.max(1, Math.floor(columns));
  const gridRows: T[][] = [];
  for (let at = 0; at < grid.length; at += per) gridRows.push(grid.slice(at, at + per));
  return { hero, grid, gridRows, showSummary: (rows ?? []).some((row) => row.earned) };
}

/** One column above `FONT_SCALE_STACK` (1.3): at 200% the name and the progress line stay whole in a full-width tile; two columns otherwise. */
export function shelfColumns(fontScale: number): 1 | 2 {
  return fontScale > FONT_SCALE_STACK ? 1 : 2;
}
