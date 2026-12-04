import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { spacingTokens } from '@/constants/tokens';
import { useAccent } from '@/hooks/use-gym-accent-color';
import { useTheme } from '@/hooks/use-theme';

/** Ladder's full-width pill, uppercase on the gym colour (the platform colour before sign-in). Disabled is a raised fill with a tertiary label; busy shows a spinner. */
export function PillButton({ label, onPress, disabled = false, loading = false }: { label: string; onPress: () => void; disabled?: boolean; loading?: boolean }) {
  const accent = useAccent();
  const { colors } = useTheme();
  const background = disabled ? colors.surfaceRaised : accent.fill;
  const foreground = disabled ? colors.textTertiary : accent.onAccent;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [styles.pill, { backgroundColor: background }, pressed && styles.pressed]}>
      {loading ? (
        <ActivityIndicator color={foreground} />
      ) : (
        <>
          <Text variant="button" style={[styles.label, { color: foreground }]}>
            {label}
          </Text>
          <Icon name="caret-right" size="xs" tint={foreground} />
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: { minHeight: spacingTokens['control-height'], borderRadius: 999, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacingTokens['2'], paddingHorizontal: spacingTokens['5'], paddingVertical: spacingTokens['3'], marginTop: spacingTokens['2'] },
  pressed: { opacity: 0.85 },
  label: { textTransform: 'uppercase', textAlign: 'center', flexShrink: 1 },
});
