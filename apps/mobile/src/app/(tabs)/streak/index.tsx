import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader } from '@/components/ladder/AppHeader';
import { CalendarPanel } from '@/components/CalendarPanel';
import { BadgeStrip } from '@/components/BadgeStrip';
import { LeaderboardHomeCard } from '@/components/LeaderboardHomeCard';
import { StreakToast } from '@/components/StreakToast';
import { ThemedView } from '@/components/themed-view';
import { RefreshRow } from '@/components/ui/RefreshRow';
import { Text } from '@/components/ui/Text';
import { WeeklyRingSection } from '@/components/WeeklyRingCard';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { spacingTokens } from '@/constants/tokens';
import { useBadgeRows } from '@/hooks/use-badges';
import { useCalendar } from '@/hooks/use-calendar';
import { useFocusToast } from '@/hooks/use-focus-toast';
import { useHomeEngagement } from '@/hooks/use-home-engagement';
import { useHomeLeaderboard } from '@/hooks/use-home-leaderboard';
import { useSession } from '@/hooks/use-session';
import { badgesRowTitle, badgeStripGlyphs, profileBadgesValue } from '@/lib/badgesView';
import { useEngagementGate } from '@/lib/engagementGate';
import { useOfflineSync } from '@/lib/offline-sync-context';
import { buildStreakHero } from '@/lib/streakHero';

/** Story 31.4 (FR-219 to FR-224, FR-226, FR-230), redrawn in Stories 35.4 to 35.6 (MA-24): the Streak tab, the hub of the engagement area. Top to bottom: the title, the
 * hero block (`WeeklyRingSection`: goal row, weeks numeral and ring, Shield row, notice banner, comeback card), then, each `section-gap` below the last and only when its
 * data exists, the leaderboard standing row (opens /leaderboard), the calendar block (the shared panel without its hero) and the Badges row (opens /badges), and the Refresh
 * row. Plain divided rows and whitespace: the comeback card is the only card, and no section header is drawn (the rows say what they are, the calendar has its month heading).
 * Layout only: every number is the server's and every word the locale's (the hooks and view models are the ones Home used before Story 31.4, unchanged). One pull to refresh,
 * the Refresh row and its accessibility action reload all four. The tab is in the bar for every member in every state ("it is for member engagement, not for gyms"); while the
 * engagement gate (lib/engagementGate.ts) is off or unknown the screen draws the heading and one calm line (`engage.streak.off`) and none of the sections, but its loaders
 * still run so the first read can turn the gate on. */
export default function StreakScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { session, gymId } = useSession();
  const userId = session?.user.id ?? null;
  const { isConnected, pendingCheckInCount } = useOfflineSync();
  const gate = useEngagementGate();
  const toast = useFocusToast();

  const { view: engagementView, engagement, loadForHome: loadEngagement, dismissGoalHint, dismissShieldNotice } = useHomeEngagement(isConnected, pendingCheckInCount, { recordRestoredCard: gate === 'on' });
  const { view: leaderboardView, loadForHome: loadLeaderboard, retry: retryLeaderboard } = useHomeLeaderboard();
  const calendar = useCalendar(isConnected, pendingCheckInCount, userId, gymId);
  // The badge count reloads on focus; a pull to refresh bumps the token to read it again.
  const [badgesReload, setBadgesReload] = useState(0);
  const badgeRows = useBadgeRows(gate === 'on', isConnected, userId, gymId, badgesReload);
  const badgesValue = profileBadgesValue(badgeRows, t);
  const badgesLabel = badgesValue ? `${t('engage.profile.badges.row')}, ${badgesValue}` : t('engage.profile.badges.row');

  // The panel leaves out its own at-risk hint only while the ring card above is showing the same one; in the ring's error, offline or skeleton face the
  // panel keeps it, so the hint never vanishes from the whole screen.
  const ringShowsHint = engagementView.kind === 'card' && engagementView.hint !== null;

  const [refreshing, setRefreshing] = useState(false);
  // Each load takes a number; only the latest may commit (a pull to refresh during a focus load supersedes it).
  const loadSeq = useRef(0);
  const loadRing = useCallback(async () => {
    if (!userId || !gymId) return;
    const seq = ++loadSeq.current;
    const isCurrent = () => seq === loadSeq.current;
    const read = loadEngagement(userId, gymId, isCurrent);
    // The Leaderboard card reuses that one read (it never reads the engagement row a second time).
    await Promise.all([read, loadLeaderboard(userId, gymId, isCurrent, read)]);
  }, [userId, gymId, loadEngagement, loadLeaderboard]);

  useFocusEffect(
    useCallback(() => {
      void loadRing();
    }, [loadRing]),
  );

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    setBadgesReload((n) => n + 1);
    try {
      await Promise.all([loadRing(), calendar.refresh()]);
    } finally {
      setRefreshing(false);
    }
  }, [loadRing, calendar]);

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <AppHeader title={t('engage.streak.title')} />
        <ScrollView
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void handleRefresh()} />}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + BottomTabInset + Spacing.three }]}>
          <View style={styles.top}>
            {/* The off face (the gate is off or still unknown): one calm line, and none of the sections below, so nothing says it twice. */}
            {gate !== 'on' && (
              <Text variant="body-small" themeColor="textSecondary">
                {t('engage.streak.off')}
              </Text>
            )}

            {gate === 'on' && (
              <WeeklyRingSection
                view={engagementView}
                hero={buildStreakHero(engagementView, engagement, t)}
                onRetry={loadRing}
                onGoalPress={() => router.push('/goal')}
                onGoalHintPress={dismissGoalHint}
                onDismissNotice={dismissShieldNotice}
                onPressCard={() => router.push('/calendar')}
              />
            )}
          </View>

          {gate === 'on' && (
            <BadgeStrip title={badgesRowTitle(badgeRows, t)} glyphs={badgeStripGlyphs(badgeRows)} accessibilityLabel={badgesLabel} onPress={() => router.push('/badges')} />
          )}

          {gate === 'on' && <CalendarPanel view={calendar.view} refresh={calendar.refresh} shift={calendar.shift} selectDay={calendar.selectDay} hideAtRiskHint={ringShowsHint} inset={spacingTokens['screen-margin']} />}

          {gate === 'on' && <LeaderboardHomeCard view={leaderboardView} onPress={() => router.push('/leaderboard')} onRetry={retryLeaderboard} />}

          {gate === 'on' && (
            <View style={styles.margin}>
              <RefreshRow onRefresh={() => void handleRefresh()} refreshing={refreshing} />
            </View>
          )}
        </ScrollView>

        {toast && <StreakToast text={toast} bottom={insets.bottom + BottomTabInset + Spacing.three} />}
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
  // No side padding on the scroll content: the two rows are full width and bring their own `screen-margin`; the wrapper below gives the rest the same 20.
  // A section that is absent (a dark standing row) renders no view, so the `section-gap` never doubles.
  scrollContent: {
    gap: spacingTokens['section-gap'],
  },
  margin: {
    paddingHorizontal: spacingTokens['screen-margin'],
  },
  top: {
    paddingHorizontal: spacingTokens['screen-margin'],
    gap: Spacing.three,
  },
});
