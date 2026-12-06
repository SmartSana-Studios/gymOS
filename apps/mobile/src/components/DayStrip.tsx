import { memo, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { FocusRing, useFocusRing } from '@/components/ui/FocusRing';
import { Text } from '@/components/ui/Text';
import { radiusTokens, spacingTokens } from '@/constants/tokens';
import { useAccent } from '@/hooks/use-gym-accent-color';
import { useTheme } from '@/hooks/use-theme';
import type { StripCell } from '@/lib/classDayStrip';
import { formatLongDate, formatWeekdayShort } from '@/lib/localeFormat';

/** Story 35.2 (UX-DR55, MA-16): the day strip of Classes, a jump control and not a filter. Seven flex cells, Monday first (the first cell sits at the start edge in both
 * directions), each the short weekday in `body-small` `text-secondary` above the date in `body-strong`, a hit area of at least 48 high and the strip's width over seven wide
 * (46 at 360 wide; 41 at 320, the one stated exception to 44). The selected day is a 36-pt `accent-fill` pill with an `on-accent` numeral, and it is the only place the gym
 * accent appears on the screen. Today when not selected has a 2-pt `text-primary` ring around the numeral; past days are `text-secondary` (a colour, not opacity) and stay
 * tappable. Both texts stop growing at 130% font scale so a cell never grows.
 *
 * It only draws the cells it is given (`lib/classDayStrip.ts` builds them) and calls `onSelect` with the tapped day. No query, no date arithmetic. */
const MAX_FONT_SCALE = 1.3;
const CELL_MIN_HEIGHT = 48;
const PILL_SIZE = 36;
const RING_WIDTH = 2;

export interface DayStripProps {
  cells: readonly StripCell[];
  onSelect: (dayKey: string) => void;
}

const styles = StyleSheet.create({
  strip: { flexDirection: 'row', paddingHorizontal: spacingTokens['screen-margin'], marginTop: spacingTokens['3'] },
  // Epic 35 review fix: the strip's name is a real (accessible) element, first in the group and drawn at one point out of the layout, because a label on a plain container is
  // never announced on either platform. A screen reader reads it as a heading before the seven days.
  groupName: { position: 'absolute', width: 1, height: 1, opacity: 0 },
  cell: { flex: 1, minHeight: CELL_MIN_HEIGHT, alignItems: 'center', justifyContent: 'center' },
  pill: {
    width: PILL_SIZE,
    height: PILL_SIZE,
    borderRadius: radiusTokens.pill,
    borderWidth: RING_WIDTH,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

function DayStripBase({ cells, onSelect }: DayStripProps) {
  const { t } = useTranslation();
  return (
    <View style={styles.strip}>
      <Text variant="body-small" accessibilityRole="header" style={styles.groupName}>
        {t('classes.strip.label')}
      </Text>
      {cells.map((cell) => (
        <StripCellView key={cell.dayKey} cell={cell} onSelect={onSelect} />
      ))}
    </View>
  );
}

/** The spoken label names the date and whether it is today. "Selected" is not in it: `accessibilityState.selected` already carries it (said once, not twice). */
function cellLabelKey(cell: StripCell): string {
  return cell.isToday ? 'classes.strip.cellToday' : 'classes.strip.cell';
}

const StripCellView = memo(function StripCellView({ cell, onSelect }: { cell: StripCell; onSelect: (dayKey: string) => void }) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const accent = useAccent();
  const focus = useFocusRing();

  const pillStyle = useMemo(
    () => [
      styles.pill,
      cell.isSelected ? { backgroundColor: accent.fill } : cell.isToday ? { borderColor: theme.colors.textPrimary } : null,
    ],
    [cell.isSelected, cell.isToday, accent.fill, theme.colors.textPrimary],
  );
  const numeralColor = cell.isSelected ? accent.onAccent : cell.isPast ? theme.colors.textSecondary : theme.colors.textPrimary;
  const numeralStyle = useMemo(() => ({ color: numeralColor }), [numeralColor]);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t(cellLabelKey(cell), { date: formatLongDate(cell.dayKey, i18n.language) })}
      accessibilityState={{ selected: cell.isSelected }}
      onPress={() => onSelect(cell.dayKey)}
      onFocus={focus.onFocus}
      onBlur={focus.onBlur}
      style={styles.cell}>
      <Text variant="body-small" themeColor="textSecondary" maxFontSizeMultiplier={MAX_FONT_SCALE}>
        {formatWeekdayShort(cell.dayKey, i18n.language)}
      </Text>
      <View style={pillStyle}>
        <Text variant="body-strong" maxFontSizeMultiplier={MAX_FONT_SCALE} style={numeralStyle}>
          {cell.dayOfMonth}
        </Text>
      </View>
      <FocusRing visible={focus.focused} radius={radiusTokens.control} />
    </Pressable>
  );
});

export const DayStrip = memo(DayStripBase);
