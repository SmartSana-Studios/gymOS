import { createInstance } from 'i18next';
import { describe, expect, it } from 'vitest';

import en from '@/locales/en.json';
import fr from '@/locales/fr.json';

import type { ProgressEntryRow, ProgressScreenData } from '@/services/progress';
import {
  buildMeasurementRows,
  buildWeightChartGeometry,
  CHART_HEIGHT,
  CHART_PADDING,
  MEASUREMENT_FIELDS,
  measurementRowLabel,
  nearestPointIndex,
  photoThumbState,
  progressHero,
  resolveDeltaColor,
  summarizeChart,
  summarizeWeight,
  tooltipStart,
  tooltipStripHeight,
  type ChartPoint,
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

describe('summarizeChart (the first value, the latest value and the change the chart sentence says)', () => {
  it('is null under two weights: an entry without a weight does not count', () => {
    expect(summarizeChart([])).toBeNull();
    expect(summarizeChart([entry({ loggedAt: day(1), weightKg: 80 })])).toBeNull();
    expect(summarizeChart([entry({ loggedAt: day(1), weightKg: 80 }), entry({ loggedAt: day(2), waistCm: 90 })])).toBeNull();
  });

  it('carries the first and the latest weight, their change, the extremes and the first and last time', () => {
    const summary = summarizeChart([
      entry({ loggedAt: day(1), weightKg: 80 }),
      entry({ loggedAt: day(8), waistCm: 90 }),
      entry({ loggedAt: day(15), weightKg: 83 }),
      entry({ loggedAt: day(22), weightKg: 78.5 }),
    ]);
    expect(summary).toEqual({ first: 80, latest: 78.5, change: -1.5, lowest: 78.5, highest: 83, firstAt: day(1), lastAt: day(22) });
  });

  it('the change is latest minus first, zero when they match', () => {
    expect(summarizeChart([entry({ loggedAt: day(1), weightKg: 70 }), entry({ loggedAt: day(2), weightKg: 70 })])?.change).toBe(0);
  });

  it('agrees with the geometry: the same entries give a chart exactly when a summary exists', () => {
    for (const entries of [[], [entry({ loggedAt: day(1), weightKg: 80 })], [entry({ loggedAt: day(1), weightKg: 80 }), entry({ loggedAt: day(3), weightKg: 79 })]]) {
      expect(summarizeChart(entries) !== null).toBe(buildWeightChartGeometry(entries, 300).points.length > 0);
    }
  });
});

describe('nearestPointIndex (a tap picks the nearest point along the time axis)', () => {
  const at = (x: number): ChartPoint => ({ x, y: 50, loggedAt: day(1), weightKg: 80 });
  const points = [at(16), at(100), at(110), at(284)];

  it('is null with no points', () => {
    expect(nearestPointIndex([], 50)).toBeNull();
  });

  it('picks the closest by distance in x, anywhere along the plot', () => {
    expect(nearestPointIndex(points, 0)).toBe(0);
    expect(nearestPointIndex(points, 40)).toBe(0);
    expect(nearestPointIndex(points, 70)).toBe(1);
    expect(nearestPointIndex(points, 106)).toBe(2);
    expect(nearestPointIndex(points, 200)).toBe(3);
    expect(nearestPointIndex(points, 5000)).toBe(3);
  });

  it('takes the earlier point on an exact tie, so the pick is stable', () => {
    expect(nearestPointIndex(points, 105)).toBe(1);
  });

  it('never returns an index outside the points', () => {
    for (let x = -50; x <= 400; x += 7) {
      const index = nearestPointIndex(points, x);
      expect(index).toBeGreaterThanOrEqual(0);
      expect(index).toBeLessThan(points.length);
    }
  });
});

describe('tooltipStart (the tooltip is centred on the point and stays inside the plot)', () => {
  it('is centred on the point when there is room', () => {
    expect(tooltipStart(150, 100, 300)).toBe(100);
  });

  it('is held at the start edge near the start', () => {
    expect(tooltipStart(16, 100, 300)).toBe(0);
  });

  it('is held so its end stays at the end edge near the end', () => {
    expect(tooltipStart(284, 100, 300)).toBe(200);
  });

  it('is never negative, also when the tooltip is wider than the plot, or not measured yet', () => {
    expect(tooltipStart(100, 400, 300)).toBe(0);
    expect(tooltipStart(100, 0, 300)).toBe(100);
    expect(tooltipStart(100, 100, 0)).toBe(0);
  });
});

describe('photoThumbState', () => {
  it('shows the photo when it has an address, also if an earlier attempt failed', () => {
    expect(photoThumbState('https://signed.example/p.jpg', false)).toBe('ready');
    expect(photoThumbState('https://signed.example/p.jpg', true)).toBe('ready');
  });

  it('is failed with no address and a failure, loading with neither', () => {
    expect(photoThumbState(undefined, true)).toBe('failed');
    expect(photoThumbState(undefined, false)).toBe('loading');
  });
});

describe('measurementRowLabel (Epic 36 review)', () => {
  const t = (key: string, options?: Record<string, unknown>) => `${key}|${options?.label}|${options?.value}|${options?.delta ?? ''}`;

  it('says the value before the change, never the visual order of title, change, value', () => {
    expect(measurementRowLabel('Waist', '86 cm', '-1.5 cm', t)).toBe('progress.screen.measurementRowLabel|Waist|86 cm|-1.5 cm');
  });

  it('a row with no change says only the value', () => {
    expect(measurementRowLabel('Waist', '86 cm', null, t)).toBe('progress.screen.measurementRowLabelNoChange|Waist|86 cm|');
  });
});

describe('tooltipStripHeight (Epic 36 review)', () => {
  it('is never under 32 and grows with the font scale, so the scaled tooltip text is not clipped', () => {
    expect(tooltipStripHeight(1)).toBe(32);
    expect(tooltipStripHeight(0.8)).toBe(32);
    expect(tooltipStripHeight(2)).toBeGreaterThanOrEqual(20 * 2 + 8);
    expect(tooltipStripHeight(2)).toBeGreaterThan(tooltipStripHeight(1.3));
  });

  it('treats an unusable scale as 1', () => {
    expect(tooltipStripHeight(Number.NaN)).toBe(32);
    expect(tooltipStripHeight(0)).toBe(32);
  });
});

// Ladder look (2026-12-06): the hero card of Progress, with the real English and French catalogues.
function heroT(lng: 'en' | 'fr') {
  const i18n = createInstance();
  void i18n.init({ lng, fallbackLng: 'en', resources: { en: { translation: en }, fr: { translation: fr } }, interpolation: { escapeValue: false }, initAsync: false });
  return (key: string, options?: Record<string, unknown>) => i18n.t(key, options) as string;
}
const weightEntry = (id: string, weightKg: number | null, loggedAt: string): ProgressEntryRow => ({ id, weightKg, waistCm: null, chestCm: null, hipsCm: null, armsCm: null, thighsCm: null, note: null, loggedAt });

describe('progressHero (the current weight and the change since the start)', () => {
  const two = [weightEntry('a', 80, '2026-11-01T08:00:00.000Z'), weightEntry('b', 78.5, '2026-11-20T08:00:00.000Z')];

  it('shows the current weight and the change since the first weight, in English and in French', () => {
    const en1 = progressHero(two, null, 'lose_weight', 'en', heroT('en'));
    expect(en1.weight).toBe('78.5 kg');
    expect(en1.delta).toBe('-1.5 kg since start');
    expect(en1.deltaRole).toBe('success');
    const fr1 = progressHero(two, null, 'lose_weight', 'fr', heroT('fr'));
    expect(fr1.weight).toBe('78,5 kg');
    expect(fr1.delta).toContain('-1,5 kg');
    expect(fr1.delta).toContain('depuis le début');
  });

  it('never gives the change a danger role: against the goal it is the quiet neutral', () => {
    expect(progressHero(two, null, 'build_muscle', 'en', heroT('en')).deltaRole).toBe('neutral');
    expect(progressHero(two, null, null, 'en', heroT('en')).deltaRole).toBe('neutral');
  });

  it('one weight and no starting weight shows the weight and no change line', () => {
    const hero = progressHero([weightEntry('a', 80, '2026-11-01T08:00:00.000Z')], null, 'lose_weight', 'en', heroT('en'));
    expect(hero.weight).toBe('80 kg');
    expect(hero.delta).toBeNull();
    expect(hero.spoken).toBe('Current weight 80 kg');
  });

  it('one weight with a starting weight still compares them', () => {
    const hero = progressHero([weightEntry('a', 79, '2026-11-01T08:00:00.000Z')], 80, 'lose_weight', 'en', heroT('en'));
    expect(hero.delta).toBe('-1.0 kg since start');
  });

  it('no weight at all says so and draws no numeral; an entry with only a note is not a weight', () => {
    const hero = progressHero([weightEntry('a', null, '2026-11-01T08:00:00.000Z')], null, null, 'en', heroT('en'));
    expect(hero.weight).toBeNull();
    expect(hero.delta).toBeNull();
    expect(hero.spoken).toBe('No weight logged yet');
  });

  it('speaks the weight first and the change after, as one sentence', () => {
    expect(progressHero(two, null, 'lose_weight', 'en', heroT('en')).spoken).toBe('Current weight 78.5 kg. -1.5 kg since start');
  });
});
