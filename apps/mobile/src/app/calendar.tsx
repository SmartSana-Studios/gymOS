import { useRouter } from 'expo-router';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CalendarPanel } from '@/components/CalendarPanel';
import { ThemedView } from '@/components/themed-view';
import { BackControl } from '@/components/ui/BackControl';
import { RefreshRow } from '@/components/ui/RefreshRow';
import { Text } from '@/components/ui/Text';
import { spacingTokens } from '@/constants/tokens';
import { useCalendar } from '@/hooks/use-calendar';
import { GymAccentColorProvider } from '@/hooks/use-gym-accent-color';
import { useSession } from '@/hooks/use-session';
import { useOfflineSync } from '@/lib/offline-sync-context';

/** Story 30.5 (MA-18, FR-224): the attendance calendar, pushed from the Streak tab's "This week" card and the Profile Training card. Layout only: the hook
 * (hooks/use-calendar.ts) loads and sequences, the view model (lib/calendarView.ts) decides every state and every word. It always opens on the gym's
 * current month and never remembers the month left. No tab bar, no tab badge. Story 31.4: the body is components/CalendarPanel.tsx (shared with the Streak
 * tab); this screen keeps the header, the back control and the pull to refresh.
 *
 * Story 35.3: top to bottom, the title row (the shared back control, then the title), the panel with its hero (the month's visit-day count as the numeral), month
 * bar, banner, grid, hint, legend and day row, then the shared "Refresh" row (no "Updated" time: the hook holds no load time and is not changed here). */
export default function CalendarScreen() {
  return (
    <GymAccentColorProvider>
      <CalendarScreenContent />
    </GymAccentColorProvider>
  );
}

function CalendarScreenContent() {
  const router = useRouter();
  const { session, gymId } = useSession();
  const { isConnected, pendingCheckInCount } = useOfflineSync();
  const { view, refreshing, refresh, shift, selectDay } = useCalendar(isConnected, pendingCheckInCount, session?.user.id ?? null, gymId);

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <BackControl kind="back" onPress={() => router.back()} />
          <Text variant="title" accessibilityRole="header" style={styles.headerTitle}>
            {view.title}
          </Text>
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} />}
          showsVerticalScrollIndicator={false}>
          <CalendarPanel view={view} refresh={refresh} shift={shift} selectDay={selectDay} showHero />
          <View style={styles.refresh}>
            <RefreshRow onRefresh={() => void refresh()} refreshing={refreshing} />
          </View>
        </ScrollView>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacingTokens['1'],
    paddingHorizontal: spacingTokens['1'],
    minHeight: spacingTokens['touch-min'],
  },
  headerTitle: {
    flex: 1,
  },
  content: {
    gap: spacingTokens['4'],
    paddingBottom: spacingTokens['7'],
  },
  refresh: {
    paddingHorizontal: spacingTokens['calendar-grid-inset'],
    marginTop: spacingTokens['4'],
  },
});
