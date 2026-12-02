import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import { Animated, Easing, KeyboardAvoidingView, Modal, PanResponder, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View, type HostInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SheetHeader } from '@/components/ui/SheetHeader';
import { motionDurations, motionEasings } from '@/constants/motion';
import { spacingTokens } from '@/constants/tokens';
import { useReduceMotion } from '@/hooks/use-reduce-motion';
import { useTheme } from '@/hooks/use-theme';
import { focusElement } from '@/lib/a11y';
import { useScheme } from '@/lib/theme-context';
import { canDismiss, createSheetRegistry, dismissOnRelease, dragOffset, shouldUnmountAfterExit, sheetKeyboardBehavior, sheetLook, sheetMotion, sheetSize } from '@/lib/ui/sheetSpec';

/**
 * Story 32.11 (UX-DR13, UX-DR90, UX-DR157, UX-DR158; DESIGN.md "Bottom sheet",
 * EXPERIENCE.md "Shared sheet behaviour"): the modal bottom sheet. A controlled
 * component: the host owns `visible` and `onClose`; every way out (swipe down on
 * the header, a tap on the scrim, Android back, the visible Close control, the
 * grabber's dismiss action) calls `onClose` and the host sets `visible` false,
 * after which the sheet plays its exit and unmounts its content.
 *
 * Look: `surface-raised`, `xl` radius on the top corners, the `scrim` behind,
 * content inset by `screen-margin`; the dark theme draws a `border-strong` top
 * line and the light theme the sheet shadow (`lib/ui/sheetSpec.ts`). Motion:
 * slides up over `duration-base` with `ease-enter`, leaves over `duration-quick`
 * with `ease-exit`; under Reduce Motion it fades at `duration-quick` and does
 * not travel. One native-driver value drives the scrim and the slide.
 *
 * Built on React Native's `Modal` (what the app's sheets use today, so no new
 * dependency): a separate window on Android, which TalkBack treats as modal, and
 * `accessibilityViewIsModal` on the sheet for VoiceOver, so the page behind is
 * silent. Focus moves to the title when it opens; pass `returnFocusRef` (the
 * opener's ref) to move it back on close. One level only: a sheet that asks to
 * open while another is open does not open, and is closed again through
 * `onClose`. The goal sheet (an expo-router form sheet) is not this component;
 * Story 35.8 reuses `SheetHeader` inside it.
 *
 * The content scrolls when it is taller than 90% of the window. Only the header
 * takes the swipe, so a scrolling body never fights the gesture.
 *
 * Story 36.3 (Epic 32 closure item), three additive props, none of which changes a
 * sheet that does not pass them: `fullHeight` (as tall as a sheet may be, and it
 * shrinks for the keyboard), `avoidKeyboard` (a sheet that holds a field sits above the
 * keyboard: `KeyboardAvoidingView`, padding on iOS and a shorter window on Android) and
 * `footer` (a block pinned under the scrolling body, such as a Save button, so it stays
 * reachable above the keyboard). A toast raised while a sheet stays open would be drawn
 * under the sheet's window: see `SHEET_EXIT_MS` in `lib/ui/sheetSpec.ts` for the rule.
 */
export interface BottomSheetProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  /** The opener's ref; the screen reader's focus returns to it after the sheet closes. */
  returnFocusRef?: RefObject<HostInstance | null>;
  /** Close is inert while something is saving: the control, the scrim, the swipe and the grabber. Android back is left to the platform. */
  closeDisabled?: boolean;
  /** Story 36.3: the sheet asks for its full height (90% of the window) and gives way to the keyboard. For a form. */
  fullHeight?: boolean;
  /** Story 36.3: lifts the sheet above the keyboard. Set it on every sheet that holds a field. */
  avoidKeyboard?: boolean;
  /** Story 36.3: pinned under the scrolling body (a primary action), inset by the bottom safe area. */
  footer?: ReactNode;
  /** Story 37.2: the body is a plain flexible `View`, not a `ScrollView`, for a sheet whose content is one long virtualised list that scrolls itself (the country picker): a list nested in a scroll view loses its virtualisation. The header, the footer and the keyboard rules are unchanged. Without it the body scrolls as before. */
  listBody?: boolean;
  testID?: string;
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  scrim: { position: 'absolute', top: 0, bottom: 0, start: 0, end: 0 },
  sheet: { overflow: 'visible', paddingTop: spacingTokens['1'] },
  body: { flexGrow: 0, flexShrink: 1 },
  bodyFull: { flexGrow: 1, flexShrink: 1 },
  footer: { gap: spacingTokens['2'], paddingTop: spacingTokens['3'] },
});

// One level only: every sheet in the app asks this registry before it opens.
const registry = createSheetRegistry();

const NEEDS_ELEVATION = Platform.OS === 'android' && Number(Platform.Version) < 28;
const FOCUS_DELAY_MS = 120;

export function BottomSheet({ visible, onClose, title, children, returnFocusRef, closeDisabled, fullHeight = false, avoidKeyboard = false, footer, listBody = false, testID }: BottomSheetProps) {
  const id = useId();
  const theme = useTheme();
  const scheme = useScheme();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const reduceMotion = useReduceMotion();
  const look = sheetLook(theme.colors, scheme);

  const [mounted, setMounted] = useState(false);
  const [progress] = useState(() => new Animated.Value(0));
  const [drag] = useState(() => new Animated.Value(0));
  const titleRef = useRef<HostInstance>(null);

  // Latest values for the gesture and the animation callbacks, which are created once.
  const latest = useRef({ onClose, closeDisabled: Boolean(closeDisabled), reduceMotion, sheetHeight: 0, returnFocusRef, mounted: false, alive: true });
  // Kept current after every commit (never during render); declared first so the effects below read this render's values.
  useEffect(() => {
    const state = latest.current;
    state.onClose = onClose;
    state.closeDisabled = Boolean(closeDisabled);
    state.reduceMotion = reduceMotion;
    state.returnFocusRef = returnFocusRef;
    state.mounted = mounted;
  });

  // The slot is released the moment the host hides the sheet (not when its exit animation ends), so a sheet that closes and another that opens in the
  // same tick do not collide. A layout effect runs before every passive effect of the same commit, whatever the tree order of the two sheets.
  useLayoutEffect(() => {
    if (!visible) registry.close(id);
  }, [visible, id]);

  // Open: ask the registry; a second sheet over an open one does not open.
  useEffect(() => {
    if (!visible) return;
    if (!registry.tryOpen(id)) {
      if (__DEV__) console.warn('A BottomSheet asked to open while another sheet is open; sheets are one level only, so it was closed again.');
      latest.current.onClose();
      return;
    }
    if (!latest.current.mounted) {
      progress.setValue(0);
      drag.setValue(0);
      setMounted(true);
    }
  }, [visible, id, progress, drag]);

  // Enter while visible, exit when the host hides it; the content unmounts when the exit ends.
  useEffect(() => {
    if (!mounted) return;
    const phase = visible ? 'enter' : 'exit';
    const motion = sheetMotion(phase, reduceMotion);
    Animated.timing(progress, {
      toValue: visible ? 1 : 0,
      duration: motion.durationMs,
      easing: Easing.bezier(...motion.easing),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (!shouldUnmountAfterExit(finished, visible, latest.current.alive)) return;
      registry.close(id);
      drag.setValue(0);
      setMounted(false);
      const target = latest.current.returnFocusRef;
      if (target) setTimeout(() => focusElement(target), FOCUS_DELAY_MS);
    });
  }, [mounted, visible, reduceMotion, progress, drag, id]);

  useEffect(() => {
    const state = latest.current;
    state.alive = true;
    return () => {
      state.alive = false;
      registry.close(id);
      progress.stopAnimation();
    };
  }, [id, progress]);

  const springBack = useCallback(() => {
    if (latest.current.reduceMotion) {
      drag.setValue(0);
      return;
    }
    Animated.timing(drag, { toValue: 0, duration: motionDurations.quick, easing: Easing.bezier(...motionEasings.standard), useNativeDriver: true }).start();
  }, [drag]);

  // Created once; its handlers read the latest values through `latest` when a gesture happens, never during render (the lint cannot see that through the factory).
  // eslint-disable-next-line react-hooks/refs
  const [pan] = useState(() =>
    PanResponder.create({
      onMoveShouldSetPanResponder: (_event, g) => g.dy > 6 && g.dy > Math.abs(g.dx) * 1.5,
      onPanResponderMove: (_event, g) => drag.setValue(dragOffset(g.dy)),
      onPanResponderRelease: (_event, g) => {
        if (dismissOnRelease(latest.current.closeDisabled, g.dy, g.vy, latest.current.sheetHeight)) latest.current.onClose();
        else springBack();
      },
      onPanResponderTerminate: springBack,
    }),
  );

  const requestClose = useCallback(() => {
    if (canDismiss(latest.current.closeDisabled)) latest.current.onClose();
  }, []);
  const handleShow = useCallback(() => {
    setTimeout(() => focusElement(titleRef), FOCUS_DELAY_MS);
  }, []);

  const scrimStyle = useMemo(() => [styles.scrim, { backgroundColor: look.scrim, opacity: progress }], [look.scrim, progress]);
  const sheetStyle = useMemo(
    () => [
      styles.sheet,
      {
        backgroundColor: look.backgroundColor,
        borderTopStartRadius: look.borderTopStartRadius,
        borderTopEndRadius: look.borderTopEndRadius,
        borderTopWidth: look.borderTopWidth,
        borderTopColor: look.borderTopColor,
        boxShadow: look.boxShadow,
        paddingHorizontal: look.paddingHorizontal,
        ...sheetSize(windowHeight, fullHeight),
        opacity: reduceMotion ? progress : 1,
        transform: [
          { translateY: reduceMotion ? 0 : progress.interpolate({ inputRange: [0, 1], outputRange: [windowHeight, 0] }) },
          { translateY: drag },
        ],
      },
      NEEDS_ELEVATION && look.legacyElevation > 0 ? { elevation: look.legacyElevation } : null,
    ],
    [look, windowHeight, fullHeight, reduceMotion, progress, drag],
  );
  const hasFooter = footer !== undefined && footer !== null;
  // With a footer the body stops short of the bottom inset; the footer carries it, so it is never added twice.
  const contentStyle = useMemo(
    () => ({ paddingTop: spacingTokens['2'], paddingBottom: hasFooter ? spacingTokens['3'] : insets.bottom + spacingTokens['4'], gap: spacingTokens['3'] }),
    [insets.bottom, hasFooter],
  );
  const footerStyle = useMemo(() => [styles.footer, { paddingBottom: insets.bottom + spacingTokens['4'] }], [insets.bottom]);

  return (
    <Modal
      visible={mounted}
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
      onShow={handleShow}>
      <KeyboardAvoidingView style={styles.root} testID={testID} enabled={avoidKeyboard} behavior={sheetKeyboardBehavior(Platform.OS)}>
        <Animated.View style={scrimStyle} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Pressable accessible={false} style={StyleSheet.absoluteFill} onPress={requestClose} />
        </Animated.View>
        <Animated.View
          style={sheetStyle}
          accessibilityViewIsModal
          onAccessibilityEscape={requestClose}
          onLayout={(event) => {
            latest.current.sheetHeight = event.nativeEvent.layout.height;
          }}>
          <SheetHeader title={title} onClose={requestClose} titleRef={titleRef} closeDisabled={closeDisabled} panHandlers={pan.panHandlers} />
          {listBody ? (
            <View style={[styles.bodyFull, contentStyle]}>{children}</View>
          ) : (
            <ScrollView style={fullHeight ? styles.bodyFull : styles.body} bounces={false} keyboardShouldPersistTaps="handled" contentContainerStyle={contentStyle}>
              {children}
            </ScrollView>
          )}
          {hasFooter ? <View style={footerStyle}>{footer}</View> : null}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
