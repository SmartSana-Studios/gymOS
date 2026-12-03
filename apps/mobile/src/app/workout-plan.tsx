import * as Crypto from 'expo-crypto';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, useWindowDimensions, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { WorkoutExerciseRow } from '@/components/workout/WorkoutExerciseRow';
import { WorkoutPlanHeader } from '@/components/workout/WorkoutPlanHeader';
import { WorkoutPlanSkeleton } from '@/components/workout/WorkoutPlanSkeleton';
import { workoutStyles as styles } from '@/components/workout/workoutStyles';
import { BackControl } from '@/components/ui/BackControl';
import { Banner } from '@/components/ui/Banner';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorFace } from '@/components/ui/ErrorFace';
import { LiveAlert } from '@/components/ui/LiveAlert';
import { RefreshRow } from '@/components/ui/RefreshRow';
import { Text } from '@/components/ui/Text';
import { spacingTokens } from '@/constants/tokens';
import { GymAccentColorProvider } from '@/hooks/use-gym-accent-color';
import { useTheme } from '@/hooks/use-theme';
import { workoutRowStacks } from '@/lib/largeFontLayout';
import { useOfflineSync } from '@/lib/offline-sync-context';
import { screenStateOf } from '@/lib/screenState';
import { supabase } from '@/lib/supabase';
import { completedLine, exerciseSpokenLabel, formatOrdinal, markButtonState, planSummary } from '@/lib/workoutPlanView';
import { getCurrentMember } from '@/services/progress';
import {
  getCachedWorkoutPlan,
  isCurrentGymSuspended,
  loadWorkoutPlan,
  logWorkoutCompletion,
  type WorkoutPlanExerciseRow,
  type WorkoutPlanScreenData,
} from '@/services/workoutPlan';

// Story 36.7: the rules the screen used to hold inline (the ordinal, the completion line, which Mark buttons may be pressed) live in lib/workoutPlanView.ts, pure and tested;
// the screen keeps the load flow and the completion flows as the same text, adds the scroll container (UX-DR208) and the pull to refresh, and composes the components of components/workout.

/** Story 13.3 (Task 4, Subtask 4.5): a flat, non-tab full-screen route
 * mirroring `plan.tsx`/`renew.tsx`'s placement convention -- reached via
 * `router.push('/workout-plan')` from a new Home entry point (Subtask
 * 4.6). No mockup exists for this screen (see the story's own Dev Notes);
 * the on-mount fetch/cache/error shape mirrors `progress/index.tsx`'s
 * own code-review-hardened `requestIdRef`/cache-first pattern, built in
 * from the start here rather than repeating the bugs that pattern exists
 * to prevent. */
export default function WorkoutPlanScreen() {
  return (
    <GymAccentColorProvider>
      <WorkoutPlanScreenContent />
    </GymAccentColorProvider>
  );
}

function WorkoutPlanScreenContent() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { fontScale } = useWindowDimensions();
  const { isConnected, queueOfflineWorkoutCompletion } = useOfflineSync();

  const [screenData, setScreenData] = useState<WorkoutPlanScreenData | null>(null);
  const [usingCachedData, setUsingCachedData] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [markingExerciseId, setMarkingExerciseId] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);
  const [markError, setMarkError] = useState(false);
  // Story 11.9 (AC #5): a denial traced to the gym's own suspension must show
  // the neutral FR-132 copy, never "Check your connection" -- it is not a
  // connectivity failure and retrying cannot succeed until the gym is active.
  const [gymSuspended, setGymSuspended] = useState(false);
  // Story 36.7: a load has completed with something to show (a plan, no plan, or the cache), so a later load keeps the rows; a retry from the error face keeps the face up; the
  // Refresh row says when the plan last loaded from the network.
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);

  const memberIdRef = useRef<string | null>(null);
  // Mirrors progress/index.tsx's own requestIdRef/isCurrent()
  // convention -- guards against a stale in-flight response overwriting
  // fresher state (e.g. isConnected flipping mid-fetch, or unmounting).
  const requestIdRef = useRef(0);

  const loadScreen = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    const isCurrent = () => requestIdRef.current === requestId;

    setLoading(true);
    setLoadError(false);
    setGymSuspended(false);
    let memberId: string | null = null;
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const userId = sessionData.session?.user.id;
      if (!userId) {
        if (isCurrent()) setLoadError(true);
        return;
      }

      const member = await getCurrentMember(userId);
      if (!isCurrent()) return;
      if (!member) {
        // Story 11.9 (AC #5): THIS is the branch a suspended gym actually takes
        // on load. getCurrentMember() reads `members`, gated since 0073, so it
        // comes back null and the screen would otherwise show
        // errorLoadFailed's "Check your connection and try again" -- the
        // misleading-connection-error class checkin.ts:85-88 calls out by name.
        // Confirmed against the ungated `gyms` table rather than assumed.
        const suspended = await isCurrentGymSuspended();
        if (!isCurrent()) return;
        if (suspended) {
          // Clear the same state the sibling branch below clears. Without this,
          // re-entering the screen after a suspension (loadScreen runs on every
          // useFocusEffect) leaves the previous plan and the "showing cached
          // data" banner rendered underneath the neutral copy.
          setGymSuspended(true);
          setScreenData(null);
          setUsingCachedData(false);
        } else {
          setLoadError(true);
        }
        return;
      }
      memberId = member.memberId;
      memberIdRef.current = member.memberId;

      if (!isConnected) {
        const cached = getCachedWorkoutPlan(member.memberId);
        if (cached !== null) {
          setScreenData(cached);
          setUsingCachedData(true);
          setHasLoadedOnce(true);
        } else {
          setLoadError(true);
        }
        return;
      }

      const { data, error, gymSuspended: suspended } = await loadWorkoutPlan(member.memberId);
      if (!isCurrent()) return;
      if (suspended) {
        setGymSuspended(true);
        setScreenData(null);
        setUsingCachedData(false);
        return;
      }
      if (!error) {
        setScreenData(data);
        setUsingCachedData(false);
        setHasLoadedOnce(true);
        setUpdatedAt(Date.now());
        return;
      }

      const cached = getCachedWorkoutPlan(member.memberId);
      if (cached !== null) {
        setScreenData(cached);
        setUsingCachedData(true);
        setHasLoadedOnce(true);
      } else {
        setLoadError(true);
      }
    } catch {
      if (!isCurrent()) return;
      const cached = memberId ? getCachedWorkoutPlan(memberId) : null;
      if (cached !== null) {
        setScreenData(cached);
        setUsingCachedData(true);
        setHasLoadedOnce(true);
      } else {
        setLoadError(true);
      }
    } finally {
      if (isCurrent()) setLoading(false);
    }
  }, [isConnected]);

  // useFocusEffect (not a plain mount-only useEffect) so completion history
  // stays fresh across re-entries into this already-mounted screen -- mirrors
  // progress/index.tsx's own identical precedent.
  useFocusEffect(
    useCallback(() => {
      void loadScreen();
    }, [loadScreen]),
  );

  // Optimistic local update -- no re-fetch, since the offline path has
  // nothing to re-fetch from yet (the write only exists in the local
  // SQLite queue until the next sync). The module-level cache self-heals
  // on the next full loadWorkoutPlan() call; this optimistic state is
  // component-local only.
  const applyOptimisticCompletion = useCallback((exerciseId: string, completedAt: string) => {
    setScreenData((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        exercises: prev.exercises.map((exercise) =>
          exercise.exerciseId === exerciseId
            ? { ...exercise, completions: [completedAt, ...exercise.completions] }
            : exercise,
        ),
      };
    });
  }, []);

  const markExerciseComplete = useCallback(
    async (exercise: WorkoutPlanExerciseRow) => {
      if (!screenData || markingExerciseId || markingAll) return;
      setMarkingExerciseId(exercise.id);
      setMarkError(false);
      setGymSuspended(false);
      try {
        const clientCompletionId = Crypto.randomUUID();
        const completedAt = new Date().toISOString();
        const result = isConnected
          ? await logWorkoutCompletion(screenData.planId, exercise.exerciseId, clientCompletionId)
          : await queueOfflineWorkoutCompletion(screenData.planId, exercise.exerciseId, clientCompletionId);
        if (result.success) {
          applyOptimisticCompletion(exercise.exerciseId, completedAt);
        } else if ('reason' in result && result.reason === 'gym_suspended') {
          setGymSuspended(true);
        } else {
          setMarkError(true);
        }
      } catch {
        setMarkError(true);
      } finally {
        setMarkingExerciseId(null);
      }
    },
    [applyOptimisticCompletion, isConnected, markingAll, markingExerciseId, queueOfflineWorkoutCompletion, screenData],
  );

  // "Mark all complete" -- Subtask 4.5's resolution of AC #2's "session"
  // framing: no session/day entity exists in this schema, so this loops
  // and submits one completion per currently-visible exercise with the
  // same timestamp, rather than inventing new schema. Each exercise's
  // submission is independently try/caught so one failure doesn't abort
  // the rest of the batch.
  async function markAllComplete() {
    if (!screenData || markingExerciseId || markingAll || screenData.exercises.length === 0) return;
    setMarkingAll(true);
    setMarkError(false);
    setGymSuspended(false);
    try {
      const completedAt = new Date().toISOString();
      let anyFailed = false;
      let suspendedDuringBatch = false;
      for (const exercise of screenData.exercises) {
        const clientCompletionId = Crypto.randomUUID();
        try {
          const result = isConnected
            ? await logWorkoutCompletion(screenData.planId, exercise.exerciseId, clientCompletionId)
            : await queueOfflineWorkoutCompletion(screenData.planId, exercise.exerciseId, clientCompletionId);
          if (result.success) {
            applyOptimisticCompletion(exercise.exerciseId, completedAt);
          } else if ('reason' in result && result.reason === 'gym_suspended') {
            // One suspension refusal means every remaining exercise will be
            // refused too -- stop the loop rather than firing N more doomed
            // requests, and show the neutral copy instead of the generic one.
            suspendedDuringBatch = true;
            break;
          } else {
            anyFailed = true;
          }
        } catch {
          anyFailed = true;
        }
      }
      if (suspendedDuringBatch) {
        setGymSuspended(true);
      } else if (anyFailed) {
        setMarkError(true);
      }
    } finally {
      setMarkingAll(false);
    }
  }

  // One row's Mark complete, by id: finds the exercise and runs the same function as before. The handler is the one every memoised row gets.
  const handleMarkRow = useCallback(
    (rowId: string) => {
      const exercise = screenData?.exercises.find((candidate) => candidate.id === rowId);
      if (exercise) void markExerciseComplete(exercise);
    },
    [screenData, markExerciseComplete],
  );

  // Story 36.7: pull to refresh and the visible Refresh row both run the existing loadScreen; a retry from the error face keeps the face up while it runs.
  async function handleRefresh() {
    setRefreshing(true);
    try {
      await loadScreen();
    } finally {
      setRefreshing(false);
    }
  }

  async function handleRetry() {
    setRetrying(true);
    try {
      await loadScreen();
    } finally {
      setRetrying(false);
    }
  }

  const stacked = workoutRowStacks(fontScale);
  const exercises = screenData?.exercises;
  // The strings of each row are built once per plan, language and completion, not on every render of the screen (a Mark spinner re-renders the screen, not the rows' text).
  const rows = useMemo(
    () =>
      (exercises ?? []).map((exercise) => {
        const ordinal = formatOrdinal(exercise.orderIndex, i18n.language);
        const setsReps = t('workoutPlan.screen.setsReps', { sets: exercise.sets, reps: exercise.reps });
        const note = exercise.note ? t('workoutPlan.screen.noteLine', { note: exercise.note }) : null;
        const completed = completedLine(exercise, i18n.language, t);
        return {
          id: exercise.id,
          ordinal,
          name: exercise.exerciseName,
          setsReps,
          note,
          completed,
          spoken: exerciseSpokenLabel({ ordinal, name: exercise.exerciseName, setsReps, note, completed }),
          buttonSpoken: t('workoutPlan.screen.markCompleteLabel', { name: exercise.exerciseName }),
        };
      }),
    [exercises, t, i18n.language],
  );

  // Story 36.7: one of four faces. The first load is the skeleton; later loads keep what is shown (a refocus or a refresh never blanks the rows); a failed first load is the
  // error face; no plan is the empty state. A suspended gym is decided first: its neutral banner replaces the plan, as the neutral card did.
  const { state } = screenStateOf({ loading, hasLoadedOnce, hasData: screenData !== null, error: loadError, offline: !isConnected, retrying });
  const showPlan = !gymSuspended && state === 'content' && screenData !== null;
  const showNotices = !gymSuspended && (state === 'content' || state === 'empty');

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        {/* The title row is never inside the skeleton. */}
        <View style={styles.header}>
          <BackControl kind="back" onPress={() => router.back()} />
          <Text variant="heading" accessibilityRole="header" style={styles.headerTitle}>
            {t('workoutPlan.screen.title')}
          </Text>
        </View>

        {/* Outside the scroll, so a notice raised by a tap far down a long plan is seen. */}
        {showNotices && (usingCachedData || markError) ? (
          <View style={styles.banners}>
            {usingCachedData ? <Banner tone="warning" message={t('workoutPlan.screen.showingCachedData')} /> : null}
            {markError ? <Banner tone="warning" message={t('workoutPlan.screen.errorMarkFailed')} /> : null}
          </View>
        ) : null}

        {/* Story 36.7 (UX-DR208): everything under the title row scrolls, so every exercise and every Mark button can be reached. */}
        <ScrollView
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacingTokens['7'] }]}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void handleRefresh()} />}>
          {gymSuspended ? (
            <View style={styles.padded}>
              <Banner tone="neutral" message={t('common.gymSuspended')} />
            </View>
          ) : null}

          {!gymSuspended && state === 'skeleton' ? <WorkoutPlanSkeleton /> : null}

          {!gymSuspended && state === 'error' ? (
            <LiveAlert message={[t('workoutPlan.screen.errorLoadTitle'), t('workoutPlan.screen.errorLoadFailed')]} role="alert" style={styles.padded}>
              <ErrorFace title={t('workoutPlan.screen.errorLoadTitle')} body={t('workoutPlan.screen.errorLoadFailed')} onRetry={() => void handleRetry()} retrying={retrying} />
            </LiveAlert>
          ) : null}

          {!gymSuspended && state === 'empty' ? (
            <View style={styles.padded}>
              <EmptyState icon="barbell" title={t('workoutPlan.screen.emptyTitle')} body={t('workoutPlan.screen.emptyState')} />
            </View>
          ) : null}

          {showPlan && screenData ? (
            <>
              <WorkoutPlanHeader
                name={screenData.name}
                summary={planSummary(screenData.exercises.length, t)}
                markAllLabel={screenData.exercises.length > 0 ? t('workoutPlan.screen.markAllComplete') : null}
                markAllLoading={markingAll}
                markAllDisabled={markingExerciseId !== null}
                onMarkAll={() => void markAllComplete()}
              />
              <View>
                {rows.map((row, index) => (
                  <WorkoutExerciseRow
                    key={row.id}
                    id={row.id}
                    ordinal={row.ordinal}
                    name={row.name}
                    setsReps={row.setsReps}
                    note={row.note}
                    completed={row.completed}
                    spoken={row.spoken}
                    buttonLabel={t('workoutPlan.screen.markComplete')}
                    buttonSpoken={row.buttonSpoken}
                    state={markButtonState({ markingAll, markingExerciseId, rowId: row.id })}
                    stacked={stacked}
                    divider={index < rows.length - 1}
                    onMark={handleMarkRow}
                  />
                ))}
              </View>
            </>
          ) : null}

          {showNotices ? (
            <View style={styles.refresh}>
              <RefreshRow updatedAt={updatedAt} onRefresh={() => void handleRefresh()} refreshing={refreshing} />
            </View>
          ) : null}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}
