import { useCallback, useMemo, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, RefreshControl, SectionList, useWindowDimensions, View, type SectionListData, type SectionListRenderItemInfo } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HistoryCheckInRow } from '@/components/history/HistoryCheckInRow';
import { HistoryPaymentRow } from '@/components/history/HistoryPaymentRow';
import { HistorySkeleton } from '@/components/history/HistorySkeleton';
import { historyStyles as styles } from '@/components/history/historyStyles';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorFace } from '@/components/ui/ErrorFace';
import { GroupCard } from '@/components/ui/GroupCard';
import { LiveAlert } from '@/components/ui/LiveAlert';
import { RefreshRow } from '@/components/ui/RefreshRow';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Text } from '@/components/ui/Text';
import type { IconName } from '@/constants/icons';
import { spacingTokens } from '@/constants/tokens';
import { useTheme } from '@/hooks/use-theme';
import type { HistoryItem, HistorySection } from '@/lib/historyView';
import { historyRowStacks } from '@/lib/largeFontLayout';
import type { ScreenState } from '@/lib/screenState';

type Props = {
  /** Which of the four faces to show (`screenStateOf`). */
  state: ScreenState;
  sections: HistorySection<HistoryItem>[];
  /** The hero card with "View Plan" under it (or "View Plan" alone when no hero can be drawn): the first element of the list, and above the error face. */
  header: ReactNode;
  errorTitle: string;
  errorBody: string;
  /** A retry started from the error face is in flight: the face stays up and its button spins. */
  retrying: boolean;
  onRetry: () => void;
  emptyIcon: IconName;
  emptyTitle: string;
  emptyBody: string;
  /** The Check-ins empty state keeps its "Check In" action. */
  emptyAction?: { label: string; onPress: () => void };
  refreshing: boolean;
  onRefresh: () => void;
  /** When the segment last loaded, in epoch milliseconds, for the Refresh row. */
  updatedAt: number | null;
  loadingMore: boolean;
  pageError: boolean;
  /** The sentence of the inline retry row. */
  pageErrorText: string;
  onEndReached: () => void;
  onPageRetry: () => void;
  /** Stable for the screen's life: a payment row calls it with its id. */
  onOpenPayment: (id: string) => void;
};

/** Ladder look (2026-12-06): a month is ONE list item, its rows together, because they are drawn in one card. */
interface MonthSection {
  key: string;
  title: string;
  data: readonly [readonly HistoryItem[]];
}

type Section = SectionListData<readonly HistoryItem[], MonthSection>;

const keyOf = (item: readonly HistoryItem[]) => item[0]?.id ?? '';
const renderHeader = ({ section }: { section: Section }) => (section.title ? <SectionHeader title={section.title} /> : null);

function PageFooter({ loadingMore, pageError, pageErrorText, onPageRetry, updatedAt, refreshing, onRefresh }: Pick<Props, 'loadingMore' | 'pageError' | 'pageErrorText' | 'onPageRetry' | 'updatedAt' | 'refreshing' | 'onRefresh'>) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  return (
    <View style={styles.footer}>
      {loadingMore ? <ActivityIndicator color={colors.textSecondary} accessibilityLabel={t('common.loading')} /> : null}
      {!loadingMore && pageError ? (
        <LiveAlert message={pageErrorText} role="alert" style={styles.pageError}>
          <Text variant="body-small" style={{ color: colors.status.danger.text }}>
            {pageErrorText}
          </Text>
          <Button label={t('common.tryAgain')} variant="tertiary" size="compact" onPress={onPageRetry} />
        </LiveAlert>
      ) : null}
      <RefreshRow updatedAt={updatedAt} onRefresh={onRefresh} refreshing={refreshing} />
    </View>
  );
}

/** MA-11 (UX-DR125, UX-DR140 to UX-DR145): the list under the controls for one segment. A first load is the skeleton; a failed first load is the error face; otherwise a
 * `SectionList` under the hero card of month headers and one card of divided rows per month (Ladder look, 2026-12-06) with pull to refresh, the next-page spinner or inline retry row and the shared Refresh row at the end. An empty
 * segment is the empty state. Rows are memoised components and `renderItem` is the one function for the screen's life, so a scroll or a page load re-renders only new rows.
 * It takes view models and callbacks only: no query, no cursor, no routing. */
export function HistoryList({
  state,
  sections,
  header,
  errorTitle,
  errorBody,
  retrying,
  onRetry,
  emptyIcon,
  emptyTitle,
  emptyBody,
  emptyAction,
  refreshing,
  onRefresh,
  updatedAt,
  loadingMore,
  pageError,
  pageErrorText,
  onEndReached,
  onPageRetry,
  onOpenPayment,
}: Props) {
  const insets = useSafeAreaInsets();
  const { fontScale } = useWindowDimensions();
  const stacked = historyRowStacks(fontScale);

  const months = useMemo<MonthSection[]>(() => sections.map((section) => ({ key: section.key, title: section.title, data: [section.data] as const })), [sections]);

  const renderItem = useCallback(
    ({ item: items }: SectionListRenderItemInfo<readonly HistoryItem[], MonthSection>) => (
      <GroupCard>
        {items.map((item, index) => {
          const divider = index < items.length - 1;
          return item.kind === 'payment' ? (
            <HistoryPaymentRow
              key={item.id}
              id={item.id}
              title={item.title}
              meta={item.meta}
              chipRole={item.chip.role}
              chipLabel={item.chip.label}
              label={item.label}
              stacked={stacked}
              divider={divider}
              onOpen={onOpenPayment}
            />
          ) : (
            <HistoryCheckInRow key={item.id} title={item.title} meta={item.meta} value={item.value} divider={divider} />
          );
        })}
      </GroupCard>
    ),
    [stacked, onOpenPayment],
  );

  if (state === 'skeleton') return <HistorySkeleton />;
  if (state === 'error') {
    return (
      <>
        {header}
        <LiveAlert message={[errorTitle, errorBody]} role="alert" style={styles.state}>
          <ErrorFace title={errorTitle} body={errorBody} onRetry={onRetry} retrying={retrying} />
        </LiveAlert>
      </>
    );
  }
  return (
    <SectionList
      style={styles.list}
      sections={months}
      keyExtractor={keyOf}
      renderItem={renderItem}
      renderSectionHeader={renderHeader}
      ListHeaderComponent={<>{header}</>}
      stickySectionHeadersEnabled={false}
      extraData={stacked}
      onEndReached={onEndReached}
      onEndReachedThreshold={0.5}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + spacingTokens['3'] }]}
      ListEmptyComponent={
        <View style={styles.state}>
          <EmptyState icon={emptyIcon} title={emptyTitle} body={emptyBody} action={emptyAction} />
        </View>
      }
      ListFooterComponent={
        <PageFooter
          loadingMore={loadingMore}
          pageError={pageError}
          pageErrorText={pageErrorText}
          onPageRetry={onPageRetry}
          updatedAt={updatedAt}
          refreshing={refreshing}
          onRefresh={onRefresh}
        />
      }
    />
  );
}
