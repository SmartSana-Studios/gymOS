import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { DetailRowList } from '@/components/DetailRowList';
import { PlanSkeleton } from '@/components/plan/PlanSkeleton';
import { PlanSummary } from '@/components/plan/PlanSummary';
import { planStyles as styles } from '@/components/plan/planStyles';
import { BackControl } from '@/components/ui/BackControl';
import { Banner } from '@/components/ui/Banner';
import { ErrorFace } from '@/components/ui/ErrorFace';
import { LiveAlert } from '@/components/ui/LiveAlert';
import { Text } from '@/components/ui/Text';
import { spacingTokens } from '@/constants/tokens';
import { isSubscriptionStatus, STATUS_COLORS, statusLabelKey, type SubscriptionStatus } from '@/constants/subscription-status';
import { GymAccentColorProvider } from '@/hooks/use-gym-accent-color';
import { useTheme } from '@/hooks/use-theme';
import { useOfflineSync } from '@/lib/offline-sync-context';
import { planDetailRows, planErrorBody, priceLine, sessionNotes, type PlanType } from '@/lib/planDetailsView';
import { screenStateOf } from '@/lib/screenState';
import { supabase } from '@/lib/supabase';

// Story 36.8: the rules the screen used to hold inline (the price sentence, the five rows, the access sentence, the two pay-per-session lines, the error body) live in
// lib/planDetailsView.ts, pure and tested; the screen keeps the load flow as the same text and composes the pieces under components/plan and the shared detail rows.

const PLAN_TYPES: readonly PlanType[] = ['pay_per_session', 'monthly', 'coach_inclusive', 'class_only'];
function isPlanType(value: string): value is PlanType {
  return (PLAN_TYPES as readonly string[]).includes(value);
}

interface PlanDetails {
  status: SubscriptionStatus;
  planName: string;
  planType: PlanType;
  price: number;
  currency: string;
  billingInterval: string;
  durationDays: number | null;
  startDate: string;
  expiryDate: string | null;
}

// Narrows the untyped embedded-select response, same discipline as
// onboarding/plan.tsx's `isSubscriptionRow` -- a shape mismatch falls
// through to the existing loadError handling instead of masking itself as
// a generic failure with no signal. Nested `plans` fields are validated
// individually (not just `typeof === 'object'`) so a malformed/renamed join
// column trips this guard instead of rendering `undefined` values.
interface SubscriptionRowFromDb {
  status: string;
  start_date: string;
  expiry_date: string | null;
  plans: {
    name: string;
    plan_type: PlanType;
    price: number;
    currency: string;
    billing_interval: string;
    duration_days: number | null;
  } | null;
}
function isSubscriptionRow(value: unknown): value is SubscriptionRowFromDb {
  if (!value || typeof value !== 'object') return false;
  const row = value as Record<string, unknown>;
  if (
    typeof row.status !== 'string' ||
    typeof row.start_date !== 'string' ||
    (row.expiry_date !== null && typeof row.expiry_date !== 'string')
  ) {
    return false;
  }
  if (row.plans === null) return true;
  if (typeof row.plans !== 'object' || Array.isArray(row.plans)) return false;
  const plans = row.plans as Record<string, unknown>;
  return (
    typeof plans.name === 'string' &&
    typeof plans.plan_type === 'string' &&
    isPlanType(plans.plan_type) &&
    typeof plans.price === 'number' &&
    typeof plans.currency === 'string' &&
    typeof plans.billing_interval === 'string' &&
    (plans.duration_days === null || typeof plans.duration_days === 'number')
  );
}

/** MA-13, reached as a modal route from Home/History (Scope Note #2). On
 * mount, resolves the caller's own `members.id` (same duplicated block as
 * every other member-app screen), then their most-recent subscription +
 * joined plan -- deliberately **not** filtered to `status = 'active'`
 * (Story 3.7 Scope Note #4): an `expiring_soon`/`grace_period`/`expired`
 * member must still be able to view their plan. Both reads are already
 * authorized by `gym_staff_read_own_subscriptions` (0018) and
 * `gym_staff_read_own_plans` (0017) -- no new migration. */
export default function PlanScreen() {
  return (
    <GymAccentColorProvider>
      <PlanScreenContent />
    </GymAccentColorProvider>
  );
}

function PlanScreenContent() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { isConnected } = useOfflineSync();

  const [plan, setPlan] = useState<PlanDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [noSubscription, setNoSubscription] = useState(false);
  // Story 36.8: a retry started from the error face keeps the face up with its spinner while it runs.
  const [retrying, setRetrying] = useState(false);

  const loadPlan = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    setNoSubscription(false);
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

      const { data: subscriptionData, error: subscriptionError } = await supabase
        .from('subscriptions')
        .select('status, start_date, expiry_date, plans(name, plan_type, price, currency, billing_interval, duration_days)')
        .eq('member_id', memberRow.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      // PGRST116 = PostgREST's "no rows" code for `.single()` -- a member
      // with literally zero subscription rows (shouldn't normally happen
      // post-onboarding, but defended anyway) is a distinct, non-retryable
      // state, not a load failure.
      if (subscriptionError?.code === 'PGRST116') {
        setNoSubscription(true);
        return;
      }

      if (
        subscriptionError ||
        !isSubscriptionRow(subscriptionData) ||
        !subscriptionData.plans ||
        !isSubscriptionStatus(subscriptionData.status)
      ) {
        setLoadError(true);
        return;
      }

      const planRow = subscriptionData.plans;

      setPlan({
        status: subscriptionData.status,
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

  async function handleRetry() {
    setRetrying(true);
    try {
      await loadPlan();
    } finally {
      setRetrying(false);
    }
  }

  // Story 36.8: the rows and the lines come from the pure rules, built once per plan and language.
  const rows = useMemo(() => (plan ? planDetailRows(plan, i18n.language, t) : []), [plan, i18n.language, t]);
  const notes = useMemo(() => (plan ? sessionNotes(plan.planType, t) : []), [plan, t]);

  // One of four faces. The first load is the skeleton; a failed load with nothing to show is the error face; a member with no subscription row is the empty face, a neutral line
  // (not red, not an error). The title row is never inside any of them.
  const { state } = screenStateOf({ loading, hasLoadedOnce: plan !== null || noSubscription, hasData: plan !== null, error: loadError, offline: !isConnected, retrying });

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        {/* The title row is never inside the skeleton: the title at the start, the close control at the END edge (this screen is a modal). */}
        <View style={styles.header}>
          <Text variant="heading" accessibilityRole="header" style={styles.headerTitle}>
            {t('plan.title')}
          </Text>
          <BackControl kind="close" onPress={() => router.back()} />
        </View>

        {/* Story 36.8: a plain scroll container (no logic): a long plan name or a large font never cuts the rows off. */}
        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacingTokens['7'] }]}>
          {state === 'skeleton' ? <PlanSkeleton /> : null}

          {state === 'error' ? (
            <LiveAlert message={[t('plan.errorLoadTitle'), planErrorBody(isConnected, t)]} role="alert" style={styles.padded}>
              <ErrorFace title={t('plan.errorLoadTitle')} body={planErrorBody(isConnected, t)} onRetry={() => void handleRetry()} retrying={retrying} />
            </LiveAlert>
          ) : null}

          {state === 'empty' && noSubscription ? (
            <View style={styles.padded}>
              <Banner tone="neutral" message={t('plan.errorNoSubscription')} />
            </View>
          ) : null}

          {state === 'content' && plan ? (
            <>
              <PlanSummary name={plan.planName} status={{ role: STATUS_COLORS[plan.status], label: t(statusLabelKey[plan.status]) }} summary={priceLine(plan, i18n.language, t)} />
              <DetailRowList rows={rows} />
              {notes.length > 0 ? (
                <View style={styles.notes}>
                  {notes.map((note) => (
                    <Text key={note} variant="body-small" themeColor="textSecondary">
                      {note}
                    </Text>
                  ))}
                </View>
              ) : null}
            </>
          ) : null}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}
