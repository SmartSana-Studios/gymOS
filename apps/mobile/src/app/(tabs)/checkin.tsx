import { CameraView } from 'expo-camera';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { CheckInHeader } from '@/components/checkin/CheckInHeader';
import { CheckInOverlay } from '@/components/checkin/CheckInOverlay';
import { CheckInPermissionFace } from '@/components/checkin/CheckInPermissionFace';
import { ScannerViewfinder } from '@/components/checkin/ScannerViewfinder';
import { Banner } from '@/components/ui/Banner';
import { spacingTokens } from '@/constants/tokens';
import { useCheckInScanner } from '@/hooks/use-checkin-scanner';
import { useTheme } from '@/hooks/use-theme';
import { resolveCheckInOverlay } from '@/lib/checkinView';

/** MA-10. Story 34.7: composition only. The scan logic is `useCheckInScanner` (hooks/use-checkin-scanner.ts), the view rules are `lib/checkinView.ts`, and the
 * pieces are in `components/checkin/`; only the camera element and its props stay here.
 * Story 34.8: the scanner fills the screen on `scanner-ground`; the title row (on its scrim band) and, offline, the warning Banner sit over it, and the result overlay
 * fills the body below them.
 * Story 34.9: the tree runs in reading order and the camera layer is hidden from a screen reader while an overlay shows (both flags, see below). */
export default function CheckInScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const scanner = useCheckInScanner();
  const overlay = resolveCheckInOverlay(scanner);

  const [topHeight, setTopHeight] = useState(0);

  return (
    <View style={[styles.container, { backgroundColor: colors.scannerGround }]}>
      {scanner.isFocused ? <StatusBar style="light" /> : null}

      {/* Story 34.9: the tree is in reading order (title, offline banner, camera label, instruction, then the overlay), so the title row and the banner come first and
          sit above the camera by `zIndex`. While an overlay shows, the camera layer is hidden from TalkBack (`importantForAccessibility`, Android only) and from VoiceOver (`accessibilityElementsHidden`, iOS only):
          the overlay's `accessibilityViewIsModal` hides only the overlay's own siblings, not this layer. */}
      <View style={styles.top} onLayout={(e) => setTopHeight(e.nativeEvent.layout.height)} pointerEvents="box-none">
        <CheckInHeader onClose={scanner.handleClose} />
        {/* Mounted only while focused, so the Banner announces itself once each time the screen takes focus (and when the connection drops while it has it). */}
        {scanner.isFocused && !scanner.isConnected && (
          <View style={styles.banner}>
            <Banner tone="warning" message={t('checkin.offlineBanner')} />
          </View>
        )}
      </View>

      <View
        style={styles.camera}
        importantForAccessibility={overlay === 'none' ? 'auto' : 'no-hide-descendants'}
        accessibilityElementsHidden={overlay !== 'none'}>
        {scanner.permissionPending || scanner.permissionDenied ? (
          <CheckInPermissionFace pending={scanner.permissionPending} onOpenSettings={scanner.handleOpenSettings} />
        ) : (
          <ScannerViewfinder
            pulsing={scanner.isFocused && !scanner.resultShowing && scanner.permissionGranted}
            flash={scanner.flash}
            validating={scanner.validating}
            showNudge={scanner.showNudge}
            onLayout={scanner.handleCameraLayout}>
            {scanner.isFocused && scanner.cameraReady && scanner.cameraSize && (
              <CameraView
                key={`${Math.round(scanner.cameraSize.width)}x${Math.round(scanner.cameraSize.height)}`}
                style={{ position: 'absolute', top: 0, start: 0, width: scanner.cameraSize.width, height: scanner.cameraSize.height }}
                facing="back"
                barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
                onBarcodeScanned={scanner.resultShowing ? undefined : scanner.handleBarcodeScanned}
              />
            )}
          </ScannerViewfinder>
        )}
      </View>

      {/* The result overlay fills the body below the title row and the banner (measured above), so the close button stays reachable while an overlay is showing. */}
      <View style={[styles.body, { top: topHeight }]} pointerEvents="box-none">
        {overlay !== 'none' && (
          <CheckInOverlay
            key={overlay}
            kind={overlay}
            checkedInAt={scanner.successCheckedInAt}
            price={scanner.sessionPrice}
            canPayInApp={scanner.canPayInApp}
            titleRef={scanner.overlayTitleRef}
            screenReaderOn={scanner.screenReaderOn}
            onDismiss={scanner.resetScanning}
            onPayNow={scanner.handlePayNow}
            onClose={scanner.handleClose}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  top: {
    position: 'absolute',
    top: 0,
    start: 0,
    end: 0,
    zIndex: 2,
  },
  camera: {
    ...StyleSheet.absoluteFill,
  },
  banner: {
    paddingHorizontal: spacingTokens['screen-margin'],
    paddingTop: spacingTokens['3'],
  },
  body: {
    position: 'absolute',
    bottom: 0,
    start: 0,
    end: 0,
  },
});
