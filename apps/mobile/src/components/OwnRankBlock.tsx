import { StyleSheet, View } from 'react-native';

import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { spacingTokens } from '@/constants/tokens';
import type { OwnRankView } from '@/lib/leaderboardOwnRank';

/** Story 35.7 (MA-19, UX-DR134, FR-253): the member's own rank, the first block under the leaderboard's title row. Ladder look (2026-12-06): a plain `surface` card on the
 * screen margin (rank is a number, so no photo), start-aligned: the numeral at `hero-numeral` (the shared numeral behaviour caps it at 130%, one line, never ellipsised) and the
 * sentence under it as `body` `text-primary`, wrapping freely. Unranked shows the sentence alone and no numeral. The card is one accessible element with
 * `view.accessibilityLabel`, so the numeral is not read twice. Prop-only: `view` comes from `ownRankOf` (lib/leaderboardOwnRank.ts), every word and number in it is the own row's.
 * No accent colour for text. */
export function OwnRankBlock({ view }: { view: OwnRankView }) {
  return (
    <Card style={styles.card}>
      <View accessible accessibilityLabel={view.accessibilityLabel} style={styles.block}>
        {view.kind === 'ranked' ? (
          <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <Text variant="hero-numeral">{view.numeral}</Text>
          </View>
        ) : null}
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Text variant="body">{view.sentence}</Text>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { marginHorizontal: spacingTokens['screen-margin'], padding: spacingTokens['5'] },
  block: { alignItems: 'flex-start', gap: spacingTokens['1'] },
});
