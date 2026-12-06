import type { Ref } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, type HostInstance } from 'react-native';

import { FocusRing, useFocusRing } from '@/components/ui/FocusRing';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { radiusTokens, spacingTokens } from '@/constants/tokens';
import { useAccent } from '@/hooks/use-gym-accent-color';
import { useTheme } from '@/hooks/use-theme';
import { hitSlopFor } from '@/lib/a11y';

/** The compact pill's look: 36 high on the screen, a 48 touch target (6 of reach above and below), and never narrower than the 48 target itself. */
export const COMPACT_PILL = { height: 36, touch: 48, minWidth: 64 } as const;

const COMPACT_SLOP = hitSlopFor(COMPACT_PILL.minWidth, COMPACT_PILL.height, 'android');

/** Ladder's pill, uppercase on the gym colour (the platform colour before sign-in). Full width by default, with a caret. Disabled is a raised fill with a tertiary label; busy
 * shows a spinner.
 *
 * `size="compact"` (Story 2026-12-06, Classes rows) is the small pill that sits at the end of a row: at least 36 high (the label may wrap, so a long French word or large text grows it), a 48 touch target, no caret, as wide as its words. By default it is
 * the gym colour filled (Book); with `destructive` it is outlined in the danger colour (Cancel). The spoken label is the visible word unless `accessibilityLabel` says more, and
 * then it must contain it. */
export function PillButton({
  label,
  onPress,
  disabled = false,
  loading = false,
  flush = false,
  size = 'full',
  destructive = false,
  accessibilityLabel,
  accessibilityHint,
  ref,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  flush?: boolean;
  /** `full` (the default) is the full-width pill; `compact` the row-end pill. */
  size?: 'full' | 'compact';
  /** Compact only: an outlined pill in the danger colour. */
  destructive?: boolean;
  /** Only where the spoken words differ from the visible ones (Awaiting registration says "Checking" while it works); absent, the visible label is spoken. */
  accessibilityLabel?: string;
  accessibilityHint?: string;
  /** The native element, for a screen that returns the screen reader's focus to the control that opened a sheet (Progress's Log). Additive. */
  ref?: Ref<HostInstance>;
}) {
  const accent = useAccent();
  const { colors } = useTheme();
  const compact = size === 'compact';
  const outlined = compact && destructive;
  const background = disabled ? colors.surfaceRaised : outlined ? 'transparent' : accent.fill;
  const foreground = disabled ? colors.textTertiary : outlined ? colors.status.danger.text : accent.onAccent;
  const border = outlined ? (disabled ? colors.border : colors.status.danger.text) : 'transparent';
  const focus = useFocusRing({ disabled: disabled || loading });
  return (
    <Pressable
      ref={ref}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      disabled={disabled || loading}
      onPress={onPress}
      onFocus={focus.onFocus}
      onBlur={focus.onBlur}
      hitSlop={compact ? COMPACT_SLOP : undefined}
      // `flush`: in a pinned action area, which brings its own space above the pill.
      style={({ pressed }) => [compact ? styles.compact : styles.pill, flush && styles.flush, { backgroundColor: background }, compact && { borderColor: border }, pressed && styles.pressed]}>
      {loading && compact ? (
        // The label stays drawn but invisible, so the pill keeps its width and the row does not jump; the spinner sits over it.
        <>
          <Text variant="button" style={[styles.label, styles.hidden, { color: foreground }]}>
            {label}
          </Text>
          <ActivityIndicator color={foreground} size="small" style={styles.spinner} />
        </>
      ) : loading ? (
        <ActivityIndicator color={foreground} />
      ) : (
        <>
          <Text variant="button" style={[styles.label, { color: foreground }]}>
            {label}
          </Text>
          {compact ? null : <Icon name="caret-right" size="xs" tint={foreground} />}
        </>
      )}
      <FocusRing visible={focus.focused} radius={radiusTokens.pill} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: { minHeight: spacingTokens['control-height'], borderRadius: radiusTokens.pill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacingTokens['2'], paddingHorizontal: spacingTokens['5'], paddingVertical: spacingTokens['3'], marginTop: spacingTokens['2'] },
  compact: { minHeight: COMPACT_PILL.height, minWidth: COMPACT_PILL.minWidth, borderRadius: radiusTokens.pill, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacingTokens['4'] },
  flush: { marginTop: 0 },
  pressed: { opacity: 0.85 },
  hidden: { opacity: 0 },
  spinner: { position: 'absolute' },
  label: { textTransform: 'uppercase', textAlign: 'center', flexShrink: 1 },
});
