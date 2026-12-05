import type { HomeEngagementView } from '@/lib/weeklyRing';
import type { TFn } from '@/lib/weeklyGoalSheet';
import type { Engagement } from '@/services/engagement';

/** Story 31.4: the one line Home keeps for the engagement area, "3-week streak" or "1 of 3 this week", which opens the Streak tab. Pure: the numbers are the
 * server's row (`streakWeeks`, `visitsThisWeek`, `goal`), the words are the locale's, and the rule for "a streak is active" is the ring card's own (the
 * view's `streak.kind === 'chip'`, so the line and the card never disagree). Null for every face but a card (hidden, dark, loading, error): no line then. */
export interface HomeStreakLineView {
  text: string;
  /** The same sentence for a screen reader. */
  accessibilityLabel: string;
}

/** Story 34.4 (UX-DR39): the streak weeks the hero draws as its numeral, or null. The one rule for "a streak is on show": a card view whose streak is a chip and
 * whose weeks are a whole number, at least 1. Never 0, never a negative, fractional, NaN or infinite count. The caller passes null for the numeral when the engagement gate is off. */
export function homeStreakNumeral(view: HomeEngagementView, engagement: Engagement | null): number | null {
  if (view.kind !== 'card' || !engagement) return null;
  const weeks = engagement.streakWeeks ?? 0;
  return view.streak.kind === 'chip' && Number.isInteger(weeks) && weeks >= 1 ? weeks : null;
}

export function buildHomeStreakLine(view: HomeEngagementView, engagement: Engagement | null, t: TFn): HomeStreakLineView | null {
  if (view.kind !== 'card' || !engagement) return null;
  const weeks = homeStreakNumeral(view, engagement);
  const text =
    weeks !== null
      ? t('engage.home.line.streak', { count: weeks })
      : t('engage.home.line.week', { done: view.ring.accessibilityValue.now, goal: view.ring.goal });
  return { text, accessibilityLabel: text };
}
