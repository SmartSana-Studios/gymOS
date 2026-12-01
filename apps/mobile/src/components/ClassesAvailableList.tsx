import { useTranslation } from 'react-i18next';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { classesStyles as styles } from '@/components/classesStyles';
import { Card } from '@/components/ui/Card';
import { IconChip } from '@/components/ui/IconChip';
import { ThemedText } from '@/components/themed-text';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { useGymAccentColor } from '@/hooks/use-gym-accent-color';
import { useTheme } from '@/hooks/use-theme';
import { getContrastTextColor } from '@/lib/color-contrast';
import { bookRowState, formatSessionTimestamp, type AvailableRow } from '@/lib/classBookings';

type Props = {
  rows: readonly AvailableRow[];
  loading: boolean;
  loadError: boolean;
  refreshing: boolean;
  expandedSessionId: string | null;
  bookingBusyId: string | null;
  isConnected: boolean;
  onRefresh: () => void;
  onRetry: () => void;
  onToggleExpanded: (sessionId: string) => void;
  onBook: (session: AvailableRow) => void;
};

/** Story 35.1: the "Available" sub-tab of Classes (loading spinner, load-error card, the list with its empty state), moved out of app/(tabs)/classes/index.tsx
 * without a change of look. It takes rows, flags and callbacks as props: no fetching, no booking rule (lib/classBookings.ts), no service import. */
export function ClassesAvailableList({
  rows,
  loading,
  loadError,
  refreshing,
  expandedSessionId,
  bookingBusyId,
  isConnected,
  onRefresh,
  onRetry,
  onToggleExpanded,
  onBook,
}: Props) {
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const accent = useGymAccentColor();

  function renderBookAction(session: AvailableRow) {
    if (bookingBusyId === session.classSessionId) {
      return <ActivityIndicator size="small" color={theme.textSecondary} />;
    }
    const state = bookRowState(session);
    if (state === 'booked') {
      return (
        <ThemedText type="small" themeColor="textSecondary">
          {t('classes.available.booked')}
        </ThemedText>
      );
    }
    if (state === 'full') {
      return (
        <ThemedText type="small" themeColor="textSecondary">
          {t('classes.available.full')}
        </ThemedText>
      );
    }
    return (
      <Pressable
        accessibilityRole="button"
        disabled={!isConnected}
        onPress={() => onBook(session)}
        style={[styles.pillButton, { backgroundColor: accent }, !isConnected && styles.disabledText]}>
        <ThemedText type="small" style={{ color: getContrastTextColor(accent) }}>
          {t('classes.available.book')}
        </ThemedText>
      </Pressable>
    );
  }

  return (
    <>
      {loading && <ActivityIndicator style={styles.loadingIndicator} />}

      {!loading && loadError && rows.length === 0 && (
        <View style={[styles.card, { borderColor: theme.border }]}>
          <ThemedText type="small" style={styles.error}>
            {t('classes.available.errorLoadFailed')}
          </ThemedText>
          <Pressable accessibilityRole="button" onPress={onRetry}>
            <ThemedText type="link">{t('common.tryAgain')}</ThemedText>
          </Pressable>
        </View>
      )}

      {!loading && (!loadError || rows.length > 0) && (
        <FlatList
          data={rows}
          keyExtractor={(item) => item.classSessionId}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + BottomTabInset + Spacing.three }]}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <ThemedText type="small" themeColor="textSecondary">
                {t('classes.available.empty')}
              </ThemedText>
            </View>
          }
          renderItem={({ item }) => (
            <Card variant="flat">
              <View style={styles.row}>
                <IconChip icon="calendar-blank" tint="primary" />
                <Pressable
                  accessibilityRole="button"
                  onPress={() => onToggleExpanded(item.classSessionId)}
                  style={styles.rowInfo}>
                  <ThemedText type="smallBold">{item.className}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {formatSessionTimestamp(item.scheduledAt, i18n.language)} · {item.coachName}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {t('classes.available.capacityFormat', { booked: item.bookedCount, capacity: item.capacity })}
                  </ThemedText>
                  {expandedSessionId === item.classSessionId && item.description && (
                    <ThemedText type="small" themeColor="textSecondary" style={styles.description}>
                      {item.description}
                    </ThemedText>
                  )}
                </Pressable>
                <View style={styles.rowAction}>{renderBookAction(item)}</View>
              </View>
            </Card>
          )}
        />
      )}
    </>
  );
}
