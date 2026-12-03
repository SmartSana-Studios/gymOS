import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, useWindowDimensions, View, type HostInstance } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { LogEntrySheet } from '@/components/LogEntrySheet';
import { ProgressMeasurements, type MeasurementDisplayRow } from '@/components/progress/ProgressMeasurements';
import { ProgressPhotos, type PhotoDisplay } from '@/components/progress/ProgressPhotos';
import { progressStyles as styles } from '@/components/progress/progressStyles';
import { ProgressSkeleton } from '@/components/progress/ProgressSkeleton';
import { ProgressWeightBlock } from '@/components/progress/ProgressWeightBlock';
import { WeightChart } from '@/components/WeightChart';
import { BackControl } from '@/components/ui/BackControl';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorFace } from '@/components/ui/ErrorFace';
import { LiveAlert } from '@/components/ui/LiveAlert';
import { RefreshRow } from '@/components/ui/RefreshRow';
import { Text } from '@/components/ui/Text';
import { spacingTokens } from '@/constants/tokens';
import { useTheme } from '@/hooks/use-theme';
import { GymAccentColorProvider, useGymAccentColor } from '@/hooks/use-gym-accent-color';
import { progressHeaderStacks } from '@/lib/largeFontLayout';
import { formatDecimal, formatShortDate } from '@/lib/localeFormat';
import { formatDelta, formatMeasurement } from '@/lib/progressFormat';
import { buildMeasurementRows, buildWeightChartGeometry, measurementRowLabel, photoThumbState, resolveDeltaColor, summarizeChart, summarizeWeight, type ChartPoint } from '@/lib/progressView';
import { getProgressPhotoSignedUrl } from '@/lib/photo-upload';
import { useOfflineSync } from '@/lib/offline-sync-context';
import { screenStateOf } from '@/lib/screenState';
import { supabase } from '@/lib/supabase';
import {
  getCachedProgressPayload,
  getCurrentMember,
  loadProgressScreenData,
  type ProgressEntryRow,
  type ProgressScreenData,
} from '@/services/progress';

// Story 36.4: the calculations (the chart geometry, the measurement rows, the delta rule, the weight summary) live in lib/progressView.ts, pure and tested. The delta rule
// returns a role, `success` or `neutral`, and the weight block reads that role's status text colour: green toward the goal, the quiet grey otherwise, never red (EXPERIENCE
// MA-15). Story 36.5 redrew the screen on the shared components: this file holds the data flow and composes the `components/progress` folder and `components/WeightChart.tsx`.
const NO_ENTRIES: ProgressEntryRow[] = [];

/** MA-15. On mount, resolves the caller's own member id (`getCurrentMember`,
 * reused from `services/progress.ts`) then `loadProgressScreenData`. AC #3:
 * when `isConnected === false`, or a fresh fetch fails/throws, falls back to
 * the module-level `cachedProgressPayload` (session-lifetime only, see the
 * story's Dev Notes "What 'Local Cache' Means Here") rather than blanking
 * the screen -- a cold start with nothing cached yet shows the existing
 * empty/error pattern instead, same as any other screen's first-load
 * failure. */
export default function ProgressScreen() {
  // Story 31.4: the screen left the (tabs) group, whose layout supplied the gym accent colour, so it supplies its own like the other pushed gym screens.
  return (
    <GymAccentColorProvider>
      <ProgressScreenContent />
    </GymAccentColorProvider>
  );
}

function ProgressScreenContent() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const accent = useGymAccentColor();
  const { fontScale } = useWindowDimensions();
  const { isConnected, pendingProgressEntryCount } = useOfflineSync();

  const [screenData, setScreenData] = useState<ProgressScreenData | null>(null);
  const [usingCachedData, setUsingCachedData] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  // Story 36.5: a retry started from the error face keeps the face up with its spinner, a pull to refresh shows the system spinner, and the Refresh row says when the data last loaded.
  const [retrying, setRetrying] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);
  const [logEntrySheetVisible, setLogEntrySheetVisible] = useState(false);
  // Story 36.3: the header's Log control, so the screen reader's focus returns to it when the sheet closes.
  const logButtonRef = useRef<HostInstance>(null);
  const [chartWidth, setChartWidth] = useState(0);
  const [selectedPointIndex, setSelectedPointIndex] = useState<number | null>(null);
  const [photoSignedUrls, setPhotoSignedUrls] = useState<Record<string, string>>({});
  const [failedPhotoIds, setFailedPhotoIds] = useState<Set<string>>(new Set());

  // Review finding: mirrors (tabs)/index.tsx's own requestIdRef/isCurrent()
  // convention -- guards against a stale in-flight response (e.g. isConnected
  // flipping mid-fetch, or this component unmounting) overwriting fresher
  // state.
  const requestIdRef = useRef(0);

  const loadScreen = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    const isCurrent = () => requestIdRef.current === requestId;

    setLoading(true);
    setLoadError(false);
    let member: Awaited<ReturnType<typeof getCurrentMember>> = null;
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const userId = sessionData.session?.user.id;
      if (!userId) {
        if (isCurrent()) setLoadError(true);
        return;
      }

      member = await getCurrentMember(userId);
      if (!isCurrent()) return;
      if (!member) {
        setLoadError(true);
        return;
      }

      if (!isConnected) {
        const cached = getCachedProgressPayload(member.memberId);
        if (cached) {
          setScreenData(cached);
          setUsingCachedData(true);
        } else {
          setLoadError(true);
        }
        return;
      }

      const { data } = await loadProgressScreenData(member.memberId);
      if (!isCurrent()) return;
      if (data) {
        setScreenData(data);
        setUsingCachedData(false);
        setUpdatedAt(Date.now());
        return;
      }

      const cached = getCachedProgressPayload(member.memberId);
      if (cached) {
        setScreenData(cached);
        setUsingCachedData(true);
      } else {
        setLoadError(true);
      }
    } catch {
      if (!isCurrent()) return;
      const cached = member ? getCachedProgressPayload(member.memberId) : null;
      if (cached) {
        setScreenData(cached);
        setUsingCachedData(true);
      } else {
        setLoadError(true);
      }
    } finally {
      if (isCurrent()) setLoading(false);
    }
  }, [isConnected]);

  // Review finding: refetches whenever this tab regains focus, not just on
  // mount -- returning from entries.tsx (after a delete) or photo/[id].tsx
  // (after a sharing-toggle) needs the chart/measurements/photo-lock-icon to
  // update without a manual reload, and expo-router keeps tab screens
  // mounted across navigation, so a plain mount-only effect never re-runs.
  // Mirrors (tabs)/index.tsx's own identical `useFocusEffect` precedent.
  useFocusEffect(
    useCallback(() => {
      void loadScreen();
    }, [loadScreen]),
  );

  // Review finding: resets the selected chart point whenever a genuinely
  // new payload loads (not on every render -- `screenData` only changes
  // reference on an actual reload), so a stale tooltip can't survive a
  // reload where the underlying entries shifted.
  //
  // Adjusted during render rather than in an effect (react-hooks/
  // set-state-in-effect). This is strictly better here than the effect was:
  // the reset now happens before the chart paints, so a stale tooltip can no
  // longer be visible for one frame against the new data. The reference
  // comparison is the same one the effect's dependency array was doing.
  const [prevScreenData, setPrevScreenData] = useState(screenData);
  if (prevScreenData !== screenData) {
    setPrevScreenData(screenData);
    setSelectedPointIndex(null);
    // Epic 36 review: a reload forgets which photos failed to sign, so each is asked for once per refresh (not on every render).
    setFailedPhotoIds(new Set());
  }

  useEffect(() => {
    if (!screenData || screenData.photos.length === 0) return;
    // Review finding: only resolves signed URLs for photos not already
    // resolved, instead of re-requesting every photo on every reload.
    const missing = screenData.photos.filter((photo) => !(photo.id in photoSignedUrls) && !failedPhotoIds.has(photo.id));
    if (missing.length === 0) return;
    let cancelled = false;
    (async () => {
      const resolved = await Promise.all(
        missing.map(async (photo) => [photo.id, await getProgressPhotoSignedUrl(photo.photoPath)] as const),
      );
      if (cancelled) return;
      // Epic 36 review: the same state comes back when nothing changed (a photo that could not be signed adds no URL), or the effect would see a new object and ask again forever.
      setPhotoSignedUrls((prev) => {
        if (!resolved.some(([, url]) => url)) return prev;
        const next = { ...prev };
        for (const [id, url] of resolved) {
          if (url) next[id] = url;
        }
        return next;
      });
      setFailedPhotoIds((prev) => {
        const next = new Set(prev);
        for (const [id, url] of resolved) {
          if (url) next.delete(id);
          else next.add(id);
        }
        return next;
      });
    })();
    return () => {
      cancelled = true;
    };
  }, [screenData, photoSignedUrls, failedPhotoIds]);

  function handleEntrySaved() {
    setLogEntrySheetVisible(false);
    void loadScreen();
  }

  const entries = screenData?.entries ?? NO_ENTRIES;
  const { currentWeight, deltaKg } = summarizeWeight(entries, screenData?.startingWeightKg);
  const deltaRole = resolveDeltaColor(screenData?.goal ?? null, deltaKg);

  // Memoised on what they read (they are pure now, Story 36.4), so a re-render for a banner or a selection does not redo the geometry on the weakest phone.
  const { path: chartPath, points: chartPoints } = useMemo(() => buildWeightChartGeometry(entries, chartWidth || 300), [entries, chartWidth]);
  const chartSummary = useMemo(() => summarizeChart(entries), [entries]);
  const measurementRows = useMemo<MeasurementDisplayRow[]>(
    () =>
      buildMeasurementRows(entries, t).map((row) => {
        const value = formatMeasurement(row.latest, 'cm', i18n.language);
        const delta = row.delta != null ? formatDelta(row.delta, 'cm', i18n.language) : null;
        return { key: row.key, label: row.label, value, delta, spoken: measurementRowLabel(row.label, value, delta, t) };
      }),
    [entries, t, i18n.language],
  );
  const chartAxis = useMemo(
    () =>
      chartSummary
        ? {
            highest: formatDecimal(chartSummary.highest, i18n.language),
            lowest: formatDecimal(chartSummary.lowest, i18n.language),
            firstDate: formatShortDate(chartSummary.firstAt, i18n.language),
            lastDate: formatShortDate(chartSummary.lastAt, i18n.language),
          }
        : null,
    [chartSummary, i18n.language],
  );
  const chartLabel = chartSummary
    ? t('progress.screen.chartLabel', {
        first: formatMeasurement(chartSummary.first, 'kg', i18n.language),
        latest: formatMeasurement(chartSummary.latest, 'kg', i18n.language),
        change: formatDelta(chartSummary.change, 'kg', i18n.language),
      })
    : '';
  const selectedPoint: ChartPoint | null = selectedPointIndex != null ? (chartPoints[selectedPointIndex] ?? null) : null;
  const chartTooltip = selectedPoint
    ? t('progress.screen.chartPoint', {
        date: formatShortDate(selectedPoint.loggedAt, i18n.language),
        weight: formatMeasurement(selectedPoint.weightKg, 'kg', i18n.language),
      })
    : null;

  // Each thumbnail is named by the date of its entry (the entry's own date, not the upload time of an offline photo) and, when private or failed, says so: the label replaces the
  // thumbnail's children for a screen reader, so the lock state has to be in it.
  const photoDisplays = useMemo<PhotoDisplay[]>(() => {
    const loggedAtByEntry = new Map(entries.map((entry) => [entry.id, entry.loggedAt]));
    return (screenData?.photos ?? []).map((photo) => {
      const loggedAt = loggedAtByEntry.get(photo.progressEntryId) ?? photo.createdAt;
      const date = formatShortDate(loggedAt, i18n.language);
      const failed = photoThumbState(photoSignedUrls[photo.id], failedPhotoIds.has(photo.id)) === 'failed';
      const key = photo.sharedWithCoach ? (failed ? 'photoLabelFailed' : 'photoLabel') : failed ? 'photoLabelPrivateFailed' : 'photoLabelPrivate';
      return { id: photo.id, photoPath: photo.photoPath, sharedWithCoach: photo.sharedWithCoach, loggedAt, label: t(`progress.screen.${key}`, { date }) };
    });
  }, [screenData, entries, photoSignedUrls, failedPhotoIds, t, i18n.language]);

  const openLog = useCallback(() => setLogEntrySheetVisible(true), []);
  const openPhoto = useCallback(
    (id: string, photoPath: string, shared: boolean, loggedAt: string) =>
      router.push({ pathname: '/progress/photo/[id]', params: { id, photoPath, sharedWithCoach: shared ? '1' : '0', loggedAt } }),
    [router],
  );
  const handleImageError = useCallback((id: string) => {
    setPhotoSignedUrls((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    setFailedPhotoIds((prev) => new Set(prev).add(id));
  }, []);
  async function handleRetry() {
    setRetrying(true);
    try {
      await loadScreen();
    } finally {
      setRetrying(false);
    }
  }
  async function handleRefresh() {
    setRefreshing(true);
    try {
      await loadScreen();
    } finally {
      setRefreshing(false);
    }
  }

  // Story 36.5: one of four faces. The first load is the skeleton; later loads keep what is shown (a refocus no longer blanks the screen); a failed first load is the error face;
  // no entry is the empty state.
  const { state } = screenStateOf({ loading, hasLoadedOnce: screenData !== null, hasData: entries.length > 0, error: loadError, offline: !isConnected, retrying });

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        {/* Story 31.4: Progress is a pushed stack screen (no tab), reached from the Profile row, so it has the Back header the other pushed screens have. The title row is never
            inside the skeleton. */}
        <View style={styles.header}>
          <BackControl kind="back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/profile'))} />
          <Text variant="title" accessibilityRole="header" style={styles.headerTitle}>
            {t('progress.screen.title')}
          </Text>
        </View>

        <ScrollView
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacingTokens['7'] }]}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void handleRefresh()} />}>
          {pendingProgressEntryCount > 0 ? (
            <View style={styles.padded}>
              <Banner tone="warning" message={t('progress.screen.offlineSyncPending')} />
            </View>
          ) : null}

          {usingCachedData ? (
            <View style={styles.padded}>
              <Banner tone="warning" message={t('progress.screen.showingCachedData')} />
            </View>
          ) : null}

          {state === 'skeleton' ? <ProgressSkeleton /> : null}

          {state === 'error' ? (
            <LiveAlert message={[t('progress.screen.errorLoadTitle'), t('progress.screen.errorLoadFailed')]} role="alert" style={styles.padded}>
              <ErrorFace title={t('progress.screen.errorLoadTitle')} body={t('progress.screen.errorLoadFailed')} onRetry={() => void handleRetry()} retrying={retrying} />
            </LiveAlert>
          ) : null}

          {state === 'empty' ? (
            <View style={styles.padded}>
              <EmptyState
                icon="chart-line"
                title={t('progress.screen.emptyTitle')}
                body={t('progress.screen.emptyState')}
                action={{ label: t('progress.screen.logAction'), onPress: openLog }}
                actionRef={logButtonRef}
              />
            </View>
          ) : null}

          {state === 'content' && screenData ? (
            <>
              <ProgressWeightBlock
                label={t('progress.screen.currentWeightLabel')}
                weight={currentWeight != null ? formatMeasurement(currentWeight, 'kg', i18n.language) : null}
                noWeight={t('progress.screen.noWeightYet')}
                delta={deltaKg != null ? t('progress.screen.sinceStart', { delta: formatDelta(deltaKg, 'kg', i18n.language) }) : null}
                deltaRole={deltaRole}
                logLabel={t('progress.screen.logAction')}
                onLog={openLog}
                logRef={logButtonRef}
                stacked={progressHeaderStacks(fontScale)}
              />

              {chartPoints.length > 0 && chartAxis ? (
                <WeightChart
                  path={chartPath}
                  points={chartPoints}
                  width={chartWidth}
                  onWidth={setChartWidth}
                  selectedIndex={selectedPointIndex}
                  onSelect={setSelectedPointIndex}
                  accessibilityLabel={chartLabel}
                  tooltip={chartTooltip}
                  accent={accent}
                  axis={chartAxis}
                />
              ) : (
                <View style={styles.chartEmpty}>
                  <Text variant="body-small" themeColor="textSecondary">
                    {t('progress.screen.chartEmptyState')}
                  </Text>
                </View>
              )}

              <ProgressMeasurements title={t('progress.screen.measurementsTitle')} rows={measurementRows} />

              <ProgressPhotos
                title={t('progress.screen.photosTitle')}
                emptyText={t('progress.screen.photosEmptyState')}
                photos={photoDisplays}
                signedUrls={photoSignedUrls}
                failedIds={failedPhotoIds}
                onOpen={openPhoto}
                onImageError={handleImageError}
              />

              <View style={styles.viewAll}>
                <Button variant="tertiary" label={t('progress.screen.viewAllEntries')} onPress={() => router.push('/progress/entries')} />
              </View>
            </>
          ) : null}

          {state === 'content' || state === 'empty' ? (
            <View style={styles.refresh}>
              <RefreshRow updatedAt={updatedAt} onRefresh={() => void handleRefresh()} refreshing={refreshing} />
            </View>
          ) : null}
        </ScrollView>
      </SafeAreaView>
      <LogEntrySheet visible={logEntrySheetVisible} onClose={() => setLogEntrySheetVisible(false)} onSaved={handleEntrySaved} returnFocusRef={logButtonRef} />
    </View>
  );
}
