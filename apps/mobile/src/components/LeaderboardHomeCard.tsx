import { StyleSheet, View } from 'react-native';

import { ErrorFace } from '@/components/ui/ErrorFace';
import { ListRow } from '@/components/ui/ListRow';
import { Skeleton, SkeletonGroup } from '@/components/ui/Skeleton';
import { spacingTokens } from '@/constants/tokens';
import type { HomeCardView } from '@/lib/leaderboardView';

/** Story 30.6 (MA-09 N3), redrawn in Story 35.6 (UX-DR40, MA-24 lower half): the member's OWN standing on the Streak tab, one divided `ListRow`: the rank as the
 * `stat-numeral` at the start, "Rank 9 of 43 this month" as the title, the behind line as the meta, "Updated 9:05" under it when a device copy is shown, a caret and a
 * tap that opens /leaderboard. The unranked and "Not enough members yet" sentences have no numeral and the same tap. Loading is one skeleton row, an error the shared
 * `ErrorFace` with the screen's retry. Never another member's name (NFR-027). Layout only: `view` holds every word, and the rank and total in it are the server's.
 * The row is one element with `view.accessibilityLabel` (title, rank sentence, behind line, updated time), so the numeral is not read a second time. */
export function LeaderboardHomeCard({ view, onPress, onRetry }: { view: HomeCardView; onPress: () => void; onRetry: () => void }) {
  if (view.kind === 'hidden') return null;

  if (view.kind === 'skeleton') {
    return (
      <SkeletonGroup style={styles.skeleton}>
        <Skeleton shape="block" height={SKELETON_HEIGHT} />
      </SkeletonGroup>
    );
  }

  if (view.kind === 'error') {
    return (
      <View style={styles.error}>
        <ErrorFace title={view.title} body={view.text} onRetry={onRetry} />
      </View>
    );
  }

  return (
    <ListRow
      leadingNumeral={view.rankNumeral ?? undefined}
      title={view.headline}
      meta={view.line ?? undefined}
      detail={view.updated ?? undefined}
      caret
      divider
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={view.accessibilityLabel}
    />
  );
}

const SKELETON_HEIGHT = 56;

const styles = StyleSheet.create({
  skeleton: { paddingHorizontal: spacingTokens['screen-margin'] },
  error: { paddingHorizontal: spacingTokens['screen-margin'] },
});
