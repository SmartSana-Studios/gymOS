import { describe, expect, it } from 'vitest';

import type { ProgressEntryRow, ProgressScreenData } from '@/services/progress';
import {
  buildMeasurementRows,
  buildWeightChartGeometry,
  CHART_HEIGHT,
  CHART_PADDING,
  MEASUREMENT_FIELDS,
  resolveDeltaColor,
  summarizeWeight,
} from './progressView';

type Goal = ProgressScreenData['goal'];

function entry(partial: Partial<ProgressEntryRow> & { loggedAt: string }, id = partial.loggedAt): ProgressEntryRow {
  return { id, weightKg: null, waistCm: null, chestCm: null, hipsCm: null, armsCm: null, thighsCm: null, note: null, ...partial };
}

const day = (n: number) => `2026-11-${String(n).padStart(2, '0')}T08:00:00.000Z`;

describe('resolveDeltaColor (the delta is success or neutral, never red)', () => {
  it('lose_weight with a falling weight is success', () => {
    expect(resolveDeltaColor('lose_weight', -1.5)).toBe('success');
    expect(resolveDeltaColor('lose_weight', -0.1)).toBe('success');
  });

  it('build_muscle with a rising weight is success', () => {
    expect(resolveDeltaColor('build_muscle', 0.8)).toBe('success');
    expect(resolveDeltaColor('build_muscle', 0.1)).toBe('success');
  });

  it('the opposite direction is neutral', () => {
    expect(resolveDeltaColor('lose_weight', 1)).toBe('neutral');
    expect(resolveDeltaColor('build_muscle', -1)).toBe('neutral');
  });

  it('no change is neutral for every goal', () => {
    expect(resolveDeltaColor('lose_weight', 0)).toBe('neutral');
    expect(resolveDeltaColor('build_muscle', 0)).toBe('neutral');
  });

  it('any other goal and a null goal are neutral at any delta', () => {
    for (const goal of ['improve_fitness', 'general_wellness', null] as Goal[]) {
      for (const delta of [-5, -0.1, 0, 0.1, 5]) expect(resolveDeltaColor(goal, delta), `${goal} ${delta}`).toBe('neutral');
    }
  });

  it('a null delta is neutral for every goal', () => {
    for (const goal of ['lose_weight', 'build_muscle', 'improve_fitness', 'general_wellness', null] as Goal[]) {
      expect(resolveDeltaColor(goal, null), String(goal)).toBe('neutral');
    }
  });

  it('no input ever returns a danger role: the result is always success or neutral', () => {
    const results = new Set<string>();
    for (const goal of ['lose_weight', 'build_muscle', 'improve_fitness', 'general_wellness', null] as Goal[]) {
      for (const delta of [null, -100, -1, -0.01, 0, 0.01, 1, 100, Number.NaN]) results.add(resolveDeltaColor(goal, delta));
    }
    expect([...results].sort()).toEqual(['neutral', 'success']);
  });
});

describe('buildWeightChartGeometry', () => {
  const width = 300;
  const entries = [
    entry({ loggedAt: day(1), weightKg: 80 }),
    entry({ loggedAt: day(8), weightKg: 78 }),
    entry({ loggedAt: day(15), weightKg: 79 }),
    entry({ loggedAt: day(22), weightKg: 76 }),
  ];

  it('returns no path and no points for fewer than two weight entries', () => {
    expect(buildWeightChartGeometry([], width)).toEqual({ path: '', points: [] });
    expect(buildWeightChartGeometry([entry({ loggedAt: day(1), weightKg: 80 })], width)).toEqual({ path: '', points: [] });
  });

  it('does not count an entry without a weight', () => {
    const geometry = buildWeightChartGeometry([entry({ loggedAt: day(1), weightKg: 80 }), entry({ loggedAt: day(2), waistCm: 90 }), entry({ loggedAt: day(3) })], width);
    expect(geometry).toEqual({ path: '', points: [] });
  });

  it('maps the oldest entry to the start x and the newest to the end x', () => {
    const { points } = buildWeightChartGeometry(entries, width);
    expect(points).toHaveLength(4);
    expect(points[0].x).toBe(CHART_PADDING);
    expect(points[points.length - 1].x).toBe(width - CHART_PADDING);
    expect(points[0].loggedAt).toBe(day(1));
    expect(points[3].loggedAt).toBe(day(22));
  });

  it('keeps every point inside the padded box and puts the heaviest at the top and the lightest at the bottom', () => {
    const { points } = buildWeightChartGeometry(entries, width);
    for (const point of points) {
      expect(point.x).toBeGreaterThanOrEqual(CHART_PADDING);
      expect(point.x).toBeLessThanOrEqual(width - CHART_PADDING);
      expect(point.y).toBeGreaterThanOrEqual(CHART_PADDING);
      expect(point.y).toBeLessThanOrEqual(CHART_HEIGHT - CHART_PADDING);
    }
    expect(points[0].y).toBe(CHART_PADDING);
    expect(points[3].y).toBe(CHART_HEIGHT - CHART_PADDING);
  });

  it('spaces the points by time, not by index', () => {
    const { points } = buildWeightChartGeometry([entry({ loggedAt: day(1), weightKg: 80 }), entry({ loggedAt: day(2), weightKg: 79 }), entry({ loggedAt: day(11), weightKg: 78 })], width);
    expect(points[1].x).toBeCloseTo(CHART_PADDING + (width - CHART_PADDING * 2) / 10, 6);
  });

  it('carries the logged date and weight on each point, and draws a path of one M then L segments', () => {
    const { path, points } = buildWeightChartGeometry(entries, width);
    expect(points.map((point) => point.weightKg)).toEqual([80, 78, 79, 76]);
    expect(path.startsWith('M ')).toBe(true);
    expect(path.split(' L ')).toHaveLength(4);
    expect(path.match(/M/g)).toHaveLength(1);
  });

  it('skips an entry without a weight and keeps the others in order', () => {
    const { points } = buildWeightChartGeometry([entry({ loggedAt: day(1), weightKg: 80 }), entry({ loggedAt: day(5), waistCm: 90 }), entry({ loggedAt: day(9), weightKg: 79 })], width);
    expect(points.map((point) => point.loggedAt)).toEqual([day(1), day(9)]);
  });

  it('does not divide by zero when every weight is equal or every time is equal', () => {
    const flat = buildWeightChartGeometry([entry({ loggedAt: day(1), weightKg: 80 }), entry({ loggedAt: day(9), weightKg: 80 })], width);
    for (const point of flat.points) expect(point.y).toBe(CHART_HEIGHT - CHART_PADDING);
    const sameTime = buildWeightChartGeometry([entry({ loggedAt: day(1), weightKg: 80 }, 'a'), entry({ loggedAt: day(1), weightKg: 78 }, 'b')], width);
    for (const point of sameTime.points) expect(point.x).toBe(CHART_PADDING);
    expect(flat.path).not.toMatch(/NaN|Infinity/);
    expect(sameTime.path).not.toMatch(/NaN|Infinity/);
  });
});

describe('buildMeasurementRows', () => {
  const t = (key: string) => `t:${key}`;

  it('lists the five fields in the same order, waist first and thighs last', () => {
    expect(MEASUREMENT_FIELDS.map((field) => field.key)).toEqual(['waistCm', 'chestCm', 'hipsCm', 'armsCm', 'thighsCm']);
  });

  it('has no row for a field with fewer than two values', () => {
    expect(buildMeasurementRows([], t)).toEqual([]);
    expect(buildMeasurementRows([entry({ loggedAt: day(1), waistCm: 90 })], t)).toEqual([]);
  });

  it('has a row with the latest value and the difference to the previous one', () => {
    const rows = buildMeasurementRows([entry({ loggedAt: day(1), waistCm: 90 }), entry({ loggedAt: day(8), waistCm: 88.5 }), entry({ loggedAt: day(15), waistCm: 87 })], t);
    expect(rows).toEqual([{ key: 'waistCm', label: 't:progress.screen.waistLabel', latest: 87, delta: -1.5 }]);
  });

  it('skips an entry without the field: the previous value is the previous recorded one', () => {
    const rows = buildMeasurementRows([entry({ loggedAt: day(1), chestCm: 100 }), entry({ loggedAt: day(8), waistCm: 80 }), entry({ loggedAt: day(15), chestCm: 103 })], t);
    expect(rows).toEqual([{ key: 'chestCm', label: 't:progress.screen.chestLabel', latest: 103, delta: 3 }]);
  });

  it('keeps the field order whatever the entries hold, and translates every label through the key', () => {
    const two = (field: 'waistCm' | 'chestCm' | 'hipsCm' | 'armsCm' | 'thighsCm') => [entry({ loggedAt: day(1), [field]: 10 }, `${field}1`), entry({ loggedAt: day(2), [field]: 12 }, `${field}2`)];
    const entries = [...two('thighsCm'), ...two('armsCm'), ...two('hipsCm'), ...two('chestCm'), ...two('waistCm')];
    expect(buildMeasurementRows(entries, t).map((row) => row.key)).toEqual(['waistCm', 'chestCm', 'hipsCm', 'armsCm', 'thighsCm']);
    expect(buildMeasurementRows(entries, t).map((row) => row.label)).toEqual(MEASUREMENT_FIELDS.map((field) => `t:${field.labelKey}`));
  });

  it('a difference of zero is a row with delta 0, not a missing one', () => {
    const rows = buildMeasurementRows([entry({ loggedAt: day(1), hipsCm: 95 }), entry({ loggedAt: day(2), hipsCm: 95 })], t);
    expect(rows[0].delta).toBe(0);
  });
});

describe('summarizeWeight', () => {
  it('has nothing without a weight entry', () => {
    expect(summarizeWeight([], null)).toEqual({ currentWeight: null, baselineWeight: null, deltaKg: null });
    expect(summarizeWeight([entry({ loggedAt: day(1), waistCm: 90 })], undefined)).toEqual({ currentWeight: null, baselineWeight: null, deltaKg: null });
  });

  it('with one weight the current is the baseline and the change is zero', () => {
    expect(summarizeWeight([entry({ loggedAt: day(1), weightKg: 80 })], null)).toEqual({ currentWeight: 80, baselineWeight: 80, deltaKg: 0 });
  });

  it('the current weight is the last weight and the baseline the first when no starting weight is set', () => {
    const entries = [entry({ loggedAt: day(1), weightKg: 80 }), entry({ loggedAt: day(8), waistCm: 90 }), entry({ loggedAt: day(15), weightKg: 77.5 })];
    expect(summarizeWeight(entries, null)).toEqual({ currentWeight: 77.5, baselineWeight: 80, deltaKg: -2.5 });
  });

  it('the starting weight is the baseline when set', () => {
    const entries = [entry({ loggedAt: day(1), weightKg: 80 }), entry({ loggedAt: day(15), weightKg: 77 })];
    expect(summarizeWeight(entries, 85)).toEqual({ currentWeight: 77, baselineWeight: 85, deltaKg: -8 });
  });

  it('a starting weight with no weight entry gives a baseline and no change', () => {
    expect(summarizeWeight([], 85)).toEqual({ currentWeight: null, baselineWeight: 85, deltaKg: null });
  });
});
