import { memo, useCallback, useEffect, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, SectionList, useWindowDimensions, View, type SectionListData, type SectionListRenderItemInfo } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ClassesDayHeader } from '@/components/ClassesDayHeader';
import { ClassesHero } from '@/components/ClassesHero';
import { ClassesSkeleton } from '@/components/ClassesSkeleton';
import { classesStyles as styles } from '@/components/classesStyles';
import { PillButton } from '@/components/ladder/PillButton';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorFace } from '@/components/ui/ErrorFace';
import { GroupCard } from '@/components/ui/GroupCard';
import { ListRow } from '@/components/ui/ListRow';
import { RefreshRow } from '@/components/ui/RefreshRow';
import { StatusChip } from '@/components/ui/StatusChip';
import { Text } from '@/components/ui/Text';
import { BottomTabInset } from '@/constants/theme';
import { spacingTokens } from '@/constants/tokens';
import { bookingRowState, type BookingRow } from '@/lib/classBookings';
import { groupByDay, todayKeyOf } from '@/lib/classDayStrip';
import { classesHeroFor } from '@/lib/classesHero';
import { classRowStacks } from '@/lib/largeFontLayout';
import { formatTime } from '@/lib/localeFormat';
import { screenStateOf } from '@/lib/screenState';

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

/** Ladder look (2026-12-06): a day is ONE list item, its rows together, because they are drawn in one card. */
interface DaySection {
  key: string;
  dayKey: string;
  data: readonly [readonly BookingRow[]];
}

const ROW_MIN_HEIGHT = 72;
const NO_SECTIONS: DaySection[] = [];
const keyOf = (item: readonly BookingRow[]) => item[0]?.bookingId ?? '';

interface BookingRowViewProps {
  item: BookingRow;
  divider: boolean;
  busy: boolean;
  isConnected: boolean;
  stacked: boolean;
  /** Stable for the list's life (the list keeps the caller's handler in a ref). */
  onCancelPress: (booking: BookingRow) => void;
}

/** One booking row (Epic 35 review fix): a memoised component of its own with primitive props and a stable handler, so a cancel in flight or a refresh re-renders only the
 * rows whose own values changed. */
const BookingRowView = memo(function BookingRowView({ item, divider, busy, isConnected, stacked, onCancelPress }: BookingRowViewProps) {
  const { t, i18n } = useTranslation();
  const rowState = bookingRowState(item);
  const cancel = useCallback(() => onCancelPress(item), [onCancelPress, item]);
  const trailing =
    rowState === 'cancelled' ? (
      <View>
        <StatusChip role="neutral" label={t('classes.bookings.cancelled')} />
      </View>
    ) : rowState === 'cancellable' ? (
      <PillButton
        label={t('classes.bookings.cancel')}
        size="compact"
        destructive
        loading={busy}
        disabled={!isConnected}
        accessibilityHint={isConnected ? undefined : t('classes.offlineBanner')}
        onPress={cancel}
      />
    ) : (
      <Text variant="body-small" themeColor="textSecondary" style={styles.closed}>
        {t('classes.bookings.cancellationClosed')}
      </Text>
    );
  return (
    <ListRow
      title={item.className}
      leading={formatTime(item.scheduledAt, i18n.language)}
      minHeight={ROW_MIN_HEIGHT}
      truncateTitle
      stackTrailing={stacked}
      divider={divider}
      inCard
      trailing={trailing}
    />
  );
});

/** Story 35.1 / 35.2 (MA-16): the "My bookings" sub-tab of Classes. The same day headers and one card of divided rows per day as Available, without the strip, under a hero card for the next booking that will run. A row ends in the state of
 * the booking: Cancel (destructive, compact) while the server allows it, "Cancellation closed" once it does not, and a neutral Cancelled chip for a class that was cancelled.
 * It takes rows, flags and callbacks as props: no fetching, no cancel rule (`lib/classBookings.ts`), no service import. */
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

  const sections = useMemo<DaySection[]>(() => groupByDay(rows).map((group) => ({ key: group.dayKey, dayKey: group.dayKey, data: [group.rows] as const })), [rows]);
  const todayKey = useMemo(() => todayKeyOf(), [rows]); // eslint-disable-line react-hooks/exhaustive-deps

  const { state } = screenStateOf({
    loading,
    hasLoadedOnce: false,
    hasData: rows.length > 0,
    error: loadError,
    offline: !isConnected,
    retrying: loading && loadError && rows.length === 0,
  });

  // The hero card names the next booking that will run; with none (or only cancelled ones) there is no card and the list or its empty state speaks.
  const language = i18n.language;
  const header = useMemo(() => {
    if (state !== 'content') return undefined;
    const hero = classesHeroFor({ rows, isBooked: (row) => bookingRowState(row) !== 'cancelled', selectedDayKey: undefined, todayKey, language, t });
    return hero ? <ClassesHero hero={hero} /> : undefined;
  }, [state, rows, todayKey, language, t]);

  const handler = useRef(onCancelPress);
  useEffect(() => {
    handler.current = onCancelPress;
  }, [onCancelPress]);
  const cancelPress = useCallback((booking: BookingRow) => handler.current(booking), []);
  const stacked = classRowStacks(useWindowDimensions().fontScale);

  const renderItem = useCallback(
    ({ item }: SectionListRenderItemInfo<readonly BookingRow[], DaySection>) => (
      <GroupCard>
        {item.map((row, index) => (
          <BookingRowView
            key={row.bookingId}
            item={row}
            divider={index < item.length - 1}
            busy={cancelBusyId === row.bookingId}
            isConnected={isConnected}
            stacked={stacked}
            onCancelPress={cancelPress}
          />
        ))}
      </GroupCard>
    ),
    [cancelBusyId, isConnected, stacked, cancelPress],
  );
  const renderSectionHeader = useCallback(
    ({ section }: { section: SectionListData<readonly BookingRow[], DaySection> }) => <ClassesDayHeader dayKey={section.dayKey} todayKey={todayKey} />,
    [todayKey],
  );

  const stateBlock =
    state === 'skeleton' ? (
      <ClassesSkeleton withStrip={false} />
    ) : state === 'error' ? (
      <View style={[styles.state, styles.stateTop]}>
        <ErrorFace title={t('classes.bookings.errorTitle')} body={t('classes.bookings.errorLoadFailed')} retrying={loading} onRetry={onRetry} />
      </View>
    ) : (
      <View style={styles.state}>
        <EmptyState
          title={t('classes.bookings.emptyTitle')}
          body={t('classes.bookings.empty')}
          icon="calendar-blank"
          action={{ label: t('classes.bookings.browseAvailable'), onPress: onBrowseAvailable }}
        />
      </View>
    );

  return (
    <SectionList
      style={styles.list}
      sections={state === 'content' ? sections : NO_SECTIONS}
      keyExtractor={keyOf}
      stickySectionHeadersEnabled={false}
      extraData={`${cancelBusyId ?? ''}|${isConnected}|${stacked}`}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + BottomTabInset + spacingTokens['4'] }]}
      renderSectionHeader={renderSectionHeader}
      renderItem={renderItem}
      ListHeaderComponent={header}
      ListEmptyComponent={stateBlock}
      ListFooterComponent={
        state === 'content' || state === 'empty' ? (
          <View style={styles.refresh}>
            <RefreshRow onRefresh={onRefresh} refreshing={refreshing} />
          </View>
        ) : undefined
      }
    />
  );
}
