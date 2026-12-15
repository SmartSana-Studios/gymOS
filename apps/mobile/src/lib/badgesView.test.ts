import { createInstance } from 'i18next';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { store, storage } = vi.hoisted(() => {
  const store = new Map<string, string>();
  const storage = {
    getItem: vi.fn(async (k: string) => store.get(k) ?? null),
    setItem: vi.fn(async (k: string, v: string) => {
      store.set(k, v);
    }),
    getAllKeys: vi.fn(async () => [...store.keys()]),
    multiRemove: vi.fn(async (keys: string[]) => {
      for (const k of keys) store.delete(k);
    }),
  };
  return { store, storage };
});
vi.mock('@react-native-async-storage/async-storage', () => ({ default: storage }));

import en from '@/locales/en.json';
import fr from '@/locales/fr.json';
import type { BadgeRow } from '@/lib/badgeCodes';

import {
  badgeGlyph,
  badgesStoreKey,
  buildBadgeTile,
  buildShelfView,
  buildSheetView,
  clearBadgesCache,
  badgesRowTitle,
  badgeStripGlyphs,
  earnedCount,
  lockedLine,
  parseStoredBadges,
  profileBadgesValue,
  readBadgesCache,
  resolveBadgeRows,
  resolveShelfLoad,
  rowsForMember,
  shouldResetShelf,
  STRIP_GAP,
  stripContentWidth,
  STRIP_MEDAL_MAX,
  STRIP_MEDAL_MIN,
  stripMedalSize,
  writeBadgesCache,
  type ShelfLoad,
  type ShelfResult,
} from './badgesView';
import type { TFn } from './weeklyGoalSheet';

function makeT(lng: 'en' | 'fr' = 'en'): TFn {
  const i18n = createInstance();
  void i18n.init({ lng, fallbackLng: 'en', resources: { en: { translation: en }, fr: { translation: fr } }, interpolation: { escapeValue: false }, initAsync: false });
  return (key, options) => i18n.t(key, options) as string;
}

const earned = (code: BadgeRow['code'], earnedOn: string, silent = false): BadgeRow => ({ code, earned: true, earnedOn, silent, visitsRemaining: null, weeksProgress: null });
const locked = (code: BadgeRow['code'], visitsRemaining: number | null, weeksProgress: number | null): BadgeRow => ({
  code,
  earned: false,
  earnedOn: null,
  silent: false,
  visitsRemaining,
  weeksProgress,
});

/** The member of the story's example: first visit and 7 earned, 12 more visits to the 30th, and two of four weeks. */
const SHELF: BadgeRow[] = [
  earned('first_visit', '2026-10-14'),
  earned('visits_7', '2026-10-20', true),
  locked('visits_30', 12, null),
  locked('visits_100', 82, null),
  locked('four_weeks', null, 2),
];
const NEW_MEMBER: BadgeRow[] = [locked('first_visit', null, null), locked('visits_7', 7, null), locked('visits_30', 30, null), locked('visits_100', 100, null), locked('four_weeks', null, 0)];

beforeEach(() => {
  store.clear();
  for (const fn of Object.values(storage)) fn.mockClear();
});

describe('tile states in English and French', () => {
  it('an earned tile: the accent chip glyph, the name, and "Earned 14 Oct" (en) / "Obtenu le 14 octobre" (fr)', () => {
    const en1 = buildBadgeTile(SHELF[0], makeT('en'), 'en');
    expect(en1).toMatchObject({ earned: true, name: 'First visit', glyph: 'flag', line: 'Earned 14 Oct', dateText: '14 Oct' });
    expect(en1.accessibilityLabel).toBe('First visit, earned 14 Oct');
    const fr1 = buildBadgeTile(SHELF[0], makeT('fr'), 'fr');
    expect(fr1).toMatchObject({ earned: true, name: 'Première visite', line: 'Obtenu le 14 octobre' });
    expect(fr1.accessibilityLabel).toBe('Première visite, obtenu le 14 octobre');
  });

  it('a badge earned silently at release reads exactly like any earned badge, with the stored historic date', () => {
    const silent = buildBadgeTile(earned('visits_30', '2025-03-02', true), makeT('en'), 'en');
    const loud = buildBadgeTile(earned('visits_30', '2025-03-02', false), makeT('en'), 'en');
    expect(silent).toEqual(loud);
    expect(silent.line).toBe('Earned 2 Mar');
  });

  it.each([
    ['en', 'First visit', 'Check in once to earn it'],
    ['fr', 'Première visite', 'Venez une fois pour l\'obtenir'],
  ] as const)('locked, first visit (%s): the progress line is the message', (lang, name, line) => {
    const tile = buildBadgeTile(NEW_MEMBER[0], makeT(lang), lang);
    expect(tile).toMatchObject({ earned: false, name, line, dateText: null });
  });

  it.each([
    ['en', 12, '12 more visits to go'],
    ['en', 1, '1 more visit to go'],
    ['fr', 12, 'Encore 12 visites'],
    ['fr', 1, 'Encore 1 visite'],
  ] as const)('locked, in reach (%s, %i visits): "%s"', (lang, remaining, line) => {
    expect(buildBadgeTile(locked('visits_30', remaining, null), makeT(lang), lang).line).toBe(line);
  });

  it('a visit badge with nothing left to go but not yet awarded reads as one more visit, never "0 more visits"', () => {
    expect(lockedLine(locked('visits_7', 0, null), makeT('en'))).toBe('1 more visit to go');
  });

  it.each([
    ['en', 2, '2 of 4 weeks'],
    ['en', 0, 'Keep a streak going for 4 weeks'],
    ['fr', 3, '3 semaines sur 4'],
    ['fr', 0, 'Gardez votre flamme pendant 4 semaines'],
  ] as const)('locked, 4 weeks (%s, progress %i): "%s"', (lang, progress, line) => {
    expect(buildBadgeTile(locked('four_weeks', null, progress), makeT(lang), lang).line).toBe(line);
  });

  it.each(['en', 'fr'] as const)('a locked tile never says "locked" alone, never "0 of", and its label states name and progress (%s)', (lang) => {
    const t = makeT(lang);
    for (const row of [...NEW_MEMBER, ...SHELF.filter((r) => !r.earned)]) {
      const tile = buildBadgeTile(row, t, lang);
      expect(tile.line.length).toBeGreaterThan(0);
      expect(tile.line.toLowerCase()).not.toMatch(/locked|verrouill/);
      expect(tile.line).not.toMatch(/^0 (of|sur)|\b0 (of|sur) \d/);
      expect(tile.accessibilityLabel).toContain(tile.name);
      expect(tile.accessibilityLabel).toContain(tile.line);
    }
  });

  it('the glyphs are the UX table\'s', () => {
    expect(SHELF.map((row) => badgeGlyph(row.code))).toEqual(['flag', 'star', 'medal', 'trophy', 'shield']);
  });
});

describe('the shelf', () => {
  it.each([
    ['en', '2 of 5 earned', 'Badges are just for you. They don\'t unlock anything.'],
    ['fr', '2 sur 5 obtenus', 'Les badges sont pour vous. Ils ne débloquent rien.'],
  ] as const)('five tiles in order with the summary and the footnote (%s)', (lang, summary, footnote) => {
    const view = buildShelfView({ load: { kind: 'ready', rows: SHELF, fromCache: false }, t: makeT(lang), language: lang });
    expect(view.face).toBe('tiles');
    expect(view.summary).toBe(summary);
    expect(view.footnote).toBe(footnote);
    expect(view.tiles.map((tile) => tile.code)).toEqual(['first_visit', 'visits_7', 'visits_30', 'visits_100', 'four_weeks']);
    expect(earnedCount(SHELF)).toBe(2);
  });

  it('a new member sees five locked tiles with progress lines, never an empty screen', () => {
    const view = buildShelfView({ load: { kind: 'ready', rows: NEW_MEMBER, fromCache: false }, t: makeT('en'), language: 'en' });
    expect(view.face).toBe('tiles');
    expect(view.tiles).toHaveLength(5);
    expect(view.tiles.every((tile) => !tile.earned && tile.line !== '')).toBe(true);
    expect(view.summary).toBe('0 of 5 earned');
  });

  it('the device copy shows the same tiles (offline)', () => {
    const live = buildShelfView({ load: { kind: 'ready', rows: SHELF, fromCache: false }, t: makeT('en'), language: 'en' });
    const cached = buildShelfView({ load: { kind: 'ready', rows: SHELF, fromCache: true }, t: makeT('en'), language: 'en' });
    expect(cached).toEqual(live);
  });

  it.each([
    ['en', "Couldn't load your badges. Pull down to refresh."],
    ['fr', 'Impossible de charger vos badges. Tirez pour actualiser.'],
  ] as const)('loading has no tiles; the error face carries the catalog message (%s)', (lang, message) => {
    const loading = buildShelfView({ load: { kind: 'loading' }, t: makeT(lang), language: lang });
    expect(loading).toMatchObject({ face: 'loading', tiles: [], summary: null });
    const error = buildShelfView({ load: { kind: 'error' }, t: makeT(lang), language: lang });
    expect(error).toMatchObject({ face: 'error', tiles: [], summary: null, errorMessage: message });
  });
});

describe('the detail sheet', () => {
  const t = makeT('en');
  const earnedTile = buildBadgeTile(SHELF[0], t, 'en');
  const lockedTile = buildBadgeTile(SHELF[2], t, 'en');

  it('an earned badge: large chip data, name, date line and Share', () => {
    const view = buildSheetView(earnedTile, t, true);
    expect(view).toMatchObject({ earned: true, name: 'First visit', line: 'Earned 14 Oct', showShare: true, shareLabel: 'Share', closeLabel: 'Close' });
  });

  it('a locked badge opens the same sheet without Share, showing the progress line', () => {
    const view = buildSheetView(lockedTile, t, true);
    expect(view).toMatchObject({ earned: false, line: '12 more visits to go', showShare: false });
  });

  it('an earned badge loses Share once sharing is known to be unavailable on this phone', () => {
    expect(buildSheetView(earnedTile, t, false).showShare).toBe(false);
  });

  it('the French sheet reads the catalog', () => {
    const tf = makeT('fr');
    const view = buildSheetView(buildBadgeTile(SHELF[0], tf, 'fr'), tf, true);
    expect(view).toMatchObject({ shareLabel: 'Partager', closeLabel: 'Fermer' });
  });
});

describe('resolveShelfLoad: what the shelf shows after a load', () => {
  const LIVE: BadgeRow[] = SHELF;
  const CACHED: BadgeRow[] = NEW_MEMBER;
  const ON_SCREEN: ShelfLoad = { kind: 'ready', rows: [...SHELF].reverse().reverse(), fromCache: true };
  const SCREEN_ROWS = (ON_SCREEN as { rows: BadgeRow[] }).rows;
  const RESULTS: [string, ShelfResult][] = [
    ['success', { status: 'success', badges: LIVE }],
    ['unavailable', { status: 'unavailable' }],
    ['error', { status: 'error' }],
  ];

  const table: { cached: boolean; connected: boolean; result: string; onScreen: boolean; expected: ShelfLoad }[] = [];
  for (const cached of [false, true]) {
    for (const connected of [false, true]) {
      for (const [result] of RESULTS) {
        for (const onScreen of [false, true]) {
          let expected: ShelfLoad;
          if (connected && result === 'success') expected = { kind: 'ready', rows: LIVE, fromCache: false };
          else if (onScreen) expected = ON_SCREEN;
          else if (cached) expected = { kind: 'ready', rows: CACHED, fromCache: true };
          else expected = { kind: 'error' };
          table.push({ cached, connected, result, onScreen, expected });
        }
      }
    }
  }

  it.each(table)('cached=$cached connected=$connected result=$result onScreen=$onScreen', ({ cached, connected, result, onScreen, expected }) => {
    const read = RESULTS.find(([name]) => name === result)?.[1] ?? null;
    // Offline no read is made, so there is no result.
    const got = resolveShelfLoad({
      cached: cached ? CACHED : null,
      connected,
      result: connected ? read : null,
      current: onScreen ? ON_SCREEN : { kind: 'loading' },
    });
    // An offline row of the table has no live success to show whatever the (unused) result column says.
    const want = !connected && expected.kind === 'ready' && !expected.fromCache ? (onScreen ? ON_SCREEN : cached ? { kind: 'ready', rows: CACHED, fromCache: true } : { kind: 'error' }) : expected;
    expect(got).toEqual(want);
    void SCREEN_ROWS;
  });

  it('a failed or offline refresh never replaces tiles on screen with the error card, even with no device copy', () => {
    expect(resolveShelfLoad({ cached: null, connected: true, result: { status: 'error' }, current: ON_SCREEN })).toBe(ON_SCREEN);
    expect(resolveShelfLoad({ cached: null, connected: false, result: null, current: ON_SCREEN })).toBe(ON_SCREEN);
  });

  it('the error card only shows with nothing at all to show', () => {
    expect(resolveShelfLoad({ cached: null, connected: true, result: { status: 'unavailable' }, current: { kind: 'loading' } })).toEqual({ kind: 'error' });
    expect(resolveShelfLoad({ cached: null, connected: false, result: null, current: { kind: 'error' } })).toEqual({ kind: 'error' });
  });
});

describe('resolveBadgeRows: the Profile row', () => {
  const RESULTS: ShelfResult[] = [{ status: 'success', badges: SHELF }, { status: 'unavailable' }, { status: 'error' }];

  it.each([false, true].flatMap((cached) => [false, true].flatMap((connected) => RESULTS.flatMap((result) => [false, true].map((current) => ({ cached, connected, result, current }))))))(
    'cached=$cached connected=$connected result=$result.status current=$current',
    ({ cached, connected, result, current }) => {
      const currentRows = current ? NEW_MEMBER : null;
      const got = resolveBadgeRows({ cached: cached ? [...SHELF] : null, connected, result: connected ? result : null, current: currentRows });
      if (connected && result.status === 'success') expect(got).toEqual(SHELF);
      else if (current) expect(got).toBe(currentRows);
      else expect(got).toEqual(cached ? SHELF : null);
    },
  );
});

describe('member and gym scoping of the rows', () => {
  const entry = { key: 'u1.g1', rows: SHELF };

  it.each([
    ['the same member and gym', 'u1.g1', SHELF],
    ['another member, same gym', 'u2.g1', null],
    ['the same member, another gym', 'u1.g2', null],
    ['no member (signed out, no gym)', null, null],
  ] as const)('rowsForMember: %s', (_name, key, expected) => {
    expect(rowsForMember(entry, key)).toBe(expected);
  });

  it('rowsForMember: nothing held returns nothing', () => {
    expect(rowsForMember(null, 'u1.g1')).toBeNull();
  });

  it.each([
    ['u1.g1', 'u1.g1', false],
    ['u1.g1', 'u2.g1', true],
    ['u1.g1', 'u1.g2', true],
    [null, 'u1.g1', true],
    ['u1.g1', null, true],
    [null, null, false],
  ] as const)('shouldResetShelf(%s, %s) is %s', (previous, key, expected) => {
    expect(shouldResetShelf(previous, key)).toBe(expected);
  });
});

describe('the Profile row value', () => {
  it('"2 of 5" / "2 sur 5", and nothing while nothing is known', () => {
    expect(profileBadgesValue(SHELF, makeT('en'))).toBe('2 of 5');
    expect(profileBadgesValue(SHELF, makeT('fr'))).toBe('2 sur 5');
    expect(profileBadgesValue(null, makeT('en'))).toBeNull();
  });
});

describe('the Streak badges row title (Story 35.6)', () => {
  it.each(['en', 'fr'] as const)('2 of 5 earned, none earned and nothing known (%s)', (lng) => {
    const t = makeT(lng);
    expect(badgesRowTitle(SHELF, t)).toBe(t('engage.streak.badgesRow.some', { n: 2, count: 2, total: 5 }));
    expect(badgesRowTitle(NEW_MEMBER, t)).toBe(t('engage.streak.badgesRow.none'));
    expect(badgesRowTitle(null, t)).toBe(t('engage.profile.badges.row'));
  });

  it('French agrees the noun with one: "1 badge sur 5" and "1 semaine sur 4", plural from two (38 review, 2026-12-15)', () => {
    const t = makeT('fr');
    expect(t('engage.streak.badgesRow.some', { n: 1, count: 1, total: 5 })).toBe('1 badge sur 5');
    expect(t('engage.streak.badgesRow.some', { n: 2, count: 2, total: 5 })).toBe('2 badges sur 5');
    expect(t('engage.badges.locked.weeksProgress', { count: 1 })).toBe('1 semaine sur 4');
    expect(t('engage.badges.locked.weeksProgress', { count: 3 })).toBe('3 semaines sur 4');
  });

  it('reads as the story words in English and keeps the earned count and total of profileBadgesValue', () => {
    const t = makeT('en');
    expect(badgesRowTitle(SHELF, t)).toBe('2 of 5 badges');
    expect(badgesRowTitle(NEW_MEMBER, t)).toBe('Your first badge is one visit away');
    expect(badgesRowTitle(null, t)).toBe('Badges');
    expect(badgesRowTitle(SHELF, t)).toContain(profileBadgesValue(SHELF, t) ?? '');
  });

  it('the accessibility label is still "Badges, 2 of 5" built from the Profile value', () => {
    const t = makeT('en');
    const value = profileBadgesValue(SHELF, t);
    expect(`${t('engage.profile.badges.row')}, ${value}`).toBe('Badges, 2 of 5');
    expect(profileBadgesValue(null, t)).toBeNull();
  });
});

describe('the device copy', () => {
  it('is keyed per user and gym and versioned', () => {
    expect(badgesStoreKey('u1', 'g1')).toBe('gymos.badges.v1.u1.g1');
  });

  it('round-trips the five rows and is per member and gym', async () => {
    expect(await readBadgesCache('u1', 'g1')).toBeNull();
    expect(await writeBadgesCache('u1', 'g1', SHELF)).toBe(true);
    expect(await readBadgesCache('u1', 'g1')).toEqual(SHELF);
    expect(await readBadgesCache('u1', 'g2')).toBeNull();
    expect(await readBadgesCache('u2', 'g1')).toBeNull();
  });

  it('fails safe: a corrupt value, a wrong version, a wrong row count and a storage failure all read as no copy', async () => {
    store.set(badgesStoreKey('u1', 'g1'), '{not json');
    expect(await readBadgesCache('u1', 'g1')).toBeNull();
    store.set(badgesStoreKey('u1', 'g1'), JSON.stringify({ version: 2, rows: SHELF }));
    expect(await readBadgesCache('u1', 'g1')).toBeNull();
    store.set(badgesStoreKey('u1', 'g1'), JSON.stringify({ version: 1, rows: SHELF.slice(0, 4) }));
    expect(await readBadgesCache('u1', 'g1')).toBeNull();
    expect(parseStoredBadges({ version: 1, rows: [...SHELF.slice(0, 4), { ...SHELF[4], earned: 'x' }] })).toBeNull();
    storage.getItem.mockRejectedValueOnce(new Error('denied'));
    expect(await readBadgesCache('u1', 'g1')).toBeNull();
    storage.setItem.mockRejectedValueOnce(new Error('full'));
    expect(await writeBadgesCache('u1', 'g1', SHELF)).toBe(false);
  });

  it('sign-out clears every badge copy and nothing else', async () => {
    await writeBadgesCache('u1', 'g1', SHELF);
    await writeBadgesCache('u2', 'g2', SHELF);
    store.set('gymos.other', 'keep');
    await clearBadgesCache();
    expect([...store.keys()]).toEqual(['gymos.other']);
    storage.getAllKeys.mockRejectedValueOnce(new Error('x'));
    await expect(clearBadgesCache()).resolves.toBeUndefined();
  });
});

describe('the screen files', () => {
  const read = (path: string) => readFileSync(fileURLToPath(new URL(`../${path}`, import.meta.url)), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

  it('never draw a lock', () => {
    for (const path of ['components/BadgeTile.tsx', 'components/BadgeDetailSheet.tsx', 'app/badges.tsx', 'lib/badgesView.ts']) {
      expect(read(path), path).not.toMatch(/['"]lock(-outline|-open)?['"]|icon="lock|name="lock/i);
    }
  });

  it('the screen is registered inside the signed-in group beside calendar and leaderboard', () => {
    const layout = readFileSync(fileURLToPath(new URL('../app/_layout.tsx', import.meta.url)), 'utf8');
    const group = layout.slice(layout.indexOf('<Stack.Protected guard={isFullyOnboarded}>'), layout.indexOf('</Stack.Protected>'));
    expect(group).toContain('<Stack.Screen name="badges" />');
    expect(group.indexOf('name="leaderboard"')).toBeLessThan(group.indexOf('name="badges"'));
  });

  it('the Profile row sits after the calendar row inside the engagement gate and opens /badges', () => {
    // Story 36.1 retarget: the rows are `components/profile/ProfileTrainingRows.tsx` (the push is a callback prop there, `router.push('/badges')` is the screen's), the
    // read of the shelf is `hooks/use-profile.ts`. Same order, same gate, same key, same destination.
    const profile = read('components/profile/ProfileTrainingRows.tsx');
    const calendar = profile.indexOf('onPress={onOpenCalendar}');
    const badges = profile.indexOf('onPress={onOpenBadges}');
    expect(calendar).toBeGreaterThan(-1);
    expect(badges).toBeGreaterThan(calendar);
    // Story 36.2 retarget: each row is gated inline, `{engagementEnabled && <ProfileMenuRow` (the menu row of the Ladder look), instead of `{engagementEnabled && (`.
    const gate = profile.lastIndexOf('{engagementEnabled && <ProfileMenuRow', badges);
    expect(gate).toBeGreaterThan(calendar);
    expect(profile).toContain("t('engage.profile.badges.row')");
    expect(read('hooks/use-profile.ts')).toContain('useBadgeRows(engagementEnabled,');
    expect(read('app/(tabs)/profile.tsx')).toContain("const openBadges = useCallback(() => router.push('/badges'), [router]);");
    expect(read('app/(tabs)/profile.tsx')).toContain('onOpenBadges={openBadges}');
  });

  // Story 35.9 retargets this pin (the hero and the grid of the other four replace five equal tiles): the grid tiles are still equal columns, a cell is one share of its row
  // (`flex: 1`), an odd last tile keeps the first column beside an empty cell, and the skeleton tiles share the same cells.
  it('the grid tiles are equal columns: a cell is one share of its row, the lone odd tile keeps its column beside an empty cell (skeletons share the cell)', () => {
    const tile = read('components/BadgeTile.tsx');
    const screen = read('app/badges.tsx');
    expect(screen).toMatch(/cell: \{\s*flex: 1,/);
    expect(screen).not.toMatch(/flexBasis|width: '50%'/);
    expect(screen).toContain('{row.length < columns ? <View style={styles.cell} /> : null}');
    expect(screen.match(/style=\{styles\.cell\}/g)).toHaveLength(2);
    expect(tile).toMatch(/skeletonCell: \{ flex: 1 \}/);
    expect(tile.match(/style=\{styles\.skeletonCell\}/g)).toHaveLength(1);
    expect(screen).not.toMatch(/gap: Spacing\.three,\s*\},\s*errorCard/);
  });

  it('both hooks decide through the tested pure functions', () => {
    const hook = read('hooks/use-badges.ts');
    expect(hook).toContain('resolveShelfLoad({');
    expect(hook).toContain('resolveBadgeRows({');
    expect(hook).toContain('shouldResetShelf(memberKeyRef.current, memberKey)');
    expect(hook.match(/rowsForMember\(/g)?.length).toBeGreaterThanOrEqual(3);
  });

  it('the hook reads on focus with a sequence ref, caches per member and gym, and the shelf screen pulls to refresh', () => {
    const hook = read('hooks/use-badges.ts');
    expect(hook).toContain('useFocusEffect(');
    expect(hook).toContain('++seq.current');
    expect(hook).toContain('writeBadgesCache(userId, gymId, result.badges)');
    expect(hook).not.toMatch(/react-query|useQuery/);
    expect(read('app/badges.tsx')).toContain('<RefreshControl');
  });
});

describe('the Streak tab badge strip', () => {
  it('shows nothing while the rows are unknown, else the five badges in shelf order with their earned flag', () => {
    expect(badgeStripGlyphs(null)).toEqual([]);
    expect(badgeStripGlyphs(SHELF).map((m) => [m.code, m.earned])).toEqual([
      ['first_visit', true],
      ['visits_7', true],
      ['visits_30', false],
      ['visits_100', false],
      ['four_weeks', false],
    ]);
    expect(badgeStripGlyphs(NEW_MEMBER).every((m) => !m.earned)).toBe(true);
    expect(badgeStripGlyphs(SHELF).map((m) => m.glyph)).toEqual(['flag', 'star', 'medal', 'trophy', 'shield']);
  });

  it('is in shelf order whatever order the rows arrive in', () => {
    expect(badgeStripGlyphs([...SHELF].reverse()).map((m) => m.code)).toEqual(['first_visit', 'visits_7', 'visits_30', 'visits_100', 'four_weeks']);
  });

  it('a medal is 44 from 360 wide, 41 at 320, 35 at 290, and five medals with their gaps always fit the content width above the floor', () => {
    const content = stripContentWidth;
    expect(content(360)).toBe(360 - 2 * 20 - 2 * 16);
    expect(stripMedalSize(content(360))).toBe(STRIP_MEDAL_MAX);
    expect(stripMedalSize(content(320))).toBe(41);
    expect(stripMedalSize(content(290))).toBe(35);
    expect(stripMedalSize(10)).toBe(STRIP_MEDAL_MIN);
    for (const width of [290, 320, 360, 430]) expect(5 * stripMedalSize(content(width)) + 4 * STRIP_GAP).toBeLessThanOrEqual(content(width));
  });
});
