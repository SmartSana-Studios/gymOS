import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { spacingTokens } from '@/constants/tokens';
import { useCalendar } from '@/hooks/use-calendar';
import { useAccent } from '@/hooks/use-gym-accent-color';
import { useSession } from '@/hooks/use-session';
import { useTheme } from '@/hooks/use-theme';
import type { DayCellView } from '@/lib/calendarView';
import { useOfflineSync } from '@/lib/offline-sync-context';

/** PREVIEW (2026-12-04), after the Ladder week row on Mobbin: this week's seven days in a card, each with its date, a filled tick on a visit day and a ring on today. */
export function WeekStrip() {
  const { colors } = useTheme();
  const accent = useAccent();
  const { session, gymId } = useSession();
  const { isConnected, pendingCheckInCount } = useOfflineSync();
  const { view } = useCalendar(isConnected, pendingCheckInCount, session?.user.id ?? null, gymId);
  // Only today's cell carries an outline, so its row is the current week.
  const week = view.weeks.find((w) => w.cells.some((c) => c.kind === 'day' && c.outline !== 'none'));

  return (
    <View style={[styles.card, { backgroundColor: colors.surface }]}>
      {view.weekdays.map((letter, index) => {
        const cell = week?.cells[index];
        const day: DayCellView | null = cell && cell.kind === 'day' ? cell : null;
        const today = day !== null && day.outline !== 'none';
        return (
          <View key={index} accessible accessibilityLabel={day?.accessibilityLabel ?? letter} style={styles.day}>
            <Text variant="body-small" themeColor={today ? 'textPrimary' : 'textSecondary'}>
              {letter}
            </Text>
            <View style={[styles.dot, day?.lit ? { backgroundColor: accent.fill, borderColor: accent.fill } : { borderColor: today ? accent.fill : colors.border }]}>
              {day?.lit ? (
                <Icon name="check" size="xs" tint={accent.onAccent} />
              ) : (
                <Text variant="body-small" themeColor={today ? 'textPrimary' : 'textSecondary'}>
                  {day?.numeral ?? ''}
                </Text>
              )}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', justifyContent: 'space-between', borderRadius: 20, paddingVertical: spacingTokens['4'], paddingHorizontal: spacingTokens['3'] },
  day: { alignItems: 'center', gap: spacingTokens['2'] },
  dot: { width: 34, height: 34, borderRadius: 17, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
});
