import { useEffect, useState } from 'react';
import { Animated, StyleSheet } from 'react-native';

import { useReduceMotion } from '@/hooks/use-reduce-motion';
import { useScheme, useThemePreferenceReady } from '@/lib/theme-context';
import { crossFadeStep, type CrossFadeState } from '@/lib/themeCrossFade';
import { THEME_CROSSFADE_MS } from '@/lib/themePreference';
import { resolveColors, type Scheme } from '@/lib/themeResolve';

/**
 * Story 32.5 (AC 2, NFR-034): the visible theme change is a cross-fade of
 * `duration-quick` (180 ms), instant under Reduce Motion. The tree is never
 * remounted: when the scheme changes, a non-interactive veil in the OLD
 * background colour covers the new theme for one frame and fades out on the
 * native driver, so no screen state is lost. Rendered once, by the root
 * chrome, after the navigator.
 *
 * Epic 32 review: only a change the member makes is veiled. Until the stored
 * choice has been read, and in the very first render after it lands (the scheme
 * moves from the device's to the stored choice as the root gate opens), the
 * scheme is tracked silently (`lib/themeCrossFade.ts`), so a Dark choice on a
 * light phone never shows a light frame. Reduce Motion is read synchronously
 * (`useReduceMotion`), so it holds from the first frame.
 *
 * A native modal presented over the app (iOS) is a separate view and changes
 * instantly; that is the one place the fade does not reach.
 */
export function ThemeCrossFade() {
  const scheme = useScheme();
  const ready = useThemePreferenceReady();
  const reduceMotion = useReduceMotion();
  const [fade, setFade] = useState<CrossFadeState>({ seen: scheme, settled: ready });
  const [veil, setVeil] = useState<Scheme | null>(null);
  const [opacity] = useState(() => new Animated.Value(1));

  // Derived during render (not in an effect), so the veil is in the very frame that shows the new theme.
  const step = crossFadeStep(fade, scheme, ready, reduceMotion);
  if (step.changed) {
    setFade(step.state);
    setVeil(step.veil);
    // The value is 0 after the previous fade; it must read 1 in the very commit that first draws the veil, not after it (the effect below runs a frame late).
    if (step.veil !== null) opacity.setValue(1);
  }

  useEffect(() => {
    if (veil === null) return;
    opacity.setValue(1);
    const animation = Animated.timing(opacity, { toValue: 0, duration: THEME_CROSSFADE_MS, useNativeDriver: true });
    animation.start(({ finished }) => {
      if (finished) setVeil(null);
    });
    return () => animation.stop();
  }, [veil, opacity]);

  if (veil === null) return null;
  return (
    <Animated.View
      pointerEvents="none"
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={[StyleSheet.absoluteFill, { backgroundColor: resolveColors(veil).background, opacity }]}
    />
  );
}
