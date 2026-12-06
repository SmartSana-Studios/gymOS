import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, RefreshControl, SectionList, useWindowDimensions, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader } from '@/components/ladder/AppHeader';
import { ProgressEntriesHero } from '@/components/progress/ProgressEntriesHero';
import { ProgressEntriesSkeleton } from '@/components/progress/ProgressEntriesSkeleton';
import { ProgressEntryListRow } from '@/components/progress/ProgressEntryListRow';
import { progressStyles as styles } from '@/components/progress/progressStyles';
import { Banner } from '@/components/ui/Banner';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorFace } from '@/components/ui/ErrorFace';
import { GroupCard } from '@/components/ui/GroupCard';
import { LiveAlert } from '@/components/ui/LiveAlert';
import { RefreshRow } from '@/components/ui/RefreshRow';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { spacingTokens } from '@/constants/tokens';
import { useTheme } from '@/hooks/use-theme';
import { entryRowStacks } from '@/lib/largeFontLayout';
import { formatShortDate } from '@/lib/localeFormat';
import { useOfflineSync } from '@/lib/offline-sync-context';
import { deleteStateOf, entriesByMonth, entriesHero, entriesNewestFirst, summarizeEntry } from '@/lib/progressEntriesView';
import { screenStateOf } from '@/lib/screenState';
import { supabase } from '@/lib/supabase';
import {
  deleteProgressEntry,
  getCachedProgressPayload,
  getCurrentMember,
  loadProgressScreenData,
  type ProgressEntryRow,
} from '@/services/progress';

// Story 36.6: the rules the screen used to hold inline (the field names without values, the newest-first order, which rows may delete) live in lib/progressEntriesView.ts,
// pure and tested; the screen keeps the load flow and the delete flow as the same text and composes the components of components/progress.

/** Story 10.3 Task 7: resolves Story 10.1's deferred entry-delete
 * affordance -- the first list view of raw entries in this codebase.
 * Prefers the in-memory `cachedProgressPayload` the Progress screen's own
 * `loadProgressScreenData` call already populated (Task 3) over a second
 * network round-trip, falling back to a fresh fetch only if this route is
 * ever reached without that data already in hand (e.g. Expo Router
 * restoring this route directly after an app restart, bypassing
 * `progress/index.tsx`). No pagination -- pilot-scale entry counts. */
export default function ProgressEntriesScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { fontScale } = useWindowDimensions();
  const { isConnected } = useOfflineSync();

  const [entries, setEntries] = useState<ProgressEntryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  // Story 36.6: a retry started from the error face keeps the face up with its spinner, and the Refresh row says when the list last loaded.
  const [retrying, setRetrying] = useState(false);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);

  // Review finding: same requestIdRef/isCurrent() convention as
  // progress/index.tsx and (tabs)/index.tsx -- guards a stale in-flight
  // response (or this screen unmounting) from overwriting fresher state.
  const requestIdRef = useRef(0);
  const isMountedRef = useRef(true);
  useEffect(() => {
    // Set on every run: React re-runs effects on a mounted screen (a live code update does), and a flag left false makes every later load return early.
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const loadEntries = useCallback(
    async (isRefresh = false) => {
      const requestId = ++requestIdRef.current;
      const isCurrent = () => requestIdRef.current === requestId;

      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setLoadError(false);
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const userId = sessionData.session?.user.id;
        if (!userId) {
          if (isCurrent()) setLoadError(true);
          return;
        }
        const member = await getCurrentMember(userId);
        if (!isCurrent()) return;
        if (!member) {
          setLoadError(true);
          return;
        }

        // Review finding: only falls back to the cache when offline or the
        // fetch itself fails, mirroring progress/index.tsx's own pattern --
        // an un-gated cache-first read here previously showed stale data
        // even while online.
        if (!isConnected) {
          const cached = getCachedProgressPayload(member.memberId);
          if (cached) {
            setEntries(cached.entries);
            setHasLoadedOnce(true);
          } else {
            setLoadError(true);
          }
          return;
        }

        const { data } = await loadProgressScreenData(member.memberId);
        if (!isCurrent()) return;
        if (data) {
          setEntries(data.entries);
          setHasLoadedOnce(true);
          setUpdatedAt(Date.now());
          return;
        }

        const cached = getCachedProgressPayload(member.memberId);
        if (cached) {
          setEntries(cached.entries);
          setHasLoadedOnce(true);
        } else {
          setLoadError(true);
        }
      } catch {
        if (!isCurrent()) return;
        setLoadError(true);
      } finally {
        if (isCurrent()) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [isConnected],
  );

  useEffect(() => {
    void loadEntries();
  }, [loadEntries]);

  const handleDeleteConfirmed = useCallback(
    async (entryId: string) => {
      setDeletingId(entryId);
      try {
        const { error } = await deleteProgressEntry(entryId);
        if (error) {
          if (isMountedRef.current) Alert.alert(t('progress.entries.deleteErrorTitle'), t('progress.entries.deleteErrorBody'));
          return;
        }
        if (isMountedRef.current) setEntries((prev) => prev.filter((entry) => entry.id !== entryId));
      } finally {
        if (isMountedRef.current) setDeletingId(null);
      }
    },
    [t],
  );

  const handleDeletePress = useCallback(
    (entryId: string) => {
      if (!isConnected || deletingId) return;
      Alert.alert(t('progress.entries.deleteConfirmTitle'), t('progress.entries.deleteConfirmBody'), [
        {
          text: t('progress.entries.deleteConfirmAction'),
          style: 'destructive',
          onPress: () => void handleDeleteConfirmed(entryId),
        },
        { text: t('common.cancel'), style: 'cancel' },
      ]);
    },
    [isConnected, deletingId, t, handleDeleteConfirmed],
  );

  async function handleRetry() {
    setRetrying(true);
    try {
      await loadEntries();
    } finally {
      setRetrying(false);
    }
  }

  // Reverse-chronological -- `entries` (from loadProgressScreenData/cache)
  // is sorted ascending by loggedAt for the chart's sake, so this list
  // reverses it for its own most-recent-first display.
  const sortedEntries = useMemo(() => entriesNewestFirst(entries), [entries]);
  const rows = useMemo(
    () =>
      sortedEntries.map((entry) => {
        const date = formatShortDate(entry.loggedAt, i18n.language);
        return { id: entry.id, date, summary: summarizeEntry(entry, t), deleteLabel: t('progress.entries.deleteLabel', { date }), deleteText: t('progress.entries.deleteConfirmAction') };
      }),
    [sortedEntries, t, i18n.language],
  );
  const stacked = entryRowStacks(fontScale);
  const hero = useMemo(() => entriesHero(entries, i18n.language, t), [entries, t, i18n.language]);
  // Ladder look (2026-12-06): a month is ONE list item, its rows together, because they are drawn in one card (as History does).
  const months = useMemo(() => entriesByMonth(sortedEntries, rows, i18n.language), [sortedEntries, rows, i18n.language]);

  // Story 36.6: one of four faces. The first load is the skeleton; later loads keep the rows (a refocus never blanks them); a failed first load is the error face; no entry is
  // the empty state. A refresh started by the pull or the row never shows the skeleton, because the rows stay.
  const { state } = screenStateOf({ loading, hasLoadedOnce, hasData: entries.length > 0, error: loadError, offline: !isConnected, retrying });

  const header = state === 'content' ? <ProgressEntriesHero hero={hero} /> : undefined;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        {/* The title row is never inside the skeleton. */}
        <AppHeader title={t('progress.entries.title')} onBack={() => (router.canGoBack() ? router.back() : router.replace('/progress'))} />

        {!isConnected ? (
          <View style={styles.entriesHeader}>
            <Banner tone="warning" message={t('progress.entries.requiresConnectivity')} />
          </View>
        ) : null}

        {state === 'skeleton' ? <ProgressEntriesSkeleton /> : null}

        {state === 'error' ? (
          <LiveAlert message={[t('progress.entries.errorLoadTitle'), t('progress.entries.errorLoadFailed')]} role="alert" style={styles.padded}>
            <ErrorFace title={t('progress.entries.errorLoadTitle')} body={t('progress.entries.errorLoadFailed')} onRetry={() => void handleRetry()} retrying={retrying} />
          </LiveAlert>
        ) : null}

        {state === 'content' || state === 'empty' ? (
          <SectionList
            sections={months}
            extraData={`${deletingId}|${isConnected}|${stacked}`}
            keyExtractor={(_, index) => String(index)}
            stickySectionHeadersEnabled={false}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void loadEntries(true)} />}
            contentContainerStyle={[styles.entriesList, { paddingBottom: insets.bottom + spacingTokens['7'] }]}
            ListHeaderComponent={header}
            ListEmptyComponent={
              <View style={styles.padded}>
                <EmptyState icon="chart-line" title={t('progress.entries.emptyTitle')} body={t('progress.entries.empty')} />
              </View>
            }
            ListFooterComponent={
              <View style={styles.entriesFooter}>
                <RefreshRow updatedAt={updatedAt} onRefresh={() => void loadEntries(true)} refreshing={refreshing} />
              </View>
            }
            renderSectionHeader={({ section }) => (section.title ? <SectionHeader title={section.title} /> : null)}
            renderItem={({ item: items }) => (
              <GroupCard>
                {items.map((item, index) => (
                  <ProgressEntryListRow
                    key={item.id}
                    id={item.id}
                    date={item.date}
                    summary={item.summary}
                    deleteLabel={item.deleteLabel}
                    deleteText={item.deleteText}
                    state={deleteStateOf({ isConnected, deletingId, rowId: item.id })}
                    stacked={stacked}
                    divider={index < items.length - 1}
                    onDelete={handleDeletePress}
                  />
                ))}
              </GroupCard>
            )}
          />
        ) : null}
      </SafeAreaView>
    </View>
  );
}
