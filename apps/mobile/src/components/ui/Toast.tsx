import * as Sentry from '@sentry/react-native';
import { createContext, memo, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { motionDurations, motionEasings } from '@/constants/motion';
import { BottomTabInset } from '@/constants/theme';
import { spacingTokens } from '@/constants/tokens';
import { useReduceMotion } from '@/hooks/use-reduce-motion';
import { useTheme } from '@/hooks/use-theme';
import { announce, liveRegionProps } from '@/lib/a11y';
import {
  createMissingHostReporter,
  createToastTimer,
  EMPTY_TOAST_STATE,
  MISSING_HOST_MESSAGE,
  toastDurationMs,
  toastReducer,
  type ToastItem,
  type ToastKind,
} from '@/lib/toastTiming';
import { toastSpec } from '@/lib/ui/feedbackSpec';

/**
 * Story 32.10 (UX-DR57, UX-DR164; DESIGN.md "Toast"): a short confirmation that
 * needs no action, and `useToast()` to raise one. Mount one `ToastHost` high in
 * the tree (it renders its children and the toast over them); a screen calls
 * `useToast().show("Goal saved")`. Anything the member must act on is a
 * `Banner`, not a toast.
 *
 * `inverse-surface` with `inverse-text`, radius 12, `body`, above the tab bar by
 * `BottomTabInset`. No status colour: an error toast (`kind: 'error'`) carries a
 * leading `warning-circle` in `inverse-text`. One at a time (a second message
 * waits). It enters over `duration-base` (rising and fading; only fading under
 * Reduce Motion), stays for the longer of 5 s and 0.4 s per word, raised to the
 * Android recommended timeout, and pauses while it is touched. Its timing is
 * `lib/toastTiming.ts`; there is one timer per toast, and the host holds one toast
 * at a time. It is announced politely (a polite live region on Android,
 * `announce()` on iOS).
 *
 * The four hand-rolled toasts in the tab screens and `use-focus-toast.ts` are
 * not touched here: each screen story swaps its own and Story 38.3 checks none
 * is left.
 */

export interface ToastOptions {
  kind?: ToastKind;
}

export interface ToastApi {
  show: (message: string, options?: ToastOptions) => void;
}

// Story 34.5: outside a ToastHost the call is still a no-op for the member, but it is no longer silent in production: the first one is reported through the
// app's error reporting (Sentry, which may not be initialised in local development, so a failure to report is ignored), once per app run.
const reportMissingHost = createMissingHostReporter((message) => {
  try {
    Sentry.captureException(new Error(message));
  } catch {
    // Reporting must never be the thing that breaks a screen.
  }
});

const MISSING_HOST: ToastApi = Object.freeze({
  show: () => {
    if (__DEV__) console.warn(MISSING_HOST_MESSAGE);
    reportMissingHost();
  },
});

const ToastContext = createContext<ToastApi>(MISSING_HOST);

export function useToast(): ToastApi {
  return useContext(ToastContext);
}

const styles = StyleSheet.create({
  layer: { position: 'absolute', top: 0, bottom: 0, start: 0, end: 0, justifyContent: 'flex-end', pointerEvents: 'box-none' },
  motion: { alignSelf: 'flex-start', maxWidth: spacingTokens['content-max-width'] },
  toast: { flexDirection: 'row', alignItems: 'flex-start', gap: spacingTokens['3'] },
  glyph: { paddingTop: 2 },
  message: { flexShrink: 1 },
});

/** The toast itself, without any timing: for the design check page and for tests that read its source. */
function ToastBase({ message, kind = 'default' }: { message: string; kind?: ToastKind }) {
  const theme = useTheme();
  const spec = toastSpec(theme.colors);
  const toastStyle = useMemo(
    () => [
      styles.toast,
      { backgroundColor: spec.background, borderRadius: spec.radius, paddingVertical: spec.paddingVertical, paddingHorizontal: spec.paddingHorizontal },
    ],
    [spec],
  );
  const messageStyle = useMemo(() => [styles.message, { color: spec.foreground }], [spec.foreground]);
  return (
    <View style={toastStyle}>
      {kind === 'error' ? (
        <View style={styles.glyph}>
          <Icon name={spec.errorIcon} size={spec.iconSize} color="inverse-text" />
        </View>
      ) : null}
      <Text variant={spec.type} style={messageStyle}>
        {message}
      </Text>
    </View>
  );
}

export const Toast = memo(ToastBase);

const ENTER_EASING = Easing.bezier(...motionEasings.enter);
const EXIT_EASING = Easing.bezier(...motionEasings.exit);

/** One toast on screen: its enter, its single timer, its pause while touched and its exit. Keyed by the toast id, so each toast starts fresh. */
function ActiveToast({ item, onDone }: { item: ToastItem; onDone: (id: number) => void }) {
  const theme = useTheme();
  const reduceMotion = useReduceMotion();
  const insets = useSafeAreaInsets();
  const spec = toastSpec(theme.colors);
  const [progress] = useState(() => new Animated.Value(0));

  const closing = useRef(false);

  const close = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    Animated.timing(progress, { toValue: 0, duration: spec.exitMs, easing: EXIT_EASING, useNativeDriver: true }).start(() => onDone(item.id));
  }, [progress, spec.exitMs, onDone, item.id]);

  // The timer state machine is lib/toastTiming.ts (createToastTimer); this component arms it and forwards touches. It calls the latest `close`.
  const closeRef = useRef(close);
  useEffect(() => {
    closeRef.current = close;
  });
  // Created once; the callback reads the ref only when the timer fires, never during render (the lint cannot see that through the factory).
  // eslint-disable-next-line react-hooks/refs
  const [timer] = useState(() => createToastTimer(() => closeRef.current()));

  useEffect(() => {
    let cancelled = false;
    const enterMs = reduceMotion ? motionDurations.quick : spec.enterMs;
    Animated.timing(progress, { toValue: 1, duration: enterMs, easing: ENTER_EASING, useNativeDriver: true }).start();
    if (Platform.OS !== 'android') announce(item.message);

    const own = toastDurationMs(item.message);
    if (Platform.OS === 'android') {
      // The platform's recommended timeout can only raise the duration (UX-DR164).
      AccessibilityInfo.getRecommendedTimeoutMillis(own).then(
        (recommended) => {
          if (!cancelled) timer.arm(toastDurationMs(item.message, recommended));
        },
        () => {
          if (!cancelled) timer.arm(own);
        },
      );
    } else {
      timer.arm(own);
    }
    return () => {
      cancelled = true;
      timer.cancel();
      progress.stopAnimation();
    };
    // One run per toast (the component is keyed by id); reduceMotion is read once, at enter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pause = useCallback(() => timer.pause(), [timer]);
  const resume = useCallback(() => timer.resume(), [timer]);

  const layerStyle = useMemo(
    () => [
      styles.layer,
      { paddingBottom: insets.bottom + BottomTabInset + spacingTokens['4'], paddingHorizontal: spacingTokens['screen-margin'] },
    ],
    [insets.bottom],
  );
  const motionStyle = useMemo(
    () => [
      styles.motion,
      {
        opacity: progress,
        transform: reduceMotion ? undefined : [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [spec.rise, 0] }) }],
      },
    ],
    [progress, reduceMotion, spec.rise],
  );

  return (
    <View style={layerStyle}>
      <Animated.View
        style={motionStyle}
        onTouchStart={pause}
        onTouchEnd={resume}
        onTouchCancel={resume}
        {...liveRegionProps('polite', Platform.OS)}>
        <Toast message={item.message} kind={item.kind} />
      </Animated.View>
    </View>
  );
}

/** Mount once, high in the tree, inside the safe-area provider. Renders its children and, over them, the current toast. */
export function ToastHost({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(toastReducer, EMPTY_TOAST_STATE);
  const api = useMemo<ToastApi>(() => ({ show: (message, options) => dispatch({ type: 'show', message, kind: options?.kind }) }), []);
  const done = useCallback((id: number) => dispatch({ type: 'dismiss', id }), []);
  return (
    <ToastContext.Provider value={api}>
      {children}
      {state.current ? <ActiveToast key={state.current.id} item={state.current} onDone={done} /> : null}
    </ToastContext.Provider>
  );
}
