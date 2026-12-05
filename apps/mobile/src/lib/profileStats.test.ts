import { describe, expect, it } from 'vitest';

import type { Engagement, GetMyEngagementResult } from '@/services/engagement';

import { profileStats, streakWeeksAfterRead, type ProfileStatsInput } from './profileStats';

// Story 36.2: every row of the spec's I/O matrix for the stat strip. The words are catalogue keys, so a fake `t` that echoes the key and the count proves which key each
// stat uses and that the count is the value.

const t = (key: string, options?: Record<string, unknown>) => `${key}|${String(options?.count)}`;

const BASE: ProfileStatsInput = { engagementEnabled: true, streakWeeks: 4, goalDays: 3, badgesEarned: 2, t };
const stats = (patch: Partial<ProfileStatsInput>) => profileStats({ ...BASE, ...patch });
const keys = (patch: Partial<ProfileStatsInput>) => stats(patch).map((stat) => stat.key);

describe('profileStats', () => {
  it('shows the three stats in the order streak, goal, badges, with their captions and spoken forms', () => {
    expect(stats({})).toEqual([
      { key: 'streak', value: 4, caption: 'home.hero.weeksCaption|4', spoken: 'engage.streak.weeks|4' },
      { key: 'goal', value: 3, caption: 'profile.stats.goalCaption|3', spoken: 'profile.stats.goalSpoken|3' },
      { key: 'badges', value: 2, caption: 'profile.stats.badgesCaption|2', spoken: 'profile.stats.badgesSpoken|2' },
    ]);
  });

  it('leaves out the streak when there is no run, never showing 0', () => {
    expect(keys({ streakWeeks: null })).toEqual(['goal', 'badges']);
    expect(keys({ streakWeeks: 0 })).toEqual(['goal', 'badges']);
  });

  it('leaves out the goal before it is read and the badges while none is earned or the rows are unknown', () => {
    expect(keys({ goalDays: null })).toEqual(['streak', 'badges']);
    expect(keys({ badgesEarned: 0 })).toEqual(['streak', 'goal']);
    expect(keys({ badgesEarned: null })).toEqual(['streak', 'goal']);
  });

  it('is empty when no value exists, so the strip is absent', () => {
    expect(stats({ streakWeeks: null, goalDays: null, badgesEarned: null })).toEqual([]);
    expect(stats({ streakWeeks: 0, goalDays: null, badgesEarned: 0 })).toEqual([]);
  });

  it('is empty whatever the values are when the engagement area is off', () => {
    expect(stats({ engagementEnabled: false })).toEqual([]);
  });

  it('leaves out a value that is not a whole number of at least 1', () => {
    for (const bad of [2.5, Number.NaN, Number.POSITIVE_INFINITY, -1]) {
      expect(keys({ streakWeeks: bad, goalDays: bad, badgesEarned: bad }), String(bad)).toEqual([]);
    }
  });
});

function engagement(streakWeeks: number | null): Engagement {
  return { streakWeeks } as Engagement;
}

describe('streakWeeksAfterRead', () => {
  it('takes the server value on success, including no run', () => {
    expect(streakWeeksAfterRead(2, { status: 'success', engagement: engagement(5) })).toBe(5);
    expect(streakWeeksAfterRead(2, { status: 'success', engagement: engagement(null) })).toBeNull();
  });

  it('clears for a dark area or a non-member and keeps what shows after a failed read', () => {
    const unavailable: GetMyEngagementResult = { status: 'unavailable' };
    const failed: GetMyEngagementResult = { status: 'error' };
    expect(streakWeeksAfterRead(2, unavailable)).toBeNull();
    expect(streakWeeksAfterRead(2, failed)).toBe(2);
    expect(streakWeeksAfterRead(null, failed)).toBeNull();
  });
});
