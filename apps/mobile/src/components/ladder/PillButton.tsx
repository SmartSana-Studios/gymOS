import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';

import { FocusRing, useFocusRing } from '@/components/ui/FocusRing';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { radiusTokens, spacingTokens } from '@/constants/tokens';
import { useAccent } from '@/hooks/use-gym-accent-color';
import { useTheme } from '@/hooks/use-theme';

/** Ladder's full-width pill, uppercase on the gym colour (the platform colour before sign-in). Disabled is a raised fill with a tertiary label; busy shows a spinner. */
export function PillButton({
  label,
  onPress,
  disabled = false,
  loading = false,
  flush = false,
  accessibilityLabel,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  flush?: boolean;
  /** Only where the spoken words differ from the visible ones (Awaiting registration says "Checking" while it works); absent, the visible label is spoken. */
  accessibilityLabel?: string;
}) {
  const accent = useAccent();
  const { colors } = useTheme();
  const background = disabled ? colors.surfaceRaised : accent.fill;
  const foreground = disabled ? colors.textTertiary : accent.onAccent;
  const focus = useFocusRing({ disabled: disabled || loading });
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      disabled={disabled || loading}
      onPress={onPress}
      onFocus={focus.onFocus}
      onBlur={focus.onBlur}
      // `flush`: in a pinned action area, which brings its own space above the pill.
      style={({ pressed }) => [styles.pill, flush && styles.flush, { backgroundColor: background }, pressed && styles.pressed]}>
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
      <FocusRing visible={focus.focused} radius={radiusTokens.pill} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: { minHeight: spacingTokens['control-height'], borderRadius: radiusTokens.pill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacingTokens['2'], paddingHorizontal: spacingTokens['5'], paddingVertical: spacingTokens['3'], marginTop: spacingTokens['2'] },
  flush: { marginTop: 0 },
  pressed: { opacity: 0.85 },
  label: { textTransform: 'uppercase', textAlign: 'center', flexShrink: 1 },
});
