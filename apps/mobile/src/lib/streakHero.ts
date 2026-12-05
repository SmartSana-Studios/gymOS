import { homeStreakNumeral } from '@/lib/homeStreakLine';
import type { ResolvedColors } from '@/lib/themeResolve';
import type { TFn } from '@/lib/weeklyGoalSheet';
import type { HomeEngagementView, SegmentKind } from '@/lib/weeklyRing';
import type { Engagement } from '@/services/engagement';

/** Story 35.4 (MA-24 upper half, UX-DR43, UX-DR104, UX-DR159): the pure part of the Streak tab's hero block. It re-expresses numbers the ring view and the
 * engagement row already hold and decides nothing new: the numeral is Home's own (`homeStreakNumeral`, never re-derived), the words without a numeral are the sentence
 * Home's line uses, and the look of a week bar is a rule a test can run. No I/O and no date work. */

/** What the block draws. `numeral` set: the weeks-in-a-row numeral on the photo with `caption` under it. `numeral` null: `spoken` is on the photo instead.
 * `spoken` is the block's one sentence either way. */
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

/** One bar of the week card, one per visit of the goal. */
export interface WeekBarLook {
  readonly backgroundColor: string;
  readonly borderColor: string;
  readonly borderWidth: number;
  readonly borderStyle: 'solid' | 'dashed';
}

/** A done visit is a bar in the gym colour. A bar still to do has a solid `border-strong` outline (3:1 on the card) and one waiting to sync a dashed one on the
 * accent wash: the wash alone can be as faint as the empty bar for a dark gym colour, so the outline is what tells them apart. Every bar has the same border width,
 * so none changes size. */
export function weekBarLook(kind: SegmentKind, colors: ResolvedColors, accent: { readonly fill: string; readonly muted: string }): WeekBarLook {
  if (kind === 'filled' || kind === 'success') return { backgroundColor: accent.fill, borderColor: accent.fill, borderWidth: 1, borderStyle: 'solid' };
  const waiting = kind === 'dashed';
  return { backgroundColor: waiting ? accent.muted : colors.surfaceRaised, borderColor: colors.borderStrong, borderWidth: 1, borderStyle: waiting ? 'dashed' : 'solid' };
}
