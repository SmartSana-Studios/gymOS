import { createInstance } from 'i18next';
import { describe, expect, it, vi } from 'vitest';

import en from '@/locales/en.json';
import type { Engagement } from '@/services/engagement';

import {
  CALENDAR_INSET,
  calendarCellSize,
  calendarShowsList,
  cornerMarkBoxes,
  cornerMarksVisible,
  swipeToShift,
  visitDayList,
  type CornerMark,
  type CornerMarkBox,
} from '@/lib/calendarLayout';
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

describe('cornerMarksVisible', () => {
  it('hides every corner mark below 32 and shows them from 32', () => {
    expect(cornerMarksVisible(24)).toBe(false);
    expect(cornerMarksVisible(31)).toBe(false);
    expect(cornerMarksVisible(32)).toBe(true);
    expect(cornerMarksVisible(40)).toBe(true);
  });
});

function overlaps(a: CornerMarkBox, b: CornerMarkBox): boolean {
  return a.start < b.start + b.width && b.start < a.start + a.width && a.top < b.top + b.height && b.top < a.top + a.height;
}

describe('cornerMarkBoxes', () => {
  const MARKS: CornerMark[] = ['check', 'clock', 'star', 'shield', 'hours'];

  it.each([32, 33, 34, 36, 38, 40])('at %i no two marks overlap, except the clock and the star, which are never in one cell', (size) => {
    const boxes = cornerMarkBoxes(size);
    const clashes: string[] = [];
    for (let i = 0; i < MARKS.length; i += 1) {
      for (let j = i + 1; j < MARKS.length; j += 1) {
        if (overlaps(boxes[MARKS[i]], boxes[MARKS[j]])) clashes.push(`${MARKS[i]}+${MARKS[j]}`);
      }
    }
    expect(clashes).toEqual(['clock+star']);
  });

  it('every box lies inside the cell', () => {
    for (const size of [32, 34, 38, 40]) {
      for (const mark of MARKS) {
        const box = cornerMarkBoxes(size)[mark];
        expect(box.start).toBeGreaterThanOrEqual(0);
        expect(box.top).toBeGreaterThanOrEqual(0);
        expect(box.start + box.width).toBeLessThanOrEqual(size);
        expect(box.top + box.height).toBeLessThanOrEqual(size);
      }
    }
  });

  it('puts the check at the end-top, the clock and the star at the start-top and the Shield at the end-bottom', () => {
    const boxes = cornerMarkBoxes(40);
    expect(boxes.check.start).toBeGreaterThan(20);
    expect(boxes.check.top).toBeLessThan(5);
    expect(boxes.clock.start).toBeLessThan(5);
    expect(boxes.clock.top).toBeLessThan(5);
    expect(boxes.star.start).toBeLessThan(5);
    expect(boxes.star.width).toBe(14);
    expect(boxes.clock.width).toBe(12);
    expect(boxes.shield.start).toBeGreaterThan(20);
    expect(boxes.shield.top).toBeGreaterThan(20);
  });

  it('the control: the overlap check can see an overlap (two boxes in one place)', () => {
    const boxes = cornerMarkBoxes(32);
    expect(overlaps(boxes.clock, boxes.star)).toBe(true);
    expect(overlaps(boxes.check, boxes.clock)).toBe(false);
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
