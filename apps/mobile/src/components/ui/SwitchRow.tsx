import { useMemo } from 'react';
import { Pressable, StyleSheet, Switch, View } from 'react-native';

import { FocusRing, useFocusRing } from '@/components/ui/FocusRing';
import { Text } from '@/components/ui/Text';
import { spacingTokens } from '@/constants/tokens';
import { useAccent } from '@/hooks/use-gym-accent-color';
import { useTheme } from '@/hooks/use-theme';
import { switchSpec, labelRepeatsState } from '@/lib/ui/switchSpec';

/**
 * Story 32.9 (UX-DR52; DESIGN.md "Switch"): a settings row with a native switch.
 * The switch is the platform's own at its native size; only its colours are
 * ours (on: `accent-fill` track with an `on-accent` thumb; off: `border-strong`
 * track with a `surface-raised` thumb; disabled: `border` track). The whole row
 * (56 minimum) is the target. The row is exposed as one `switch` with its
 * checked value; the native control inside is hidden from assistive
 * technology, and the label never says "on" or "off" (the platform does).
 *
 * `disabledReason` is the one line under the label that explains why a
 * disabled switch is disabled. Optimistic update and rollback stay each
 * screen's own logic: this calls `onValueChange` with the new value and draws
 * whatever `value` it is given.
 */
export interface SwitchRowProps {
  label: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
  /** One line shown under the label while disabled. */
  disabledReason?: string;
  /** Story 35.7: a `body-small` `text-secondary` line under the label, always shown; the accessibility hint joins it and the disabled reason. */
  helper?: string;
}

// Story 36.2: the state-word warning is raised once per label, not on every render of the row.
const warnedLabels = new Set<string>();

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacingTokens['4'], paddingVertical: spacingTokens['2'] },
  text: { flex: 1, gap: spacingTokens['1'] },
});

export function SwitchRow({ label, value, onValueChange, disabled = false, disabledReason, helper }: SwitchRowProps) {
  const theme = useTheme();
  const accent = useAccent();
  const focus = useFocusRing({ disabled });
  const spec = useMemo(
    () => switchSpec({ value, disabled, focused: focus.focused }, theme.colors, accent),
    [value, disabled, focus.focused, theme.colors, accent],
  );
  if (__DEV__ && !warnedLabels.has(label) && labelRepeatsState(label)) {
    warnedLabels.add(label);
    console.warn(`SwitchRow label "${label}" repeats the on or off state; the platform already says it.`);
  }

  const rowStyle = useMemo(() => [styles.row, { minHeight: spec.minRowHeight, borderRadius: spec.radius }], [spec]);
  const track = useMemo(() => ({ false: spec.track, true: spec.track }), [spec.track]);
  const reason = disabled ? disabledReason : undefined;
  const hint = [helper, reason].filter((part): part is string => Boolean(part)).join('. ') || undefined;

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      onPress={() => onValueChange(!value)}
      onFocus={focus.onFocus}
      onBlur={focus.onBlur}
      style={rowStyle}>
      <View style={styles.text}>
        <Text variant="body" style={{ color: spec.labelColor }}>
          {label}
        </Text>
        {helper ? (
          <Text variant="body-small" style={{ color: spec.reasonColor }}>
            {helper}
          </Text>
        ) : null}
        {disabled && disabledReason ? (
          <Text variant="body-small" style={{ color: spec.reasonColor }}>
            {disabledReason}
          </Text>
        ) : null}
      </View>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Switch value={value} onValueChange={onValueChange} disabled={disabled} trackColor={track} thumbColor={spec.thumb} ios_backgroundColor={spec.track} />
      </View>
      <FocusRing visible={spec.ring} radius={spec.radius} />
    </Pressable>
  );
}
