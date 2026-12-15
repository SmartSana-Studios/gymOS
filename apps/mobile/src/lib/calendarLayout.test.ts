import { createInstance } from 'i18next';
import { describe, expect, it, vi } from 'vitest';

import en from '@/locales/en.json';
import type { Engagement } from '@/services/engagement';

import {
  CALENDAR_INSET,
  calendarCellSize,
  calendarColumnWidth,
  calendarShowsList,
  bandBox,
  HOURS_LINE,
  markKind,
  NUMERAL_LINE,
  selectedLook,
  MARKS_MIN_CELL,
  MARK_GLYPH,
  marksVisible,
  ROW_GAP,
  runPositions,
  swipeToShift,
  visitDayList,
} from '@/lib/calendarLayout';
import { typographyTokens } from '@/constants/typography';
import { buildCalendarView, type DayCellView, type WeekView } from '@/lib/calendarView';
import type { EngagementSnapshot } from '@/lib/weeklyRing';

// `lib/a11y.ts` (the 1.3 threshold) and `lib/calendarView.ts` (the real view model the list is checked against) import react-native and AsyncStorage: the
// suite has no renderer, so both are mocked, as in a11y.test.ts and calendarView.test.ts.
vi.mock('react-native', () => ({ AccessibilityInfo: {}, Platform: { OS: 'ios' } }));
vi.mock('@react-native-async-storage/async-storage', () => ({ default: { getItem: vi.fn(), setItem: vi.fn() } }));

// Story 35.3: the pure layout rules of the calendar, one row of the story's matrix at a time.

describe('calendarCellSize', () => {
  it.each([
    [360, 40],
    [320, 38],
    [290, 34],
    [150, 24],
  ])('at %i wide the cell is %i', (width, size) => {
    expect(calendarCellSize(width)).toBe(size);
  });

  it('is the smaller of 40 and what seven cells and six 3 pt gaps leave inside a 16 pt inset', () => {
    // 338 wide: (338 - 32 - 18) / 7 = 41.1, so the cap of 40 holds; 337: 40.9 floors to 40; 330: 40 exactly would be (330 - 50) / 7 = 40.
    expect(calendarCellSize(330)).toBe(40);
    expect(calendarCellSize(329)).toBe(39);
    expect(calendarCellSize(600)).toBe(40);
  });

  // Story 35.6: the second argument is the inset on each side (the Streak tab's screen margin is 20); the default is the 16 above.
  it('takes the inset as a second argument: 33 at 290 with 20, 34 by default, the same as 16 passed explicitly', () => {
    expect(calendarCellSize(290, 20)).toBe(33);
    expect(calendarCellSize(290)).toBe(34);
    expect(calendarCellSize(290, CALENDAR_INSET)).toBe(calendarCellSize(290));
    expect(calendarCellSize(360, 20)).toBe(40);
    expect(calendarCellSize(150, 20)).toBe(24);
    expect(calendarCellSize(290, 0)).toBe(38);
    for (const width of [290, 320, 360, 390]) expect(calendarCellSize(width, 20) * 7 + 6 * 3).toBeLessThanOrEqual(width - 40);
  });

  it('never goes below 24, and a size always fits its seven columns', () => {
    expect(calendarCellSize(0)).toBe(24);
    expect(calendarCellSize(100)).toBe(24);
    for (const width of [290, 320, 360, 390, 430]) expect(calendarCellSize(width) * 7 + 6 * 3).toBeLessThanOrEqual(width - 32);
  });
});

describe('calendarShowsList', () => {
  it('keeps the grid at 1.3 and above 1.3 shows the list', () => {
    expect(calendarShowsList(1)).toBe(false);
    expect(calendarShowsList(1.3)).toBe(false);
    expect(calendarShowsList(1.31)).toBe(true);
    expect(calendarShowsList(2)).toBe(true);
  });
});

describe('swipeToShift', () => {
  it('maps a swipe toward the start to the next month and toward the end to the previous one, at 50 points exactly', () => {
    expect(swipeToShift(-50)).toBe(1);
    expect(swipeToShift(-49)).toBe(0);
    expect(swipeToShift(49)).toBe(0);
    expect(swipeToShift(50)).toBe(-1);
    expect(swipeToShift(-200)).toBe(1);
    expect(swipeToShift(200)).toBe(-1);
    expect(swipeToShift(0)).toBe(0);
  });
});

describe('marksVisible (the mark under the numeral)', () => {
  it('hides every mark below 36 and shows them from 36, the height of a numeral line and the tallest mark', () => {
    expect(marksVisible(24)).toBe(false);
    expect(marksVisible(35)).toBe(false);
    expect(marksVisible(36)).toBe(true);
    expect(marksVisible(40)).toBe(true);
  });

  it('the tallest stack is derived from the real line heights and fits the smallest cell that draws a mark at scale 1', () => {
    expect(NUMERAL_LINE).toBe(typographyTokens['body-small-strong'].lineHeight);
    expect(HOURS_LINE).toBe(typographyTokens.caption.lineHeight);
    expect(NUMERAL_LINE + HOURS_LINE).toBeLessThanOrEqual(MARKS_MIN_CELL);
    expect(MARK_GLYPH).toBeLessThan(HOURS_LINE);
  });

  it('text scale: at 1.3 the 36 to 40 pt stack no longer fits, so no mark; a scale below 1 never loosens the 36 floor', () => {
    expect(marksVisible(40, 1.3)).toBe(false);
    expect(marksVisible(40, 1.1)).toBe(true);
    expect(marksVisible(40, 1.2)).toBe(false);
    expect(marksVisible(40, 1)).toBe(true);
    expect(marksVisible(36, 1)).toBe(true);
    expect(marksVisible(35, 1)).toBe(false);
    expect(marksVisible(40, 0.8)).toBe(true);
    expect(marksVisible(34, 0.8)).toBe(false);
    expect(marksVisible(40, 2)).toBe(marksVisible(40, 1.3));
  });
});

describe('markKind: one mark, hours then star then shield', () => {
  const base = { hoursText: null, milestone: null, shield: false };
  it('picks by precedence', () => {
    expect(markKind({ ...base, hoursText: '5 h left', milestone: 7, shield: true }, true)).toBe('hours');
    expect(markKind({ ...base, milestone: 7, shield: true }, true)).toBe('star');
    expect(markKind({ ...base, shield: true }, true)).toBe('shield');
    expect(markKind(base, true)).toBe(null);
  });
  it('draws nothing when marks are not visible', () => {
    expect(markKind({ ...base, hoursText: '5 h left', milestone: 7, shield: true }, false)).toBe(null);
  });
});

describe('selectedLook: the tapped day', () => {
  it('an unlit tapped day is a filled circle, a lit one a ring inside its accent fill, an untapped one nothing', () => {
    expect(selectedLook({ selected: true, lit: false })).toBe('fill');
    expect(selectedLook({ selected: true, lit: true })).toBe('ring');
    expect(selectedLook({ selected: false, lit: true })).toBe('none');
    expect(selectedLook({ selected: false, lit: false })).toBe('none');
  });
});

describe('calendarColumnWidth and ROW_GAP', () => {
  it('is the grid width over seven: 328 / 7 at 360 wide with a 16 inset, and a cell always fits its column', () => {
    expect(calendarColumnWidth(360)).toBeCloseTo(328 / 7, 5);
    expect(calendarColumnWidth(360, 20)).toBeCloseTo(320 / 7, 5);
    for (const width of [290, 320, 360, 430]) expect(calendarColumnWidth(width)).toBeGreaterThanOrEqual(calendarCellSize(width));
  });

  it('rows sit 6 apart, more than a horizontal gap, so bands of two rows never touch', () => {
    expect(ROW_GAP).toBe(6);
  });
});

const day = (lit: boolean, faded = false) => ({ kind: 'day' as const, lit, faded });
const blank = { kind: 'blank' as const };

describe('runPositions (visit days side by side in one row)', () => {
  it('a visit day alone is single; Tuesday to Thursday is start, middle, end; the days beside the run are null', () => {
    const row = [day(false), day(true), day(true), day(true), day(false), day(false), day(false)];
    expect(runPositions(row)).toEqual([null, 'start', 'middle', 'end', null, null, null]);
    expect(runPositions([day(false), day(true), day(false), day(false), day(false), day(true), day(false)])).toEqual([null, 'single', null, null, null, 'single', null]);
  });

  it('two runs in one row are two bands, and a whole row of seven is start, five middles, end', () => {
    expect(runPositions([day(true), day(true), day(false), day(true), day(true), day(true), day(false)])).toEqual(['start', 'end', null, 'start', 'middle', 'end', null]);
    expect(runPositions(Array.from({ length: 7 }, () => day(true)))).toEqual(['start', 'middle', 'middle', 'middle', 'middle', 'middle', 'end']);
  });

  it('a blank cell and a future day end a run; a run never reaches into the next row (the row is the unit)', () => {
    expect(runPositions([blank, blank, day(true), day(true), day(false, true), day(false), day(false)])).toEqual([null, null, 'start', 'end', null, null, null]);
    expect(runPositions([day(true), day(true), day(true), day(true), day(true), day(true), day(true)])[6]).toBe('end');
    expect(runPositions([day(true), day(false), day(false), day(false), day(false), day(false), day(false)])[0]).toBe('single');
  });

  it('the control: a lit day that is in the future is no visit and joins nothing', () => {
    expect(runPositions([day(true, true), day(true), day(false), day(false), day(false), day(false), day(false)])).toEqual([null, 'single', null, null, null, null, null]);
  });
});

describe('bandBox (the shape of one visit day inside its column)', () => {
  const column = 328 / 7;
  const gutter = (column - 40) / 2;

  it('a single day is a circle: the gutter on both sides, both ends rounded', () => {
    expect(bandBox('single', 40, column)).toEqual({ startInset: gutter, endInset: gutter, roundStart: true, roundEnd: true });
  });

  it('the first of a run starts at its circle and runs flat to the column edge; the last mirrors it; a middle fills the column and is flat', () => {
    expect(bandBox('start', 40, column)).toEqual({ startInset: gutter, endInset: 0, roundStart: true, roundEnd: false });
    expect(bandBox('end', 40, column)).toEqual({ startInset: 0, endInset: gutter, roundStart: false, roundEnd: true });
    expect(bandBox('middle', 40, column)).toEqual({ startInset: 0, endInset: 0, roundStart: false, roundEnd: false });
  });

  it('never a negative inset, even when a column is narrower than a cell', () => {
    expect(bandBox('single', 40, 30).startInset).toBe(0);
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------------------
// visitDayList: built from the real view model so the list and the grid cannot drift apart.
// ---------------------------------------------------------------------------------------------------------------------------------------------

const i18n = createInstance();
void i18n.init({ lng: 'en', resources: { en: { translation: en } }, interpolation: { escapeValue: false }, initAsync: false });
const t = (key: string, options?: Record<string, unknown>) => i18n.t(key, options) as string;

const NOW = '2026-11-18T10:00:00+00:00';
const ROW = {
  enabled: true,
  gymToday: '2026-11-18',
  weekStart: '2026-11-16',
  weekEnd: '2026-11-22',
  visitedToday: false,
  dayStartsAt: '2026-11-17T23:00:00+00:00',
  dayEndsAt: '2026-11-18T23:00:00+00:00',
  serverNow: NOW,
} as unknown as Engagement;

function snapshot(): EngagementSnapshot {
  return { engagement: ROW, fetchedAtDeviceMs: Date.parse(NOW), fromCache: false };
}

function litCells(weeks: readonly WeekView[]): DayCellView[] {
  return weeks.flatMap((week) => week.cells).filter((cell): cell is DayCellView => cell.kind === 'day' && cell.lit && !cell.faded);
}

describe('visitDayList', () => {
  function viewFor(days: string[], milestones: Record<string, number> = {}) {
    return buildCalendarView({
      month: '2026-11-01',
      snapshot: snapshot(),
      engagementLoading: false,
      monthData: { kind: 'ready', days, fromCache: false, milestones },
      firstVisitDay: '2026-10-01',
      selected: null,
      offline: false,
      connected: true,
      queuedScanTimes: [],
      deviceNowMs: Date.parse(NOW),
      t,
      language: 'en',
    });
  }

  it('is as long as the number of lit cells of the same weeks, in date order, with the cell label and the milestone', () => {
    const view = viewFor(['2026-11-02', '2026-11-03', '2026-11-09', '2026-11-16'], { '2026-11-09': 7 });
    const list = visitDayList(view.weeks);
    expect(list).toHaveLength(litCells(view.weeks).length);
    expect(list.map((row) => row.date)).toEqual(['2026-11-02', '2026-11-03', '2026-11-09', '2026-11-16']);
    expect(list[2].milestone).toBe(7);
    expect(list[0].milestone).toBeNull();
    const cells = litCells(view.weeks);
    expect(list.map((row) => row.label)).toEqual(cells.map((cell) => cell.accessibilityLabel));
  });

  it('is empty for a month with no visit, and leaves the future and the unlit days out', () => {
    expect(visitDayList(viewFor([]).weeks)).toEqual([]);
    // 2026-11-25 is after gym today (2026-11-18): the server would not send it, but a damaged copy might. A future cell is never lit.
    const list = visitDayList(viewFor(['2026-11-05', '2026-11-25']).weeks);
    expect(list.map((row) => row.date)).toEqual(['2026-11-05']);
  });

  it('has no rows for the blank cells and none for a month that is not loaded', () => {
    expect(visitDayList([])).toEqual([]);
  });
});
