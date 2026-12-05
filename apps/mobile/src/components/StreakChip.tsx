import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { radiusTokens, spacingTokens } from '@/constants/tokens';
import { useAccent } from '@/hooks/use-gym-accent-color';
import { useTheme } from '@/hooks/use-theme';

/** Story 35.4 (UX-DR66 `streak-chip`): the pill the Streak tab shows in the first week, under the ring: 36 pt at least (it grows when the sentence wraps), `surface`
 * fill, a `border` outline, a `flame` in `accent-fill` and the sentence in `body-small`. Never drawn at zero: the caller passes a label only for the first-week
 * state. One accessibility element, read as the sentence; the glyph is decoration. Prop-only. */
export function StreakChip({ label }: { label: string }) {
  const theme = useTheme();
  const accent = useAccent();
  return (
    <View accessible accessibilityLabel={label} style={[styles.chip, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
      <Icon name="flame" size="xs" weight="fill" tint={accent.fill} />
      <Text variant="body-small" style={styles.label}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacingTokens['2'],
    minHeight: spacingTokens['chip-height'],
    paddingVertical: spacingTokens['1'],
    paddingHorizontal: spacingTokens['3'],
    borderRadius: radiusTokens.pill,
    borderWidth: 1,
  },
  label: {
    flexShrink: 1,
  },
});
