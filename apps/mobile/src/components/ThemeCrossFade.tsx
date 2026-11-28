import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, StyleSheet } from 'react-native';

import { useScheme } from '@/lib/theme-context';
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
 * A native modal presented over the app (iOS) is a separate view and changes
 * instantly; that is the one place the fade does not reach.
 */
export function ThemeCrossFade() {
  const scheme = useScheme();
  const [seen, setSeen] = useState<Scheme>(scheme);
  const [veil, setVeil] = useState<Scheme | null>(null);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [opacity] = useState(() => new Animated.Value(1));

  // Derived during render (not in an effect), so the veil is in the very frame that shows the new theme.
  if (scheme !== seen) {
    setSeen(scheme);
    setVeil(reduceMotion ? null : seen);
    // The value is 0 after the previous fade; it must read 1 in the very commit that first draws the veil, not after it (the effect below runs a frame late).
    if (!reduceMotion) opacity.setValue(1);
  }

  useEffect(() => {
    let alive = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((on) => {
      if (alive) setReduceMotion(on);
    });
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => {
      alive = false;
      subscription.remove();
    };
  }, []);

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
