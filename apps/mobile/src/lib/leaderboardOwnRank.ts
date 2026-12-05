import type { LeaderboardView, RowView } from '@/lib/leaderboardView';

/**
 * Story 35.7 (MA-19, FR-253, NFR-027): the own-rank block of the leaderboard, derived from the view `buildLeaderboardView` already returns and from nothing
 * else. Pure: no I/O, no React, no date work.
 *
 * The numeral is the own row's `rankText` (the server's rank as text, so a tie keeps it and it is never a position or an index) and the sentence is the own
 * row's `below` ("2 visits behind the member above", "You're leading this month.", "Level with the member above"). On Last month `below` is null by design, so the
 * sentence is the own row's `visitsText` ("11 visits") instead of nothing: both are fields of the same `RowView`, so there is no second source. A member with no
 * own row but an `unrankedLine` gets that line and no numeral. Every other face (loading, notice, error, not enough members) gets no block at all.
 *
 * The own row is found with `.find`, never by sorting, counting or indexing the rows: the client does not rank anyone.
 */
export type OwnRankView =
  | { kind: 'ranked'; numeral: string; sentence: string; accessibilityLabel: string }
  | { kind: 'unranked'; sentence: string; accessibilityLabel: string };

const isOwnRow = (item: LeaderboardView['items'][number]): item is RowView => item.kind === 'row' && item.isSelf;

export function ownRankOf(view: Pick<LeaderboardView, 'face' | 'items' | 'unrankedLine'>): OwnRankView | null {
  if (view.face !== 'list') return null;
  const own = view.items.find(isOwnRow);
  if (own) {
    const sentence = own.below ?? own.visitsText;
    return { kind: 'ranked', numeral: own.rankText, sentence, accessibilityLabel: [own.rankText, sentence].join('. ') };
  }
  if (view.unrankedLine) return { kind: 'unranked', sentence: view.unrankedLine, accessibilityLabel: view.unrankedLine };
  return null;
}
