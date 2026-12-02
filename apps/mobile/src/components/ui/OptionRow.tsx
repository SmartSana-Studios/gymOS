import { memo, useCallback, useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { FocusRing, useFocusRing } from '@/components/ui/FocusRing';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { spacingTokens } from '@/constants/tokens';
import { useAccent } from '@/hooks/use-gym-accent-color';
import { useTheme } from '@/hooks/use-theme';
import { optionRowMinHeight, optionRowSpec } from '@/lib/ui/optionRowSpec';

/**
 * Story 37.1 (UX-DR53; DESIGN.md "Option row"; EXPERIENCE MA-01): one row of a single-choice group, the row variant (the language names of MA-01; the ladder and grid variants
 * are Story 37.6's). Full width, no card chrome, content inset by `screen-margin`, the title in `headline` (`titleHeadline`, the language names, each in its own script) or
 * `subheading`, at least 72 or 64 high. Selected: a `check` in `text-primary` at the end edge and a 2-point `accent-fill` underline in place of the `border` divider; the
 * underline is drawn in a slot that is always 2 points high, so selecting never changes the row's size. A tap selects (the caller never deselects). Pressed shows `surface`.
 * The focus ring is drawn inside the row. It is a `radio` with the `checked` state; the caller passes the whole spoken label (name and position) and, on iOS, the language the
 * row is spoken in.
 *
 * The accent is the platform's here: the onboarding screens never mount the gym provider, so `useAccent()` returns the platform accent.
 *
 * Built for the weakest phone: memoised, primitives and one stable `onSelect(value)` as props, no animated value, the styles shared through the spec.
 */
export interface OptionRowProps {
  /** The value `onSelect` gets back (a language code). */
  value: string;
  /** The visible title, in the language it names. */
  label: string;
  selected: boolean;
  onSelect: (value: string) => void;
  /** The whole spoken label (name, position and count); without it the visible title is read. */
  accessibilityLabel?: string;
  /** iOS: the language the row is spoken in (`accessibilityLanguage`); best effort on Android. */
  accessibilityLanguage?: string;
  /** The title is a `headline` (the language rows) and the row is at least 72 high; otherwise `subheading` and 64. */
  titleHeadline?: boolean;
  testID?: string;
}

const styles = StyleSheet.create({
  row: { width: '100%' },
  content: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacingTokens['3'], paddingVertical: spacingTokens['3'] },
  title: { flex: 1, flexShrink: 1 },
  /** Reserves the check's width whether or not it shows, so selecting never re-wraps the title. */
  checkSlot: { width: 24, height: 24, alignItems: 'center', justifyContent: 'center' },
  slot: { justifyContent: 'flex-end' },
});

function OptionRowBase({ value, label, selected, onSelect, accessibilityLabel, accessibilityLanguage, titleHeadline = false, testID }: OptionRowProps) {
  const theme = useTheme();
  const accent = useAccent();
  const focus = useFocusRing();
  const spec = useMemo(() => optionRowSpec(selected, theme.colors, accent), [selected, theme.colors, accent]);
  const handlePress = useCallback(() => onSelect(value), [onSelect, value]);
  const minHeight = optionRowMinHeight(titleHeadline);
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityLanguage={accessibilityLanguage}
      onPress={handlePress}
      onFocus={focus.onFocus}
      onBlur={focus.onBlur}
      testID={testID}
      style={({ pressed }) => [styles.row, { backgroundColor: pressed ? spec.pressedBackground : spec.background }]}>
      <View style={[styles.content, { minHeight: minHeight - spec.underlineSlot, paddingHorizontal: spec.paddingHorizontal }]}>
        <Text variant={titleHeadline ? 'headline' : 'subheading'} style={styles.title}>
          {label}
        </Text>
        <View style={styles.checkSlot}>{spec.showsCheck ? <Icon name="check" size="md" color={spec.checkColor} /> : null}</View>
      </View>
      <View style={[styles.slot, { height: spec.underlineSlot }]}>
        <View style={{ height: spec.lineHeight, backgroundColor: spec.lineColor }} />
      </View>
      <FocusRing visible={focus.focused} radius={0} inside />
    </Pressable>
  );
}

export const OptionRow = memo(OptionRowBase);
