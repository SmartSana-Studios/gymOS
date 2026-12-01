import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Alert, RefreshControl, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { HomeStreakLine } from '@/components/HomeStreakLine';
import { HomeDenialNotice } from '@/components/home/HomeDenialNotice';
import { HomeHeader } from '@/components/home/HomeHeader';
import { HomeLoadError } from '@/components/home/HomeLoadError';
import { HomeOccupancyPill } from '@/components/home/HomeOccupancyPill';
import { HomeOfflineBanner } from '@/components/home/HomeOfflineBanner';
import { HomeQuickActions } from '@/components/home/HomeQuickActions';
import { HomeRecentActivity } from '@/components/home/HomeRecentActivity';
import { HomeStatusCard } from '@/components/home/HomeStatusCard';
import { HomeToast } from '@/components/home/HomeToast';
import { HomeUpcomingClasses } from '@/components/home/HomeUpcomingClasses';
import { HomeWorkoutSection } from '@/components/home/HomeWorkoutSection';
import { RewardsCard } from '@/components/RewardsCard';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { useFocusToast } from '@/hooks/use-focus-toast';
import { useHomeData } from '@/hooks/use-home-data';
import { useEngagementGate } from '@/lib/engagementGate';
import { buildHomeStreakLine } from '@/lib/homeStreakLine';
import {
  buildActivityRows,
  buildDenialText,
  buildSessionsText,
  buildStatusNote,
  deriveHomeActions,
  firstNameOf,
  formatCheckInTimestamp,
  resolveBadgeStatus,
} from '@/lib/homeView';
import { collapseDenials, isChargedMember, resolveSessionsLine } from '@/lib/sessionState';

/** MA-09. Story 34.3: composition only. `useHomeData` loads (hooks/use-home-data.ts), `lib/homeView.ts` decides and words, and the pieces under
 * components/home/ draw what they are handed. */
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
  const actions = deriveHomeActions({
    badgeStatus,
    chargingCtx: home.chargingCtx,
    taraMoneyConnected: home.taraMoneyConnected,
    sessionsLine,
  });
  const collapsedDenials = collapseDenials(home.sessionDenials);
  const firstName = firstNameOf(home.displayName);

  function handleSeeFrontDesk() {
    Alert.alert(t('home.seeFrontDeskTitle'), t('home.seeFrontDeskBody'), [{ text: t('common.ok') }]);
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <ScrollView
          refreshControl={<RefreshControl refreshing={home.refreshing} onRefresh={() => void home.handleRefresh()} />}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + BottomTabInset + Spacing.three }]}>
          <HomeHeader
            gymLogoUrl={home.gymLogoUrl}
            gymName={home.gymName}
            avatarUrl={home.avatarUrl}
            unreadNotificationCount={home.unreadNotificationCount}
            onBellPress={() => router.push('/notifications')}
            onAvatarPress={() => router.push('/profile')}
          />

          {home.pendingCheckInCount > 0 && (
            <HomeOfflineBanner text={charged ? t('home.offlineSessionPending') : t('home.offlineSyncPending')} />
          )}

          {collapsedDenials && (
            <HomeDenialNotice text={buildDenialText(collapsedDenials, i18n.language, t)} onDismiss={() => void home.dismissSessionDenials()} />
          )}

          {home.loading && !home.hasLoadedOnce && !home.loadError && <ActivityIndicator style={styles.loadingIndicator} />}

          {home.loadError && <HomeLoadError onRetry={() => void home.loadHome()} />}

          {!home.loadError && home.hasLoadedOnce && (
            <>
              <ThemedText type="small" themeColor="textSecondary">
                {firstName ? t('home.welcomeBack', { name: firstName }) : t('home.welcomeBackNoName')}
              </ThemedText>

              <HomeStatusCard
                badgeStatus={badgeStatus}
                planName={home.planName}
                note={buildStatusNote({ badgeStatus, expiryDate: home.expiryDate, locale: i18n.language, t })}
                sessions={buildSessionsText({ badgeStatus, sessionsLine, locale: i18n.language, t })}
                onPress={() => router.push('/plan')}
              />

              {home.occupancyBand && <HomeOccupancyPill band={home.occupancyBand} />}

              <HomeQuickActions
                showSessionPay={actions.showSessionPay}
                showRenew={actions.showRenewCta}
                renewAvailable={home.taraMoneyConnected}
                showCheckIn={actions.showCheckInAction}
                onPaySession={() => router.push('/pay-session')}
                onRenew={() => router.push('/renew')}
                onSeeFrontDesk={handleSeeFrontDesk}
                onCheckIn={() => router.push('/checkin')}
                onViewPlan={() => router.push('/plan')}
              />

              {streakLine && <HomeStreakLine line={streakLine} onPress={() => router.push('/streak')} />}

              <RewardsCard data={home.rewardsData} planType={home.chargingCtx?.planType ?? null} />

              {home.workoutPlanName !== null && (
                <HomeWorkoutSection planName={home.workoutPlanName} onPress={() => router.push('/workout-plan')} />
              )}

              {home.upcomingClasses.length > 0 && (
                <HomeUpcomingClasses
                  rows={home.upcomingClasses.map((booking) => ({
                    id: booking.bookingId,
                    title: booking.className,
                    meta: formatCheckInTimestamp(booking.scheduledAt, i18n.language),
                  }))}
                  onPress={() => router.push({ pathname: '/classes', params: { tab: 'bookings' } })}
                />
              )}

              <HomeRecentActivity
                rows={buildActivityRows(home.recentActivity, i18n.language, t)}
                onCheckInPress={() => router.push('/history')}
                onPaymentPress={(id) => router.push(`/history/payment/${id}`)}
              />
            </>
          )}
        </ScrollView>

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
  scrollContent: {
    paddingHorizontal: Spacing.four,
    gap: Spacing.three,
  },
  loadingIndicator: {
    marginTop: Spacing.four,
  },
});
