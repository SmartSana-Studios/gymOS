import type { Ref } from 'react';
import { Platform, Pressable, StyleSheet, type HostInstance } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { radiusTokens, spacingTokens } from '@/constants/tokens';
import { useTheme } from '@/hooks/use-theme';
import { hitSlopFor, TOUCH_MIN } from '@/lib/a11y';
import type { ShieldChipView } from '@/lib/shieldView';

/** Story 31.1 / MA-09, redrawn in Story 35.5 (UX-DR66 `shield-chip`, MA-24): the Shield chip. A 36 pt pill (`surface` fill, `border` outline, `full` radius) with the
 * `shield` glyph in `text-secondary` and the count in `body-small-strong`; its hit area is brought up to 44 (48 on Android) by `hitSlopFor`. A `button` that opens the
 * explainer sheet, and it takes a `ref` so the sheet can return the screen reader's focus to it. It sits BESIDE the hero's outer button, never inside it, so a tap on it
 * cannot open the calendar. Layout only: `chip` (lib/shieldView.ts) holds the words. */
const SLOP = hitSlopFor(TOUCH_MIN.android, spacingTokens['chip-height'], Platform.OS);

export function ShieldChip({ chip, onPress, ref }: { chip: ShieldChipView; onPress: () => void; ref?: Ref<HostInstance> }) {
  const theme = useTheme();
  return (
    <Pressable
      ref={ref}
      accessibilityRole="button"
      accessibilityLabel={chip.accessibilityLabel}
      onPress={onPress}
      hitSlop={SLOP}
      style={[styles.chip, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
      <Icon name="shield" size="sm" color="text-secondary" />
      <Text variant="body-small-strong" style={styles.text}>
        {chip.label}
      </Text>
    </Pressable>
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
    borderRadius: radiusTokens.full,
    borderWidth: 1,
  },
  text: {
    flexShrink: 1,
  },
});
