import { useMemo } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { CalendarDayCell } from '@/components/CalendarDayCell';
import { Skeleton } from '@/components/ui/Skeleton';
import { Text } from '@/components/ui/Text';
import { spacingTokens } from '@/constants/tokens';
import { useTheme } from '@/hooks/use-theme';
import { hitSlopFor } from '@/lib/a11y';
import { DAYS_IN_WEEK } from '@/lib/calendarGrid';
import { ROW_GAP, runPositions } from '@/lib/calendarLayout';
import { SKELETON_CELLS, type WeekView } from '@/lib/calendarView';

const MAX_FONT_SCALE = 1.3;

/** Story 35.3 (UX-DR65; MA-18), redrawn 2026-12-15: the plain month grid, no card. The Monday-first weekday header and the rows of day cells share seven equal flex columns, so a header
 * letter sits over its cells; each cell is a fixed circle (`size`, from `calendarCellSize`) centred in its column and carries a 44 pt (48 Android) hit area through
 * `hitSlopFor` (neighbouring hit areas overlap by a point or two: the stated exception to the 8 pt gap rule). Visit days side by side in a row join into one band
 * (`runPositions`; the column's width lets the band bridge the gutter). Rows sit 6 pt apart (`ROW_GAP`). Each row opens with its group
 * label ("Week of 10 November, 3 visit days"), read just before the row's cells and taking no room on screen; a week a Shield saved keeps its hairline under the
 * row. Layout only. The weekday header is decoration (every cell carries its full date in its label). */
export function CalendarGrid({ weekdays, weeks, size, columnWidth, onPressDay }: { weekdays: string[]; weeks: WeekView[]; size: number; columnWidth: number; onPressDay: (date: string) => void }) {
  const theme = useTheme();
  const hitSlop = useMemo(() => hitSlopFor(size, size, Platform.OS), [size]);
  return (
    <View style={styles.grid}>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.row}>
        {weekdays.map((letter, index) => (
          <View key={index} style={styles.column}>
            <Text variant="body-small" themeColor="textSecondary" maxFontSizeMultiplier={MAX_FONT_SCALE}>
              {letter}
            </Text>
          </View>
        ))}
      </View>
      {weeks.map((week) => {
        const runs = runPositions(week.cells);
        return (
        <View key={week.key} style={[styles.row, week.saved && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.colors.border, paddingBottom: spacingTokens['1'] }]}>
          {/* The row's group label: a screen reader meets it just before the row's cells. It takes no room on screen. */}
          <Text variant="body-small" style={styles.groupLabel}>
            {week.accessibilityLabel}
          </Text>
          {week.cells.map((cell, index) =>
            cell.kind === 'blank' ? (
              <View key={index} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[styles.column, { height: size }]} />
            ) : (
              <CalendarDayCell key={cell.date} cell={cell} size={size} columnWidth={columnWidth} run={runs[index]} hitSlop={hitSlop} onPress={onPressDay} />
            ),
          )}
        </View>
        );
      })}
    </View>
  );
}

/** 35 cell-shaped blocks while a month loads: five rows of seven, the same rows and columns as the grid. They must sit inside the screen's one `SkeletonGroup`, so the
 * cells and the hero block share one pulse and a screen reader meets the group as one "Loading" element. */
export function CalendarSkeleton({ size }: { size: number }) {
  const rows = SKELETON_CELLS / DAYS_IN_WEEK;
  return (
    <View style={styles.grid}>
      {Array.from({ length: rows }, (_, row) => (
        <View key={row} style={styles.row}>
          {Array.from({ length: DAYS_IN_WEEK }, (_, col) => (
            <View key={col} style={styles.column}>
              <Skeleton shape="block" width={size} height={size} />
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    gap: ROW_GAP,
  },
  row: {
    flexDirection: 'row',
  },
  column: {
    flex: 1,
    alignItems: 'center',
    minWidth: 0,
  },
  groupLabel: {
    position: 'absolute',
    width: 1,
    height: 1,
    overflow: 'hidden',
    opacity: 0,
  },
});
