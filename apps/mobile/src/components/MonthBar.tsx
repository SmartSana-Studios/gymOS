import { memo } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { FocusRing, useFocusRing } from '@/components/ui/FocusRing';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { radiusTokens, spacingTokens } from '@/constants/tokens';
import { useTheme } from '@/hooks/use-theme';
import { TOUCH_MIN } from '@/lib/a11y';

/** Story 35.3 (UX-DR76; MA-18): the month bar of the calendar. A previous caret at the start, the month and year in `subheading` between, a next caret at the end.
 * Prop-only: the labels, the two bounds and the two handlers come from `lib/calendarView.ts` through the panel. Each caret is a 24 pt glyph in a 44 pt hit area (48 on
 * Android). A caret that cannot move is `text-tertiary` with the disabled accessibility state: it is not dimmed with opacity, and it is not pressable. The month
 * and year carry the header role and the heading's own spoken label ("November 2026. 9 visit days."). */
export interface MonthBarProps {
  /** "November 2026". */
  label: string;
  /** What a screen reader says for the heading. */
  headingLabel: string;
  prevLabel: string;
  nextLabel: string;
  canPrev: boolean;
  canNext: boolean;
  onPrev: () => void;
  onNext: () => void;
}

const HIT = Platform.OS === 'android' ? TOUCH_MIN.android : TOUCH_MIN.ios;

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  caret: { width: HIT, height: HIT, alignItems: 'center', justifyContent: 'center', borderRadius: radiusTokens.full },
  label: { flex: 1, textAlign: 'center', paddingHorizontal: spacingTokens['2'] },
});

function CaretButton({ name, label, enabled, onPress }: { name: 'caret-left' | 'caret-right'; label: string; enabled: boolean; onPress: () => void }) {
  const theme = useTheme();
  const focus = useFocusRing({ disabled: !enabled });
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !enabled }}
      disabled={!enabled}
      onPress={onPress}
      onFocus={focus.onFocus}
      onBlur={focus.onBlur}
      style={({ pressed }) => [styles.caret, pressed && enabled ? { backgroundColor: theme.colors.surface } : null]}>
      <Icon name={name} size="md" color={enabled ? 'text-primary' : 'text-tertiary'} />
      <FocusRing visible={focus.focused} radius={radiusTokens.full} />
    </Pressable>
  );
}

function MonthBarBase({ label, headingLabel, prevLabel, nextLabel, canPrev, canNext, onPrev, onNext }: MonthBarProps) {
  return (
    <View style={styles.bar}>
      <CaretButton name="caret-left" label={prevLabel} enabled={canPrev} onPress={onPrev} />
      <Text variant="subheading" accessibilityRole="header" accessibilityLabel={headingLabel} style={styles.label}>
        {label}
      </Text>
      <CaretButton name="caret-right" label={nextLabel} enabled={canNext} onPress={onNext} />
    </View>
  );
}

export const MonthBar = memo(MonthBarBase);
