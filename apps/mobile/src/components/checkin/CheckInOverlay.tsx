import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, Easing, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { OverlayButton } from '@/components/checkin/OverlayButton';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { motionDurations, motionEasings } from '@/constants/motion';
import { spacingTokens } from '@/constants/tokens';
import { BottomTabInset } from '@/constants/theme';
import { useReduceMotion } from '@/hooks/use-reduce-motion';
import { useTheme } from '@/hooks/use-theme';
import {
  CHECKIN_OVERLAY_LOOK,
  checkInOverlayColors,
  formatCheckInTime,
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
 * dismiss, pay and close actions come in as callbacks, so the expired overlay can keep not calling `onDismiss`. */
export function CheckInOverlay({
  kind,
  checkedInAt,
  price,
  canPayInApp,
  onDismiss,
  onPayNow,
  onClose,
}: {
  kind: CheckInOverlayShown;
  checkedInAt: string | null;
  price: string;
  canPayInApp: boolean;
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
    price,
    canPayInApp,
    onDismiss,
    onPayNow,
    onClose,
  });

  // The two overlays that already announced themselves keep exactly the roles they had (Story 34.9 owns every other one).
  const alertProps =
    kind === 'session-required'
      ? ({ accessibilityRole: 'alert', accessibilityLiveRegion: 'assertive' } as const)
      : kind === 'offline-verify'
        ? ({ accessibilityRole: 'alert', accessibilityLiveRegion: 'polite' } as const)
        : null;

  return (
    <Animated.View
      {...alertProps}
      style={[styles.overlay, { backgroundColor: colors.background, bottom: insets.bottom + BottomTabInset, opacity }]}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        alwaysBounceVertical={false}
        showsVerticalScrollIndicator={false}>
        <View style={styles.text}>
          <Icon name={look.glyph} size="xl" tint={colors.foreground} />
          {copy.title ? (
            <Text variant="title" style={{ color: colors.foreground }}>
              {copy.title}
            </Text>
          ) : null}
          {copy.body ? (
            <Text variant="body" style={{ color: colors.foreground }}>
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
              onPress={copy.primary.onPress}
            />
            {copy.secondary ? (
              <Pressable accessibilityRole="button" onPress={copy.secondary.onPress} style={styles.link}>
                <Text variant="button" style={[styles.linkLabel, { color: colors.foreground }]}>
                  {copy.secondary.label}
                </Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}
      </ScrollView>
    </Animated.View>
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
    left: 0,
    right: 0,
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
