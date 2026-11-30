import * as Haptics from 'expo-haptics';
import { CameraView, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import { useIsFocused, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Animated, AppState, Linking, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Brand } from '@/constants/brand';
import { INFO_STATUS } from '@/constants/info-status';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { useGymAccentColor } from '@/hooks/use-gym-accent-color';
import { useTheme } from '@/hooks/use-theme';
import { formatWithLocale } from '@/lib/localeFormat';
import { useOfflineSync } from '@/lib/offline-sync-context';
import { markScreenReady } from '@/lib/perfMarks';
import { shouldShowOfflineVerify, type ChargingContext } from '@/lib/sessionState';
import { recordCheckIn, validateGymToken } from '@/services/checkin';
import { getGymTaraMoneyConnectionStatus } from '@/services/payments';

// MA-10's own "scanning timeout" nudge (EXPERIENCE.md) -- purely
// informational, the viewfinder keeps scanning regardless.
const NUDGE_DELAY_MS = 15000;
// Brief acknowledgement for a *valid* scan (MA-10's "QR detected" flash),
// shown before the Success overlay takes over.
const FLASH_DURATION_MS = 300;
// Gentle idle pulse on the scan-target corner brackets (MA-10).
const PULSE_DURATION_MS = 900;
// MA-10's Success overlay auto-dismisses back to scanning after 2.5s.
const SUCCESS_AUTO_DISMISS_MS = 2500;

// The check-in time goes through the shared cached formatter (Story 33.1); the tag is the language the screen already passed.
function formatCheckInTime(isoString: string, locale: string): string {
  return formatWithLocale(isoString, locale, { hour: 'numeric', minute: '2-digit' });
}

/** MA-10. Story 3.3 built the camera shell and the Wrong QR result state;
 * Story 3.4 added the Success and Already Checked In states by recording a
 * real attendance event via recordCheckIn(). Story 3.8 adds the Denied -
 * Expired state (subscription-status branching, 0027's check_in() guard).
 * Story 3.9 adds the Success - Offline state (offline queueing, Scope Notes
 * #2/#4/#5). */
export default function CheckInScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const isFocused = useIsFocused();
  // Epic 32 review: the label on the solid info fill is the role's own on-fill colour (black on the dark fill, 5.7:1; white on the light one), not a fixed white (3.68:1 in dark).
  const { fill: infoFill, onFill: infoOnFill } = useTheme().colors.status[INFO_STATUS];
  const [permission, requestPermission] = useCameraPermissions();
  const { isConnected, queueOfflineCheckIn, chargingContext, refreshChargingContext } = useOfflineSync();
  const accent = useGymAccentColor();

  const [wrongQr, setWrongQr] = useState(false);
  const [networkError, setNetworkError] = useState(false);
  // Story 11.8 AC #4: kept separate from networkError -- a suspended gym is
  // not a connectivity failure, and telling the member to check their
  // connection sends them to retry something that cannot succeed.
  const [gymSuspended, setGymSuspended] = useState(false);
  const [alreadyCheckedIn, setAlreadyCheckedIn] = useState(false);
  const [deniedExpired, setDeniedExpired] = useState(false);
  // Story 19.11: separate `info` overlays -- never the red expired screen.
  const [sessionRequired, setSessionRequired] = useState(false);
  const [canPayInApp, setCanPayInApp] = useState(false);
  const [sessionPrice, setSessionPrice] = useState('');
  const [offlineVerify, setOfflineVerify] = useState(false);
  const [success, setSuccess] = useState(false);
  const [successOffline, setSuccessOffline] = useState(false);
  const [successCheckedInAt, setSuccessCheckedInAt] = useState<string | null>(null);
  const [showNudge, setShowNudge] = useState(false);
  const [flash, setFlash] = useState(false);
  const [validating, setValidating] = useState(false);
  // Android expo-camera keeps the preview at the size it had on first layout; when this screen is
  // pushed from Home that is mid-transition and the preview stays shrunk. Mount (and remount on
  // resize) the camera with the measured size instead of absoluteFill.
  const [cameraSize, setCameraSize] = useState<{ width: number; height: number } | null>(null);
  // Reached from Home's "Enregistrement" button the screen mounts mid-transition and the preview
  // surface is created at a transitional size (about half the screen, black below). Hold the camera
  // back until the transition has settled; it is re-created on every focus.
  const [cameraReady, setCameraReady] = useState(false);
  useEffect(() => {
    if (!isFocused) return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    // RN 0.88 removed InteractionManager (reading it throws in development); requestIdleCallback is the replacement it names.
    const task = requestIdleCallback(() => {
      timer = setTimeout(() => {
        setCameraReady(true);
        markScreenReady('checkIn');
      }, 400);
    });
    return () => {
      cancelIdleCallback(task);
      if (timer) clearTimeout(timer);
      setCameraReady(false);
    };
  }, [isFocused]);
  const processingRef = useRef(false);
  const mountedRef = useRef(true);
  const isFocusedRef = useRef(isFocused);
  const chargingContextRef = useRef<ChargingContext | null>(chargingContext);
  const flashTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const successTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Lazy useState initialiser rather than `useRef(...).current`: reading a
  // ref's `.current` during render is what react-hooks/refs forbids, and this
  // value IS read during render (the scan target's opacity, below). useState's
  // initialiser runs exactly once and its value is never reassigned, so the
  // Animated.Value's identity is as stable as the ref's was.
  const [pulseAnim] = useState(() => new Animated.Value(1));

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    isFocusedRef.current = isFocused;
    // A result overlay left via the header close button or a tab switch never calls
    // resetScanning(); the focus handler below clears the overlay state but not this guard,
    // so every later scan was silently ignored. Re-arm the scanner on every focus.
    if (isFocused) processingRef.current = false;
  }, [isFocused]);

  useEffect(() => {
    chargingContextRef.current = chargingContext;
  }, [chargingContext]);

  // Story 19.11: refresh the charging flag online on check-in focus; the
  // server rule governs at sync, this only shapes copy.
  useEffect(() => {
    if (isFocused && isConnected) void refreshChargingContext();
  }, [isFocused, isConnected, refreshChargingContext]);

  // The Denied - Expired overlay's own button deliberately does NOT call
  // resetScanning() -- it navigates to Home instead, without inviting an
  // immediate rescan (Scope Note #2/#4). Nothing else ever clears
  // deniedExpired, so without this, returning to this tab later (e.g. after
  // renewing at the front desk) would show the same frozen red overlay
  // forever. Only fires on an actual focus transition, not on every
  // deniedExpired change, so it never clears the overlay out from under the
  // member while it's still being shown.
  //
  // Adjusted during render rather than in an effect, per React's
  // "adjusting state when a prop changes" pattern -- a synchronous setState
  // inside an effect body queues a second render pass and is what
  // react-hooks/set-state-in-effect flags. Semantics are unchanged: the
  // comparison against the previous value is what makes this fire on an
  // actual focus transition rather than on every render. It no longer runs
  // on mount, which changes nothing -- `deniedExpired` already initialises
  // to false.
  const [wasFocused, setWasFocused] = useState(isFocused);
  if (wasFocused !== isFocused) {
    setWasFocused(isFocused);
    if (isFocused) {
      setDeniedExpired(false);
      setSessionRequired(false);
      setOfflineVerify(false);
    }
  }

  useEffect(() => {
    return () => {
      if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
      if (successTimerRef.current) clearTimeout(successTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (permission && permission.status === 'undetermined' && permission.canAskAgain) {
      void requestPermission();
    }
  }, [permission, requestPermission]);

  // Re-check permission when the app resumes -- covers "granted it in OS
  // Settings, then tapped back into GymOS," which the mount-time effect
  // above never revisits once status has settled to 'denied'.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active' && permission && !permission.granted) {
        void requestPermission();
      }
    });
    return () => subscription.remove();
  }, [permission, requestPermission]);

  const resultShowing =
    wrongQr || networkError || gymSuspended || alreadyCheckedIn || deniedExpired || sessionRequired || offlineVerify || success;

  // 15s-with-no-scan nudge -- only counts down while actively scanning
  // (focused tab, permission granted, no result showing).
  // The nudge is only ever turned ON here, by the timer; it is turned OFF by
  // this effect's own cleanup, which React runs before re-running the effect
  // on any dependency change and again on unmount. Resetting it in the effect
  // body instead (as this did) is a synchronous setState in an effect --
  // react-hooks/set-state-in-effect -- and queued an extra render pass on
  // every dependency change. The timer is now a local rather than a ref,
  // since owning its own cleanup is what makes the reset correct.
  useEffect(() => {
    if (!isFocused || resultShowing || !permission?.granted) return;
    const timer = setTimeout(() => setShowNudge(true), NUDGE_DELAY_MS);
    return () => {
      clearTimeout(timer);
      setShowNudge(false);
    };
  }, [isFocused, resultShowing, permission?.granted]);

  // Gentle pulsing idle animation on the scan-target corner brackets while
  // actively scanning (MA-10) -- paused during a result overlay or the
  // brief match flash.
  useEffect(() => {
    if (!isFocused || resultShowing || !permission?.granted) {
      pulseAnim.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 0.4, duration: PULSE_DURATION_MS, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: PULSE_DURATION_MS, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => {
      loop.stop();
      pulseAnim.setValue(1);
    };
  }, [isFocused, resultShowing, permission?.granted, pulseAnim]);

  const resetScanning = useCallback(() => {
    setWrongQr(false);
    setNetworkError(false);
    setGymSuspended(false);
    setAlreadyCheckedIn(false);
    setDeniedExpired(false);
    setSessionRequired(false);
    setOfflineVerify(false);
    setSuccess(false);
    setSuccessOffline(false);
    setSuccessCheckedInAt(null);
    processingRef.current = false;
  }, []);

  // Shared by the online and offline success paths -- same
  // FLASH_DURATION_MS/SUCCESS_AUTO_DISMISS_MS timers, same
  // mountedRef/isFocusedRef guards (MA-10).
  const showSuccessOverlay = useCallback((checkedInAt: string | null, offline: boolean) => {
    setFlash(true);
    flashTimerRef.current = setTimeout(() => {
      if (!mountedRef.current || !isFocusedRef.current) {
        processingRef.current = false;
        return;
      }
      setFlash(false);
      setSuccessCheckedInAt(checkedInAt);
      setSuccessOffline(offline);
      setSuccess(true);
      successTimerRef.current = setTimeout(() => {
        if (!mountedRef.current || !isFocusedRef.current) {
          processingRef.current = false;
          return;
        }
        setSuccess(false);
        processingRef.current = false;
      }, SUCCESS_AUTO_DISMISS_MS);
    }, FLASH_DURATION_MS);
  }, []);

  // Story 3.9 AC #1: no QR-token comparison, no recordCheckIn() call -- both
  // are impossible offline anyway (Scope Note #5). Queues the scan locally
  // and shows the same flash -> success sequence as the online path.
  const handleOfflineScan = useCallback(async () => {
    try {
      const { scannedAt } = await queueOfflineCheckIn();

      if (!mountedRef.current || !isFocusedRef.current) {
        processingRef.current = false;
        return;
      }

      setValidating(false);
      // Story 19.11: a charged member's offline scan is only "saved" -- the
      // server decides at sync. Tap required, no auto-dismiss.
      if (shouldShowOfflineVerify(chargingContextRef.current)) {
        setOfflineVerify(true);
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
        return;
      }
      showSuccessOverlay(scannedAt, true);
    } catch {
      if (!mountedRef.current || !isFocusedRef.current) {
        processingRef.current = false;
        return;
      }
      setValidating(false);
      setNetworkError(true);
    }
  }, [queueOfflineCheckIn, showSuccessOverlay]);

  async function handleBarcodeScanned(result: BarcodeScanningResult) {
    // Guards against expo-camera re-firing onBarcodeScanned repeatedly for
    // the same still-in-frame code -- the SDK gives no built-in debounce.
    if (processingRef.current) return;
    processingRef.current = true;
    setValidating(true);

    if (!isConnected) {
      await handleOfflineScan();
      return;
    }

    const { matched, error } = await validateGymToken(result.data);

    // The user may have left and returned to this tab while the request
    // was in flight -- don't surface a result for a scan they've already
    // abandoned, and reset processing so a fresh scan on return isn't
    // silently ignored.
    if (!mountedRef.current || !isFocusedRef.current) {
      processingRef.current = false;
      return;
    }

    if (error) {
      // The connectivity flag may not have caught up yet by the time this
      // request failed -- fall through to the offline path rather than
      // showing the generic network-error overlay.
      if (!isConnected) {
        await handleOfflineScan();
        return;
      }
      setValidating(false);
      setNetworkError(true);
      return;
    }
    if (!matched) {
      setValidating(false);
      setWrongQr(true);
      return;
    }

    // Token match: record the actual attendance event (Story 3.4). Same
    // mountedRef/isFocusedRef guard applied around this second await --
    // the user may leave the tab again during the RPC round-trip.
    const checkInResult = await recordCheckIn(chargingContextRef.current);

    if (!mountedRef.current || !isFocusedRef.current) {
      setValidating(false);
      processingRef.current = false;
      return;
    }

    if (checkInResult.status === 'gym_suspended') {
      setValidating(false);
      setGymSuspended(true);
      return;
    }

    if (checkInResult.status === 'error') {
      if (!isConnected) {
        await handleOfflineScan();
        return;
      }
      setValidating(false);
      setNetworkError(true);
      return;
    }

    setValidating(false);

    if (checkInResult.status === 'already_checked_in') {
      setAlreadyCheckedIn(true);
      return;
    }

    if (checkInResult.status === 'expired') {
      setDeniedExpired(true);
      return;
    }

    if (checkInResult.status === 'session_required') {
      // [Pay now] only when Tara is connected; never throws.
      const connected = await getGymTaraMoneyConnectionStatus();
      if (!mountedRef.current || !isFocusedRef.current) {
        processingRef.current = false;
        return;
      }
      setCanPayInApp(connected);
      // The price of the context that classified this refusal, which may be
      // fresher than (or absent from) the provider's copy.
      setSessionPrice(
        checkInResult.sessionPrice ??
          `${chargingContextRef.current?.planPrice ?? ''} ${chargingContextRef.current?.planCurrency ?? ''}`.trim(),
      );
      setSessionRequired(true);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      return;
    }

    // Success: the existing "QR detected" flash first, then the Success
    // overlay, which auto-dismisses back to scanning on its own (MA-10).
    showSuccessOverlay(checkInResult.checkedInAt ?? null, false);
  }

  function handleClose() {
    router.navigate('/');
  }

  function handlePayNow() {
    resetScanning();
    router.push('/pay-session');
  }

  function handleOpenSettings() {
    void Linking.openSettings();
  }

  const permissionPending = !permission || permission.status === 'undetermined';
  const permissionDenied = !permissionPending && !permission.granted;

  return (
    <ThemedView style={styles.container}>
      {isFocused ? <StatusBar style="light" /> : null}
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <View style={styles.header}>
          <ThemedText type="subtitle">{t('checkin.title')}</ThemedText>
          <Pressable accessibilityRole="button" accessibilityLabel={t('common.close')} onPress={handleClose}>
            <ThemedText type="subtitle">✕</ThemedText>
          </Pressable>
        </View>

        {/* Body is its own positioning container so the result overlay below
            stretches only across this area, not the header -- keeping the
            close button reachable while an overlay is showing. */}
        <View style={styles.body}>
          {permissionPending ? (
            <View style={styles.centeredContent}>
              <ActivityIndicator color={accent} />
            </View>
          ) : permissionDenied ? (
            <View style={styles.centeredContent}>
              <ThemedText style={styles.lockIcon}>🔒</ThemedText>
              <ThemedText type="subtitle" style={styles.centeredText}>
                {t('checkin.permissionDeniedTitle')}
              </ThemedText>
              <ThemedText type="default" themeColor="textSecondary" style={styles.centeredText}>
                {t('checkin.permissionDeniedBody')}
              </ThemedText>
              <View style={styles.primaryButton}>
                <Button label={t('checkin.openSettings')} onPress={handleOpenSettings} />
              </View>
            </View>
          ) : (
            <View
              style={styles.cameraContainer}
              onLayout={(e) => {
                const { width, height } = e.nativeEvent.layout;
                if (width > 0 && height > 0) {
                  setCameraSize((prev) =>
                    prev && Math.abs(prev.width - width) < 1 && Math.abs(prev.height - height) < 1 ? prev : { width, height },
                  );
                }
              }}>
              {isFocused && cameraReady && cameraSize && (
                <CameraView
                  key={`${Math.round(cameraSize.width)}x${Math.round(cameraSize.height)}`}
                  style={{ position: 'absolute', top: 0, left: 0, width: cameraSize.width, height: cameraSize.height }}
                  facing="back"
                  barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
                  onBarcodeScanned={resultShowing ? undefined : handleBarcodeScanned}
                />
              )}
              <Animated.View style={[styles.scanTarget, { opacity: flash ? 1 : pulseAnim }]} pointerEvents="none">
                <View style={[styles.corner, styles.cornerTopLeft, flash && { borderColor: accent }]} />
                <View style={[styles.corner, styles.cornerTopRight, flash && { borderColor: accent }]} />
                <View style={[styles.corner, styles.cornerBottomLeft, flash && { borderColor: accent }]} />
                <View style={[styles.corner, styles.cornerBottomRight, flash && { borderColor: accent }]} />
              </Animated.View>
              {validating && <ActivityIndicator color="#ffffff" style={styles.validatingIndicator} />}
              <ThemedText type="small" style={[styles.instruction, { paddingBottom: BottomTabInset + Spacing.three }]}>
                {t(showNudge ? 'checkin.scanningTrouble' : 'checkin.instruction')}
              </ThemedText>
            </View>
          )}

          {success && (
            <View style={[styles.overlay, styles.overlaySuccess]}>
              <ThemedText style={styles.overlayIcon}>✓</ThemedText>
              <ThemedText type="subtitle" style={styles.centeredText}>
                {t('checkin.checkedIn')}
              </ThemedText>
              {successCheckedInAt && (
                <ThemedText type="default" style={styles.centeredText}>
                  {successOffline
                    ? t('checkin.checkedInSyncing', { time: formatCheckInTime(successCheckedInAt, i18n.language) })
                    : formatCheckInTime(successCheckedInAt, i18n.language)}
                </ThemedText>
              )}
            </View>
          )}

          {alreadyCheckedIn && (
            <View style={[styles.overlay, styles.overlayWarning]}>
              <ThemedText style={styles.overlayIcon}>⚠</ThemedText>
              <ThemedText type="subtitle" style={styles.centeredText}>
                {t('checkin.alreadyCheckedInTitle')}
              </ThemedText>
              <ThemedText type="default" style={styles.centeredText}>
                {t('checkin.alreadyCheckedInBody')}
              </ThemedText>
              <Pressable accessibilityRole="button" onPress={resetScanning} style={styles.overlayButton}>
                <ThemedText style={styles.overlayButtonLabel}>{t('common.ok')}</ThemedText>
              </Pressable>
            </View>
          )}

          {sessionRequired && (
            <View
              accessibilityRole="alert"
              accessibilityLiveRegion="assertive"
              style={[styles.overlay, { backgroundColor: infoFill }]}>
              <Icon name="ticket" size="xl" tint={infoOnFill} />
              <ThemedText type="subtitle" style={[styles.centeredText, { color: infoOnFill }]}>
                {t('checkin.sessionRequiredTitle')}
              </ThemedText>
              <ThemedText type="default" style={[styles.centeredText, { color: infoOnFill }]}>
                {t('checkin.sessionRequiredBody', { price: sessionPrice })}
              </ThemedText>
              {canPayInApp && (
                <Pressable accessibilityRole="button" onPress={handlePayNow} style={styles.overlayButton}>
                  <ThemedText style={styles.overlayButtonLabel}>{t('checkin.payNow')}</ThemedText>
                </Pressable>
              )}
              <Pressable
                accessibilityRole="button"
                onPress={handleClose}
                style={canPayInApp ? styles.overlayLinkButton : styles.overlayButton}>
                <ThemedText style={canPayInApp ? { color: infoOnFill } : styles.overlayButtonLabel}>
                  {t('checkin.sessionSeeFrontDesk')}
                </ThemedText>
              </Pressable>
            </View>
          )}

          {offlineVerify && (
            <View
              accessibilityRole="alert"
              accessibilityLiveRegion="polite"
              style={[styles.overlay, { backgroundColor: infoFill }]}>
              <Icon name="hourglass" size="xl" tint={infoOnFill} />
              <ThemedText type="subtitle" style={[styles.centeredText, { color: infoOnFill }]}>
                {t('checkin.offlineVerifyTitle')}
              </ThemedText>
              <ThemedText type="default" style={[styles.centeredText, { color: infoOnFill }]}>
                {t('checkin.offlineVerifyBody')}
              </ThemedText>
              <Pressable accessibilityRole="button" onPress={resetScanning} style={styles.overlayButton}>
                <ThemedText style={styles.overlayButtonLabel}>{t('common.ok')}</ThemedText>
              </Pressable>
            </View>
          )}

          {deniedExpired && (
            <View style={[styles.overlay, styles.overlayDenied]}>
              <ThemedText style={styles.overlayIcon}>✕</ThemedText>
              <ThemedText type="subtitle" style={styles.centeredText}>
                {t('checkin.deniedExpiredTitle')}
              </ThemedText>
              <ThemedText type="default" style={styles.centeredText}>
                {t('checkin.deniedExpiredBody')}
              </ThemedText>
              <Pressable accessibilityRole="button" onPress={handleClose} style={styles.overlayButton}>
                <ThemedText style={styles.overlayButtonLabel}>{t('checkin.seeFrontDesk')}</ThemedText>
              </Pressable>
            </View>
          )}

          {(wrongQr || networkError || gymSuspended) && (
            <View style={[styles.overlay, styles.overlayWarning]}>
              <ThemedText style={styles.overlayIcon}>⚠</ThemedText>
              {wrongQr ? (
                <>
                  <ThemedText type="subtitle" style={styles.centeredText}>
                    {t('checkin.wrongQrTitle')}
                  </ThemedText>
                  <ThemedText type="default" style={styles.centeredText}>
                    {t('checkin.wrongQrBody')}
                  </ThemedText>
                </>
              ) : (
                <ThemedText type="default" style={styles.centeredText}>
                  {gymSuspended ? t('common.gymSuspended') : t('checkin.errorNetwork')}
                </ThemedText>
              )}
              <Pressable accessibilityRole="button" onPress={resetScanning} style={styles.overlayButton}>
                <ThemedText style={styles.overlayButtonLabel}>{t('common.tryAgain')}</ThemedText>
              </Pressable>
            </View>
          )}
        </View>
      </SafeAreaView>
    </ThemedView>
  );
}

const SCAN_TARGET_SIZE = 220;
const CORNER_SIZE = 32;
const CORNER_BORDER_WIDTH = 3;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
  },
  body: {
    flex: 1,
  },
  cameraContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: '#000000',
  },
  scanTarget: {
    width: SCAN_TARGET_SIZE,
    height: SCAN_TARGET_SIZE,
  },
  corner: {
    position: 'absolute',
    width: CORNER_SIZE,
    height: CORNER_SIZE,
    borderColor: '#ffffff',
  },
  cornerTopLeft: {
    top: 0,
    left: 0,
    borderTopWidth: CORNER_BORDER_WIDTH,
    borderLeftWidth: CORNER_BORDER_WIDTH,
    borderTopLeftRadius: Spacing.three,
  },
  cornerTopRight: {
    top: 0,
    right: 0,
    borderTopWidth: CORNER_BORDER_WIDTH,
    borderRightWidth: CORNER_BORDER_WIDTH,
    borderTopRightRadius: Spacing.three,
  },
  cornerBottomLeft: {
    bottom: 0,
    left: 0,
    borderBottomWidth: CORNER_BORDER_WIDTH,
    borderLeftWidth: CORNER_BORDER_WIDTH,
    borderBottomLeftRadius: Spacing.three,
  },
  cornerBottomRight: {
    bottom: 0,
    right: 0,
    borderBottomWidth: CORNER_BORDER_WIDTH,
    borderRightWidth: CORNER_BORDER_WIDTH,
    borderBottomRightRadius: Spacing.three,
  },
  validatingIndicator: {
    marginTop: Spacing.three,
  },
  instruction: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    textAlign: 'center',
    color: '#ffffff',
  },
  centeredContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.five,
    gap: Spacing.two,
  },
  centeredText: {
    textAlign: 'center',
  },
  lockIcon: {
    fontSize: 40,
  },
  primaryButton: {
    marginTop: Spacing.three,
    width: '100%',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.five,
  },
  overlaySuccess: {
    backgroundColor: '#4ADE80',
  },
  overlayWarning: {
    backgroundColor: '#B8860B',
  },
  overlayDenied: {
    backgroundColor: '#B3261E',
  },
  overlayIcon: {
    fontSize: 48,
  },
  overlayButton: {
    marginTop: Spacing.three,
    backgroundColor: '#ffffff',
    borderRadius: Spacing.two,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.five,
    alignItems: 'center',
  },
  overlayLinkButton: {
    marginTop: Spacing.two,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.five,
    alignItems: 'center',
  },
  overlayButtonLabel: {
    color: Brand.primary,
    fontWeight: '600',
  },
});
