import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Animated, StyleSheet, View, type LayoutChangeEvent } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { BottomTabInset, Spacing } from '@/constants/theme';

// Gentle idle pulse on the scan-target corner brackets (MA-10).
const PULSE_DURATION_MS = 900;

/** Story 34.7: the camera container of Check In: it measures itself (`onLayout`), draws the `CameraView` the screen passes as `children`, then the four corner
 * brackets of the scan target (pulsing while `pulsing`, drawn solid and in the gym `accent` during the "QR detected" `flash`), the validating spinner and the
 * instruction line (the "scanning trouble" hint once `showNudge`). Props only: the camera element and its props stay in the screen. */
export function ScannerViewfinder({
  pulsing,
  flash,
  validating,
  showNudge,
  accent,
  onLayout,
  children,
}: {
  pulsing: boolean;
  flash: boolean;
  validating: boolean;
  showNudge: boolean;
  accent: string;
  onLayout: (event: LayoutChangeEvent) => void;
  children?: ReactNode;
}) {
  const { t } = useTranslation();
  // Lazy useState initialiser rather than `useRef(...).current`: reading a
  // ref's `.current` during render is what react-hooks/refs forbids, and this
  // value IS read during render (the scan target's opacity, below). useState's
  // initialiser runs exactly once and its value is never reassigned, so the
  // Animated.Value's identity is as stable as the ref's was.
  const [pulseAnim] = useState(() => new Animated.Value(1));

  // Gentle pulsing idle animation on the scan-target corner brackets while
  // actively scanning (MA-10) -- paused during a result overlay or the
  // brief match flash.
  useEffect(() => {
    if (!pulsing) {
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
  }, [pulsing, pulseAnim]);

  return (
    <View style={styles.cameraContainer} onLayout={onLayout}>
      {children}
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
  );
}

const SCAN_TARGET_SIZE = 220;
const CORNER_SIZE = 32;
const CORNER_BORDER_WIDTH = 3;

const styles = StyleSheet.create({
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
});
