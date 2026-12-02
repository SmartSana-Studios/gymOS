import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, View, type HostInstance } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Circle, Path, Svg } from 'react-native-svg';

import { LogEntrySheet } from '@/components/LogEntrySheet';
import { Button } from '@/components/ui/Button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { STATUS_COLORS } from '@/constants/subscription-status';
import { useTheme } from '@/hooks/use-theme';
import { GymAccentColorProvider, useGymAccentColor } from '@/hooks/use-gym-accent-color';
import { getContrastTextColor } from '@/lib/color-contrast';
import { formatDelta, formatMeasurement } from '@/lib/progressFormat';
import { buildMeasurementRows, buildWeightChartGeometry, CHART_HEIGHT, formatChartDate, resolveDeltaColor, summarizeWeight } from '@/lib/progressView';
import { getProgressPhotoSignedUrl } from '@/lib/photo-upload';
import { useOfflineSync } from '@/lib/offline-sync-context';
import { supabase } from '@/lib/supabase';
import {
  getCachedProgressPayload,
  getCurrentMember,
  loadProgressScreenData,
  type ProgressScreenData,
} from '@/services/progress';

// Story 36.4: the calculations (the chart geometry, the measurement rows, the delta rule, the weight summary) live in lib/progressView.ts, pure and tested. The delta rule returns
// a role and this screen maps it to the same status tokens it always read: green toward the goal, the quiet grey otherwise, never red (EXPERIENCE MA-15).
const DELTA_STATUS = { success: STATUS_COLORS.active, neutral: STATUS_COLORS.no_plan } as const;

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
  const theme = useTheme();
  const accent = useGymAccentColor();
  const { isConnected, pendingProgressEntryCount } = useOfflineSync();

  const [screenData, setScreenData] = useState<ProgressScreenData | null>(null);
  const [usingCachedData, setUsingCachedData] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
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
  }

  useEffect(() => {
    if (!screenData || screenData.photos.length === 0) return;
    // Review finding: only resolves signed URLs for photos not already
    // resolved, instead of re-requesting every photo on every reload.
    const missing = screenData.photos.filter((photo) => !(photo.id in photoSignedUrls));
    if (missing.length === 0) return;
    let cancelled = false;
    (async () => {
      const resolved = await Promise.all(
        missing.map(async (photo) => [photo.id, await getProgressPhotoSignedUrl(photo.photoPath)] as const),
      );
      if (cancelled) return;
      setPhotoSignedUrls((prev) => {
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
  }, [screenData, photoSignedUrls]);

  function handleEntrySaved() {
    setLogEntrySheetVisible(false);
    void loadScreen();
  }

  const entries = screenData?.entries ?? [];
  const { currentWeight, deltaKg } = summarizeWeight(entries, screenData?.startingWeightKg);
  const deltaColor = theme.colors.status[DELTA_STATUS[resolveDeltaColor(screenData?.goal ?? null, deltaKg)]].text;

  const { path: chartPath, points: chartPoints } = buildWeightChartGeometry(entries, chartWidth || 300);
  const selectedPoint = selectedPointIndex != null ? chartPoints[selectedPointIndex] : null;
  const measurementRows = buildMeasurementRows(entries, t);
  const isEmpty = !loading && !loadError && entries.length === 0;

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: insets.bottom + Spacing.three },
          ]}>
          {/* Story 31.4: Progress is a pushed stack screen (no tab), reached from the Profile row, so it has the Back header the other pushed screens
              have (entries.tsx's header, calendar.tsx). */}
          <View style={styles.screenHeader}>
            <Pressable accessibilityRole="button" accessibilityLabel={t('common.back')} onPress={() => (router.canGoBack() ? router.back() : router.replace('/profile'))} style={styles.backButton}>
              <ThemedText type="default">←</ThemedText>
            </Pressable>
            <ThemedText type="subtitle" accessibilityRole="header" style={styles.screenHeaderTitle}>
              {t('progress.screen.title')}
            </ThemedText>
          </View>

          {pendingProgressEntryCount > 0 && (
            <View style={styles.offlineBanner}>
              <ThemedText type="small" style={styles.offlineBannerText}>
                {t('progress.screen.offlineSyncPending')}
              </ThemedText>
            </View>
          )}

          {usingCachedData && (
            <View style={[styles.cachedBanner, { borderColor: theme.border }]}>
              <ThemedText type="small" themeColor="textSecondary">
                {t('progress.screen.showingCachedData')}
              </ThemedText>
            </View>
          )}

          {loading && <ActivityIndicator style={styles.loadingIndicator} />}

          {!loading && loadError && (
            <View style={[styles.card, { borderColor: theme.border }]}>
              <ThemedText type="small" style={styles.error}>
                {t('progress.screen.errorLoadFailed')}
              </ThemedText>
              <Pressable accessibilityRole="button" onPress={() => void loadScreen()}>
                <ThemedText type="link">{t('common.tryAgain')}</ThemedText>
              </Pressable>
            </View>
          )}

          {isEmpty && (
            <View style={styles.emptyState}>
              <ThemedText type="small" themeColor="textSecondary" style={styles.centered}>
                {t('progress.screen.emptyState')}
              </ThemedText>
              <View style={styles.emptyStateButton}>
                <Button label={t('progress.screen.logAction')} onPress={() => setLogEntrySheetVisible(true)} />
              </View>
            </View>
          )}

          {!loading && !loadError && !isEmpty && screenData && (
            <>
              <View style={[styles.headerRow, { borderColor: theme.border }]}>
                <View style={styles.headerLeft}>
                  <ThemedText type="small" themeColor="textSecondary">
                    {t('progress.screen.currentWeightLabel')}
                  </ThemedText>
                  <ThemedText type="subtitle">
                    {currentWeight != null ? formatMeasurement(currentWeight, 'kg', i18n.language) : t('progress.screen.noWeightYet')}
                  </ThemedText>
                  {deltaKg != null && (
                    <ThemedText type="small" style={{ color: deltaColor }}>
                      {t('progress.screen.sinceStart', { delta: formatDelta(deltaKg, 'kg', i18n.language) })}
                    </ThemedText>
                  )}
                </View>
                <Pressable
                  ref={logButtonRef}
                  accessibilityRole="button"
                  onPress={() => setLogEntrySheetVisible(true)}
                  style={[styles.logButton, { backgroundColor: accent }]}>
                  <ThemedText type="smallBold" style={{ color: getContrastTextColor(accent) }}>
                    {t('progress.screen.logAction')}
                  </ThemedText>
                </Pressable>
              </View>

              {chartPoints.length > 0 ? (
                <View>
                  <View
                    style={[styles.chartContainer, { borderColor: theme.border }]}
                    onLayout={(event) => setChartWidth(event.nativeEvent.layout.width)}>
                    {chartWidth > 0 && (
                      <Svg width={chartWidth} height={CHART_HEIGHT}>
                        <Path d={chartPath} stroke={accent} strokeWidth={2} fill="none" />
                        {chartPoints.map((point, index) => (
                          <Circle
                            key={`${point.loggedAt}-${index}`}
                            cx={point.x}
                            cy={point.y}
                            r={10}
                            fill={accent}
                            onPress={() => setSelectedPointIndex(index)}
                            accessibilityLabel={`${formatChartDate(point.loggedAt, i18n.language)}, ${formatMeasurement(point.weightKg, 'kg', i18n.language)}`}
                          />
                        ))}
                      </Svg>
                    )}
                  </View>
                  {selectedPoint && (
                    <ThemedText type="small" themeColor="textSecondary" style={styles.chartTooltip}>
                      {formatChartDate(selectedPoint.loggedAt, i18n.language)} · {formatMeasurement(selectedPoint.weightKg, 'kg', i18n.language)}
                    </ThemedText>
                  )}
                </View>
              ) : (
                <View style={[styles.chartEmpty, { borderColor: theme.border }]}>
                  <ThemedText type="small" themeColor="textSecondary">
                    {t('progress.screen.chartEmptyState')}
                  </ThemedText>
                </View>
              )}

              {measurementRows.length > 0 && (
                <View style={[styles.section, { borderTopColor: theme.border }]}>
                  <ThemedText type="default">{t('progress.screen.measurementsTitle')}</ThemedText>
                  {measurementRows.map((row) => (
                    <View key={row.key} style={styles.measurementRow}>
                      <ThemedText type="small">{row.label}</ThemedText>
                      <ThemedText type="small" themeColor="textSecondary">
                        {formatMeasurement(row.latest, 'cm', i18n.language)}
                        {row.delta != null ? ` (${formatDelta(row.delta, 'cm', i18n.language)})` : ''}
                      </ThemedText>
                    </View>
                  ))}
                </View>
              )}

              <View style={[styles.section, { borderTopColor: theme.border }]}>
                <ThemedText type="default">{t('progress.screen.photosTitle')}</ThemedText>
                {screenData.photos.length === 0 ? (
                  <ThemedText type="small" themeColor="textSecondary">
                    {t('progress.screen.photosEmptyState')}
                  </ThemedText>
                ) : (
                  <View style={styles.photoGrid}>
                    {screenData.photos.map((photo) => (
                      <Pressable
                        key={photo.id}
                        accessibilityRole="button"
                        onPress={() =>
                          router.push({
                            pathname: '/progress/photo/[id]',
                            params: {
                              id: photo.id,
                              photoPath: photo.photoPath,
                              sharedWithCoach: photo.sharedWithCoach ? '1' : '0',
                            },
                          })
                        }
                        style={[styles.photoThumb, { backgroundColor: theme.surfaceElevated }]}>
                        {photoSignedUrls[photo.id] && (
                          <Image
                            source={{ uri: photoSignedUrls[photo.id] }}
                            style={styles.photoThumbImage}
                            onError={() => {
                              setPhotoSignedUrls((prev) => {
                                const next = { ...prev };
                                delete next[photo.id];
                                return next;
                              });
                              setFailedPhotoIds((prev) => new Set(prev).add(photo.id));
                            }}
                          />
                        )}
                        {!photoSignedUrls[photo.id] && failedPhotoIds.has(photo.id) && (
                          <View style={styles.photoThumbError}>
                            <ThemedText type="small">⚠️</ThemedText>
                          </View>
                        )}
                        {!photo.sharedWithCoach && (
                          <View style={styles.lockBadge}>
                            <ThemedText type="small">🔒</ThemedText>
                          </View>
                        )}
                      </Pressable>
                    ))}
                  </View>
                )}
              </View>

              <Pressable
                accessibilityRole="button"
                onPress={() => router.push('/progress/entries')}
                style={styles.viewAllLink}>
                <ThemedText type="link">{t('progress.screen.viewAllEntries')}</ThemedText>
              </Pressable>
            </>
          )}
        </ScrollView>
      </SafeAreaView>
      <LogEntrySheet
        visible={logEntrySheetVisible}
        onClose={() => setLogEntrySheetVisible(false)}
        onSaved={handleEntrySaved}
        returnFocusRef={logButtonRef}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.four,
    gap: Spacing.three,
  },
  screenHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: 44,
  },
  backButton: {
    minWidth: 44,
    minHeight: 44,
    justifyContent: 'center',
  },
  screenHeaderTitle: {
    flex: 1,
  },
  loadingIndicator: {
    marginTop: Spacing.four,
  },
  card: {
    borderWidth: 1,
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
    gap: Spacing.one,
  },
  error: {
    color: '#F87171',
  },
  centered: {
    textAlign: 'center',
  },
  emptyState: {
    marginTop: Spacing.six,
    alignItems: 'center',
    gap: Spacing.three,
  },
  emptyStateButton: {
    minWidth: 200,
  },
  offlineBanner: {
    backgroundColor: '#3A2A12',
    borderWidth: 1,
    borderColor: '#5C4420',
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  offlineBannerText: {
    color: '#FBBF24',
  },
  cachedBanner: {
    borderWidth: 1,
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
  },
  headerLeft: {
    gap: Spacing.half,
  },
  logButton: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.five,
  },
  chartContainer: {
    borderWidth: 1,
    borderRadius: Spacing.two,
    overflow: 'hidden',
  },
  chartEmpty: {
    borderWidth: 1,
    borderRadius: Spacing.two,
    paddingVertical: Spacing.four,
    alignItems: 'center',
  },
  chartTooltip: {
    marginTop: Spacing.one,
    textAlign: 'center',
  },
  section: {
    borderTopWidth: 1,
    paddingTop: Spacing.three,
    gap: Spacing.two,
  },
  measurementRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  photoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  photoThumb: {
    width: 72,
    height: 72,
    borderRadius: Spacing.one,
    overflow: 'hidden',
  },
  photoThumbImage: {
    width: '100%',
    height: '100%',
  },
  photoThumbError: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockBadge: {
    position: 'absolute',
    top: 2,
    right: 2,
  },
  viewAllLink: {
    alignItems: 'center',
    paddingVertical: Spacing.two,
  },
});
