import { CameraView } from 'expo-camera';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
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
 * fills the body below them. */
export default function CheckInScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const scanner = useCheckInScanner();
  const overlay = resolveCheckInOverlay(scanner);

  return (
    <View style={[styles.container, { backgroundColor: colors.scannerGround }]}>
      {scanner.isFocused ? <StatusBar style="light" /> : null}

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
              style={{ position: 'absolute', top: 0, left: 0, width: scanner.cameraSize.width, height: scanner.cameraSize.height }}
              facing="back"
              barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
              onBarcodeScanned={scanner.resultShowing ? undefined : scanner.handleBarcodeScanned}
            />
          )}
        </ScannerViewfinder>
      )}

      {/* The title row and the offline Banner are in flow above the body, which is its own positioning container, so the result overlay stretches only across
          the body and the close button stays reachable while an overlay is showing. */}
      <View style={styles.column} pointerEvents="box-none">
        <CheckInHeader onClose={scanner.handleClose} />
        {!scanner.isConnected && (
          <View style={styles.banner}>
            <Banner tone="warning" message={t('checkin.offlineBanner')} />
          </View>
        )}
        <View style={styles.body} pointerEvents="box-none">
          {overlay !== 'none' && (
            <CheckInOverlay
              key={overlay}
              kind={overlay}
              checkedInAt={scanner.successCheckedInAt}
              price={scanner.sessionPrice}
              canPayInApp={scanner.canPayInApp}
              onDismiss={scanner.resetScanning}
              onPayNow={scanner.handlePayNow}
              onClose={scanner.handleClose}
            />
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  column: {
    ...StyleSheet.absoluteFill,
  },
  banner: {
    paddingHorizontal: spacingTokens['screen-margin'],
    paddingTop: spacingTokens['3'],
  },
  body: {
    flex: 1,
  },
});
