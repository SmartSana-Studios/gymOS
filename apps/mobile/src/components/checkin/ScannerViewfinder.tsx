import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Animated, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/ui/Text';
import { PULSES } from '@/constants/motion';
import { BottomTabInset } from '@/constants/theme';
import { radiusTokens, spacingTokens } from '@/constants/tokens';
import { useFinitePulse } from '@/hooks/use-finite-pulse';
import { useTheme } from '@/hooks/use-theme';

const SCAN_TARGET_SIZE = 220;
const CORNER_SIZE = 32;
const CORNER_BORDER_WIDTH = 3;
// Half of the stroke sits over the scrim: the clear window is the target minus the stroke, so the brackets straddle the scrim edge and stay visible on a bright wall.
const CLEAR_WINDOW_SIZE = SCAN_TARGET_SIZE - CORNER_BORDER_WIDTH;
// Story 34.9: the brackets, the scrim and the spinner are decoration; a screen reader skips them.
const DECORATION = Object.freeze({ accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' } as const);

/** Story 34.7: the camera container of Check In: it measures itself (`onLayout`), draws the `CameraView` the screen passes as `children`, then the four corner
 * brackets of the scan target, the validating spinner and the instruction line (the "scanning trouble" hint once `showNudge`).
 * Story 34.8 (UX-DR58, UX-DR102): full-bleed on `scanner-ground` (scanner tokens ignore the theme); `scanner-scrim` darkens the camera outside the 220 x 220
 * target and the brackets sit on that edge; the hint is one `body` line in `scanner-text` 16 pt above the tab bar. The brackets pulse (opacity 1 to 0.6) through
 * `useFinitePulse`: three cycles, then hold, and again each time `pulsing` turns true (a focus, or a dismissed result); never under Reduce Motion. The "QR
 * detected" `flash` holds them at full opacity and no longer recolours them. The whole frame is still decoded: the target is only a guide. Props only: the
 * camera element and its props stay in the screen.
 * Story 34.9: the camera and its container are one element labelled "Camera. Point your phone at the QR code at the gym entrance."; the scrim, the validating
 * spinner and the brackets are decoration and hidden from assistive technology; the instruction line comes after the label. */
export function ScannerViewfinder({
  pulsing,
  flash,
  validating,
  showNudge,
  onLayout,
  children,
}: {
  pulsing: boolean;
  flash: boolean;
  validating: boolean;
  showNudge: boolean;
  onLayout: (event: LayoutChangeEvent) => void;
  children?: ReactNode;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { opacity } = useFinitePulse({ low: PULSES.brackets.low, runKey: 0, active: pulsing });
  const bracket = { borderColor: colors.scannerFrame };
  const scrim = { backgroundColor: colors.scannerScrim };

  return (
    <View style={[styles.container, { backgroundColor: colors.scannerGround }]} onLayout={onLayout}>
      <View style={StyleSheet.absoluteFill} accessible accessibilityLabel={t('checkin.a11y.cameraLabel')}>
        {children}
      </View>
      <View style={styles.scrimLayer} pointerEvents="none" {...DECORATION}>
        <View style={[styles.scrimFill, scrim]} />
        <View style={styles.window}>
          <View style={[styles.scrimFill, scrim]} />
          <View style={styles.clear}>{validating && <ActivityIndicator color={colors.scannerText} />}</View>
          <View style={[styles.scrimFill, scrim]} />
        </View>
        <View style={[styles.scrimFill, scrim]} />
      </View>
      <Animated.View style={[styles.scanTarget, { opacity: flash ? 1 : opacity }]} pointerEvents="none" {...DECORATION}>
        <View style={[styles.corner, styles.cornerTopLeft, bracket]} />
        <View style={[styles.corner, styles.cornerTopRight, bracket]} />
        <View style={[styles.corner, styles.cornerBottomLeft, bracket]} />
        <View style={[styles.corner, styles.cornerBottomRight, bracket]} />
      </Animated.View>
      <Text
        variant="body"
        style={[styles.instruction, { color: colors.scannerText, paddingBottom: insets.bottom + BottomTabInset + spacingTokens['4'] }]}>
        {t(showNudge ? 'checkin.scanningTrouble' : 'checkin.instruction')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  scrimLayer: {
    ...StyleSheet.absoluteFill,
  },
  scrimFill: {
    flex: 1,
  },
  window: {
    flexDirection: 'row',
    height: CLEAR_WINDOW_SIZE,
  },
  clear: {
    width: CLEAR_WINDOW_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanTarget: {
    width: SCAN_TARGET_SIZE,
    height: SCAN_TARGET_SIZE,
  },
  corner: {
    position: 'absolute',
    width: CORNER_SIZE,
    height: CORNER_SIZE,
  },
  cornerTopLeft: {
    top: 0,
    left: 0,
    borderTopWidth: CORNER_BORDER_WIDTH,
    borderLeftWidth: CORNER_BORDER_WIDTH,
    borderTopLeftRadius: radiusTokens.lg,
  },
  cornerTopRight: {
    top: 0,
    right: 0,
    borderTopWidth: CORNER_BORDER_WIDTH,
    borderRightWidth: CORNER_BORDER_WIDTH,
    borderTopRightRadius: radiusTokens.lg,
  },
  cornerBottomLeft: {
    bottom: 0,
    left: 0,
    borderBottomWidth: CORNER_BORDER_WIDTH,
    borderLeftWidth: CORNER_BORDER_WIDTH,
    borderBottomLeftRadius: radiusTokens.lg,
  },
  cornerBottomRight: {
    bottom: 0,
    right: 0,
    borderBottomWidth: CORNER_BORDER_WIDTH,
    borderRightWidth: CORNER_BORDER_WIDTH,
    borderBottomRightRadius: radiusTokens.lg,
  },
  instruction: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    textAlign: 'center',
    paddingHorizontal: spacingTokens['screen-margin'],
  },
});
