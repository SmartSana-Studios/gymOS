import { createInstance } from 'i18next';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';

import en from '@/locales/en.json';
import fr from '@/locales/fr.json';
import type { Engagement } from '@/services/engagement';

import { buildHomeStreakLine, homeStreakNumeral } from './homeStreakLine';
import { buildStreakHero, ringReveal, streakHeroLayout } from './streakHero';
import type { TFn } from './weeklyGoalSheet';
import { buildHomeEngagementView, buildSegments, shouldStack, type HomeEngagementInput } from './weeklyRing';

// The storage module is mocked (vitest hoists this above the imports): weeklyRing.ts imports it for the device cache.
vi.mock('@react-native-async-storage/async-storage', () => ({ default: { getItem: vi.fn(async () => null), setItem: vi.fn() } }));

// Story 35.4: the Streak tab's hero block as pure rules, against the fixtures `weeklyRing.test.ts` uses, in both languages through real i18next.

function makeT(lng: 'en' | 'fr'): TFn {
  const i18n = createInstance();
  void i18n.init({ lng, fallbackLng: 'en', resources: { en: { translation: en }, fr: { translation: fr } }, interpolation: { escapeValue: false }, initAsync: false });
  return (key, options) => i18n.t(key, options) as string;
}

// Wednesday 25 Nov 2026 in Africa/Douala (UTC+1): the gym's day runs 23:00Z to 23:00Z. 17:00Z is six hours before the day ends.
const SERVER_NOW = '2026-11-25T17:00:00+00:00';
const DAY_STARTS = '2026-11-24T23:00:00+00:00';
const DAY_ENDS = '2026-11-25T23:00:00+00:00';
const NOW_MS = Date.parse(SERVER_NOW);

const ROW: Engagement = {
  enabled: true,
  gymToday: '2026-11-25',
  weekStart: '2026-11-23',
  weekEnd: '2026-11-29',
  inReleaseWeek: false,
  goal: 3,
  goalIsDefault: false,
  pendingGoal: null,
  pendingEffectiveWeek: null,
  visitsThisWeek: 2,
  goalMet: false,
  visitedToday: false,
  streakWeeks: 5,
  streakIfMet: null,
  bestStreakWeeks: 8,
  hasSettledWeek: true,
  daysLeftInWeek: 5,
  visitsNeeded: 1,
  atRiskWeekly: false,
  atRiskDaily: false,
  dailyRun: null,
  shieldsHeld: 0,
  comebackState: 'none',
  dayStartsAt: DAY_STARTS,
  dayEndsAt: DAY_ENDS,
  serverNow: SERVER_NOW,
  needsSettle: false,
  shieldEveryWeeks: 4,
  shieldCap: 2,
  weeksToNextShield: 3,
  savedWeekStart: null,
  savedWeekStreak: null,
  shieldEarnedWeek: null,
  comebackVisitsDone: 0,
  comebackVisitsGoal: 3,
  comebackWindowDays: 10,
  comebackWindowStart: null,
  comebackWindowEndsOn: null,
  pendingMilestone: null,
};

function input(over: Partial<Omit<HomeEngagementInput, 'snapshot'>> & { row?: Partial<Engagement>; fromCache?: boolean; fetchedAtDeviceMs?: number } = {}): HomeEngagementInput {
  const { row, fromCache, fetchedAtDeviceMs, ...rest } = over;
  return {
    snapshot: { engagement: { ...ROW, ...row }, fetchedAtDeviceMs: fetchedAtDeviceMs ?? NOW_MS, fromCache: fromCache ?? false },
    dark: false,
    busy: false,
    skeletonExpired: false,
    cachedEnabled: null,
    loadFailed: false,
    offline: false,
    settleFailed: false,
    queuedScanTimes: [],
    goalHintSeen: true,
    shieldSeen: new Set<string>(),
    deviceNowMs: NOW_MS,
    t: makeT('en'),
    language: 'en',
    ...rest,
  };
}


function rowOf(over: Parameters<typeof input>[0] = {}): Engagement {
  return { ...ROW, ...over.row };
}

function hero(over: Parameters<typeof input>[0] = {}, lng: 'en' | 'fr' = 'en') {
  const t = makeT(lng);
  const v = buildHomeEngagementView(input({ ...over, t }));
  return buildStreakHero(v, rowOf(over), t);
}

describe('buildStreakHero: the numeral', () => {
  it('a streak of 3 weeks: the numeral 3, the plural caption, the spoken sentence, no ring words', () => {
    const h = hero({ row: { streakWeeks: 3 } });
    expect(h).toEqual({ numeral: 3, caption: 'weeks in a row', spoken: '3 weeks in a row', ringCentre: null, ringOf: null, chip: null, best: null });
  });

  it('one week is the numeral 1 and the singular caption ("First week done" stays in the card label, not in the block)', () => {
    const h = hero({ row: { streakWeeks: 1 } });
    expect(h?.numeral).toBe(1);
    expect(h?.caption).toBe('week in a row');
    expect(h?.spoken).toBe('1 week in a row');
    expect(h?.chip).toBeNull();
  });

  it('French uses the catalogue plural', () => {
    const h = hero({ row: { streakWeeks: 12 } }, 'fr');
    expect(h?.numeral).toBe(12);
    expect(h?.caption).toBe("semaines d'affilée");
    expect(h?.spoken).toBe("12 semaines d'affilée");
  });

  it('the numeral is exactly what Home shows for the same row, for every streak shape', () => {
    const rows: Partial<Engagement>[] = [
      { streakWeeks: 5 },
      { streakWeeks: 1 },
      { streakWeeks: 0, bestStreakWeeks: 8 },
      { streakWeeks: 0, bestStreakWeeks: 0 },
      { streakWeeks: null },
      { hasSettledWeek: false, streakWeeks: 0, bestStreakWeeks: 0 },
      { inReleaseWeek: true, streakWeeks: 5 },
      { streakWeeks: 12 },
    ];
    for (const row of rows) {
      const t = makeT('en');
      const v = buildHomeEngagementView(input({ row, t }));
      const engagement = rowOf({ row });
      expect(buildStreakHero(v, engagement, t)?.numeral, JSON.stringify(row)).toBe(homeStreakNumeral(v, engagement));
    }
  });

  it('never a numeral for zero, a negative, NaN, a fraction or an absent row', () => {
    for (const streakWeeks of [0, -1, Number.NaN, 2.5, Number.POSITIVE_INFINITY]) {
      const t = makeT('en');
      const v = buildHomeEngagementView(input({ row: { streakWeeks, bestStreakWeeks: 0 }, t }));
      const h = buildStreakHero(v, rowOf({ row: { streakWeeks } }), t);
      expect(h?.numeral === null || (h?.numeral ?? 0) >= 1, String(streakWeeks)).toBe(true);
      if (!Number.isInteger(streakWeeks) || streakWeeks < 1) expect(h?.numeral, String(streakWeeks)).toBeNull();
    }
    const t = makeT('en');
    expect(buildStreakHero(buildHomeEngagementView(input({ t })), null, t)?.numeral).toBeNull();
  });
});

describe('buildStreakHero: no streak, the ring carries the block', () => {
  it('1 of 3: centre 1, "of 3", the Home sentence, no numeral', () => {
    const h = hero({ row: { visitsThisWeek: 1, hasSettledWeek: false, streakWeeks: 0, bestStreakWeeks: 0, visitsNeeded: 2 } });
    expect(h).toMatchObject({ numeral: null, caption: null, ringCentre: '1', ringOf: 'of 3', spoken: '1 of 3 this week', chip: 'Close your ring to start your streak.', best: null });
  });

  it('the words equal buildHomeStreakLine().text for the same row, in both languages', () => {
    for (const lng of ['en', 'fr'] as const) {
      for (const row of [{ streakWeeks: 0, bestStreakWeeks: 0, visitsThisWeek: 1 }, { streakWeeks: 0, bestStreakWeeks: 8 }, { hasSettledWeek: false, streakWeeks: 0, bestStreakWeeks: 0 }]) {
        const t = makeT(lng);
        const v = buildHomeEngagementView(input({ row, t, language: lng }));
        const engagement = rowOf({ row });
        expect(buildStreakHero(v, engagement, t)?.spoken).toBe(buildHomeStreakLine(v, engagement, t)?.text);
      }
    }
  });

  it('French "sur 3"', () => {
    const h = hero({ row: { streakWeeks: 0, bestStreakWeeks: 0 } }, 'fr');
    expect(h?.ringOf).toBe('sur 3');
    expect(h?.spoken).toBe('2 sur 3 cette semaine');
  });

  it('the centre is the visits capped at the goal, as the ring value is', () => {
    const h = hero({ row: { visitsThisWeek: 5, goalMet: true, visitsNeeded: 0, streakWeeks: 0, bestStreakWeeks: 0, streakIfMet: null } });
    expect(h?.ringCentre).toBe('3');
    expect(h?.spoken).toBe('3 of 3 this week');
    expect(h?.numeral).toBeNull();
  });

  it('best draws the muted line only for the best kind; the chip only for the first-week kind; none draws neither', () => {
    expect(hero({ row: { streakWeeks: 0, bestStreakWeeks: 8 } })).toMatchObject({ numeral: null, best: 'Best: 8 weeks', chip: null });
    expect(hero({ row: { hasSettledWeek: false, streakWeeks: 0, bestStreakWeeks: 0 } })).toMatchObject({ chip: 'Close your ring to start your streak.', best: null });
    expect(hero({ row: { streakWeeks: 0, bestStreakWeeks: 0 } })).toMatchObject({ chip: null, best: null });
    expect(hero({ row: { inReleaseWeek: true, streakWeeks: 0, bestStreakWeeks: 0, hasSettledWeek: false } })).toMatchObject({ chip: null, best: null, numeral: null });
  });

  it('a met goal with no streak is the ring alone with the full centre', () => {
    const h = hero({ row: { visitsThisWeek: 3, goalMet: true, visitsNeeded: 0, streakWeeks: 0, bestStreakWeeks: 0, streakIfMet: null } });
    expect(h).toMatchObject({ numeral: null, ringCentre: '3', ringOf: 'of 3', chip: null, best: null });
  });

  it('draws no zero, no "0 weeks" and no days-in-a-row sentence anywhere, for any streak shape', () => {
    for (const row of [{ streakWeeks: 0, bestStreakWeeks: 0, visitsThisWeek: 1 }, { streakWeeks: 0, bestStreakWeeks: 8, visitsThisWeek: 1 }, { streakWeeks: 4, visitsThisWeek: 1 }]) {
      const h = hero({ row });
      const words = [h?.caption, h?.spoken, h?.ringOf, h?.chip, h?.best].filter(Boolean).join(' | ');
      expect(words).not.toMatch(/\b0 weeks|days in a row|day in a row|jours d'affilée/);
      expect(h?.numeral === 0).toBe(false);
    }
  });
});

describe('buildStreakHero: faces', () => {
  it('is null for hidden, skeleton and error', () => {
    const t = makeT('en');
    expect(buildStreakHero({ kind: 'hidden' }, ROW, t)).toBeNull();
    expect(buildStreakHero({ kind: 'skeleton', title: 'x' }, ROW, t)).toBeNull();
    expect(buildStreakHero({ kind: 'error', title: 'x', message: 'y' }, ROW, t)).toBeNull();
  });

  it('a cached row, a queued scan and an at-risk hint change no word of the block', () => {
    const plain = hero({ row: { streakWeeks: 3 } });
    expect(hero({ row: { streakWeeks: 3, atRiskWeekly: true } })).toEqual(plain);
    expect(hero({ row: { streakWeeks: 3 }, fromCache: true, queuedScanTimes: ['2026-11-25T10:00:00+00:00'] })).toEqual(plain);
  });
});

describe('streakHeroLayout', () => {
  it('360 wide at 100% is a row; 359 and 131% stack; three digits at 360 stay a row', () => {
    expect(streakHeroLayout(360, 1, 3)).toBe('row');
    expect(streakHeroLayout(359, 1, 3)).toBe('stacked');
    expect(streakHeroLayout(360, 1.31, 3)).toBe('stacked');
    expect(streakHeroLayout(360, 1, 100)).toBe('row');
  });

  it('130% still fits at 360 (the cap), 1.3 is not above the stack threshold', () => {
    expect(shouldStack(360, 1.3)).toBe(false);
    expect(streakHeroLayout(360, 1.3, 12)).toBe('row');
  });

  it('a wide enough window with a very long count stacks when the digits would not fit beside the ring', () => {
    // amountFit lets the numeral shrink to 60%, so only a count of eight digits or more outgrows the 192 pt beside the ring.
    expect(streakHeroLayout(360, 1, 123456789)).toBe('stacked');
    expect(streakHeroLayout(360, 1, 1234567)).toBe('row');
  });

  it('without a numeral it is a row unless the window rule stacks it', () => {
    expect(streakHeroLayout(360, 1, null)).toBe('row');
    expect(streakHeroLayout(320, 1, null)).toBe('stacked');
  });
});

describe('ringReveal', () => {
  it('starts at 0, is half way in order at 0.5 and is 1 at the end', () => {
    expect([0, 1, 2].map((i) => ringReveal(0, i, 3))).toEqual([0, 0, 0]);
    expect([0, 1, 2].map((i) => ringReveal(0.5, i, 3))).toEqual([1, 0.5, 0]);
    expect([0, 1, 2].map((i) => ringReveal(1, i, 3))).toEqual([1, 1, 1]);
  });

  it('an unfilled segment is 0 at every progress, and a ring with nothing filled never shows a fill', () => {
    for (const progress of [0, 0.3, 0.5, 1]) {
      expect(ringReveal(progress, 2, 2)).toBe(0);
      expect(ringReveal(progress, 0, 0)).toBe(0);
    }
  });

  it('is always between 0 and 1, rises with progress and never lights a later segment before an earlier one', () => {
    for (let index = 0; index < 5; index++) {
      let last = 0;
      for (let step = 0; step <= 20; step++) {
        const value = ringReveal(step / 20, index, 5);
        expect(value).toBeGreaterThanOrEqual(last);
        expect(value).toBeLessThanOrEqual(1);
        last = value;
        if (index > 0) expect(value).toBeLessThanOrEqual(ringReveal(step / 20, index - 1, 5));
      }
    }
  });

  it('a progress outside 0..1 or NaN is clamped and a bad index is 0', () => {
    expect(ringReveal(-1, 0, 3)).toBe(0);
    expect(ringReveal(2, 0, 3)).toBe(1);
    expect(ringReveal(Number.NaN, 0, 3)).toBe(0);
    expect(ringReveal(1, -1, 3)).toBe(0);
  });

  it('fits the ring: the filled count of the segments is what the sweep reveals', () => {
    const filled = buildSegments(5, 3, false, 1).filter((kind) => kind === 'filled' || kind === 'success').length;
    expect([0, 1, 2, 3, 4].map((i) => ringReveal(1, i, filled))).toEqual([1, 1, 1, 0, 0]);
  });
});

describe('the words come from the catalogue', () => {
  it('the new keys exist in both catalogues', () => {
    for (const catalogue of [en, fr]) {
      const streak = (catalogue as { engage: { streak: Record<string, string | Record<string, string>> } }).engage.streak;
      for (const key of ['weeksCaption_one', 'weeksCaption_other', 'ringOf', 'errorTitle']) expect(streak[key], key).toBeTruthy();
    }
  });

  it('streakHero.ts holds no sentence, imports no react and no service', () => {
    const code = readFileSync(fileURLToPath(new URL('./streakHero.ts', import.meta.url)), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    expect(code).not.toMatch(/from 'react|from 'expo|@\/services\/[a-z]+['"](?!;)|new Date|Date\./);
  });
});
