import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, StyleSheet, View, useWindowDimensions, type AccessibilityActionEvent } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { HomeStreakLine } from '@/components/HomeStreakLine';
import { FrontDeskSheet } from '@/components/home/FrontDeskSheet';
import { HomeDenialNotice } from '@/components/home/HomeDenialNotice';
import { HomeHero } from '@/components/home/HomeHero';
import { HomeLoadError } from '@/components/home/HomeLoadError';
import { HomeOccupancy } from '@/components/home/HomeOccupancy';
import { HomeOfflineBanner } from '@/components/home/HomeOfflineBanner';
import { HomeRecentActivity } from '@/components/home/HomeRecentActivity';
import { HomeSessionsRow } from '@/components/home/HomeSessionsRow';
import { HomeSkeleton } from '@/components/home/HomeSkeleton';
import { HomeToast } from '@/components/home/HomeToast';
import { HomeUpcomingClasses } from '@/components/home/HomeUpcomingClasses';
import { HomeWorkoutSection } from '@/components/home/HomeWorkoutSection';
import { HomeBar } from '@/components/ladder/HomeBar';
import { WeekStrip } from '@/components/ladder/WeekStrip';
import { RewardsCard } from '@/components/RewardsCard';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { RefreshRow } from '@/components/ui/RefreshRow';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { spacingTokens } from '@/constants/tokens';
import { useFocusToast } from '@/hooks/use-focus-toast';
import { useHomeData } from '@/hooks/use-home-data';
import { useEngagementGate } from '@/lib/engagementGate';
import { buildHomeHero, type HeroActionId } from '@/lib/homeHero';
import { heroTopSpace } from '@/lib/homeLayout';
import { screenStateOf } from '@/lib/screenState';
import { buildHomeStreakLine, homeStreakNumeral } from '@/lib/homeStreakLine';
import {
  buildActivityRows,
  buildClassRows,
  buildDenialText,
  buildSessionsText,
  daysUntil,
  firstNameOf,
  homeSectionPresence,
  resolveBadgeStatus,
} from '@/lib/homeView';
import { collapseDenials, isChargedMember, resolveSessionsLine } from '@/lib/sessionState';

/** MA-09. Story 34.3: composition only. Story 34.4: the hero (components/home/HomeHero.tsx, built by lib/homeHero.ts) replaces the status card and the quick actions.
 * Story 34.6: everything under the hero is plain rows and whitespace (no card), and the screen's four faces come from `screenStateOf`: the skeleton on a first load, the
 * error face for a failed trust-critical read, the content otherwise. `useHomeData` loads (hooks/use-home-data.ts), `lib/homeView.ts` decides and words, and the pieces
 * under components/home/ draw what they are handed. */
export default function HomeScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const home = useHomeData();
  const { engagementView, engagementRow } = home;
  const engagementGate = useEngagementGate();
  const streakLine = engagementGate === 'on' ? buildHomeStreakLine(engagementView, engagementRow, t) : null;
  const toast = useFocusToast();

  const badgeStatus = resolveBadgeStatus({ noActivePlan: home.noActivePlan, subscriptionStatus: home.subscriptionStatus });
  const charged = isChargedMember(home.chargingCtx);
  const sessionsLine = charged ? resolveSessionsLine(home.guestSessionRows, home.chargingCtx?.timezone ?? null) : null;
  const hero = buildHomeHero({
    badgeStatus,
    planName: home.planName,
    expiryDate: home.expiryDate,
    dayCount: home.expiryDate ? daysUntil(home.expiryDate) : null,
    taraMoneyConnected: home.taraMoneyConnected,
    chargingCtx: home.chargingCtx,
    sessionsLine,
    engagementGate,
    streakWeeks: homeStreakNumeral(engagementView, engagementRow),
    locale: i18n.language,
    t,
  });
  // The hero draws the streak weeks itself; otherwise (including an active streak the hero's state does not show) the plain streak row stays under it.
  const heroShowsStreak = hero.largest.kind === 'numeral' && hero.largest.unit === 'weeks';
  const sessionsText = buildSessionsText({ badgeStatus, sessionsLine, locale: i18n.language, t });
  const { height: windowHeight } = useWindowDimensions();
  const collapsedDenials = collapseDenials(home.sessionDenials);
  const firstName = firstNameOf(home.displayName);

  // Story 34.6: the four faces. Every failure Home can show after a first load is trust-critical (the subscription read; the best-effort reads never set `loadError`), so
  // the error keeps showing, as it always did. Home has data once it has loaded once. A retry from the error face keeps the face up so its spinner is seen.
  const [retrying, setRetrying] = useState(false);
  const { state, banner: offline } = screenStateOf({
    loading: home.loading,
    hasLoadedOnce: home.hasLoadedOnce,
    hasData: home.hasLoadedOnce,
    error: home.loadError,
    trustCritical: true,
    offline: !home.isConnected,
    retrying,
  });
  async function handleRetry() {
    setRetrying(true);
    try {
      await home.loadHome();
    } finally {
      setRetrying(false);
    }
  }
  const sections = homeSectionPresence({
    workoutPlanName: home.workoutPlanName,
    upcomingCount: home.upcomingClasses.length,
    activityCount: home.recentActivity.length,
  });
  const refreshActions = [{ name: 'refresh', label: t('common.refresh') }];
  function handleScrollAction(event: AccessibilityActionEvent) {
    if (event.nativeEvent.actionName === 'refresh') void home.handleRefresh();
  }

  // Story 34.5: the See front desk action opens a sheet (no request, no network), not an OS alert.
  const [frontDeskOpen, setFrontDeskOpen] = useState(false);
  function handleSeeFrontDesk() {
    setFrontDeskOpen(true);
  }

  function handleHeroAction(id: HeroActionId) {
    switch (id) {
      case 'renew': router.push('/renew'); return;
      case 'seeFrontDesk': handleSeeFrontDesk(); return;
      case 'checkIn': router.push('/checkin'); return;
      case 'viewPlan': router.push('/plan'); return;
      case 'paySession': router.push('/pay-session'); return;
      default: return id satisfies never;
    }
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <HomeBar
          gymName={home.gymName}
          gymLogoUrl={home.gymLogoUrl}
          displayName={home.displayName}
          avatarUrl={home.avatarUrl}
          unreadNotificationCount={home.unreadNotificationCount}
          onBellPress={() => router.push('/notifications')}
          onAvatarPress={() => router.push('/profile')}
        />
        <ScrollView
          refreshControl={<RefreshControl refreshing={home.refreshing} onRefresh={() => void home.handleRefresh()} />}
          accessibilityActions={refreshActions}
          onAccessibilityAction={handleScrollAction}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + BottomTabInset + Spacing.three }]}>
          <View style={styles.padded}>
            {state === 'content' && <WeekStrip />}

            {home.pendingCheckInCount > 0 && (
              <HomeOfflineBanner text={charged ? t('home.offlineSessionPending') : t('home.offlineSyncPending')} />
            )}

            {collapsedDenials && (
              <HomeDenialNotice text={buildDenialText(collapsedDenials, i18n.language, t)} onDismiss={() => void home.dismissSessionDenials()} />
            )}

            {state === 'error' && <HomeLoadError offline={offline && !home.hasLoadedOnce} retrying={retrying} onRetry={() => void handleRetry()} />}
          </View>

          {(state === 'skeleton' || state === 'empty') && <HomeSkeleton topSpace={heroTopSpace(windowHeight)} />}

          {state === 'content' && (
            <>
              <View style={[styles.padded, styles.heroBlock]}>
                <HomeHero hero={hero} topSpace={heroTopSpace(windowHeight)} onAction={handleHeroAction} />

                <ThemedText type="small" themeColor="textSecondary">
                  {firstName ? t('home.welcomeBack', { name: firstName }) : t('home.welcomeBackNoName')}
                </ThemedText>
              </View>

              {home.occupancyBand && (
                <View style={styles.block}>
                  <HomeOccupancy band={home.occupancyBand} />
                </View>
              )}

              {streakLine && !heroShowsStreak && <HomeStreakLine line={streakLine} onPress={() => router.push('/streak')} />}

              {sessionsText && (
                <View style={styles.block}>
                  <HomeSessionsRow sessions={sessionsText} />
                </View>
              )}

              <RewardsCard data={home.rewardsData} planType={home.chargingCtx?.planType ?? null} />

              {sections.workoutRow && home.workoutPlanName !== null && (
                <HomeWorkoutSection planName={home.workoutPlanName} onPress={() => router.push('/workout-plan')} />
              )}

              {sections.upcomingClasses && (
                <HomeUpcomingClasses
                  rows={buildClassRows(home.upcomingClasses, i18n.language, t)}
                  onPress={() => router.push({ pathname: '/classes', params: { tab: 'bookings' } })}
                />
              )}

              <HomeRecentActivity
                rows={buildActivityRows(home.recentActivity, i18n.language, t)}
                onCheckInPress={() => router.push('/history')}
                onPaymentPress={(id) => router.push(`/history/payment/${id}`)}
              />

              <View style={styles.refresh}>
                <RefreshRow updatedAt={home.lastUpdatedAt} onRefresh={() => void home.handleRefresh()} refreshing={home.refreshing} />
              </View>
            </>
          )}
        </ScrollView>

        <FrontDeskSheet
          visible={frontDeskOpen}
          onClose={() => setFrontDeskOpen(false)}
          gymName={home.gymName}
          gymLogoUrl={home.gymLogoUrl}
          memberName={home.displayName}
        />

        {toast && <HomeToast text={toast} bottom={insets.bottom + BottomTabInset + Spacing.three} />}
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  scrollContent: { paddingTop: spacingTokens['2'] },
  // The header, the hero and the notices keep their side margin and their 12 gap; the lists below run edge to edge because `ListRow` and `SectionHeader` inset themselves.
  padded: { paddingHorizontal: spacingTokens['screen-margin'], gap: spacingTokens['3'] },
  heroBlock: {
    marginTop: spacingTokens['4'],
  },
  // A block with no section header of its own (occupancy, the sessions; the streak line carries the same two values itself) sits a section gap under what is above it.
  block: {
    paddingHorizontal: spacingTokens['screen-margin'],
    marginTop: spacingTokens['section-gap'],
  },
  refresh: {
    paddingHorizontal: spacingTokens['screen-margin'],
    marginTop: spacingTokens['section-gap'],
  },
});
