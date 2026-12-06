import { formatDelta, formatMeasurement } from '@/lib/progressFormat';
import type { ProgressEntryRow, ProgressScreenData } from '@/services/progress';

/**
 * The pure view logic of the Progress screen (Story 36.4): the calculations that used to live inside `app/progress/index.tsx`, moved as the same text so a test can pin
 * them and the redesign of Story 36.5 cannot change a number or a rule by accident. Nothing here reads React, a theme, a service or the network: the screen passes the
 * entries in and draws what comes out. `formatDelta` and `formatMeasurement` stay in `lib/progressFormat.ts` (Story 33.2).
 *
 * Story 36.5 removed `formatChartDate` (the last raw date call of the screen: the dates are `formatShortDate` of `lib/localeFormat.ts` now) and added the rules the redesigned
 * chart and photo grid need: `summarizeChart`, `nearestPointIndex`, `tooltipStart` and `photoThumbState`.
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

/** Epic 36 review: the tooltip strip above the weight plot. The tooltip text scales with the font, so a fixed 32 pt strip clipped it at a large font; the strip is at least
 * 32 and grows with the one `body-small` line (20 pt times the font scale) plus its 4 pt vertical padding twice and 4 pt of air. The gutter's top margin uses the same value, so the
 * axis labels stay level with the gridlines. */
export const TOOLTIP_STRIP_MIN = 32;
export function tooltipStripHeight(fontScale: number): number {
  const scale = Number.isFinite(fontScale) && fontScale > 1 ? fontScale : 1;
  return Math.max(TOOLTIP_STRIP_MIN, Math.ceil(20 * scale) + 8 + 4);
}

/** Epic 36 review: what a screen reader says for a measurement row, value first and the change after it ("Waist 86 cm, change -1.5 cm"), instead of the visual order
 * (title, change, value) which read as "Waist, -1.5 cm, 86 cm". `value` and `delta` are the text already formatted for the row; a row with no change says only the value. */
export function measurementRowLabel(label: string, value: string, delta: string | null, t: (key: string, options?: Record<string, unknown>) => string): string {
  return delta === null ? t('progress.screen.measurementRowLabelNoChange', { label, value }) : t('progress.screen.measurementRowLabel', { label, value, delta });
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

export interface ChartSummary {
  first: number;
  latest: number;
  /** Latest minus first. */
  change: number;
  lowest: number;
  highest: number;
  firstAt: string;
  lastAt: string;
}

/** What the chart says in words (its one sentence for assistive technology, its axis): the first and the latest weight on the line, their change, the two extremes and the
 * first and last time. Null under two weights, exactly when `buildWeightChartGeometry` draws no line. The change is not `summarizeWeight`'s `deltaKg`: that one starts from
 * the member's starting weight, this one from the first point the chart shows. */
export function summarizeChart(entries: ProgressEntryRow[]): ChartSummary | null {
  const weightEntries = entries.filter((entry): entry is ProgressEntryRow & { weightKg: number } => entry.weightKg != null);
  if (weightEntries.length < 2) return null;
  const weights = weightEntries.map((entry) => entry.weightKg);
  const first = weightEntries[0];
  const last = weightEntries[weightEntries.length - 1];
  return {
    first: first.weightKg,
    latest: last.weightKg,
    change: last.weightKg - first.weightKg,
    lowest: Math.min(...weights),
    highest: Math.max(...weights),
    firstAt: first.loggedAt,
    lastAt: last.loggedAt,
  };
}

/** A tap on the plot picks the point nearest along the time axis (DESIGN "weight-chart": every point has the 44 pt hit area, so the whole plot is the target and no tap
 * misses). The earlier point wins an exact tie. Null with no points. */
export function nearestPointIndex(points: ChartPoint[], x: number): number | null {
  let best: number | null = null;
  let bestDistance = Infinity;
  for (let index = 0; index < points.length; index += 1) {
    const distance = Math.abs(points[index].x - x);
    if (distance < bestDistance) {
      best = index;
      bestDistance = distance;
    }
  }
  return best;
}

/** Where the tooltip starts: centred on the point, held inside the plot, never below 0 (also when the tooltip is wider than the plot, or not measured yet). */
export function tooltipStart(pointX: number, tooltipWidth: number, plotWidth: number): number {
  const room = Math.max(0, plotWidth - tooltipWidth);
  return Math.min(room, Math.max(0, pointX - tooltipWidth / 2));
}

export type PhotoThumbState = 'ready' | 'failed' | 'loading';

/** What a photo thumbnail draws: the photo when it has a signed address (even if an earlier attempt failed: the address came back), the failure glyph when the address could
 * not be had, a placeholder while it is still being asked for. */
export function photoThumbState(uri: string | undefined, failed: boolean): PhotoThumbState {
  if (uri) return 'ready';
  return failed ? 'failed' : 'loading';
}

export type ProgressHeroT = (key: string, options?: Record<string, unknown>) => string;

/** What the Progress hero card shows (Ladder look, 2026-12-06). */
export interface ProgressHeroView {
  /** "Current weight". */
  label: string;
  /** The current weight as written ("72.4 kg"), or null when none is logged yet (the card then says `noWeight` and draws no numeral). */
  weight: string | null;
  noWeight: string;
  /** "+1.5 kg since start", or null with fewer than two weights to compare (one weight shows no change line). */
  delta: string | null;
  /** The change's role: success only toward the goal, else neutral; never danger. */
  deltaRole: DeltaRole;
  /** The whole card as one sentence for a screen reader (the weight first, then the change). */
  spoken: string;
}

/** The hero of Progress: the current weight and the change since the start, from `summarizeWeight`. The words and the colour rule are the ones the old weight block used, moved
 * here as the same text. With one logged weight and no starting weight there is nothing to compare, so the card shows the weight and no change line (it would read "0 kg"). */
export function progressHero(entries: ProgressEntryRow[], startingWeightKg: number | null | undefined, goal: ProgressScreenData['goal'], language: string, t: ProgressHeroT): ProgressHeroView {
  const { currentWeight, deltaKg: rawDelta } = summarizeWeight(entries, startingWeightKg);
  const weightCount = entries.filter((entry) => entry.weightKg != null).length;
  const deltaKg = startingWeightKg == null && weightCount < 2 ? null : rawDelta;
  const weight = currentWeight != null ? formatMeasurement(currentWeight, 'kg', language) : null;
  const delta = deltaKg != null ? t('progress.screen.sinceStart', { delta: formatDelta(deltaKg, 'kg', language) }) : null;
  const label = t('progress.screen.currentWeightLabel');
  const noWeight = t('progress.screen.noWeightYet');
  const spoken = [weight != null ? `${label} ${weight}` : noWeight, delta].filter((part): part is string => part !== null && part !== '').join('. ');
  return { label, weight, noWeight, delta, deltaRole: resolveDeltaColor(goal, deltaKg), spoken };
}
