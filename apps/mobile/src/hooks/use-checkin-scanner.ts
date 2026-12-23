import { ANALYTICS_EVENT } from '@gymos/types';
import * as Haptics from 'expo-haptics';
import { useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import { useIsFocused, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState, Linking, Platform, type HostInstance, type LayoutChangeEvent } from 'react-native';

import { useScreenReader } from '@/hooks/use-screen-reader';
import { announce, focusElement } from '@/lib/a11y';
import { announcementPlan, type CheckinAnnouncementEvent } from '@/lib/checkinAnnouncements';
import { trackJourney } from '@/lib/journeyEvents';
import { recordScanOutcome, tokenScanOutcome, type ScanOutcome } from '@/lib/journeyRules';
import { formatCheckInTime, resolveCheckInOverlay, successDismissMs } from '@/lib/checkinView';
import { useOfflineSync } from '@/lib/offline-sync-context';
import { openSettingsSafely } from '@/lib/openSettings';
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
// MA-10's Success overlay auto-dismisses back to scanning after `successDismissMs(...)`: 2.5s, or 5s while a screen reader is on (Story 34.9).

/** Story 41.2: the outcome of an online scan. A queued scan is counted at sync instead (services/checkin.ts). */
function trackScan(outcome: ScanOutcome, offline = false) {
  if (outcome === 'succeeded') void trackJourney(ANALYTICS_EVENT.CHECK_IN_SUCCEEDED, { offline });
  else if (outcome) void trackJourney(ANALYTICS_EVENT.CHECK_IN_FAILED, { reason: outcome, offline });
}

/** Story 34.7: the scan logic of the Check In screen, moved out of `app/(tabs)/checkin.tsx` unchanged (the screen is composition only now).
 * MA-10. Story 3.3 built the camera shell and the Wrong QR result state;
 * Story 3.4 added the Success and Already Checked In states by recording a
 * real attendance event via recordCheckIn(). Story 3.8 adds the Denied -
 * Expired state (subscription-status branching, 0027's check_in() guard).
 * Story 3.9 adds the Success - Offline state (offline queueing, Scope Notes
 * #2/#4/#5). `lib/checkinScreen.source.test.ts` pins the parts that must not move. */
export function useCheckInScanner() {
  const router = useRouter();
  const { t, i18n } = useTranslation();
  const isFocused = useIsFocused();
  // Story 34.9: read when Check In takes focus, live after that. The success timer reads the ref, so the next success uses the latest value.
  const screenReaderOn = useScreenReader(isFocused);
  const screenReaderOnRef = useRef(screenReaderOn);
  useEffect(() => {
    screenReaderOnRef.current = screenReaderOn;
  }, [screenReaderOn]);
  // The first focus target of a result overlay (its title; its one line when it has none), set by `CheckInOverlay`.
  const overlayTitleRef = useRef<HostInstance | null>(null);
  const lastAnnouncedRef = useRef<CheckinAnnouncementEvent | null>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const { isConnected, queueOfflineCheckIn, chargingContext, refreshChargingContext } = useOfflineSync();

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
    // Story 34.9: a tap can dismiss the success overlay before its timer; the timer must not dismiss a later result.
    if (successTimerRef.current) clearTimeout(successTimerRef.current);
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
      }, successDismissMs(screenReaderOnRef.current));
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
      // The scan could not be saved on the phone, so it will never sync.
      trackScan('other', true);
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

    const token = await validateGymToken(result.data);
    const { matched, error } = token;
    // Counted before the focus guard: the answer is real even when the member has left the screen.
    trackScan(tokenScanOutcome(token));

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
    trackScan(recordScanOutcome(checkInResult));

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

  // Story 34.9: what a screen reader is told. `event` is derived from the state (never from a callback), so it changes exactly when the state does; the effect
  // below speaks it once and moves the screen reader focus to the overlay's first text, as `announcementPlan` (lib/checkinAnnouncements.ts) decides: nothing fires
  // with no screen reader on (and the remembered event does not advance), the event it was just given is not repeated, and "Scanning" is not spoken while a scan flashes or validates.
  const overlay = resolveCheckInOverlay({
    wrongQr,
    networkError,
    gymSuspended,
    alreadyCheckedIn,
    deniedExpired,
    sessionRequired,
    offlineVerify,
    success,
    successOffline,
  });
  const scanning = isFocused && cameraReady && Boolean(permission?.granted) && overlay === 'none';
  const successTime = successCheckedInAt ? formatCheckInTime(successCheckedInAt, i18n.language) : null;
  const announcementEvent = useMemo<CheckinAnnouncementEvent | null>(() => {
    if (overlay === 'wrong-qr') return { type: 'wrong-qr' };
    if (overlay === 'success' || overlay === 'success-offline') return { type: 'checked-in', time: successTime, offline: overlay === 'success-offline' };
    if (overlay !== 'none') return { type: 'overlay', kind: overlay };
    if (scanning) return showNudge ? { type: 'nudge' } : { type: 'scanning' };
    return null;
  }, [overlay, scanning, showNudge, successTime]);
  const overlayShowing = overlay !== 'none';
  const announcementBusy = flash || validating;
  useEffect(() => {
    const plan = announcementPlan({
      event: announcementEvent,
      previous: lastAnnouncedRef.current,
      screenReaderOn,
      overlayShowing,
      os: Platform.OS,
      busy: announcementBusy,
    });
    lastAnnouncedRef.current = plan.last;
    if (plan.speak) announce(t(plan.speak.key, plan.speak.params));
    if (plan.focus) focusElement(overlayTitleRef);
  }, [announcementEvent, announcementBusy, overlayShowing, screenReaderOn, t]);

  function handleClose() {
    router.navigate('/');
  }

  function handlePayNow() {
    resetScanning();
    router.push('/pay-session');
  }

  function handleOpenSettings() {
    void openSettingsSafely(() => Linking.openSettings());
  }

  // The camera container's layout handler: the measured size the keyed CameraView remounts on.
  function handleCameraLayout(e: LayoutChangeEvent) {
    const { width, height } = e.nativeEvent.layout;
    if (width > 0 && height > 0) {
      setCameraSize((prev) =>
        prev && Math.abs(prev.width - width) < 1 && Math.abs(prev.height - height) < 1 ? prev : { width, height },
      );
    }
  }

  const permissionPending = !permission || permission.status === 'undetermined';
  const permissionDenied = !permissionPending && !permission.granted;

  return {
    isFocused,
    wrongQr,
    networkError,
    gymSuspended,
    alreadyCheckedIn,
    deniedExpired,
    sessionRequired,
    offlineVerify,
    success,
    successOffline,
    successCheckedInAt,
    isConnected,
    resultShowing,
    validating,
    flash,
    showNudge,
    cameraReady,
    cameraSize,
    handleCameraLayout,
    screenReaderOn,
    overlayTitleRef,
    permissionGranted: Boolean(permission?.granted),
    permissionPending,
    permissionDenied,
    canPayInApp,
    sessionPrice,
    handleBarcodeScanned,
    handleClose,
    handlePayNow,
    handleOpenSettings,
    resetScanning,
  };
}
