import { useEffect, useState, type ReactNode, type RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, Easing, Platform, Pressable, ScrollView, StyleSheet, View, type HostInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { OverlayButton } from '@/components/checkin/OverlayButton';
import { FocusRing, useFocusRing } from '@/components/ui/FocusRing';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { liveRegionProps } from '@/lib/a11y';
import { overlayPoliteness } from '@/lib/checkinAnnouncements';
import { motionDurations, motionEasings } from '@/constants/motion';
import { radiusTokens, spacingTokens } from '@/constants/tokens';
import { BottomTabInset } from '@/constants/theme';
import { useReduceMotion } from '@/hooks/use-reduce-motion';
import { useTheme } from '@/hooks/use-theme';
import {
  CHECKIN_OVERLAY_LOOK,
  checkInOverlayColors,
  formatCheckInTime,
  formatSessionPrice,
  type CheckInOverlayShown,
} from '@/lib/checkinView';
import { motionPlan } from '@/lib/motion';

interface OverlayAction {
  label: string;
  onPress: () => void;
}

/** Story 34.8 (UX-DR59, UX-DR60): the full-screen result overlay of Check In, one component for every result. It fills the screen below the title row and above
 * the tab bar in the active theme's status `fill`, start-aligned from `hero-top`: a 48-point glyph, the `title`, one `body` line (the time, or the price), and
 * the pinned `OverlayButton` 24 pt above the bottom. The glyph, text, link and button take the role's `on-fill`. It fades in over `duration-base` (a quick
 * fade under Reduce Motion). The body scrolls, so the button stays reachable at 200% font scale. `kind` (from `resolveCheckInOverlay`, never `none`) picks
 * glyph, tone and copy; `checkedInAt` feeds the success line, `price` the session-required body and `canPayInApp` whether Pay now is offered. Props only: the
 * dismiss, pay and close actions come in as callbacks, so the expired overlay can keep not calling `onDismiss`.
 * Story 34.9 (UX-DR158 to UX-DR161): every overlay is a modal alert (`accessibilityViewIsModal` on iOS; on Android a live region, assertive for session required and
 * denied, polite for the rest); `titleRef` is on its first text (the title, or the one line when it has no title), the first focus target the hook moves the screen
 * reader to. With `screenReaderOn` the success overlays are one button-role element that dismisses on a tap (`onDismiss`); with no screen reader they are exactly
 * as before, with no tap target. Every button shows the `FocusRing` in the overlay's `on-fill`. */
export function CheckInOverlay({
  kind,
  checkedInAt,
  price,
  canPayInApp,
  titleRef,
  screenReaderOn,
  onDismiss,
  onPayNow,
  onClose,
}: {
  kind: CheckInOverlayShown;
  checkedInAt: string | null;
  price: string;
  canPayInApp: boolean;
  titleRef: RefObject<HostInstance | null>;
  screenReaderOn: boolean;
  onDismiss: () => void;
  onPayNow: () => void;
  onClose: () => void;
}) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  const look = CHECKIN_OVERLAY_LOOK[kind];
  const colors = checkInOverlayColors(look.tone, theme.colors);

  const [opacity] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const plan = motionPlan({ kind: 'fade', durationMs: motionDurations.base, easing: motionEasings.enter }, reduceMotion);
    const fade = Animated.timing(opacity, {
      toValue: 1,
      duration: plan.durationMs,
      easing: Easing.bezier(...plan.easing),
      useNativeDriver: true,
    });
    fade.start();
    return () => fade.stop();
  }, [opacity, reduceMotion]);

  const time = checkedInAt ? formatCheckInTime(checkedInAt, i18n.language) : null;
  const copy = overlayCopy(kind, {
    t,
    time,
    price: formatSessionPrice(price, i18n.language),
    canPayInApp,
    onDismiss,
    onPayNow,
    onClose,
  });

  const tappable = screenReaderOn && (kind === 'success' || kind === 'success-offline');
  const content = (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      alwaysBounceVertical={false}
      showsVerticalScrollIndicator={false}>
      <View style={styles.text}>
        <Icon name={look.glyph} size="xl" tint={colors.foreground} />
        {copy.title ? (
          <Text ref={titleRef} variant="title" style={{ color: colors.foreground }}>
            {copy.title}
          </Text>
        ) : null}
        {copy.body ? (
          <Text ref={copy.title ? undefined : titleRef} variant="body" style={{ color: colors.foreground }}>
            {copy.body}
          </Text>
        ) : null}
      </View>
      {copy.primary ? (
        <View style={styles.actions}>
          <OverlayButton
            label={copy.primary.label}
            background={colors.buttonBackground}
            labelColor={colors.buttonLabel}
            ringColor={colors.foreground}
            onPress={copy.primary.onPress}
          />
          {copy.secondary ? <OverlayLink label={copy.secondary.label} color={colors.foreground} onPress={copy.secondary.onPress} /> : null}
        </View>
      ) : null}
    </ScrollView>
  );

  return (
    <Animated.View
      accessibilityRole="alert"
      accessibilityViewIsModal
      {...liveRegionProps(overlayPoliteness(kind), Platform.OS)}
      style={[styles.overlay, { backgroundColor: colors.background, bottom: insets.bottom + BottomTabInset, opacity }]}>
      {tappable ? (
        <TapSurface hint={t('checkin.a11y.dismissHint')} ringColor={colors.foreground} onPress={onDismiss}>
          {content}
        </TapSurface>
      ) : (
        content
      )}
    </Animated.View>
  );
}

/** The whole success overlay as one button, only while a screen reader is on: a tap (or a double tap) dismisses it before its 5 s. Inset so its focus ring is on screen. */
function TapSurface({ hint, ringColor, onPress, children }: { hint: string; ringColor: string; onPress: () => void; children: ReactNode }) {
  const focus = useFocusRing();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={hint}
      onPress={onPress}
      onFocus={focus.onFocus}
      onBlur={focus.onBlur}
      style={styles.tap}>
      {children}
      <FocusRing visible={focus.focused} radius={radiusTokens.control} color={ringColor} />
    </Pressable>
  );
}

function OverlayLink({ label, color, onPress }: { label: string; color: string; onPress: () => void }) {
  const focus = useFocusRing();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} onFocus={focus.onFocus} onBlur={focus.onBlur} style={styles.link}>
      <Text variant="button" style={[styles.linkLabel, { color }]}>
        {label}
      </Text>
      <FocusRing visible={focus.focused} radius={radiusTokens.control} color={color} />
    </Pressable>
  );
}

interface OverlayCopy {
  title?: string;
  body?: string;
  primary?: OverlayAction;
  secondary?: OverlayAction;
}

/** The words and buttons of each overlay (the catalogue keys are the ones Check In already had; wrong QR, network error and gym suspended are three overlays). */
function overlayCopy(
  kind: CheckInOverlayShown,
  c: {
    t: (key: string, options?: Record<string, string>) => string;
    time: string | null;
    price: string;
    canPayInApp: boolean;
    onDismiss: () => void;
    onPayNow: () => void;
    onClose: () => void;
  },
): OverlayCopy {
  const { t } = c;
  switch (kind) {
    case 'success':
      return { title: t('checkin.checkedIn'), body: c.time ?? undefined };
    case 'success-offline':
      return { title: t('checkin.checkedIn'), body: c.time ? t('checkin.checkedInSyncing', { time: c.time }) : undefined };
    case 'already-checked-in':
      return {
        title: t('checkin.alreadyCheckedInTitle'),
        body: t('checkin.alreadyCheckedInBody'),
        primary: { label: t('common.ok'), onPress: c.onDismiss },
      };
    case 'wrong-qr':
      return {
        title: t('checkin.wrongQrTitle'),
        body: t('checkin.wrongQrBody'),
        primary: { label: t('common.tryAgain'), onPress: c.onDismiss },
      };
    case 'network-error':
      return { body: t('checkin.errorNetwork'), primary: { label: t('common.tryAgain'), onPress: c.onDismiss } };
    case 'gym-suspended':
      return { body: t('common.gymSuspended'), primary: { label: t('common.tryAgain'), onPress: c.onDismiss } };
    case 'denied-expired':
      return {
        title: t('checkin.deniedExpiredTitle'),
        body: t('checkin.deniedExpiredBody'),
        primary: { label: t('checkin.seeFrontDesk'), onPress: c.onClose },
      };
    case 'session-required': {
      const frontDesk = { label: t('checkin.sessionSeeFrontDesk'), onPress: c.onClose };
      return {
        title: t('checkin.sessionRequiredTitle'),
        body: t('checkin.sessionRequiredBody', { price: c.price }),
        primary: c.canPayInApp ? { label: t('checkin.payNow'), onPress: c.onPayNow } : frontDesk,
        secondary: c.canPayInApp ? frontDesk : undefined,
      };
    }
    case 'offline-verify':
      return {
        title: t('checkin.offlineVerifyTitle'),
        body: t('checkin.offlineVerifyBody'),
        primary: { label: t('common.ok'), onPress: c.onDismiss },
      };
  }
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    start: 0,
    end: 0,
  },
  tap: {
    flex: 1,
    margin: spacingTokens['2'],
  },
  scroll: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingTop: spacingTokens['hero-top'],
    paddingBottom: spacingTokens['6'],
    paddingHorizontal: spacingTokens['screen-margin'],
    gap: spacingTokens['6'],
  },
  text: {
    alignItems: 'flex-start',
    gap: spacingTokens['3'],
  },
  actions: {
    gap: spacingTokens['2'],
  },
  link: {
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: spacingTokens['touch-min-android'],
  },
  linkLabel: {
    textAlign: 'center',
  },
});
