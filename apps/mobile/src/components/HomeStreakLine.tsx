import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { ThemedText } from '@/components/themed-text';
import { IconChip } from '@/components/ui/IconChip';
import { Spacing } from '@/constants/theme';
import { spacingTokens } from '@/constants/tokens';
import { useTheme } from '@/hooks/use-theme';
import type { HomeStreakLineView } from '@/lib/homeStreakLine';

/** Story 31.4: the one small streak row on Home (Story 34.4: shown under the hero when the hero does not draw the streak weeks itself). It replaces the This week section and the Leaderboard card (both now on the Streak tab) and opens that tab.
 * One row, 44 pt target (the chip is 36, the row a minimum of 44). Layout only: `line` (lib/homeStreakLine.ts) holds the words. */
export function HomeStreakLine({ line, onPress }: { line: HomeStreakLineView; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={line.accessibilityLabel}
      onPress={onPress}
      style={[styles.row, { borderTopColor: theme.colors.border }]}>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <IconChip icon="flame" tint="accent" />
      </View>
      <ThemedText type="smallBold" style={styles.text}>
        {line.text}
      </ThemedText>
      <Icon name="caret-right" size="sm" color="text-secondary" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: 44,
    // Story 34.6: the stack below the hero runs edge to edge, so the row insets itself by the screen margin and sits a section gap under what is above it.
    marginHorizontal: spacingTokens['screen-margin'],
    marginTop: spacingTokens['section-gap'],
    // Story 34.4: a plain divided row under the hero (a hairline above it, no card).
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  text: {
    flex: 1,
  },
});
