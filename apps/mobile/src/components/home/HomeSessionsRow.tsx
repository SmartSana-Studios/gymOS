import { StyleSheet, View } from 'react-native';

import { SessionChip } from '@/components/home/SessionChip';
import { Text } from '@/components/ui/Text';
import { spacingTokens } from '@/constants/tokens';
import type { HomeSessionsText } from '@/lib/homeView';

/** Story 34.4 / 34.6: the guest sessions block, a `SessionChip` (a paid session, the word from `buildSessionsText`) with the lapse caption under it. Plain: no card.
 * The words come built from `lib/homeView.ts`; this only draws them. The screen leaves it out for an expired or plan-less member. */
export function HomeSessionsRow({ sessions }: { sessions: HomeSessionsText }) {
  return (
    <View style={styles.block}>
      <SessionChip kind="paid" label={sessions.text} />
      {sessions.lapseCaption ? (
        <Text variant="body-small" themeColor="textSecondary">
          {sessions.lapseCaption}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  block: {
    gap: spacingTokens['2'],
  },
});
