import { describe, expect, it, vi } from 'vitest';

import { BADGE_CODES, type BadgeCode, type BadgeRow } from '@/lib/badgeCodes';
import { heroCodeOf, shelfColumns, shelfLayout } from '@/lib/badgeShelf';

// `lib/a11y.ts` (the 1.3 threshold) imports react-native: the suite has no renderer, so it is mocked, as in calendarLayout.test.ts.
vi.mock('react-native', () => ({ AccessibilityInfo: {}, Platform: { OS: 'ios' } }));

// Story 35.9: the pure layout rules of the badge shelf, one row of the story's matrix at a time.

const earned = (code: BadgeCode, earnedOn: string | null): BadgeRow => ({ code, earned: true, earnedOn, silent: false, visitsRemaining: null, weeksProgress: null });
const locked = (code: BadgeCode): BadgeRow => ({ code, earned: false, earnedOn: null, silent: false, visitsRemaining: 5, weeksProgress: null });

/** The five rows in shelf order with the given codes earned on the given days. */
function shelf(days: Partial<Record<BadgeCode, string | null>>): BadgeRow[] {
  return BADGE_CODES.map((code) => (code in days ? earned(code, days[code] ?? null) : locked(code)));
}

const tilesOf = (rows: readonly BadgeRow[]) => rows.map((row) => ({ code: row.code, earned: row.earned }));

describe('heroCodeOf', () => {
  it('nothing earned: the first visit badge', () => {
    expect(heroCodeOf(shelf({}))).toBe('first_visit');
  });

  it('no rows yet: the first visit badge', () => {
    expect(heroCodeOf(null)).toBe('first_visit');
    expect(heroCodeOf([])).toBe('first_visit');
  });

  it('one earned: that badge, whichever it is', () => {
    expect(heroCodeOf(shelf({ visits_7: '2026-11-03' }))).toBe('visits_7');
    expect(heroCodeOf(shelf({ four_weeks: '2026-11-03' }))).toBe('four_weeks');
  });

  it('the latest earnedOn wins, whatever the shelf order', () => {
    expect(heroCodeOf(shelf({ first_visit: '2026-10-01', visits_7: '2026-11-03', visits_30: '2026-11-20' }))).toBe('visits_30');
    expect(heroCodeOf(shelf({ first_visit: '2026-11-25', visits_7: '2026-11-03', visits_30: '2026-11-20' }))).toBe('first_visit');
  });

  it('dates compare across month and year as text', () => {
    expect(heroCodeOf(shelf({ first_visit: '2025-12-31', visits_7: '2026-01-01' }))).toBe('visits_7');
    expect(heroCodeOf(shelf({ first_visit: '2026-09-30', visits_7: '2026-10-01' }))).toBe('visits_7');
  });

  it('a tie (the release back-fill) goes to the later code in the fixed order', () => {
    expect(heroCodeOf(shelf({ first_visit: '2026-10-14', visits_7: '2026-10-14' }))).toBe('visits_7');
    expect(heroCodeOf(shelf({ visits_7: '2026-10-14', visits_100: '2026-10-14', visits_30: '2026-10-14' }))).toBe('visits_100');
    expect(heroCodeOf(shelf({ first_visit: '2026-10-14', visits_7: '2026-10-14', visits_30: '2026-10-14', visits_100: '2026-10-14', four_weeks: '2026-10-14' }))).toBe('four_weeks');
  });

  it('a tie is the same when the rows arrive in another order', () => {
    const rows = [earned('visits_30', '2026-10-14'), earned('first_visit', '2026-10-14')];
    expect(heroCodeOf(rows)).toBe('visits_30');
    expect(heroCodeOf([...rows].reverse())).toBe('visits_30');
  });

  it('an earned row without a date ranks below any date, and wins only alone or against another missing date by order', () => {
    expect(heroCodeOf(shelf({ first_visit: '2026-10-14', visits_30: null }))).toBe('first_visit');
    expect(heroCodeOf(shelf({ visits_30: null }))).toBe('visits_30');
    expect(heroCodeOf(shelf({ first_visit: null, visits_7: null }))).toBe('visits_7');
  });

  it('a locked row never wins', () => {
    expect(heroCodeOf([earned('first_visit', '2026-10-14'), { ...locked('four_weeks'), earnedOn: '2027-01-01' }])).toBe('first_visit');
  });

  it('all five earned: the latest', () => {
    const rows = shelf({ first_visit: '2026-09-01', visits_7: '2026-09-20', visits_30: '2026-10-25', visits_100: '2026-11-30', four_weeks: '2026-10-02' });
    expect(heroCodeOf(rows)).toBe('visits_100');
  });
});

describe('shelfLayout', () => {
  it('is null while there are no tiles', () => {
    expect(shelfLayout([], null, 2)).toBeNull();
    expect(shelfLayout([], shelf({}), 2)).toBeNull();
  });

  it('nothing earned: the first visit badge is the hero, four tiles in the grid in order, no summary', () => {
    const rows = shelf({});
    const layout = shelfLayout(tilesOf(rows), rows, 2);
    expect(layout?.hero.code).toBe('first_visit');
    expect(layout?.grid.map((tile) => tile.code)).toEqual(['visits_7', 'visits_30', 'visits_100', 'four_weeks']);
    expect(layout?.showSummary).toBe(false);
  });

  it('one earned (7 visits): it is the hero, the grid is the other four, still in the fixed order, and the summary shows', () => {
    const rows = shelf({ visits_7: '2026-11-03' });
    const layout = shelfLayout(tilesOf(rows), rows, 2);
    expect(layout?.hero.code).toBe('visits_7');
    expect(layout?.grid.map((tile) => tile.code)).toEqual(['first_visit', 'visits_30', 'visits_100', 'four_weeks']);
    expect(layout?.grid.every((tile) => !tile.earned)).toBe(true);
    expect(layout?.showSummary).toBe(true);
  });

  it('latest wins: 7 visits on 3 Nov and 30 visits on 20 Nov make 30 visits the hero', () => {
    const rows = shelf({ visits_7: '2026-11-03', visits_30: '2026-11-20' });
    const layout = shelfLayout(tilesOf(rows), rows, 2);
    expect(layout?.hero.code).toBe('visits_30');
    expect(layout?.grid.map((tile) => tile.code)).toEqual(['first_visit', 'visits_7', 'visits_100', 'four_weeks']);
  });

  it('all five earned: the latest is the hero and the four in the grid are earned too', () => {
    const rows = shelf({ first_visit: '2026-09-01', visits_7: '2026-09-20', visits_30: '2026-10-25', visits_100: '2026-11-30', four_weeks: '2026-10-02' });
    const layout = shelfLayout(tilesOf(rows), rows, 2);
    expect(layout?.hero.code).toBe('visits_100');
    expect(layout?.grid.every((tile) => tile.earned)).toBe(true);
    expect(layout?.showSummary).toBe(true);
  });

  it('a tie in the back-fill: the later code in the fixed order is the hero', () => {
    const rows = shelf({ first_visit: '2026-10-14', visits_7: '2026-10-14' });
    expect(shelfLayout(tilesOf(rows), rows, 2)?.hero.code).toBe('visits_7');
  });

  it.each([
    ['nothing earned', shelf({})],
    ['one earned', shelf({ visits_30: '2026-11-03' })],
    ['two on one day', shelf({ first_visit: '2026-10-14', visits_7: '2026-10-14' })],
    ['all five', shelf({ first_visit: '2026-09-01', visits_7: '2026-09-20', visits_30: '2026-10-25', visits_100: '2026-11-30', four_weeks: '2026-10-02' })],
  ])('%s: the hero and the grid list each of the five codes exactly once, at one or two columns', (_label, rows) => {
    for (const columns of [1, 2]) {
      const layout = shelfLayout(tilesOf(rows), rows, columns);
      const listed = [layout?.hero.code, ...(layout?.gridRows.flat().map((tile) => tile.code) ?? [])];
      expect([...listed].sort()).toEqual([...BADGE_CODES].sort());
      expect(layout?.grid.map((tile) => tile.code)).not.toContain(layout?.hero.code);
    }
  });

  it('two columns: four tiles make two full rows', () => {
    const rows = shelf({});
    const layout = shelfLayout(tilesOf(rows), rows, 2);
    expect(layout?.gridRows.map((row) => row.map((tile) => tile.code))).toEqual([
      ['visits_7', 'visits_30'],
      ['visits_100', 'four_weeks'],
    ]);
  });

  it('two columns: an odd last tile is alone in the first column (three tiles)', () => {
    const rows = shelf({}).slice(0, 4); // four tiles: the hero and three in the grid
    const layout = shelfLayout(tilesOf(rows), rows, 2);
    expect(layout?.gridRows.map((row) => row.length)).toEqual([2, 1]);
    expect(layout?.gridRows[1]).toEqual([{ code: 'visits_100', earned: false }]);
  });

  it('one column: every tile has its own row', () => {
    const rows = shelf({});
    expect(shelfLayout(tilesOf(rows), rows, 1)?.gridRows.map((row) => row.length)).toEqual([1, 1, 1, 1]);
  });

  it('keeps the tile objects it was given (no copy that could drift from the view model)', () => {
    const rows = shelf({ visits_7: '2026-11-03' });
    const tiles = tilesOf(rows);
    const layout = shelfLayout(tiles, rows, 2);
    expect(layout?.hero).toBe(tiles[1]);
    expect(layout?.grid[0]).toBe(tiles[0]);
  });
});

describe('shelfColumns', () => {
  it.each([
    [1, 2],
    [1.15, 2],
    [1.3, 2],
    [1.31, 1],
    [2, 1],
    [3, 1],
  ])('font scale %s gives %s column(s)', (fontScale, columns) => {
    expect(shelfColumns(fontScale)).toBe(columns);
  });
});
