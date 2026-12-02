import type { ProgressEntryRow, ProgressScreenData } from '@/services/progress';

/**
 * The pure view logic of the Progress screen (Story 36.4): the calculations that used to live inside `app/progress/index.tsx`, moved as the same text so a test can pin
 * them and the redesign of Story 36.5 cannot change a number or a rule by accident. Nothing here reads React, a theme, a service or the network: the screen passes the
 * entries in and draws what comes out. `formatDelta` and `formatMeasurement` stay in `lib/progressFormat.ts` (Story 33.2).
 */

export const MEASUREMENT_FIELDS: { key: 'waistCm' | 'chestCm' | 'hipsCm' | 'armsCm' | 'thighsCm'; labelKey: string }[] = [
  { key: 'waistCm', labelKey: 'progress.screen.waistLabel' },
  { key: 'chestCm', labelKey: 'progress.screen.chestLabel' },
  { key: 'hipsCm', labelKey: 'progress.screen.hipsLabel' },
  { key: 'armsCm', labelKey: 'progress.screen.armsLabel' },
  { key: 'thighsCm', labelKey: 'progress.screen.thighsLabel' },
];

export const CHART_HEIGHT = 160;
export const CHART_PADDING = 16;

export function formatChartDate(value: string, locale: string): string {
  return new Date(value).toLocaleDateString(locale, { dateStyle: 'medium' });
}

export interface ChartPoint {
  x: number;
  y: number;
  loggedAt: string;
  weightKg: number;
}

// Story 10.3 Task 5: this codebase has no charting library anywhere
// (confirmed via `grep -iE "chart|victory|skia|svg" apps/mobile/package.json`
// returning zero matches before this story) -- EXPERIENCE.md MA-15
// explicitly leaves the choice to the implementer, "no new dependency
// mandated." `react-native-svg` was added (`npx expo install`, letting Expo
// resolve the SDK-57-compatible version) and this draws a single polyline +
// tappable point markers directly, rather than pulling in a full charting
// library for one simple line series. Recorded in docs/decisions.md.
export function buildWeightChartGeometry(entries: ProgressEntryRow[], width: number): { path: string; points: ChartPoint[] } {
  const weightEntries = entries.filter((entry): entry is ProgressEntryRow & { weightKg: number } => entry.weightKg != null);
  if (weightEntries.length < 2) return { path: '', points: [] };

  const times = weightEntries.map((entry) => new Date(entry.loggedAt).getTime());
  const weights = weightEntries.map((entry) => entry.weightKg);
  const minTime = Math.min(...times);
  const maxTime = Math.max(...times);
  const minWeight = Math.min(...weights);
  const maxWeight = Math.max(...weights);
  const timeSpan = maxTime - minTime || 1;
  const weightSpan = maxWeight - minWeight || 1;
  const innerWidth = width - CHART_PADDING * 2;
  const innerHeight = CHART_HEIGHT - CHART_PADDING * 2;

  const points: ChartPoint[] = weightEntries.map((entry, index) => ({
    x: CHART_PADDING + ((times[index] - minTime) / timeSpan) * innerWidth,
    y: CHART_PADDING + innerHeight - ((entry.weightKg - minWeight) / weightSpan) * innerHeight,
    loggedAt: entry.loggedAt,
    weightKg: entry.weightKg,
  }));

  const path = points.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`).join(' ');
  return { path, points };
}

export interface MeasurementRow {
  key: string;
  label: string;
  latest: number;
  delta: number | null;
}

export function buildMeasurementRows(entries: ProgressEntryRow[], t: (key: string) => string): MeasurementRow[] {
  const rows: MeasurementRow[] = [];
  for (const field of MEASUREMENT_FIELDS) {
    const values = entries.map((entry) => entry[field.key]).filter((value): value is number => value != null);
    if (values.length < 2) continue;
    const latest = values[values.length - 1];
    const previous = values[values.length - 2];
    rows.push({ key: field.key, label: t(field.labelKey), latest, delta: latest - previous });
  }
  return rows;
}

/** The two roles the delta can take. There is no third: the delta is never red. The screen maps `success` to the success status text and `neutral` to the quiet one. */
export type DeltaRole = 'success' | 'neutral';

// EXPERIENCE.md:924 "never red on this screen" -- the role is `success` or
// `neutral`, and the screen maps it to the existing green/gray status tokens
// (STATUS_COLORS.active and STATUS_COLORS.no_plan) rather than inventing new
// ones. `build_muscle` reads a weight *increase* as "toward goal" -- this
// schema's only numeric trend is body weight (no muscle-mass/body-fat metric
// exists), an imperfect but the only available proxy; recorded in the story's
// Dev Notes ("Why build_muscle Maps to a Weight Increase").
export function resolveDeltaColor(goal: ProgressScreenData['goal'], deltaKg: number | null): DeltaRole {
  if (deltaKg == null) return 'neutral';
  if (goal === 'lose_weight') return deltaKg < 0 ? 'success' : 'neutral';
  if (goal === 'build_muscle') return deltaKg > 0 ? 'success' : 'neutral';
  return 'neutral';
}

export interface WeightSummary {
  currentWeight: number | null;
  baselineWeight: number | null;
  deltaKg: number | null;
}

/** The current weight (the latest entry with a weight), the baseline (the starting weight when the member set one, else the first weight) and the change between them. */
export function summarizeWeight(entries: ProgressEntryRow[], startingWeightKg: number | null | undefined): WeightSummary {
  const weightEntries = entries.filter((entry): entry is ProgressEntryRow & { weightKg: number } => entry.weightKg != null);
  const currentWeight = weightEntries.length > 0 ? weightEntries[weightEntries.length - 1].weightKg : null;
  const baselineWeight = startingWeightKg ?? (weightEntries.length > 0 ? weightEntries[0].weightKg : null);
  const deltaKg = currentWeight != null && baselineWeight != null ? currentWeight - baselineWeight : null;
  return { currentWeight, baselineWeight, deltaKg };
}
