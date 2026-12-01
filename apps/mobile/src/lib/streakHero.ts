import { homeStreakNumeral } from '@/lib/homeStreakLine';
import { amountFit } from '@/lib/numeralFit';
import type { TFn } from '@/lib/weeklyGoalSheet';
import { RING_DIAMETER, shouldStack, type HomeEngagementView } from '@/lib/weeklyRing';
import type { Engagement } from '@/services/engagement';

/** Story 35.4 (MA-24 upper half, UX-DR21, UX-DR43, UX-DR104, UX-DR159): the pure part of the Streak tab's hero block. It re-expresses numbers the ring view and the
 * engagement row already hold and decides nothing new: the numeral is Home's own (`homeStreakNumeral`, never re-derived), the ring-only words are the sentence Home's
 * line uses, and the layout and the ring sweep are rules a test can run. No I/O and no date work. */

/** What the block draws. `numeral` set: the weeks-in-a-row numeral with `caption` under it and the ring at the end. `numeral` null: the ring alone, with
 * `ringCentre` and `ringOf` inside it and `spoken` as the caption. `spoken` is the block's one sentence either way. */
export interface StreakHeroView {
  /** The streak weeks, a whole number of 1 or more; null for zero, `best`, `firstWeek`, `none` and any malformed count. */
  numeral: number | null;
  /** `engage.streak.weeksCaption` ("weeks in a row"); null without a numeral. */
  caption: string | null;
  /** The numeral's spoken form ("12 weeks in a row"), or without a numeral the Home line's sentence ("1 of 3 this week"). */
  spoken: string;
  /** Without a numeral: the visits this week inside the ring, capped at the goal as the ring's own value is. */
  ringCentre: string | null;
  /** Without a numeral: "of 3". */
  ringOf: string | null;
  /** The first-week sentence, drawn as the streak chip. */
  chip: string | null;
  /** "Best: n weeks", drawn as a muted line. */
  best: string | null;
}

export function buildStreakHero(view: HomeEngagementView, engagement: Engagement | null, t: TFn): StreakHeroView | null {
  if (view.kind !== 'card') return null;
  const numeral = homeStreakNumeral(view, engagement);
  const { streak, ring } = view;
  const chip = streak.kind === 'firstWeek' ? streak.label : null;
  const best = streak.kind === 'best' ? streak.label : null;
  if (numeral !== null) {
    return { numeral, caption: t('engage.streak.weeksCaption', { count: numeral }), spoken: t('engage.streak.weeks', { count: numeral }), ringCentre: null, ringOf: null, chip, best };
  }
  const done = ring.accessibilityValue.now;
  return {
    numeral: null,
    caption: null,
    spoken: t('engage.home.line.week', { done, goal: ring.goal }),
    ringCentre: String(done),
    ringOf: t('engage.streak.ringOf', { goal: ring.goal }),
    chip,
    best,
  };
}

/** The block's side margins and the gap between the numeral and the ring, in points. */
const SCREEN_MARGIN = 16;
const NUMERAL_RING_GAP = 16;

/** The numeral sits beside the ring ("row") unless the window is narrow or the text large (`shouldStack`, the ring card's own rule) or the weeks would not fit in
 * the width left beside the ring (`amountFit`, digits only), in which case the ring goes under the numeral ("stacked"). Without a numeral there is nothing to fit. */
export function streakHeroLayout(width: number, fontScale: number, weeks: number | null): 'row' | 'stacked' {
  if (shouldStack(width, fontScale)) return 'stacked';
  if (weeks === null) return 'row';
  const available = width - SCREEN_MARGIN * 2 - RING_DIAMETER - NUMERAL_RING_GAP;
  const fit = amountFit({ digits: String(weeks).length, separators: 0, fontScale, availableWidth: available });
  return fit.fits ? 'row' : 'stacked';
}

/** The 0 to 1 opacity of the fill on segment `index` while the ring sweeps at `progress` (0 to 1). The `filledCount` segments that carry a fill appear in
 * order, the first from 0 at the start of the sweep and the last to 1 at its end; a segment with no fill is 0 whatever the progress, and every filled one is 1
 * at progress 1. A worklet: it runs on the UI thread inside the ring's animated props. */
export function ringReveal(progress: number, index: number, filledCount: number): number {
  'worklet';
  if (!(filledCount > 0) || !(index >= 0) || index >= filledCount) return 0;
  if (!(progress > 0)) return 0;
  if (progress >= 1) return 1;
  const position = progress * filledCount - index;
  return position <= 0 ? 0 : position >= 1 ? 1 : position;
}
