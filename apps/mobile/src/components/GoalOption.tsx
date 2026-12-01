import { memo } from 'react';
import { Platform, Pressable, StyleSheet } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { radiusTokens } from '@/constants/tokens';
import { useAccent } from '@/hooks/use-gym-accent-color';
import { useTheme } from '@/hooks/use-theme';
import { hitSlopFor } from '@/lib/a11y';
import type { PillView } from '@/lib/weeklyGoalSheet';

/** Story 35.8 (MA-23, UX-DR19, UX-DR131, UX-DR156): one pill of the goal sheet, a radio of the group the screen labels with its question. Prop-only: `pill`
 * (lib/weeklyGoalSheet.ts, frozen) holds the value, whether it is chosen, whether it is the goal in force, whether it carries a check and the existing
 * accessibility label ("3 days a week, current"); this file only draws it. At least 44 by 44, sharing its row evenly (`flex: 1`), fully rounded. Unselected:
 * `surface` with a 1 pt `border-strong` outline. Selected: the `accent-muted` wash with a 2 pt `accent-fill` border. The numeral and the check are `text-primary`
 * always, never accent-coloured text, so they read on a pale or a dark gym colour alike. The hit area reaches 44 (iOS) or 48 (Android); in the one-row layout
 * neighbours overlap by 2 pt there, the stated exception (as in the calendar cells). */
export interface GoalOptionProps {
  pill: PillView;
  onSelect: (value: number) => void;
}

const PILL_SIZE = 44;
const CHECK_SIZE = 'xs';
const MAX_FONT_SCALE = 1.3;

const styles = StyleSheet.create({
  pill: {
    flex: 1,
    minWidth: PILL_SIZE,
    minHeight: PILL_SIZE,
    borderRadius: radiusTokens.full,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
});

function GoalOptionBase({ pill, onSelect }: GoalOptionProps) {
  const theme = useTheme();
  const accent = useAccent();
  const look = pill.selected
    ? { backgroundColor: accent.muted, borderColor: accent.fill, borderWidth: 2 }
    : { backgroundColor: theme.colors.surface, borderColor: theme.colors.borderStrong, borderWidth: 1 };
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={pill.accessibilityLabel}
      accessibilityState={{ selected: pill.selected, checked: pill.selected }}
      hitSlop={hitSlopFor(PILL_SIZE, PILL_SIZE, Platform.OS)}
      onPress={() => onSelect(pill.value)}
      style={[styles.pill, look]}>
      <Text variant="body-strong" maxFontSizeMultiplier={MAX_FONT_SCALE}>
        {pill.value}
      </Text>
      {pill.showCheck ? <Icon name="check" size={CHECK_SIZE} color="text-primary" /> : null}
    </Pressable>
  );
}

export const GoalOption = memo(GoalOptionBase);
