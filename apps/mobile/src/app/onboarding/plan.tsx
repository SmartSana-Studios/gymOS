import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View, type HostInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DetailRowList } from '@/components/DetailRowList';
import { OnboardingPlanSkeleton } from '@/components/plan/OnboardingPlanSkeleton';
import { OnboardingPlanSummary } from '@/components/plan/OnboardingPlanSummary';
import { BackControl } from '@/components/ui/BackControl';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { ErrorFace } from '@/components/ui/ErrorFace';
import { FormFrame } from '@/components/ui/FormFrame';
import { Icon } from '@/components/ui/Icon';
import { LiveAlert } from '@/components/ui/LiveAlert';
import { ProgressSteps } from '@/components/ui/ProgressSteps';
import { Text } from '@/components/ui/Text';
import { spacingTokens } from '@/constants/tokens';
import { useTheme } from '@/hooks/use-theme';
import { focusElement } from '@/lib/a11y';
import { confirmLogOut } from '@/lib/logOut';
import { useOfflineSync } from '@/lib/offline-sync-context';
import { useOnboardingProgress } from '@/lib/onboarding-context';
import { onboardingPlanErrorBody, onboardingPlanView } from '@/lib/onboardingPlanView';
import { screenStateOf } from '@/lib/screenState';
import { supabase } from '@/lib/supabase';

const TOTAL_STEPS = 4;
const CURRENT_STEP = 4;
const FOCUS_DELAY_MS = 120;

const styles = StyleSheet.create({
  screen: { flex: 1 },
  safeArea: { flex: 1 },
  header: { paddingStart: spacingTokens['2'], minHeight: spacingTokens['touch-min'], justifyContent: 'center', alignItems: 'flex-start' },
  body: { gap: spacingTokens['4'] },
  // The detail rows inset themselves by the screen margin and the form frame's column does too: the rows bleed back out by one margin so the inset is applied once.
  rows: { marginHorizontal: -spacingTokens['screen-margin'] },
  noPlan: { gap: spacingTokens['3'] },
  noPlanActions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: spacingTokens['4'] },
  errorLine: { flexDirection: 'row', alignItems: 'flex-start', gap: spacingTokens['2'] },
  errorIcon: { paddingTop: 2 },
  errorText: { flex: 1 },
});

interface PlanDetails {
  memberId: string;
  planName: string;
  planType: string;
  price: number;
  currency: string;
  billingInterval: string;
  durationDays: number | null;
  startDate: string;
  expiryDate: string | null;
}

// No `Database` generic on this project's Supabase client (lib/supabase.ts's
// own comment), so the embedded-select response below is manually typed --
// `plans` comes back as a single object, not an array, matching
// apps/dashboard/services/members.ts's identical `plans(name, plan_type)`
// many-to-one embed (`subscriptions.plan_id -> plans.id`).
interface SubscriptionRowFromDb {
  start_date: string;
  expiry_date: string | null;
  plans: {
    name: string;
    plan_type: string;
    price: number;
    currency: string;
    billing_interval: string;
    duration_days: number | null;
  } | null;
}

// Narrows the untyped embedded-select response instead of a blind `as
// unknown as` cast (Review finding) -- a shape mismatch now falls through to
// the caller's existing loadError handling instead of masking itself as a
// generic load failure with no signal.
function isSubscriptionRow(value: unknown): value is SubscriptionRowFromDb {
  if (!value || typeof value !== 'object') return false;
  const row = value as Record<string, unknown>;
  return (
    typeof row.start_date === 'string' &&
    (row.expiry_date === null || typeof row.expiry_date === 'string') &&
    typeof row.plans === 'object'
  );
}

/** MA-08. On mount: resolve the caller's own current `members.id` (same
 * most-recently-created, non-deactivated tie-break the JWT claims hook uses,
 * 0009_auth_hook_gym_claims.sql), then their subscription + joined plan
 * (Story 2.7 Scope Note #3 -- both already readable by a member session, no
 * new RLS needed). "Confirm and start" is the single point that writes
 * goal/experience_level/onboarding_completed_at (Task 3's local state) and
 * finalizes the onboarding-context language into users.preferred_language
 * (Scope Note #4).
 *
 * Story 37.7: presentation only, plus the one specified Log out in the no-plan state. The
 * Single-question step with a summary in the shared form frame with "Confirm and start"
 * pinned; what the plan reads as is the pure lib/onboardingPlanView.ts. The load and the
 * confirm below are the same text as before. */
export default function PlanScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const { colors } = useTheme();
  const { isConnected } = useOfflineSync();
  const { goal, experienceLevel, language, reset } = useOnboardingProgress();
  const titleRef = useRef<HostInstance>(null);

  const [plan, setPlan] = useState<PlanDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [noPlanAssigned, setNoPlanAssigned] = useState(false);
  const [submitError, setSubmitError] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  // A retry started from the error face keeps the face up with its spinner while it runs.
  const [retrying, setRetrying] = useState(false);

  // The title takes the screen reader focus once the navigation has settled (UX-DR158).
  useEffect(() => {
    const timer = setTimeout(() => focusElement(titleRef), FOCUS_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);

  const loadPlan = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    setNoPlanAssigned(false);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const userId = sessionData.session?.user.id;
      if (!userId) {
        setLoadError(true);
        return;
      }

      const { data: memberRow, error: memberError } = await supabase
        .from('members')
        .select('id')
        .eq('user_id', userId)
        .is('deactivated_at', null)
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .limit(1)
        .single();

      if (memberError || !memberRow) {
        setLoadError(true);
        return;
      }

      // `status` filter: Scope Note #3 notes there's only ever one
      // subscription per member at onboarding time, but ordering/filtering
      // defensively costs nothing -- excludes an expired/superseded row from
      // ever being shown or confirmed as the member's current plan.
      const { data: subscriptionData, error: subscriptionError } = await supabase
        .from('subscriptions')
        .select('start_date, expiry_date, plans(name, plan_type, price, currency, billing_interval, duration_days)')
        .eq('member_id', memberRow.id)
        .eq('status', 'active')
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      // PGRST116 = PostgREST's "no rows" code for `.single()` -- a member
      // with no active subscription is a distinct, non-retryable state from
      // a real network/connectivity failure (Review finding); everything
      // else (including a malformed embedded-select shape) falls back to
      // the generic, retryable load error.
      if (subscriptionError?.code === 'PGRST116') {
        setNoPlanAssigned(true);
        return;
      }

      if (subscriptionError || !isSubscriptionRow(subscriptionData) || !subscriptionData.plans) {
        setLoadError(true);
        return;
      }

      const planRow = subscriptionData.plans;

      setPlan({
        memberId: memberRow.id,
        planName: planRow.name,
        planType: planRow.plan_type,
        price: planRow.price,
        currency: planRow.currency,
        billingInterval: planRow.billing_interval,
        durationDays: planRow.duration_days,
        startDate: subscriptionData.start_date,
        expiryDate: subscriptionData.expiry_date,
      });
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPlan();
  }, [loadPlan]);

  async function handleConfirm() {
    if (!plan || !goal || !experienceLevel) return;

    setSubmitting(true);
    setSubmitError(false);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const userId = sessionData.session?.user.id;
      if (!userId) {
        setSubmitError(true);
        return;
      }

      // Sequenced, not `Promise.all` (Review finding): `users.preferred_language`
      // writes first, and `members.onboarding_completed_at` -- the column that
      // flips the root auth gate (Scope Note #1) -- writes last. If the
      // member abandons the app after a failure, the gate can never be left
      // flipped while Scope Note #4's language finalization is silently lost.
      const userResult = await supabase
        .from('users')
        .update({ preferred_language: language ?? i18n.language })
        .eq('id', userId)
        .select('id');

      if (userResult.error || userResult.data.length === 0) {
        setSubmitError(true);
        return;
      }

      const memberResult = await supabase
        .from('members')
        .update({ goal, experience_level: experienceLevel, onboarding_completed_at: new Date().toISOString() })
        .eq('id', plan.memberId)
        .select('id');

      // `.select()` + row-count check (Review finding): a zero-row update
      // (e.g. a stale JWT `gym_id` claim, or the member row was deactivated
      // mid-flow) returns `error: null` under PostgREST -- without this
      // check that would be silently treated as a full success.
      if (memberResult.error || memberResult.data.length === 0) {
        setSubmitError(true);
        return;
      }

      // Story 10.1 (Review finding): `refreshSession()` used to run here,
      // before navigating onward -- but the optional body-profile step below
      // still lives inside the guarded `onboarding` Stack.Protected group
      // (root layout's guard is keyed on `onboarding_completed_at`, which
      // this screen already wrote above), so it's reachable without a
      // refresh. Refreshing here instead raced `onAuthStateChange`'s async
      // `refreshOnboardedState` against this navigation: `isFullyOnboarded`
      // could flip true while the member was still on body-profile, and the
      // root guard would then exclude the `onboarding` group mid-step and
      // bounce them straight to `(tabs)`. The refresh is now deferred to
      // body-profile's own Skip/Save handlers, which need it immediately
      // before their own `router.replace('/(tabs)')`.
      router.push('/onboarding/body-profile');
    } catch {
      setSubmitError(true);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRetry() {
    setRetrying(true);
    try {
      await loadPlan();
    } finally {
      setRetrying(false);
    }
  }

  // The one new action: Log out from the no-plan state. After a successful sign-out the member is sent to the language step and nothing of the signed-out member stays in memory.
  function handleLogOut() {
    confirmLogOut(t, () => {
      router.replace('/onboarding/language');
      reset();
    });
  }

  const view = useMemo(() => (plan ? onboardingPlanView(plan, i18n.language, t) : null), [plan, i18n.language, t]);
  const { state } = screenStateOf({ loading, hasLoadedOnce: plan !== null || noPlanAssigned, hasData: plan !== null, error: loadError, offline: !isConnected, retrying });
  const errorBody = onboardingPlanErrorBody(isConnected, t);
  const saveError = t('onboarding.plan.errorSaveFailed');

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      {/* The safe area takes top, left and right; the form frame carries the bottom inset with its pinned action, so it is applied once. */}
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <View style={styles.header}>
          <BackControl kind="back" onPress={() => router.back()} />
        </View>

        <FormFrame
          action={
            <>
              <Button label={t('onboarding.plan.confirmButton')} disabled={!plan || !goal || !experienceLevel || loading} loading={submitting} onPress={handleConfirm} />
              {/* EXPERIENCE.md MA-08 error state: inline under the button; tapping "Confirm and start" again is the retry. Warning tone, glyph plus words, announced. */}
              {submitError ? (
                <LiveAlert message={saveError} style={styles.errorLine}>
                  <View style={styles.errorIcon}>
                    <Icon name="warning-circle" size="sm" color="status-warning-text" />
                  </View>
                  <Text variant="body-small" style={[styles.errorText, { color: colors.status.warning.text }]}>
                    {saveError}
                  </Text>
                </LiveAlert>
              ) : null}
            </>
          }>
          <View style={styles.body}>
            <ProgressSteps totalSteps={TOTAL_STEPS} currentStep={CURRENT_STEP} />

            <Text ref={titleRef} variant="headline" accessibilityRole="header">
              {t('onboarding.plan.title')}
            </Text>

            {state === 'skeleton' ? <OnboardingPlanSkeleton /> : null}

            {state === 'error' ? (
              <LiveAlert message={[t('plan.errorLoadTitle'), errorBody]} role="alert">
                <ErrorFace title={t('plan.errorLoadTitle')} body={errorBody} onRetry={() => void handleRetry()} retrying={retrying} />
              </LiveAlert>
            ) : null}

            {/* Distinct from `loadError` (Review finding): a member with no active subscription can never succeed by retrying the same query, so it is a neutral sentence with its own way out. */}
            {state === 'empty' && noPlanAssigned ? (
              <View style={styles.noPlan}>
                <Banner tone="neutral" message={t('onboarding.plan.errorNoPlanAssigned')} />
                <View style={styles.noPlanActions}>
                  <Button label={t('common.tryAgain')} variant="secondary" onPress={() => void loadPlan()} />
                  <Button label={t('profile.logOut')} variant="tertiary" onPress={handleLogOut} />
                </View>
              </View>
            ) : null}

            {state === 'content' && view ? (
              <>
                <OnboardingPlanSummary name={view.name} price={view.price} period={view.period} spoken={view.spoken} />
                <View style={styles.rows}>
                  <DetailRowList rows={view.rows} />
                </View>
                <Text variant="body-small" themeColor="textSecondary">
                  {t('onboarding.plan.note')}
                </Text>
              </>
            ) : null}
          </View>
        </FormFrame>
      </SafeAreaView>
    </View>
  );
}
