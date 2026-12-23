import * as Haptics from 'expo-haptics';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, Animated, BackHandler, ScrollView, StyleSheet, useWindowDimensions, View, type HostInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { celebrationBackdropImage } from '@/components/celebrationBackdropImage';
import { CelebrationBackdrop } from '@/components/CelebrationBackdrop';
import { CelebrationMiniMonth } from '@/components/CelebrationMiniMonth';
import { CountUpNumeral } from '@/components/CountUpNumeral';
import { ShareImageHost } from '@/components/ShareImageHost';
import { PillButton } from '@/components/ladder/PillButton';
import { Button } from '@/components/ui/Button';
import { GymLogo } from '@/components/ui/GymLogo';
import { Text } from '@/components/ui/Text';
import { spacingTokens } from '@/constants/tokens';
import { GymAccentColorProvider, useAccent } from '@/hooks/use-gym-accent-color';
import { useReduceMotion } from '@/hooks/use-at-risk-pulse';
import { useSession } from '@/hooks/use-session';
import { useShareImage } from '@/hooks/use-share-image';
import { useTheme } from '@/hooks/use-theme';
import { focusElement } from '@/lib/a11y';
import {
  buildCelebrationView,
  buildMiniMonth,
  celebrationButtons,
  celebrationMonth,
  celebrationVisible,
  closeDestination,
  closeRecord,
  finishCelebration,
  markShownAcked,
  motionPlan,
  parseMilestoneParam,
  reduceMotionFrom,
  readShown,
  shouldOpenHome,
  writeShown,
  type ShownRead,
} from '@/lib/celebrationView';
import { celebrationContentWidth, celebrationLogoSize, miniMonthWanted } from '@/lib/celebrationLayout';
import { trackShareUsed } from '@/lib/journeyEvents';
import { shareMessageKey, shareRetryKey } from '@/lib/shareFlow';
import type { ShareImageInput } from '@/lib/shareImage';
import { getGymBranding, acknowledgeMilestone, type GymBranding } from '@/services/milestones';
import { getMyVisitDays } from '@/services/visitDays';

/** Story 30.7 (MA-20, FR-229): the milestone celebration, pushed once over Home (hooks/use-home-celebration.ts) with the milestone number as the route
 * parameter `milestoneId` and the gym-local day the server returned as `today`. Layout only: lib/celebrationView.ts decides what is shown, the motion
 * and every word. No tab bar, no back arrow. Story 31.3 adds [Share] (primary), [Keep going] (secondary) and the [See your badges] link. [Keep going] and Android back close it;
 * swipe down does nothing (`gestureEnabled: false` in the root layout). A number the device has already shown, or one that is not a milestone, opens Home.
 * Story 35.10 (UX-DR72, UX-DR136, "Celebration full-bleed"): full-bleed on `background` with no card, centred: the logo (up to 120) and the gym name, the numeral in
 * `celebration-numeral` counting up on one text node (`CountUpNumeral`), the unit, the headline, the sub line, the optional mini month, the share status and three
 * buttons. A backdrop slot sits behind everything (empty until the owner approves a stock image) and a zero-height mascot slot stays in the layout, empty. */
export default function CelebrationScreen() {
  return (
    <GymAccentColorProvider>
      <CelebrationContent />
    </GymAccentColorProvider>
  );
}

const CLOSE_DEPS = { writeShown, markShownAcked, acknowledge: acknowledgeMilestone };

function CelebrationContent() {
  const { t } = useTranslation();
  const router = useRouter();
  const { session, gymId } = useSession();
  const params = useLocalSearchParams<{ milestoneId?: string; today?: string }>();
  const { width, height, fontScale } = useWindowDimensions();
  const { colors } = useTheme();
  const accent = useAccent();
  const hookReduceMotion = useReduceMotion();
  const userId = session?.user.id ?? null;
  const milestone = parseMilestoneParam(params.milestoneId);
  const month = celebrationMonth(params.today);
  const miniWanted = miniMonthWanted(month, height, fontScale);

  const [shown, setShown] = useState<ShownRead | null>(null);
  const [branding, setBranding] = useState<GymBranding | null>(null);
  const [litDays, setLitDays] = useState<string[] | null>(null);
  const [dataReady, setDataReady] = useState(false);
  // The screen's own reduce-motion read (null until it resolves): the first frame waits for it, and its value (or the hook's, which follows the setting
  // live) builds the plan, so the card never starts with the full motion and then drops it.
  const [motionRead, setMotionRead] = useState<boolean | null>(null);
  const motionKnown = motionRead !== null;
  const reduceMotion = reduceMotionFrom(motionRead, hookReduceMotion);

  const closedRef = useRef(false);
  const headlineRef = useRef<HostInstance | null>(null);

  useEffect(() => {
    let cancelled = false;
    void AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((enabled) => {
        if (!cancelled) setMotionRead(enabled);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // The card waits only for the device's shown-store: the gym name and logo and the lit days arrive later into state.
  useEffect(() => {
    if (!userId || !gymId) {
      setShown({ kind: 'unreadable' });
      setDataReady(true);
      return;
    }
    let cancelled = false;
    void readShown(userId, gymId).then((shownRead) => {
      if (cancelled) return;
      setShown(shownRead);
      setDataReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, [userId, gymId]);

  useEffect(() => {
    if (!gymId) return;
    let cancelled = false;
    void getGymBranding(gymId).then((read) => {
      if (!cancelled) setBranding(read);
    });
    return () => {
      cancelled = true;
    };
  }, [gymId]);

  useEffect(() => {
    if (!miniWanted || !month) return;
    let cancelled = false;
    void getMyVisitDays(month).then((days) => {
      if (!cancelled) setLitDays(days.status === 'success' ? days.days.map((d) => d.visitDay) : null);
    });
    return () => {
      cancelled = true;
    };
  }, [miniWanted, month]);

  const goHome = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }, [router]);

  const openHome = dataReady && shown !== null && shouldOpenHome(milestone, shown);
  useEffect(() => {
    if (openHome && !closedRef.current) {
      closedRef.current = true;
      goHome();
    }
  }, [openHome, goHome]);

  const view = useMemo(
    () => (milestone !== null ? buildCelebrationView({ milestone, gymName: branding?.name ?? null, t }) : null),
    [milestone, branding, t],
  );
  const visible = celebrationVisible({ dataReady, motionKnown, openHome, hasView: view !== null });

  // [Keep going] and Android back: the record first, then the server call, in the background; the screen closes at once. Before the card is on screen
  // the member has seen nothing, so back only goes Home: nothing is recorded and nothing is acknowledged.
  // [See your badges] records and acknowledges exactly like [Keep going] (in the background, retried silently when offline) and then REPLACES this
  // route with the shelf, so Back from the shelf returns to Home.
  const close = useCallback(
    (action: 'continue' | 'badges' = 'continue') => {
      if (closedRef.current) return;
      closedRef.current = true;
      const record = closeRecord({ visible, milestone, userId, gymId });
      if (record) void finishCelebration(CLOSE_DEPS, record.userId, record.gymId, record.milestone);
      if (closeDestination(action) === 'badges') router.replace('/badges');
      else goHome();
    },
    [visible, milestone, userId, gymId, goHome, router],
  );

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      close();
      return true;
    });
    return () => subscription.remove();
  }, [close]);

  // The fade and the 0.96 scale come from the frozen plan on the native driver (no JavaScript per frame). The numeral counts up by itself: `CountUpNumeral` runs the
  // 700 ms count-up on one text node, and shows the final value at once under Reduce Motion, as `motionPlan` says.
  const plan = useMemo(() => motionPlan(reduceMotion), [reduceMotion]);
  const [opacity] = useState(() => new Animated.Value(0));
  const [scale] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (!visible) return;
    if (plan.haptic) void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    scale.setValue(plan.scaleFrom);
    opacity.setValue(0);
    const animations = [Animated.timing(opacity, { toValue: 1, duration: plan.fadeMs, useNativeDriver: true })];
    if (plan.scaleFrom !== 1) animations.push(Animated.timing(scale, { toValue: 1, duration: plan.fadeMs, useNativeDriver: true }));
    const run = Animated.parallel(animations);
    run.start();
    return () => run.stop();
  }, [visible, plan, opacity, scale]);

  // Announced once as an alert; focus starts on the headline.
  const announced = useRef(false);
  // The sentence names the gym, so it waits for the gym read (at most a second) rather than announcing an empty name.
  useEffect(() => {
    if (!visible || !view || announced.current) return;
    const announce = () => {
      if (announced.current) return;
      announced.current = true;
      AccessibilityInfo.announceForAccessibility(view.a11y);
      focusElement(headlineRef);
    };
    if (branding !== null) {
      announce();
      return;
    }
    const timer = setTimeout(announce, 1000);
    return () => clearTimeout(timer);
  }, [visible, view, branding]);

  const mini = visible && miniWanted && month && litDays ? buildMiniMonth(month, litDays) : null;

  // Story 31.3 (FR-231): the share image is composed from this card's own data (the gym's name and logo, the milestone, this month's lit days where the
  // card has room) and nothing else: no member name, phone, payment figure or watermark (lib/shareImage.ts).
  const shareInput = useMemo<ShareImageInput | null>(
    () =>
      milestone !== null
        ? {
            subject: { kind: 'milestone', milestone },
            gymName: branding?.name ?? null,
            logoUrl: branding?.logoUrl ?? null,
            calendar: miniWanted && month && litDays ? { month, litDays } : null,
            t,
          }
        : null,
    [milestone, branding, miniWanted, month, litDays, t],
  );
  const { buttonRef: shareButtonRef, captureViewRef: shareCaptureRef, ...share } = useShareImage(shareInput, trackShareUsed);
  const buttons = celebrationButtons(share.canShare);
  const logoSize = celebrationLogoSize(celebrationContentWidth(width));
  const messageKey = shareMessageKey(share.status);
  const retryKey = shareRetryKey(share.status);

  // The first frame is `background` and nothing else: never a spinner.
  if (!visible || !view) return <View style={[styles.container, { backgroundColor: colors.background }]} />;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <CelebrationBackdrop source={celebrationBackdropImage} />
      <SafeAreaView style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <Animated.View style={[styles.column, { opacity, transform: [{ scale }] }]}>
            <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.mascotSlot} />
            <View accessibilityRole="alert" accessibilityLabel={view.a11y} style={styles.block}>
              <GymLogo uri={branding?.logoUrl} size={logoSize} />
              {view.gymName !== '' && (
                <Text variant="subheading" themeColor="textSecondary" style={styles.centered}>
                  {view.gymName}
                </Text>
              )}
              <CountUpNumeral value={view.milestone} label={view.numeral} variant="celebration-numeral" align="center" />
              <Text variant="label" themeColor="textSecondary" style={styles.centered}>
                {view.unit}
              </Text>
              <View ref={headlineRef} accessible accessibilityRole="header" accessibilityLabel={view.headline}>
                <Text variant="title" style={styles.centered}>
                  {view.headline}
                </Text>
              </View>
              <Text variant="body" themeColor="textSecondary" style={styles.centered}>
                {view.sub}
              </Text>
              {mini && <CelebrationMiniMonth rows={mini} colors={{ lit: accent.fill, empty: colors.border }} />}
            </View>
            {messageKey && (
              <View style={styles.buttons}>
                <Text variant="body-small" themeColor="textSecondary" accessibilityRole="alert" style={styles.centered}>
                  {t(messageKey)}
                </Text>
                {retryKey && <Button label={t(retryKey)} variant="tertiary" onPress={() => void share.share()} disabled={share.status === 'sharing'} />}
              </View>
            )}
            <View style={styles.buttons}>
              {buttons.showShare && (
                <View ref={shareButtonRef} collapsable={false}>
                  <PillButton label={view.shareLabel} onPress={() => void share.share()} loading={share.status === 'sharing'} />
                </View>
              )}
              {/* One primary: Continue is the pill when there is no Share, and a plain text action beside the Share pill. */}
              {buttons.continueVariant === 'primary' ? (
                <PillButton label={view.continueLabel} onPress={() => close('continue')} />
              ) : (
                <Button label={view.continueLabel} variant="tertiary" onPress={() => close('continue')} />
              )}
              <Button label={view.badgesLabel} variant="tertiary" accessibilityRole="link" onPress={() => close('badges')} />
            </View>
          </Animated.View>
        </ScrollView>
      </SafeAreaView>
      <ShareImageHost composition={share.composition} captureRef={shareCaptureRef} onLogoSettled={share.onLogoSettled} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    paddingHorizontal: spacingTokens['screen-margin'],
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: spacingTokens['6'],
  },
  column: {
    width: '100%',
    maxWidth: spacingTokens['content-max-width'],
    alignItems: 'center',
    gap: spacingTokens['4'],
  },
  mascotSlot: {
    height: 0,
  },
  block: {
    alignSelf: 'stretch',
    alignItems: 'center',
    gap: spacingTokens['3'],
  },
  centered: {
    textAlign: 'center',
  },
  buttons: {
    alignSelf: 'stretch',
    gap: spacingTokens['2'],
  },
});
