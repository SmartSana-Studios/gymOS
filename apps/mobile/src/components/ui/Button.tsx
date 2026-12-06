import { useCallback, useMemo, useState, type Ref } from 'react';
import { ActivityIndicator, Animated, Easing, Platform, Pressable, StyleSheet, type GestureResponderEvent, type HostInstance, type PressableProps } from 'react-native';

import { FocusRing, useFocusRing } from '@/components/ui/FocusRing';
import { Text } from '@/components/ui/Text';
import { useAccent } from '@/hooks/use-gym-accent-color';
import { useReduceMotion } from '@/hooks/use-reduce-motion';
import { useTheme } from '@/hooks/use-theme';
import { hitSlopFor, TOUCH_MIN } from '@/lib/a11y';
import { resolveAccent } from '@/lib/accent';
import { useHighContrast, useScheme } from '@/lib/theme-context';
import {
  buttonAccessibilityState,
  buttonInert,
  buttonSpec,
  buttonStateOf,
  pressFeedback,
  PRESS_MS,
  type ButtonSize,
  type ButtonVariant,
} from '@/lib/ui/buttonSpec';

/**
 * Story 32.9 (FR-254, UX-DR14, UX-DR47 to UX-DR49, UX-DR91): the button. Every
 * look comes from `lib/ui/buttonSpec.ts`: radius 12 (never a pill), a primary
 * accent fill with an `on-accent` label, a secondary outline, a tertiary text
 * action, a destructive danger outline, and `size="compact"` for the 44-pt
 * list actions. Disabled is a raised fill with a strong outline and a tertiary
 * label, never an opacity change. Loading keeps the label in place (so the width
 * does not change) and draws a spinner over it. A long label wraps and the
 * button grows.
 *
 * Pressed scales to 0.96 over `duration-instant` on the native driver; under
 * Reduce Motion it is an instant opacity swap instead. No shadow, no haptic.
 * Props are the same as before: `accentColor` still overrides the gym accent
 * (the platform shell), and `variant` only gained values.
 */

export type { ButtonSize, ButtonVariant };

export interface ButtonProps extends Omit<PressableProps, 'style' | 'children'> {
  label: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  /** Overrides useGymAccentColor()'s resolved color -- e.g. onboarding
   * screens (Story 8.6) never mount GymAccentColorProvider, so they get the
   * context default (Brand.accent) automatically and never need this. */
  accentColor?: string;
  /** Story 36.5: the native element, for a screen that returns the screen reader's focus to the control that opened a sheet (`BottomSheet` `returnFocusRef`). Additive. */
  ref?: Ref<HostInstance>;
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center', paddingVertical: 12 },
  label: { textAlign: 'center' },
  underline: { textDecorationLine: 'underline' },
  hidden: { opacity: 0 },
  spinner: { position: 'absolute' },
});

/** The width a tertiary (text) button is measured at for its hit area: it has no padding, so its touch target reaches about 10 to 12 points beyond the text on each side. */
const TERTIARY_NOMINAL_WIDTH = 24;

const TIMING_EASING = Easing.out(Easing.quad);
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function Button({
  label,
  variant = 'primary',
  size = 'regular',
  loading,
  disabled,
  accentColor,
  onPressIn,
  onPressOut,
  onFocus,
  onBlur,
  ...rest
}: ButtonProps) {
  const theme = useTheme();
  const scheme = useScheme();
  const gymAccent = useAccent();
  const highContrast = useHighContrast();
  const reduceMotion = useReduceMotion();
  const accent = accentColor === undefined ? gymAccent : resolveAccent(accentColor, scheme);
  const inert = buttonInert(disabled, loading);
  const focus = useFocusRing({ disabled: inert, onFocus, onBlur });

  const state = buttonStateOf(loading, disabled, focus.focused);
  const spec = useMemo(
    () => buttonSpec({ variant, size, state, colors: theme.colors, accent, highContrast }),
    [variant, size, state, theme.colors, accent, highContrast],
  );

  // One progress value, 0 at rest and 1 pressed, read through a scale or an opacity (not both): a native-driver timing, no JavaScript per frame.
  const [press] = useState(() => new Animated.Value(0));
  const feedback = pressFeedback(reduceMotion);
  const animatedStyle = useMemo(
    () => ({
      opacity: press.interpolate({ inputRange: [0, 1], outputRange: [1, feedback.opacity] }),
      transform: [{ scale: press.interpolate({ inputRange: [0, 1], outputRange: [1, feedback.scale] }) }],
    }),
    [press, feedback],
  );
  const handlePressIn = useCallback(
    (event: GestureResponderEvent) => {
      if (reduceMotion) press.setValue(1);
      else Animated.timing(press, { toValue: 1, duration: PRESS_MS, easing: TIMING_EASING, useNativeDriver: true }).start();
      onPressIn?.(event);
    },
    [press, reduceMotion, onPressIn],
  );
  const handlePressOut = useCallback(
    (event: GestureResponderEvent) => {
      if (reduceMotion) press.setValue(0);
      else Animated.timing(press, { toValue: 0, duration: PRESS_MS, easing: TIMING_EASING, useNativeDriver: true }).start();
      onPressOut?.(event);
    },
    [press, reduceMotion, onPressOut],
  );

  const containerStyle = useMemo(
    () => [
      styles.base,
      {
        backgroundColor: spec.background,
        borderColor: spec.border ?? undefined,
        borderWidth: spec.borderWidth,
        borderRadius: spec.radius,
        minHeight: spec.minHeight,
        paddingHorizontal: spec.paddingHorizontal,
      },
      animatedStyle,
    ],
    [spec, animatedStyle],
  );
  const labelStyle = useMemo(
    () => [styles.label, { color: spec.label }, spec.underline && styles.underline, spec.spinner && styles.hidden],
    [spec],
  );
  // The hit area reaches 44 (iOS) or 48 (Android) from the visual height; the width is never the short side of a labelled button.
  // A tertiary has no padding, so its touch target is measured as a narrow one and keeps a little reach beside the text.
  const hitSlop = hitSlopFor(variant === 'tertiary' ? TERTIARY_NOMINAL_WIDTH : TOUCH_MIN.android, spec.minHeight, Platform.OS);

  return (
    <AnimatedPressable
      {...rest}
      accessibilityRole={rest.accessibilityRole ?? 'button'}
      accessibilityState={buttonAccessibilityState(rest.accessibilityState, inert, loading)}
      disabled={inert}
      hitSlop={rest.hitSlop ?? hitSlop}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onFocus={focus.onFocus}
      onBlur={focus.onBlur}
      style={containerStyle}>
      <Text variant="button" style={labelStyle}>
        {label}
      </Text>
      {loading ? <ActivityIndicator color={spec.label} style={styles.spinner} /> : null}
      <FocusRing visible={spec.ring} radius={spec.radius} />
    </AnimatedPressable>
  );
}
