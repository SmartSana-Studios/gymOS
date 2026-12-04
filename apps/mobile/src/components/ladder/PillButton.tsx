import { Pressable, StyleSheet } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { spacingTokens } from '@/constants/tokens';
import { useAccent } from '@/hooks/use-gym-accent-color';

/** PREVIEW (2026-12-04): Ladder's full-width pill, uppercase on the gym colour. */
export function PillButton({ label, onPress }: { label: string; onPress: () => void }) {
  const accent = useAccent();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.pill, { backgroundColor: accent.fill }, pressed && styles.pressed]}>
      <Text variant="button" style={[styles.label, { color: accent.onAccent }]}>
        {label}
      </Text>
      <Icon name="caret-right" size="xs" tint={accent.onAccent} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: { minHeight: spacingTokens['control-height'], borderRadius: 999, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacingTokens['2'], paddingHorizontal: spacingTokens['5'], marginTop: spacingTokens['2'] },
  pressed: { opacity: 0.85 },
  label: { textTransform: 'uppercase' },
});
