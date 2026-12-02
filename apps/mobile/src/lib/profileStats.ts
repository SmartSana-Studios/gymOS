import type { GetMyEngagementResult } from '@/services/engagement';

/**
 * Story 36.2 (MA-12, UX-DR42; EXPERIENCE `stat-numeral` "MA-12 strip"): the Profile stat strip as data. Up to three numerals, in the order streak weeks, weekly goal in days,
 * badges earned, each with its caption and its spoken form, all from values Profile already holds (the `getMyEngagement` result it already reads, the weekly goal row, the
 * badge rows): no new read. A value that does not exist is left out and never shown as "0": no run, no goal read yet, no badge. The whole strip is absent (an empty list)
 * when the engagement area is off for this member. Pure: no React, no I/O; the words come through `t`.
 */

export type StatKey = 'streak' | 'goal' | 'badges';

export interface ProfileStat {
  key: StatKey;
  value: number;
  caption: string;
  /** What a screen reader says ("4 weeks in a row"); the digits alone read badly. */
  spoken: string;
}

type Translate = (key: string, options?: Record<string, unknown>) => string;

export interface ProfileStatsInput {
  engagementEnabled: boolean;
  /** `engagement.streakWeeks`: the settled streak, null when no run is active. */
  streakWeeks: number | null;
  /** The weekly goal in force, in days. */
  goalDays: number | null;
  /** How many badges are earned, null while the rows are unknown. */
  badgesEarned: number | null;
  t: Translate;
}

/** A value that exists: a whole number of at least 1. Null, 0, a fraction, NaN, Infinity and a negative number do not. */
function exists(value: number | null): value is number {
  return value !== null && Number.isInteger(value) && value >= 1;
}

export function profileStats({ engagementEnabled, streakWeeks, goalDays, badgesEarned, t }: ProfileStatsInput): ProfileStat[] {
  if (!engagementEnabled) return [];
  const stats: ProfileStat[] = [];
  if (exists(streakWeeks)) {
    stats.push({ key: 'streak', value: streakWeeks, caption: t('home.hero.weeksCaption', { count: streakWeeks }), spoken: t('engage.streak.weeks', { count: streakWeeks }) });
  }
  if (exists(goalDays)) {
    stats.push({ key: 'goal', value: goalDays, caption: t('profile.stats.goalCaption', { count: goalDays }), spoken: t('profile.stats.goalSpoken', { count: goalDays }) });
  }
  if (exists(badgesEarned)) {
    stats.push({ key: 'badges', value: badgesEarned, caption: t('profile.stats.badgesCaption', { count: badgesEarned }), spoken: t('profile.stats.badgesSpoken', { count: badgesEarned }) });
  }
  return stats;
}

/** The streak weeks Profile holds after a live `getMyEngagement` read: the server's word when it answers (the settled streak, or none for a dark area or a non-member), and
 * what is showing when the read fails, so a transient failure neither hides a visible number nor shows a stale one as new. */
export function streakWeeksAfterRead(current: number | null, result: GetMyEngagementResult): number | null {
  if (result.status === 'success') return result.engagement.streakWeeks;
  if (result.status === 'unavailable') return null;
  return current;
}
