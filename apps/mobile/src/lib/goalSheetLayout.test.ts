import { createInstance } from 'i18next';
import { describe, expect, it, vi } from 'vitest';

import en from '@/locales/en.json';
import fr from '@/locales/fr.json';
import type { WeeklyGoal } from '@/services/weeklyGoal';

import { goalPillRows } from '@/lib/goalSheetLayout';
import { buildSheetViewModel, ONE_ROW_MIN_WIDTH, type TFn } from '@/lib/weeklyGoalSheet';

// `lib/a11y.ts` (the 1.3 threshold) imports react-native: the suite has no renderer, so it is mocked, as in calendarLayout.test.ts.
vi.mock('react-native', () => ({ AccessibilityInfo: {}, Platform: { OS: 'ios' } }));
vi.mock('@react-native-async-storage/async-storage', () => ({ default: { getItem: vi.fn(), setItem: vi.fn() } }));

// Story 35.8: the font-scale wrap of the goal pills, one row of the story's matrix at a time.

function makeT(): TFn {
  const i18n = createInstance();
  void i18n.init({ lng: 'en', fallbackLng: 'en', resources: { en: { translation: en }, fr: { translation: fr } }, interpolation: { escapeValue: false }, initAsync: false });
  return (key, options) => i18n.t(key, options) as string;
}

const GOAL: WeeklyGoal = {
  currentGoal: 3,
  currentGoalIsDefault: false,
  pendingGoal: null,
  pendingEffectiveWeek: null,
  nextEffectiveWeek: '2026-11-23',
  goalMin: 1,
  goalMax: 7,
};

function vmAt(screenWidth: number, goal: Partial<WeeklyGoal> = {}) {
  return buildSheetViewModel({ goal: { ...GOAL, ...goal }, choice: 3, isConnected: true, saving: false, saveFailed: false, screenWidth, t: makeT(), language: 'en' });
}

const values = (rows: { value: number }[][]) => rows.map((row) => row.map((pill) => pill.value));

describe('goalPillRows', () => {
  it('at a font scale of 1.3 exactly the view model rows stand (1.3 does not stack)', () => {
    const wide = vmAt(ONE_ROW_MIN_WIDTH);
    expect(goalPillRows(wide, 1.3)).toBe(wide.pillRows);
    expect(values(goalPillRows(wide, 1.3))).toEqual([[1, 2, 3, 4, 5, 6, 7]]);
  });

  it('at 1.31 a wide window gives two rows, 4 and 3', () => {
    expect(values(goalPillRows(vmAt(412), 1.31))).toEqual([
      [1, 2, 3, 4],
      [5, 6, 7],
    ]);
  });

  it('at a normal scale and a narrow window the rows are the view model rows, 1 to 4 and 5 to 7', () => {
    const narrow = vmAt(360);
    expect(goalPillRows(narrow, 1)).toBe(narrow.pillRows);
    expect(values(goalPillRows(narrow, 1))).toEqual([
      [1, 2, 3, 4],
      [5, 6, 7],
    ]);
  });

  it('at 200% in a narrow window the same two rows', () => {
    expect(values(goalPillRows(vmAt(360), 2))).toEqual([
      [1, 2, 3, 4],
      [5, 6, 7],
    ]);
  });

  it('equals the view model rows at widths 360 and 404 when the font scale does not stack', () => {
    for (const width of [360, 404]) {
      const vm = vmAt(width);
      expect(goalPillRows(vm, 1)).toEqual(vm.pillRows);
    }
    expect(vmAt(403).pillRows).toHaveLength(2);
    expect(vmAt(404).pillRows).toHaveLength(1);
  });

  it('when the goal range is short, an empty second row is not returned', () => {
    const short = vmAt(412, { goalMin: 1, goalMax: 4 });
    expect(values(goalPillRows(short, 1.5))).toEqual([[1, 2, 3, 4]]);
  });

  it('keeps every pill exactly once, in order', () => {
    const flat = goalPillRows(vmAt(412), 2).flat();
    expect(flat.map((pill) => pill.value)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });
});
