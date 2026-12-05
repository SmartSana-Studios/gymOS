import { createInstance } from 'i18next';
import { describe, expect, it, vi } from 'vitest';

import en from '@/locales/en.json';
import fr from '@/locales/fr.json';
import type { LeaderboardRow, LeaderboardSettings } from '@/services/leaderboard';

import { ownRankOf } from './leaderboardOwnRank';
import { buildLeaderboardView, type BoardData, type LeaderboardInput } from './leaderboardView';
import type { TFn } from './weeklyGoalSheet';

// vi.mock is hoisted above the imports by Vitest; written after them so the import order stays clean.
vi.mock('@react-native-async-storage/async-storage', () => ({ default: { getItem: vi.fn(async () => null), setItem: vi.fn(async () => undefined) } }));
vi.mock('@/lib/supabase', () => ({ supabase: {} }));

// Story 35.7: the own-rank block reads the view `buildLeaderboardView` returns. The fixtures below are the ones leaderboardView.test.ts uses.

function makeT(lng: 'en' | 'fr' = 'en'): TFn {
  const i18n = createInstance();
  void i18n.init({ lng, fallbackLng: 'en', resources: { en: { translation: en }, fr: { translation: fr } }, interpolation: { escapeValue: false }, initAsync: false });
  return (key, options) => i18n.t(key, options) as string;
}

const LANGS = ['en', 'fr'] as const;

function row(position: number, over: Partial<LeaderboardRow> = {}): LeaderboardRow {
  return {
    position,
    rank: position,
    label: `PERSON ${position}.`,
    isAnonymous: false,
    visits: 20 - position,
    isSelf: false,
    isTied: false,
    visitsBehind: null,
    rankedTotal: 43,
    selfRanked: true,
    ...over,
  };
}

const NONE = (rankedTotal: number, selfRanked: boolean): LeaderboardRow => ({
  position: null, rank: null, label: null, isAnonymous: false, visits: null, isSelf: false, isTied: false, visitsBehind: null, rankedTotal, selfRanked,
});

const SETTINGS: LeaderboardSettings = { hidden: false, noticeSeen: true, ownLabel: 'MIREILLE K.' };

function input(over: Partial<LeaderboardInput> = {}): LeaderboardInput {
  return {
    tab: 'current',
    gymName: 'IRON TEMPLE',
    settings: SETTINGS,
    settingsLoaded: true,
    board: { kind: 'ready', rows: [row(1), row(2), row(3)], fromCache: false, updatedAtMs: null },
    connected: true,
    visibilityPending: false,
    noticeBusy: null,
    noticeFailed: false,
    t: makeT('en'),
    language: 'en',
    ...over,
  };
}

const ready = (rows: LeaderboardRow[], fromCache = false, updatedAtMs: number | null = null): BoardData => ({ kind: 'ready', rows, fromCache, updatedAtMs });

describe.each(LANGS)('the own-rank block (%s)', (lang) => {
  const t = makeT(lang);
  const view = (over: Partial<LeaderboardInput> = {}) => buildLeaderboardView(input({ t, language: lang, ...over }));

  it('ranked, current month: the numeral is the own rank text and the sentence the behind line', () => {
    const own = ownRankOf(view({ board: ready([row(1), row(2, { isSelf: true, visitsBehind: 2, visits: 9 }), row(3)]) }));
    expect(own).toEqual({
      kind: 'ranked',
      numeral: '2',
      sentence: t('engage.leaderboard.behind', { count: 2 }),
      accessibilityLabel: ['2', t('engage.leaderboard.behind', { count: 2 })].join('. '),
    });
  });

  it('first place: numeral 1 and the leading sentence', () => {
    const own = ownRankOf(view({ board: ready([row(1, { isSelf: true, visitsBehind: null }), row(2), row(3)]) }));
    expect(own).toMatchObject({ kind: 'ranked', numeral: '1', sentence: t('engage.leaderboard.leading') });
  });

  it('level with the member above reads the level sentence', () => {
    const own = ownRankOf(view({ board: ready([row(1), row(2, { isSelf: true, visitsBehind: 0 }), row(3)]) }));
    expect(own).toMatchObject({ numeral: '2', sentence: t('engage.leaderboard.level') });
  });

  it('a tie keeps the server rank, not the position', () => {
    const own = ownRankOf(view({ board: ready([row(1), row(2, { rank: 2 }), row(3, { rank: 2, isSelf: true, isTied: true, visitsBehind: 0 })]) }));
    expect(own).toMatchObject({ kind: 'ranked', numeral: '2' });
  });

  it('a member far down the board: the numeral is the own rank text, not the 5th item or the position', () => {
    const rows = [row(9), row(10), row(16), row(17, { isSelf: true, visitsBehind: 0, rank: 15 }), row(18)];
    const built = view({ board: ready(rows) });
    const own = ownRankOf(built);
    expect(own).toMatchObject({ kind: 'ranked', numeral: '15' });
    const ownRow = built.items.find((item) => item.kind === 'row' && item.isSelf);
    expect(ownRow?.kind === 'row' && ownRow.rankText).toBe('15');
    expect(built.items.indexOf(ownRow!)).toBe(4);
  });

  it('Last month: no behind line, so the sentence is the own visits text', () => {
    const own = ownRankOf(view({ tab: 'previous', board: ready([row(1), row(2, { isSelf: true, visitsBehind: 2, visits: 11 }), row(3)]) }));
    expect(own).toEqual({
      kind: 'ranked',
      numeral: '2',
      sentence: t('engage.leaderboard.row.visits', { count: 11 }),
      accessibilityLabel: ['2', t('engage.leaderboard.row.visits', { count: 11 })].join('. '),
    });
  });

  it('unranked with 3 or more ranked: the unranked line and no numeral', () => {
    const own = ownRankOf(view({ board: ready([row(1, { selfRanked: false }), row(2, { selfRanked: false }), row(3, { selfRanked: false })]) }));
    expect(own).toEqual({ kind: 'unranked', sentence: t('engage.leaderboard.unranked'), accessibilityLabel: t('engage.leaderboard.unranked') });
    expect(own).not.toHaveProperty('numeral');
  });

  it('a hidden member is still ranked: the numeral and the sentence are the own row\'s', () => {
    const own = ownRankOf(
      view({ settings: { ...SETTINGS, hidden: true }, board: ready([row(1), row(2, { isSelf: true, isAnonymous: true, label: 'Anonymous', visitsBehind: 1, visits: 7 }), row(3)]) }),
    );
    expect(own).toMatchObject({ kind: 'ranked', numeral: '2', sentence: t('engage.leaderboard.behind', { count: 1 }) });
  });

  it('every other face has no block', () => {
    expect(ownRankOf(view({ board: ready([NONE(2, true)]) }))).toBeNull(); // notEnough
    expect(ownRankOf(view({ board: ready([NONE(0, false)]) }))).toBeNull();
    expect(ownRankOf(view({ board: { kind: 'loading' } }))).toBeNull();
    expect(ownRankOf(view({ board: { kind: 'error' } }))).toBeNull();
    expect(ownRankOf(view({ settings: { ...SETTINGS, noticeSeen: false }, board: ready([row(1, { isSelf: true }), row(2), row(3)]) }))).toBeNull(); // notice
    expect(ownRankOf(view({ settings: null, settingsLoaded: false, board: { kind: 'loading' } }))).toBeNull();
  });

  it('the numeral is never "0"', () => {
    const boards = [
      [row(1, { isSelf: true }), row(2), row(3)],
      [row(1), row(2, { isSelf: true, visitsBehind: 0 }), row(3)],
      [row(1, { selfRanked: false }), row(2, { selfRanked: false }), row(3, { selfRanked: false })],
    ];
    for (const rows of boards) {
      const own = ownRankOf(view({ board: ready(rows) }));
      expect(own && 'numeral' in own ? own.numeral : '1').not.toBe('0');
    }
  });

  it('reads only face, items and unrankedLine of the view', () => {
    const built = view({ board: ready([row(1), row(2, { isSelf: true, visitsBehind: 2 }), row(3)]) });
    const slim = { face: built.face, items: built.items, unrankedLine: built.unrankedLine };
    expect(ownRankOf(slim)).toEqual(ownRankOf(built));
  });
});
