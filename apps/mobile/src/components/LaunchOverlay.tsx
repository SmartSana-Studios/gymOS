import { Image } from 'expo-image';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet } from 'react-native';

import { motionEasings } from '@/constants/motion';
import { colorTokens } from '@/constants/tokens';
import { useReduceMotion } from '@/hooks/use-reduce-motion';
import { LAUNCH_MARK_HEIGHT, LAUNCH_MARK_WIDTH, launchFadeMs, useLaunchResolved } from '@/lib/launchOverlay';

const EXIT_EASING = Easing.bezier(...motionEasings.exit);

/**
 * Story 34.2 (UX-DR35 to UX-DR37, UX-DR89, UX-DR101, UX-DR103): the branded launch. The same GymOS mark the native splash draws, at the same size and
 * position on `background-dark` (one dark colour in both themes), hides the native splash on its first layout and then stays, unchanged, until the root has
 * resolved (`lib/launchOverlay.ts`: the guard's own condition, reported once by `RootNavigator`). Then it fades out, 280 ms on `ease-exit` (180 ms under
 * Reduce Motion) on the native driver, with no scale, spring or elastic motion, and unmounts. No spinner and no text, however long resolving takes.
 *
 * `splash-icon.png` has its background baked in at `background-dark`, so it seams cleanly with the native splash this takes over from.
 */
export function LaunchOverlay() {
  const resolved = useLaunchResolved();
  const reduceMotion = useReduceMotion();
  const [opacity] = useState(() => new Animated.Value(1));
  const [gone, setGone] = useState(false);
  const hidden = useRef(false);

  useEffect(() => {
    if (!resolved) return;
    const animation = Animated.timing(opacity, {
      toValue: 0,
      duration: launchFadeMs(reduceMotion),
      easing: EXIT_EASING,
      useNativeDriver: true,
    });
    animation.start(({ finished }) => {
      if (finished) setGone(true);
    });
    return () => animation.stop();
  }, [resolved, reduceMotion, opacity]);

  if (gone) return null;
  return (
    <Animated.View
      pointerEvents={resolved ? 'none' : 'auto'}
      importantForAccessibility={resolved ? 'no-hide-descendants' : 'auto'}
      accessibilityElementsHidden={resolved}
      onLayout={() => {
        if (hidden.current) return;
        hidden.current = true;
        SplashScreen.hideAsync().catch(() => {});
      }}
      style={[styles.overlay, { opacity }]}>
      <Image style={styles.mark} source={require('@/assets/images/splash-icon.png')} accessible={false} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colorTokens['background-dark'],
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
  mark: {
    width: LAUNCH_MARK_WIDTH,
    height: LAUNCH_MARK_HEIGHT,
  },
});
