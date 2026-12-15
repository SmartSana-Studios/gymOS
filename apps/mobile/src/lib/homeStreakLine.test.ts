import { createInstance } from 'i18next';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@react-native-async-storage/async-storage', () => ({ default: { getItem: vi.fn(async () => null), setItem: vi.fn() } }));

import en from '@/locales/en.json';
import fr from '@/locales/fr.json';
import type { Engagement } from '@/services/engagement';

import { buildHomeStreakLine, homeStreakNumeral } from './homeStreakLine';
import type { TFn } from './weeklyGoalSheet';
import { buildHomeEngagementView, type HomeEngagementInput, type HomeEngagementView } from './weeklyRing';

// Story 31.4: the Home streak line's view model ("3-week streak" or "1 of 3 this week"), in both languages through real i18next.

function makeT(lng: 'en' | 'fr'): TFn {
  const i18n = createInstance();
  void i18n.init({ lng, fallbackLng: 'en', resources: { en: { translation: en }, fr: { translation: fr } }, interpolation: { escapeValue: false }, initAsync: false });
  return (key, options) => i18n.t(key, options) as string;
}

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

function build(row: Partial<Engagement>, lng: 'en' | 'fr' = 'en', over: Partial<HomeEngagementInput> = {}): { view: HomeEngagementView; engagement: Engagement; t: TFn } {
  const engagement = { ...ROW, ...row };
  const t = makeT(lng);
  const view = buildHomeEngagementView({
    snapshot: { engagement, fetchedAtDeviceMs: NOW_MS, fromCache: false },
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
    t,
    language: lng,
    ...over,
  });
  return { view, engagement, t };
}

function line(row: Partial<Engagement>, lng: 'en' | 'fr' = 'en'): string | null {
  const { view, engagement, t } = build(row, lng);
  return buildHomeStreakLine(view, engagement, t)?.text ?? null;
}

describe('buildHomeStreakLine', () => {
  it('reads the streak in weeks when a run is active', () => {
    expect(line({ streakWeeks: 3 })).toBe('3-week streak');
    expect(line({ streakWeeks: 12 })).toBe('12-week streak');
    expect(line({ streakWeeks: 3 }, 'fr')).toBe('Flamme de 3 semaines');
    expect(line({ streakWeeks: 1 }, 'fr')).toBe('Flamme de 1 semaine');
  });

  it('a first settled week is a one-week streak, not "0"', () => {
    expect(line({ streakWeeks: 1, bestStreakWeeks: 1 })).toBe('1-week streak');
  });

  it('with no streak active it reads the week: "1 of 3 this week"', () => {
    expect(line({ streakWeeks: null, bestStreakWeeks: 2, goal: 3, visitsThisWeek: 1 })).toBe('1 of 3 this week');
    expect(line({ streakWeeks: null, bestStreakWeeks: 2, goal: 3, visitsThisWeek: 1 }, 'fr')).toBe('1 sur 3 cette semaine');
    expect(line({ streakWeeks: null, hasSettledWeek: false, goal: 4, visitsThisWeek: 0 })).toBe('0 of 4 this week');
  });

  it('visits beyond the goal read as a full week, never "5 of 3"', () => {
    expect(line({ streakWeeks: null, bestStreakWeeks: 0, goal: 3, visitsThisWeek: 5, goalMet: true })).toBe('3 of 3 this week');
  });

  it('the release week has no streak line number: it reads the week', () => {
    expect(line({ inReleaseWeek: true, streakWeeks: 5, goal: 3, visitsThisWeek: 2 })).toBe('2 of 3 this week');
  });

  it('no line for hidden, dark, loading or error faces, and none without a row', () => {
    const dark = build({}, 'en', { dark: true });
    expect(dark.view.kind).toBe('hidden');
    expect(buildHomeStreakLine(dark.view, dark.engagement, dark.t)).toBeNull();
    const loading = build({}, 'en', { snapshot: null, busy: true, cachedEnabled: true });
    expect(loading.view.kind).toBe('skeleton');
    expect(buildHomeStreakLine(loading.view, null, loading.t)).toBeNull();
    const error = build({}, 'en', { snapshot: null, loadFailed: true });
    expect(error.view.kind).toBe('error');
    expect(buildHomeStreakLine(error.view, null, error.t)).toBeNull();
    const card = build({});
    expect(buildHomeStreakLine(card.view, null, card.t)).toBeNull();
  });

  it('has no exclamation mark and no loss wording (calm tone)', () => {
    for (const row of [{ streakWeeks: 3 }, { streakWeeks: null, bestStreakWeeks: 2 }]) {
      for (const lng of ['en', 'fr'] as const) expect(line(row, lng)).not.toMatch(/!|lost|perdue/i);
    }
  });
});

describe('homeStreakNumeral (Story 34.4)', () => {
  const numeral = (row: Partial<Engagement>, over: Partial<HomeEngagementInput> = {}) => {
    const { view, engagement } = build(row, 'en', over);
    return homeStreakNumeral(view, engagement);
  };

  it('is the weeks when a streak is active, 1 or more', () => {
    expect(numeral({ streakWeeks: 12 })).toBe(12);
    expect(numeral({ streakWeeks: 1, bestStreakWeeks: 1 })).toBe(1);
  });

  it('is null for a fractional, NaN or infinite weeks count', () => {
    for (const streakWeeks of [2.5, 0.5, Number.NaN, Number.POSITIVE_INFINITY, -3]) expect(numeral({ streakWeeks }), String(streakWeeks)).toBeNull();
  });

  it('is null at zero, with no streak, in the release week, and for every face but a card, never 0', () => {
    expect(numeral({ streakWeeks: 0 })).toBeNull();
    expect(numeral({ streakWeeks: null, bestStreakWeeks: 2 })).toBeNull();
    expect(numeral({ inReleaseWeek: true, streakWeeks: 5 })).toBeNull();
    expect(numeral({}, { dark: true })).toBeNull();
    expect(numeral({}, { snapshot: null, busy: true, cachedEnabled: true })).toBeNull();
    expect(numeral({}, { snapshot: null, loadFailed: true })).toBeNull();
    const card = build({ streakWeeks: 4 });
    expect(homeStreakNumeral(card.view, null)).toBeNull();
  });

  it('the line and the numeral never disagree: the line reads the streak exactly when there is a numeral, with that count', () => {
    const rows: Partial<Engagement>[] = [
      { streakWeeks: 12 },
      { streakWeeks: 1, bestStreakWeeks: 1 },
      { streakWeeks: 0 },
      { streakWeeks: null, bestStreakWeeks: 3 },
      { inReleaseWeek: true, streakWeeks: 5 },
      { streakWeeks: 7, goalMet: true, visitsThisWeek: 3 },
      { streakWeeks: 2, atRiskWeekly: true },
    ];
    const overs: Partial<HomeEngagementInput>[] = [{}, { dark: true }, { snapshot: null, busy: true, cachedEnabled: true }, { snapshot: null, loadFailed: true }];
    for (const lng of ['en', 'fr'] as const) {
      for (const row of rows) {
        for (const over of overs) {
          const { view, engagement, t } = build(row, lng, over);
          const weeks = homeStreakNumeral(view, engagement);
          const text = buildHomeStreakLine(view, engagement, t)?.text ?? null;
          if (weeks !== null) expect(text).toBe(t('engage.home.line.streak', { count: weeks }));
          else if (text !== null) expect(text).not.toBe(t('engage.home.line.streak', { count: engagement.streakWeeks ?? 0 }));
          if (text === null) expect(weeks).toBeNull();
        }
      }
    }
  });
});

describe('Home and the dark path (Story 31.4)', () => {
  const read = (path: string) => readFileSync(fileURLToPath(new URL(`../${path}`, import.meta.url)), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

  it('Home renders the line only behind the gate being on and a card view, and it opens /streak', () => {
    const home = read('app/(tabs)/index.tsx');
    expect(home).toMatch(/const streakLine = engagementGate === 'on' \? buildHomeStreakLine\(engagementView, engagementRow, t\) : null;/);
    // Story 34.4: also only when the hero does not already draw the streak weeks (the line and the numeral never show the same streak twice).
    expect(home).toMatch(/\{streakLine && !heroShowsStreak && <HomeStreakLine line=\{streakLine\} onPress=\{\(\) => router\.push\('\/streak'\)\} \/>\}/);
    // The one engagement read, the celebration and the settle stay on Home exactly as before (Story 34.3: in Home's data hook, which the screen composes).
    // Home reads the row but draws no comeback card, so it must NOT record the one-time "you are back" card as shown (QA 2026-11-24: Home consumed it).
    const data = read('hooks/use-home-data.ts');
    expect(data).toContain('useHomeEngagement(isConnected, pendingCheckInCount, { recordRestoredCard: false })');
    expect(data).toContain('useHomeCelebration(');
    expect(data).toMatch(/loadCelebrationForHome\(userId, memberResult\.data\.gym_id, isCurrent, engagementRead\)/);
  });

  it('only the Streak screen records the restored card as shown', () => {
    const hook = read('hooks/use-home-engagement.ts');
    expect(hook).toMatch(/options\.recordRestoredCard \?\? true/);
    expect(hook).toMatch(/if \(!recordRestoredCard \|\| !restoredId/);
    const streak = read('app/(tabs)/streak/index.tsx');
    expect(streak).toContain("useHomeEngagement(isConnected, pendingCheckInCount, { recordRestoredCard: gate === 'on' })"); // recorded only while the screen draws the card
  });

  it('the dark path renders none of the new elements on Home: the line sits behind the gate, and Home has neither section', () => {
    const home = read('app/(tabs)/index.tsx');
    expect(home.match(/<HomeStreakLine/g)).toHaveLength(1);
    expect(home.match(/streakLine/g)?.length).toBe(3); // the const, the guard, the prop
    expect(home).not.toMatch(/<WeeklyRingSection|<LeaderboardHomeCard|router\.push\('\/progress'\)/);
  });

  it('the Profile Progress row is always shown: outside every engagementEnabled block, no gate, the last row of the Training card, opening /progress', () => {
    // Story 36.1 retarget: the rows are `components/profile/ProfileTrainingRows.tsx`, where each destination is a callback prop (`onOpenProgress`); the one
    // `router.push('/progress')` is the screen's. Same gate, same order, same conditions, same key.
    const screen = read('app/(tabs)/profile.tsx');
    const profile = read('components/profile/ProfileTrainingRows.tsx');
    expect(screen.match(/router\.push\('\/progress'\)/g)).toHaveLength(1);
    expect(profile.match(/onPress=\{onOpenProgress\}/g)).toHaveLength(1);
    for (const code of [screen, profile, read('hooks/use-profile.ts')]) expect(code).not.toMatch(/progressRowOn|useEngagementGate/);
    const anonymous = profile.indexOf('engagementEnabled && renderAnonymousRow()');
    const progress = profile.indexOf('onPress={onOpenProgress}');
    expect(anonymous).toBeGreaterThan(-1);
    expect(progress).toBeGreaterThan(anonymous);
    // The text between the Anonymous row and the Progress row closes every conditional block: the row is not inside one.
    const between = profile.slice(anonymous + 'engagementEnabled && renderAnonymousRow()'.length, progress);
    expect(between).not.toMatch(/&&\s*\(|\?\s*\(/);
    // Story 36.2 retarget: Body profile and Log progress entry now follow Progress in the same group (they were a second card), so the only destination allowed after it is
    // Body profile; no other row, and nothing gated, follows.
    expect(profile.slice(progress + 10)).not.toMatch(/onPress=\{onOpen(?!BodyProfile)/);
    expect(profile).toContain("t('engage.profile.progress.row')");
    // The Training card itself (the Weekly goal row) is not gated, so a dark gym still has the card with the goal row and this one.
    const trainingStart = profile.indexOf("t('engage.profile.section')");
    const goalRow = profile.indexOf('onPress={onOpenGoal}');
    expect(trainingStart).toBeGreaterThan(-1);
    expect(goalRow).toBeGreaterThan(trainingStart);
    expect(profile.slice(trainingStart, goalRow)).not.toMatch(/engagementEnabled/);
    // Story 36.2 retarget: the destination is the screen's stable `openGoal` callback (same route).
    expect(screen).toContain("const openGoal = useCallback(() => router.push('/goal'), [router]);");
    expect(screen).toContain('onOpenGoal={openGoal}');
  });

  it('the Progress screens and services carry no engagement or gate code (moved, not changed)', () => {
    for (const path of ['app/progress/index.tsx', 'app/progress/entries.tsx', 'services/progress.ts']) {
      expect(read(path)).not.toMatch(/engagementGate|useEngagementGate|streak/i);
    }
  });
});

describe('the Streak screen (Story 31.4)', () => {
  const read = (path: string) => readFileSync(fileURLToPath(new URL(`../${path}`, import.meta.url)), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

  it('reuses the Home hooks and components unchanged and reads nothing else', () => {
    const hub = read('app/(tabs)/streak/index.tsx');
    for (const piece of ['useHomeEngagement(', 'useHomeLeaderboard()', 'useCalendar(', 'useBadgeRows(', '<WeeklyRingSection', '<LeaderboardHomeCard', '<CalendarPanel']) expect(hub).toContain(piece);
    expect(hub).not.toMatch(/getMyEngagement|openEngagement|getGymLeaderboard|getMyBadges|getMyVisitDays|weekStart|weekEnd|dayStartsAt|dayEndsAt|serverNow|gymToday/);
    expect(hub).toMatch(/onGoalPress=\{\(\) => router\.push\('\/goal'\)\}/);
    expect(hub).toMatch(/onPressCard=\{\(\) => router\.push\('\/calendar'\)\}/);
  });

  it('one pull to refresh reloads the ring, the board card, the calendar and the badge count', () => {
    const hub = read('app/(tabs)/streak/index.tsx');
    expect(hub).toMatch(/await Promise\.all\(\[loadRing\(\), calendar\.refresh\(\)\]\)/);
    expect(hub).toContain('setBadgesReload((n) => n + 1)');
    expect(hub).toMatch(/useBadgeRows\(gate === 'on', isConnected, userId, gymId, badgesReload\)/);
    expect(hub).toMatch(/await Promise\.all\(\[read, loadLeaderboard\(userId, gymId, isCurrent, read\)\]\)/);
  });

  it('the Badges row opens /badges and shows "n of 5" through the Profile value function', () => {
    const hub = read('app/(tabs)/streak/index.tsx');
    expect(hub).toContain("router.push('/badges')");
    expect(hub).toContain('profileBadgesValue(badgeRows, t)');
  });

  it('the hub hides the panel\'s at-risk hint only while the ring card shows its own, and the panel gates the hint on that prop', () => {
    const hub = read('app/(tabs)/streak/index.tsx');
    expect(hub).toContain("const ringShowsHint = engagementView.kind === 'card' && engagementView.hint !== null;");
    expect(hub).toContain('hideAtRiskHint={ringShowsHint}');
    expect(hub).not.toMatch(/hideAtRiskHint\s*\/>|hideAtRiskHint\s+\/>/);
    const panel = read('components/CalendarPanel.tsx');
    expect(panel).toContain('hideAtRiskHint = false');
    expect(panel).toMatch(/\{!hideAtRiskHint && view\.atRiskHint && \(\s*<View[^>]*>\s*<AtRiskHint hint=\{view\.atRiskHint\} \/>/);
  });

  it('the calendar body is one shared panel: the full screen and the hub both render it, and /calendar keeps its header, back and refresh', () => {
    const full = read('app/calendar.tsx');
    expect(full).toContain("<CalendarPanel view={view} refresh={refresh} shift={shift} selectDay={selectDay} showHero inset={spacingTokens['screen-margin']} />");
    expect(full).toContain('router.back()');
    expect(full).toContain('<RefreshControl');
    expect(full).not.toMatch(/PanResponder|CalendarGrid|LegendEntry/);
    expect(read('components/CalendarPanel.tsx')).toContain('hideAtRiskHint = false');
  });

  it('is registered as a tab folder, not as a root route, and while the gate is off or unknown shows one calm line and none of the four sections', () => {
    const hub = read('app/(tabs)/streak/index.tsx');
    expect(hub).toMatch(/\{gate !== 'on' && \(\s*<Text variant="body-small" themeColor="textSecondary">\s*\{t\('engage\.streak\.off'\)\}/);
    expect(hub).not.toMatch(/router\.replace|common\.back/);
    expect(hub).toMatch(/\{gate === 'on' && \(\s*<WeeklyRingSection/);
    expect(hub).toMatch(/\{gate === 'on' && <LeaderboardHomeCard/);
    // The loaders are not behind the gate: the first read is what turns it on.
    expect(hub).toMatch(/useFocusEffect\(\s*useCallback\(\(\) => \{\s*void loadRing\(\);/);
    expect(hub).toMatch(/\{gate === 'on' && <CalendarPanel/);
    expect(hub).toMatch(/\{gate === 'on' && \(\s*<BadgeStrip title=\{badgesRowTitle\(badgeRows, t\)\} glyphs=\{badgeStripGlyphs\(badgeRows\)\}/); // 2026-12-15: the badges are a strip card above the calendar, no longer a plain ListRow at the bottom
    expect(read('app/(tabs)/streak/index.tsx')).toContain('export default function StreakScreen');
    expect(read('app/_layout.tsx')).not.toMatch(/name="streak"/);
  });
});
