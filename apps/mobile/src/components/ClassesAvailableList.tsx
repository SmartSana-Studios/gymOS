import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, SectionList, useWindowDimensions, View, type SectionListData, type SectionListRenderItemInfo } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { classesEmptyImage } from '@/components/classesEmptyImage';
import { ClassesDayHeader } from '@/components/ClassesDayHeader';
import { ClassesHero } from '@/components/ClassesHero';
import { ClassesSkeleton } from '@/components/ClassesSkeleton';
import { classesStyles as styles } from '@/components/classesStyles';
import { DayStrip } from '@/components/DayStrip';
import { PillButton } from '@/components/ladder/PillButton';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorFace } from '@/components/ui/ErrorFace';
import { GroupCard } from '@/components/ui/GroupCard';
import { ListRow } from '@/components/ui/ListRow';
import { RefreshRow } from '@/components/ui/RefreshRow';
import { StatusChip } from '@/components/ui/StatusChip';
import { BottomTabInset } from '@/constants/theme';
import { spacingTokens } from '@/constants/tokens';
import { bookRowState, spotsLeft, type AvailableRow } from '@/lib/classBookings';
import { groupByDay, jumpTarget, sectionAtTop, stripCells, todayKeyOf, weekOf } from '@/lib/classDayStrip';
import { classesHeroFor } from '@/lib/classesHero';
import { classRowStacks } from '@/lib/largeFontLayout';
import { formatTime } from '@/lib/localeFormat';
import { screenStateOf } from '@/lib/screenState';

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

/** One day of the schedule: `index` is the section's place in the list, so a row that scrolls into view names its section without a lookup. Ladder look (2026-12-06): a day is
 * ONE list item, its rows together, because they are drawn in one card; `rows` is the same list for the day strip and the hero. */
interface DaySection {
  key: string;
  dayKey: string;
  index: number;
  rows: readonly AvailableRow[];
  data: readonly [readonly AvailableRow[]];
}

const NO_SECTIONS: DaySection[] = [];
const keyOf = (item: readonly AvailableRow[]) => item[0]?.classSessionId ?? '';
// A list item is a whole day's card, which can be taller than twice the viewport on a busy day or at large text; a 50% threshold could then never be met and the strip would stop
// following the scroll. 1% is enough: `sectionAtTop` takes the lowest viewable index, so extra viewable days below it change nothing.
const VIEWABILITY = { itemVisiblePercentThreshold: 1 } as const;
const ROW_MIN_HEIGHT = 72;
const MAX_JUMP_RETRIES = 3;
const JUMP_RETRY_MS = 60;

interface AvailableRowViewProps {
  item: AvailableRow;
  divider: boolean;
  expanded: boolean;
  busy: boolean;
  isConnected: boolean;
  stacked: boolean;
  /** Stable for the list's life (the list keeps the caller's handlers in a ref), so a row re-renders only when one of its own values changes. */
  onToggleExpanded: (sessionId: string) => void;
  onBook: (session: AvailableRow) => void;
}

/** One session row (Epic 35 review fix). A memoised component of its own, so a scroll that only moves the day strip, or a tap that expands or books one class, re-renders
 * that row and not the visible rest: `item` is the same object until a refresh, the other props are primitives, and both handlers are stable. The spoken label of the body
 * button carries the description once it is expanded (the label replaces the button's children for a screen reader, so the description would otherwise never be read). */
const AvailableRowView = memo(function AvailableRowView({ item, divider, expanded, busy, isConnected, stacked, onToggleExpanded, onBook }: AvailableRowViewProps) {
  const { t, i18n } = useTranslation();
  const rowState = bookRowState(item);
  const sessionId = item.classSessionId;
  const spots = t('classes.available.spotsLeft', { count: spotsLeft(item) });
  const meta = item.coachName ? t('classes.available.meta', { coach: item.coachName, spots }) : spots;
  const time = formatTime(item.scheduledAt, i18n.language);
  const showDescription = expanded && !!item.description;
  const toggle = useCallback(() => onToggleExpanded(sessionId), [onToggleExpanded, sessionId]);
  const book = useCallback(() => onBook(item), [onBook, item]);
  const bodyPress = useMemo(
    () =>
      item.description
        ? {
            onPress: toggle,
            expanded,
            label: showDescription
              ? t('classes.available.rowLabelExpanded', { name: item.className, time, meta, description: item.description })
              : t('classes.available.rowLabel', { name: item.className, time, meta }),
          }
        : undefined,
    [item.description, item.className, toggle, expanded, showDescription, t, time, meta],
  );
  // A chip sits at the start of its own box (`alignSelf: flex-start`), so it goes in a plain box that the row centres.
  const trailing =
    rowState === 'booked' ? (
      <View>
        <StatusChip role="success" icon="check-circle" label={t('classes.available.booked')} />
      </View>
    ) : rowState === 'full' ? (
      <View>
        <StatusChip role="neutral" label={t('classes.available.full')} />
      </View>
    ) : (
      <PillButton
        label={t('classes.available.book')}
        size="compact"
        loading={busy}
        disabled={!isConnected}
        accessibilityHint={isConnected ? undefined : t('classes.offlineBanner')}
        onPress={book}
      />
    );
  return (
    <ListRow
      title={item.className}
      meta={meta}
      leading={time}
      detail={showDescription ? (item.description ?? undefined) : undefined}
      minHeight={ROW_MIN_HEIGHT}
      truncateTitle
      stackTrailing={stacked}
      divider={divider}
      inCard
      trailing={trailing}
      bodyPress={bodyPress}
    />
  );
});

/** Story 35.1 / 35.2 (MA-16): the "Available" sub-tab of Classes. It takes rows, flags and callbacks as props: no fetching, no booking rule (`lib/classBookings.ts`), no date
 * work (`lib/classDayStrip.ts`), no service import. Top to bottom: the day strip (only when there are rows), then the hero card (`ClassesHero`), then each day's sessions as divided rows in one card under its day
 * header (Ladder look, 2026-12-06; Book is the compact pill), then the shared Refresh row. A first load is a skeleton, a failed load with nothing to show is the error face (its Try again is the existing retry), an empty schedule is the empty
 * state; a failed refresh with rows keeps them and the hook raises the existing toast. The strip's selected day is local UI state: a tap scrolls the list to that day's header
 * and the section at the top of the list moves it back (scroll sync). */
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
  const listRef = useRef<SectionList<readonly AvailableRow[], DaySection>>(null);

  const sections = useMemo<DaySection[]>(() => groupByDay(rows).map((group, index) => ({ key: group.dayKey, dayKey: group.dayKey, index, rows: group.rows, data: [group.rows] as const })), [rows]);
  // The clock is read when the rows change (a load or a refresh), so a screen left open past midnight corrects itself on its next refresh.
  const todayKey = useMemo(() => todayKeyOf(), [rows]); // eslint-disable-line react-hooks/exhaustive-deps

  const [pickedKey, setPickedKey] = useState<string | null>(null);
  const selectedKey = sections.some((section) => section.dayKey === pickedKey) ? pickedKey : (sections[0]?.dayKey ?? null);
  const cells = useMemo(
    () => (selectedKey === null ? [] : stripCells(weekOf(selectedKey), sections.map((section) => section.dayKey), todayKey, selectedKey)),
    [sections, selectedKey, todayKey],
  );

  // Scroll sync: the section at the top of the list is the selected day. The callback must stay the same function for the list's life, so it reads the sections from a ref.
  const sectionsRef = useRef(sections);
  useEffect(() => {
    sectionsRef.current = sections;
  }, [sections]);
  const onViewableItemsChanged = useCallback((info: { viewableItems: readonly { section?: unknown }[] }) => {
    const top = sectionAtTop(info.viewableItems.map((token) => (token.section as DaySection | undefined)?.index ?? -1));
    const dayKey = top === null ? undefined : sectionsRef.current[top]?.dayKey;
    if (dayKey !== undefined) setPickedKey(dayKey);
  }, []);

  // A jump to a section whose rows are not measured yet fails once; the list reports how far it got, we move to that estimate and try again a few times.
  const pendingSection = useRef<number | null>(null);
  const retries = useRef(0);
  const retryTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (retryTimer.current) clearTimeout(retryTimer.current);
    },
    [],
  );
  const scrollToSection = useCallback((sectionIndex: number) => {
    listRef.current?.scrollToLocation({ sectionIndex, itemIndex: 0, viewPosition: 0, animated: false });
  }, []);
  const onScrollToIndexFailed = useCallback(
    (info: { index: number; averageItemLength: number }) => {
      const target = pendingSection.current;
      if (target === null || retries.current >= MAX_JUMP_RETRIES) return;
      retries.current += 1;
      listRef.current?.getScrollResponder()?.scrollTo({ y: info.averageItemLength * info.index, animated: false });
      retryTimer.current = setTimeout(() => scrollToSection(target), JUMP_RETRY_MS);
    },
    [scrollToSection],
  );
  const handleSelect = useCallback(
    (dayKey: string) => {
      const target = jumpTarget(dayKey, sections);
      if (target === null) return;
      setPickedKey(sections[target].dayKey);
      pendingSection.current = target;
      retries.current = 0;
      scrollToSection(target);
    },
    [sections, scrollToSection],
  );

  const { state } = screenStateOf({
    loading,
    hasLoadedOnce: false,
    hasData: rows.length > 0,
    error: loadError,
    offline: !isConnected,
    retrying: loading && loadError && rows.length === 0,
  });

  // The hero card: the member's next booked class, or with none the selected day's header and its class count (today's, when the schedule is empty).
  const language = i18n.language;
  const header = useMemo(() => {
    if (state !== 'content' && state !== 'empty') return undefined;
    const hero = classesHeroFor({ rows, isBooked: (row) => bookRowState(row) === 'booked', selectedDayKey: selectedKey, todayKey, language, t });
    return hero ? <ClassesHero hero={hero} /> : undefined;
  }, [state, rows, selectedKey, todayKey, language, t]);

  // The caller's handlers go in a ref so the two below are the same functions for the list's life and a row's props never change because the screen re-rendered.
  const handlers = useRef({ onToggleExpanded, onBook });
  useEffect(() => {
    handlers.current = { onToggleExpanded, onBook };
  }, [onToggleExpanded, onBook]);
  const toggleExpanded = useCallback((sessionId: string) => handlers.current.onToggleExpanded(sessionId), []);
  const book = useCallback((session: AvailableRow) => handlers.current.onBook(session), []);

  const stacked = classRowStacks(useWindowDimensions().fontScale);

  const renderItem = useCallback(
    ({ item }: SectionListRenderItemInfo<readonly AvailableRow[], DaySection>) => (
      <GroupCard>
        {item.map((row, index) => (
          <AvailableRowView
            key={row.classSessionId}
            item={row}
            divider={index < item.length - 1}
            expanded={expandedSessionId === row.classSessionId}
            busy={bookingBusyId === row.classSessionId}
            isConnected={isConnected}
            stacked={stacked}
            onToggleExpanded={toggleExpanded}
            onBook={book}
          />
        ))}
      </GroupCard>
    ),
    [expandedSessionId, bookingBusyId, isConnected, stacked, toggleExpanded, book],
  );
  const renderSectionHeader = useCallback(
    ({ section }: { section: SectionListData<readonly AvailableRow[], DaySection> }) => <ClassesDayHeader dayKey={section.dayKey} todayKey={todayKey} />,
    [todayKey],
  );

  // Everything the SectionList receives is memoised: a scroll that moves the selected day re-renders this component, and with the same props the list (a pure
  // component) and its rows do nothing, so only the strip above it changes.
  const stateBlock = useMemo(
    () =>
      state === 'skeleton' ? (
        <ClassesSkeleton withStrip />
      ) : state === 'error' ? (
        <View style={[styles.state, styles.stateTop]}>
          <ErrorFace title={t('classes.available.errorTitle')} body={t('classes.available.errorLoadFailed')} retrying={loading} onRetry={onRetry} />
        </View>
      ) : (
        <View style={styles.state}>
          <EmptyState title={t('classes.available.emptyTitle')} body={t('classes.available.empty')} icon="calendar-blank" image={classesEmptyImage} />
        </View>
      ),
    [state, t, loading, onRetry],
  );
  const refreshControl = useMemo(() => <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />, [refreshing, onRefresh]);
  const contentContainerStyle = useMemo(
    () => [styles.listContent, { paddingBottom: insets.bottom + BottomTabInset + spacingTokens['4'] }],
    [insets.bottom],
  );
  const footer = useMemo(
    () =>
      state === 'content' || state === 'empty' ? (
        <View style={styles.refresh}>
          <RefreshRow onRefresh={onRefresh} refreshing={refreshing} />
        </View>
      ) : undefined,
    [state, onRefresh, refreshing],
  );
  const extraData = `${expandedSessionId ?? ''}|${bookingBusyId ?? ''}|${isConnected}|${stacked}`;

  return (
    <>
      {cells.length > 0 && state === 'content' ? <DayStrip cells={cells} onSelect={handleSelect} /> : null}
      <SectionList
        ref={listRef}
        style={styles.list}
        sections={state === 'content' ? sections : NO_SECTIONS}
        keyExtractor={keyOf}
        stickySectionHeadersEnabled={false}
        extraData={extraData}
        refreshControl={refreshControl}
        contentContainerStyle={contentContainerStyle}
        viewabilityConfig={VIEWABILITY}
        onViewableItemsChanged={onViewableItemsChanged}
        onScrollToIndexFailed={onScrollToIndexFailed}
        renderSectionHeader={renderSectionHeader}
        renderItem={renderItem}
        ListHeaderComponent={header}
        ListEmptyComponent={stateBlock}
        ListFooterComponent={footer}
      />
    </>
  );
}
