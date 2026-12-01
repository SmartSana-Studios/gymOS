import { CameraView } from 'expo-camera';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CheckInHeader } from '@/components/checkin/CheckInHeader';
import { CheckInOverlay } from '@/components/checkin/CheckInOverlay';
import { CheckInPermissionFace } from '@/components/checkin/CheckInPermissionFace';
import { ScannerViewfinder } from '@/components/checkin/ScannerViewfinder';
import { ThemedView } from '@/components/themed-view';
import { useCheckInScanner } from '@/hooks/use-checkin-scanner';
import { useGymAccentColor } from '@/hooks/use-gym-accent-color';
import { checkInOverlayTone, resolveCheckInOverlay } from '@/lib/checkinView';

/** MA-10. Story 34.7: composition only. The scan logic is `useCheckInScanner` (hooks/use-checkin-scanner.ts), the view rules are `lib/checkinView.ts`, and the
 * pieces are in `components/checkin/`; only the camera element and its props stay here. */
export default function CheckInScreen() {
  const scanner = useCheckInScanner();
  const accent = useGymAccentColor();
  const overlay = resolveCheckInOverlay(scanner);

  return (
    <ThemedView style={styles.container}>
      {scanner.isFocused ? <StatusBar style="light" /> : null}
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <CheckInHeader onClose={scanner.handleClose} />

        {/* Body is its own positioning container so the result overlay below
            stretches only across this area, not the header -- keeping the
            close button reachable while an overlay is showing. */}
        <View style={styles.body}>
          {scanner.permissionPending || scanner.permissionDenied ? (
            <CheckInPermissionFace pending={scanner.permissionPending} accent={accent} onOpenSettings={scanner.handleOpenSettings} />
          ) : (
            <ScannerViewfinder
              pulsing={scanner.isFocused && !scanner.resultShowing && scanner.permissionGranted}
              flash={scanner.flash}
              validating={scanner.validating}
              showNudge={scanner.showNudge}
              accent={accent}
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

          {overlay !== 'none' && (
            <CheckInOverlay
              kind={overlay}
              tone={checkInOverlayTone(overlay)}
              checkedInAt={scanner.successCheckedInAt}
              offline={scanner.successOffline}
              price={scanner.sessionPrice}
              canPayInApp={scanner.canPayInApp}
              onDismiss={scanner.resetScanning}
              onPayNow={scanner.handlePayNow}
              onClose={scanner.handleClose}
            />
          )}
        </View>
      </SafeAreaView>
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
  body: {
    flex: 1,
  },
});
