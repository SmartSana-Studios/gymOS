import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, useWindowDimensions, View, type HostInstance } from 'react-native';

import { GoalOption } from '@/components/GoalOption';
import { Button } from '@/components/ui/Button';
import { ErrorFace } from '@/components/ui/ErrorFace';
import { SheetHeader } from '@/components/ui/SheetHeader';
import { Skeleton, SkeletonGroup } from '@/components/ui/Skeleton';
import { Text } from '@/components/ui/Text';
import { spacingTokens } from '@/constants/tokens';
import { GymAccentColorProvider } from '@/hooks/use-gym-accent-color';
import { useTheme } from '@/hooks/use-theme';
import { focusElement } from '@/lib/a11y';
import { goalPillRows } from '@/lib/goalSheetLayout';
import { useOfflineSync } from '@/lib/offline-sync-context';
import { setPendingToast } from '@/lib/pendingToast';
import { supabase } from '@/lib/supabase';
import { buildSheetViewModel, initialChoice, PILL_GAP, PILL_MIN_TARGET, savedToastMessage, SHEET_HORIZONTAL_PADDING } from '@/lib/weeklyGoalSheet';
import { getMyWeeklyGoal, markGoalHintSeen, setWeeklyGoal, type WeeklyGoal } from '@/services/weeklyGoal';

/** MA-23, the Weekly Goal sheet at `/goal` (Story 30.1, FR-219), redrawn in Story 35.8 (UX-DR131, UX-DR157). Presented as an expo-router form sheet (see _layout.tsx, native
 * grabber off): the shared `SheetHeader` draws the labelled grabber, the title and Close, and swipe down, the scrim and Android back dismiss without saving. Every string
 * and every decision (option state, effect line, whether Save is on) comes from `lib/weeklyGoalSheet.ts`, so this file holds layout only. A goal change is never queued
 * offline: the effective Monday is the server's gym-local next Monday. */
export default function GoalSheet() {
  return (
    <GymAccentColorProvider>
      <GoalSheetContent />
    </GymAccentColorProvider>
  );
}

type LoadState = { status: 'loading' } | { status: 'error' } | { status: 'ready'; goal: WeeklyGoal };

const FOCUS_DELAY_MS = 120;
const SKELETON_PILLS = [0, 1, 2, 3, 4, 5, 6];

/** The loading face: the prompt line, a row of seven pills, the effect line and the Save block, as one group with one shared pulse. */
function GoalSkeleton() {
  return (
    <SkeletonGroup style={styles.skeleton}>
      <Skeleton shape="line" width="70%" />
      <View style={styles.skeletonPills}>
        {SKELETON_PILLS.map((index) => (
          <View key={index} style={styles.skeletonPill}>
            <Skeleton shape="block" height={PILL_MIN_TARGET} />
          </View>
        ))}
      </View>
      <Skeleton shape="line" width="55%" />
      <Skeleton shape="block" height={spacingTokens['9']} />
    </SkeletonGroup>
  );
}

function GoalSheetContent() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const theme = useTheme();
  const { width, fontScale } = useWindowDimensions();
  const { isConnected } = useOfflineSync();

  const [load, setLoad] = useState<LoadState>({ status: 'loading' });
  const [choice, setChoice] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const mountedRef = useRef(true);
  const titleRef = useRef<HostInstance>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Focus moves to the title when the sheet opens (UX-DR158); the platform returns it to the presenting screen on close.
  useEffect(() => {
    const timer = setTimeout(() => focusElement(titleRef), FOCUS_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);

  const loadGoal = useCallback(async () => {
    setLoad({ status: 'loading' });
    const result = await getMyWeeklyGoal();
    if (!mountedRef.current) return;
    if (result.status === 'success') {
      setLoad({ status: 'ready', goal: result.goal });
      setChoice((previous) => previous ?? initialChoice(result.goal));
    } else {
      setLoad({ status: 'error' });
    }
  }, []);

  useEffect(() => {
    void loadGoal();
    // Opening the sheet dismisses the one-time default-goal hint on Home (Story 30.4 reads this flag).
    void supabase.auth.getSession().then(({ data }) => {
      const userId = data.session?.user.id;
      if (userId) void markGoalHintSeen(userId);
    });
  }, [loadGoal]);

  const goal = load.status === 'ready' ? load.goal : null;
  const language = i18n.language === 'fr' ? 'fr' : 'en';
  const vm =
    goal && choice !== null
      ? buildSheetViewModel({ goal, choice, isConnected, saving, saveFailed, screenWidth: width, t, language })
      : null;

  async function handleSave() {
    if (!goal || choice === null || !vm?.saveEnabled) return;
    setSaving(true);
    setSaveFailed(false);
    const result = await setWeeklyGoal(choice);
    if (!mountedRef.current) return;
    if (result.status === 'success') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      setPendingToast(savedToastMessage(result.outcome, t, language));
      router.back();
      return;
    }
    setSaving(false);
    setSaveFailed(true);
  }

  const select = useCallback((value: number) => {
    setChoice(value);
    setSaveFailed(false);
  }, []);

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.surfaceRaised }]}>
      <View style={styles.header}>
        <SheetHeader
          title={vm?.title ?? t('engage.goal.title')}
          onClose={router.back}
          titleRef={titleRef}
          closeDisabled={saving}
          grabberLabel={t('engage.goal.grabber')}
        />
      </View>
      {/* Scrollable: at the 0.6 detent French copy, two pill rows or large text can push Save below the sheet. */}
      <ScrollView contentContainerStyle={styles.content}>
        {load.status === 'loading' && <GoalSkeleton />}

        {load.status === 'error' && (
          <View accessibilityRole="alert">
            <ErrorFace title={t('engage.goal.loadError.title')} body={t('profile.errorLoadFailed')} onRetry={() => void loadGoal()} />
          </View>
        )}

        {vm && (
          <>
            <Text variant="body">{vm.prompt}</Text>

            {vm.hint && (
              <Text variant="body-small" themeColor="textSecondary">
                {vm.hint}
              </Text>
            )}

            <View accessibilityRole="radiogroup" accessibilityLabel={vm.prompt} style={styles.pillRows}>
              {goalPillRows(vm, fontScale).map((row, rowIndex) => (
                <View key={rowIndex} style={styles.pillRow}>
                  {row.map((pill) => (
                    <GoalOption key={pill.value} pill={pill} onSelect={select} />
                  ))}
                </View>
              ))}
            </View>

            <Text variant="body" accessibilityLiveRegion="polite">
              {vm.effectLine}
            </Text>
            <Text variant="body-small" themeColor="textSecondary">
              {vm.why}
            </Text>

            {vm.errorLine && (
              <Text variant="body-small" accessibilityRole="alert" style={{ color: theme.colors.status.warning.text }}>
                {vm.errorLine}
              </Text>
            )}
            {vm.offlineLine && (
              <Text variant="body-small" themeColor="textSecondary">
                {vm.offlineLine}
              </Text>
            )}

            <Button label={vm.saveLabel} disabled={!vm.saveEnabled} loading={saving} onPress={() => void handleSave()} />
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: SHEET_HORIZONTAL_PADDING,
  },
  content: {
    gap: spacingTokens['4'],
    paddingHorizontal: SHEET_HORIZONTAL_PADDING,
    paddingTop: spacingTokens['2'],
    paddingBottom: spacingTokens['6'],
  },
  pillRows: {
    gap: spacingTokens['2'],
  },
  pillRow: {
    flexDirection: 'row',
    gap: PILL_GAP,
  },
  skeleton: {
    gap: spacingTokens['4'],
  },
  skeletonPills: {
    flexDirection: 'row',
    gap: PILL_GAP,
  },
  skeletonPill: {
    flex: 1,
  },
});
