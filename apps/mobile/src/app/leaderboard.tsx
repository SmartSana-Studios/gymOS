import { ANALYTICS_EVENT } from '@gymos/types';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppHeader } from '@/components/ladder/AppHeader';
import { LeaderboardGap, LeaderboardRow } from '@/components/LeaderboardRow';
import { LeaderboardNotice } from '@/components/LeaderboardNotice';
import { OwnRankBlock } from '@/components/OwnRankBlock';
import { Banner } from '@/components/ui/Banner';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorFace } from '@/components/ui/ErrorFace';
import { GroupCard } from '@/components/ui/GroupCard';
import { RefreshRow } from '@/components/ui/RefreshRow';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Skeleton, SkeletonGroup } from '@/components/ui/Skeleton';
import { SwitchRow } from '@/components/ui/SwitchRow';
import { Text } from '@/components/ui/Text';
import { spacingTokens } from '@/constants/tokens';
import { GymAccentColorProvider } from '@/hooks/use-gym-accent-color';
import { useLeaderboard } from '@/hooks/use-leaderboard';
import { useSession } from '@/hooks/use-session';
import { trackJourney } from '@/lib/journeyEvents';
import { useTheme } from '@/hooks/use-theme';
import { ownRankOf } from '@/lib/leaderboardOwnRank';
import { useOfflineSync } from '@/lib/offline-sync-context';

/** Story 30.6 (MA-19, FR-226, FR-227), redrawn in Story 35.7 (UX-DR134, UX-DR88): the gym leaderboard, pushed from the Streak tab's standing row and the Profile link.
 * Layout only: the hook (hooks/use-leaderboard.ts) loads and sequences, the view model (lib/leaderboardView.ts) decides every state and every word, and every label,
 * rank, tie and total on screen is the server's. While the first-open notice is unseen the list is NOT rendered and `gym_leaderboard` is not called: the screen draws
 * exactly two bodies from `view.face`. The notice (`view.face === 'notice'`) fills the screen under the title row in a plain container with no scroll and no pull to
 * refresh (choosing, the back control and Android back are its only ways on); every other face is one scrolling board: the own-rank card, the tabs, the offline or
 * stale banner, the face body (the board is one `GroupCard`), the footnote, the visibility row (in its own card) and the Refresh row. Rows are not tappable. No tab bar, no tab badge. */
export default function LeaderboardScreen() {
  return (
    <GymAccentColorProvider>
      <LeaderboardScreenContent />
    </GymAccentColorProvider>
  );
}

const SKELETON_ROWS = [0, 1, 2, 3, 4, 5];
const RANK_SKELETON_HEIGHT = 112;

/** The loading face, in two parts around the real tabs so the control the member just tapped stays mounted (Epic 35 review fix): the own-rank card (a numeral and one
 * line) above them, and six rows below them. The first is the one labelled "Loading" group, the second a hidden group, each with its own pulse. */
function RankSkeleton() {
  return (
    <SkeletonGroup>
      <View style={styles.padded}>
        <Skeleton shape="block" height={RANK_SKELETON_HEIGHT} />
      </View>
    </SkeletonGroup>
  );
}

function RowsSkeleton() {
  return (
    <SkeletonGroup label="">
      <View style={styles.padded}>
        {SKELETON_ROWS.map((index) => (
          <View key={index} style={styles.skeletonRow}>
            <Skeleton shape="block" height={56} />
          </View>
        ))}
      </View>
    </SkeletonGroup>
  );
}

function LeaderboardScreenContent() {
  const { t } = useTranslation();
  const router = useRouter();
  // Story 41.2: once per opening. The screen stays mounted while another covers it, so coming back to it is not a new opening.
  useEffect(() => {
    void trackJourney(ANALYTICS_EVENT.LEADERBOARD_OPENED);
  }, []);
  const theme = useTheme();
  const { session, gymId } = useSession();
  const { isConnected } = useOfflineSync();
  const { view, tab, refreshing, refresh, selectTab, toggleVisibility, chooseNotice } = useLeaderboard(isConnected, session?.user.id ?? null, gymId);
  const ownRank = ownRankOf(view);
  const canRefresh = view.face === 'list' || view.face === 'notEnough';

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <SafeAreaView style={styles.safeArea}>
        <AppHeader title={view.title} subtitle={view.subtitle} onBack={() => router.back()} />

        {view.face === 'notice' && view.notice ? (
          <View style={styles.noticeBody}>
            <LeaderboardNotice view={view.notice} onChoose={(choice) => void chooseNotice(choice)} />
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={styles.content}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} />}
            showsVerticalScrollIndicator={false}>
            {ownRank ? <OwnRankBlock view={ownRank} /> : view.face === 'loading' ? <RankSkeleton /> : null}

            {/* Always mounted on the board faces: a tab that is not loaded yet only swaps the rows below for their skeleton, so the tab just tapped keeps focus. */}
            <View style={styles.padded}>
              <SegmentedControl options={view.tabs} value={tab} onChange={selectTab} />
            </View>

            {view.face === 'loading' ? <RowsSkeleton /> : null}

            {view.banner ? (
              <View style={[styles.banner, styles.padded]}>
                <Banner tone="warning" message={view.banner.text} />
                {view.banner.updated ? (
                  <Text variant="body-small" themeColor="textSecondary">
                    {view.banner.updated}
                  </Text>
                ) : null}
                <Text variant="body-small" themeColor="textSecondary">
                  {view.banner.applies}
                </Text>
              </View>
            ) : null}

            {view.face === 'list' && (
              <GroupCard>
                {view.items.map((item, index) => {
                  const divider = index < view.items.length - 1;
                  return item.kind === 'gap' ? <LeaderboardGap key={item.key} gap={item} divider={divider} /> : <LeaderboardRow key={item.key} row={item} divider={divider} />;
                })}
              </GroupCard>
            )}
            {view.face === 'notEnough' && view.notEnough && (
              <View style={[styles.message, styles.padded]}>
                <EmptyState icon="users-three" title={view.notEnough.title} body={view.notEnough.body} />
                {view.notEnough.support ? <Text variant="body">{view.notEnough.support}</Text> : null}
              </View>
            )}
            {view.face === 'error' && view.errorText && (
              <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.padded}>
                <ErrorFace title={t('engage.leaderboard.error.title')} body={view.errorText} onRetry={() => void refresh()} retrying={refreshing} />
              </View>
            )}

            {view.footnote ? (
              <Text variant="body-small" themeColor="textSecondary" style={styles.padded}>
                {view.footnote}
              </Text>
            ) : null}

            {view.visibility ? (
              <GroupCard>
                <View style={styles.switchSlot}>
                  <SwitchRow
                    label={t('engage.leaderboard.toggle.name')}
                    helper={view.visibility.helper}
                    value={view.visibility.checked}
                    onValueChange={toggleVisibility}
                    disabled={view.visibility.disabled}
                    disabledReason={isConnected ? undefined : t('engage.leaderboard.offline.notice')}
                  />
                </View>
              </GroupCard>
            ) : null}

            {canRefresh ? (
              <View style={styles.padded}>
                <RefreshRow onRefresh={() => void refresh()} refreshing={refreshing} />
              </View>
            ) : null}
          </ScrollView>
        )}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacingTokens['2'],
    paddingHorizontal: spacingTokens['screen-margin'],
    minHeight: spacingTokens['touch-min'],
  },
  headerText: {
    flex: 1,
  },
  noticeBody: {
    flex: 1,
  },
  // Ladder look (2026-12-06): the own-rank card and the cards of rows take the screen margin themselves (`Card` and `GroupCard`), so the content has none; every other block
  // pads itself with `padded`, and no inset is added twice.
  content: {
    gap: spacingTokens['5'],
    paddingTop: spacingTokens['2'],
    paddingBottom: spacingTokens['section-gap'],
  },
  padded: {
    paddingHorizontal: spacingTokens['screen-margin'],
  },
  switchSlot: {
    paddingHorizontal: spacingTokens['4'],
  },
  banner: {
    gap: spacingTokens['1'],
  },
  message: {
    gap: spacingTokens['4'],
  },
  skeletonRow: {
    marginBottom: spacingTokens['1'],
  },
});
