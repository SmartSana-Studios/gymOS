import { useTranslation } from 'react-i18next';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { classesStyles as styles } from '@/components/classesStyles';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { IconChip } from '@/components/ui/IconChip';
import { ThemedText } from '@/components/themed-text';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { badgeColors } from '@/constants/status-roles';
import { STATUS_COLORS } from '@/constants/subscription-status';
import { useTheme } from '@/hooks/use-theme';
import { bookingRowState, formatSessionTimestamp, type BookingRow } from '@/lib/classBookings';

type Props = {
  rows: readonly BookingRow[];
  loading: boolean;
  loadError: boolean;
  refreshing: boolean;
  cancelBusyId: string | null;
  isConnected: boolean;
  onRefresh: () => void;
  onRetry: () => void;
  onCancelPress: (booking: BookingRow) => void;
  onBrowseAvailable: () => void;
};

/** Story 35.1: the "My Bookings" sub-tab of Classes (loading spinner, load-error card, the list with its empty state), moved out of app/(tabs)/classes/index.tsx
 * without a change of look. It takes rows, flags and callbacks as props: no fetching, no cancel rule (lib/classBookings.ts), no service import. */
export function ClassesBookingsList({
  rows,
  loading,
  loadError,
  refreshing,
  cancelBusyId,
  isConnected,
  onRefresh,
  onRetry,
  onCancelPress,
  onBrowseAvailable,
}: Props) {
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const theme = useTheme();

  return (
    <>
      {loading && <ActivityIndicator style={styles.loadingIndicator} />}

      {!loading && loadError && rows.length === 0 && (
        <View style={[styles.card, { borderColor: theme.border }]}>
          <ThemedText type="small" style={styles.error}>
            {t('classes.bookings.errorLoadFailed')}
          </ThemedText>
          <Pressable accessibilityRole="button" onPress={onRetry}>
            <ThemedText type="link">{t('common.tryAgain')}</ThemedText>
          </Pressable>
        </View>
      )}

      {!loading && (!loadError || rows.length > 0) && (
        <FlatList
          data={rows}
          keyExtractor={(item) => item.bookingId}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + BottomTabInset + Spacing.three }]}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <ThemedText type="small" themeColor="textSecondary">
                {t('classes.bookings.empty')}
              </ThemedText>
              <Pressable accessibilityRole="button" onPress={onBrowseAvailable}>
                <ThemedText type="link">{t('classes.bookings.browseAvailable')}</ThemedText>
              </Pressable>
            </View>
          }
          renderItem={({ item }) => (
            <Card variant="flat">
              <View style={styles.row}>
                <IconChip icon="calendar-blank" tint="primary" />
                <View style={styles.rowInfo}>
                  <ThemedText type="smallBold">{item.className}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {formatSessionTimestamp(item.scheduledAt, i18n.language)}
                  </ThemedText>
                </View>
                <View style={styles.rowAction}>
                  {bookingRowState(item) === 'cancelled' ? (
                    <Badge label={t('classes.bookings.cancelled')} colors={badgeColors(STATUS_COLORS.no_plan, theme.colors)} />
                  ) : cancelBusyId === item.bookingId ? (
                    <ActivityIndicator size="small" color={theme.textSecondary} />
                  ) : bookingRowState(item) === 'cancellable' ? (
                    <Pressable
                      accessibilityRole="button"
                      disabled={!isConnected}
                      onPress={() => onCancelPress(item)}
                      style={[styles.pillButton, styles.pillButtonDanger, !isConnected && styles.disabledText]}>
                      <ThemedText type="small" style={styles.pillButtonDangerText}>
                        {t('classes.bookings.cancel')}
                      </ThemedText>
                    </Pressable>
                  ) : (
                    <ThemedText type="small" themeColor="textSecondary">
                      {t('classes.bookings.cancellationClosed')}
                    </ThemedText>
                  )}
                </View>
              </View>
            </Card>
          )}
        />
      )}
    </>
  );
}
