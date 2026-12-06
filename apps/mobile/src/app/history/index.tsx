import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { HistoryHeader } from '@/components/history/HistoryHeader';
import { HistoryHero, ViewPlanLink } from '@/components/history/HistoryHero';
import { HistoryList } from '@/components/history/HistoryList';
import { historyStyles as styles } from '@/components/history/historyStyles';
import { Banner } from '@/components/ui/Banner';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { useTheme } from '@/hooks/use-theme';
import {
  buildCheckInItems,
  buildPaymentItems,
  groupByMonth,
  historyErrorBody,
  historyHero,
  type HistoryItem,
} from '@/lib/historyView';
import { useOfflineSync } from '@/lib/offline-sync-context';
import { screenStateOf } from '@/lib/screenState';
import { supabase } from '@/lib/supabase';
import { loadPaymentsPage, type PaymentListRow } from '@/services/payments';

const PAGE_SIZE = 20;

type HistoryTab = 'payments' | 'checkins';

interface CheckInRow {
  id: string;
  checkedInAt: string;
  checkedOutAt: string | null;
}

// Story 36.9: the rules the screen used to hold inline (the duration arithmetic, the status word and role of a payment, the plan and method line, the dates) live in lib/historyView.ts, pure and tested; the screen keeps
// the load flow, the cursors and the per-segment state as the same text and composes components/history.

/** MA-11. Segmented "Payments"/"Check-ins" control, defaulting to
 * Check-ins. Check-ins tab resolves the caller's own `members.id` + gym
 * `name` once on mount (same duplicated resolution block as
 * (tabs)/index.tsx, (tabs)/profile.tsx, onboarding/plan.tsx), then
 * paginates `attendance_events` via `member_read_own_attendance_events`
 * (0026 migration) -- first FlatList in this app, needed for
 * `onEndReached` infinite scroll + native pull-to-refresh. Story 4.9: the
 * Payments tab is now real too, with its own independent state slice and
 * lazy-loaded on first activation (not on mount, unlike Check-ins) --
 * loading both tabs' data unconditionally on every screen mount would
 * double every load for the common case of a member who never opens the
 * Payments tab this session. */
export default function HistoryScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const { colors } = useTheme();
  const { isConnected } = useOfflineSync();

  const [activeTab, setActiveTab] = useState<HistoryTab>('checkins');

  const [memberId, setMemberId] = useState<string | null>(null);
  const [gymName, setGymName] = useState<string | null>(null);

  const [checkIns, setCheckIns] = useState<CheckInRow[]>([]);
  const [cursor, setCursor] = useState<{ checkedInAt: string; id: string } | null>(null);
  const [hasMore, setHasMore] = useState(true);

  const [initialLoading, setInitialLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [pageError, setPageError] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);

  const [payments, setPayments] = useState<PaymentListRow[]>([]);
  const [paymentsCursor, setPaymentsCursor] = useState<{ createdAt: string; id: string } | null>(null);
  const [paymentsHasMore, setPaymentsHasMore] = useState(true);
  const [paymentsLoaded, setPaymentsLoaded] = useState(false);

  const [paymentsInitialLoading, setPaymentsInitialLoading] = useState(false);
  const [paymentsLoadError, setPaymentsLoadError] = useState(false);
  const [paymentsLoadingMore, setPaymentsLoadingMore] = useState(false);
  const [paymentsPageError, setPaymentsPageError] = useState(false);
  const [paymentsRefreshing, setPaymentsRefreshing] = useState(false);
  const [paymentsBusy, setPaymentsBusy] = useState(false);

  // Story 36.9: a retry started from an error face keeps the face up with its spinner, and each segment's Refresh row says when its list last loaded.
  const [retryingTab, setRetryingTab] = useState<HistoryTab | null>(null);
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);
  const [paymentsUpdatedAt, setPaymentsUpdatedAt] = useState<number | null>(null);

  // Keyset (cursor) pagination on the same (checked_in_at desc, id desc)
  // order the query already sorts by -- a numeric `.range()` offset would
  // drift/duplicate rows if a new check-in lands while a page is loaded
  // (Review finding). `after` is the last-seen row's cursor, or null for
  // page 0 / a replace (pull-to-refresh).
  const loadCheckInsPage = useCallback(
    async (id: string, after: { checkedInAt: string; id: string } | null, replace: boolean) => {
      let query = supabase
        .from('attendance_events')
        .select('id, checked_in_at, checked_out_at')
        .eq('member_id', id)
        .order('checked_in_at', { ascending: false })
        .order('id', { ascending: false })
        .limit(PAGE_SIZE);

      if (after) {
        query = query.or(
          `checked_in_at.lt.${after.checkedInAt},and(checked_in_at.eq.${after.checkedInAt},id.lt.${after.id})`,
        );
      }

      const { data, error } = await query;

      if (error || !data) {
        if (replace) {
          setLoadError(true);
        } else {
          setPageError(true);
        }
        return;
      }

      const rows: CheckInRow[] = data.map((row) => ({
        id: row.id,
        checkedInAt: row.checked_in_at,
        checkedOutAt: row.checked_out_at,
      }));

      setCheckIns((prev) => {
        if (replace) return rows;
        const seen = new Set(prev.map((row) => row.id));
        return [...prev, ...rows.filter((row) => !seen.has(row.id))];
      });
      const last = rows[rows.length - 1];
      setCursor(last ? { checkedInAt: last.checkedInAt, id: last.id } : after);
      setHasMore(rows.length === PAGE_SIZE);
      setPageError(false);
      setUpdatedAt(Date.now());
    },
    [],
  );

  // Story 4.9: own cursor-pagination loader for the Payments tab, mirroring
  // `loadCheckInsPage`'s exact shape but backed by the extracted
  // `loadPaymentsPage` service function (Task 3) rather than an inline
  // query -- unlike Check-ins, Payments needs the same query reused
  // elsewhere (none yet, but keeps the two tabs structurally parallel).
  const loadPaymentsPageInternal = useCallback(
    async (id: string, after: { createdAt: string; id: string } | null, replace: boolean) => {
      const rows = await loadPaymentsPage(id, after, PAGE_SIZE);

      if (rows === null) {
        if (replace) {
          setPaymentsLoadError(true);
        } else {
          setPaymentsPageError(true);
        }
        return;
      }

      setPayments((prev) => {
        if (replace) return rows;
        const seen = new Set(prev.map((row) => row.id));
        return [...prev, ...rows.filter((row) => !seen.has(row.id))];
      });
      const last = rows[rows.length - 1];
      setPaymentsCursor(last ? { createdAt: last.createdAt, id: last.id } : after);
      setPaymentsHasMore(rows.length === PAGE_SIZE);
      setPaymentsPageError(false);
      setPaymentsUpdatedAt(Date.now());
    },
    [],
  );

  const loadInitial = useCallback(async () => {
    setInitialLoading(true);
    setLoadError(false);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const userId = sessionData.session?.user.id;
      if (!userId) {
        setLoadError(true);
        return;
      }

      const [memberResult, gymResult] = await Promise.all([
        supabase
          .from('members')
          .select('id')
          .eq('user_id', userId)
          .is('deactivated_at', null)
          .order('created_at', { ascending: false })
          .order('id', { ascending: false })
          .limit(1)
          .single(),
        supabase.from('gyms').select('name').single(),
      ]);

      if (memberResult.error || !memberResult.data || gymResult.error || !gymResult.data) {
        setLoadError(true);
        return;
      }

      setMemberId(memberResult.data.id);
      setGymName(gymResult.data.name);
      await loadCheckInsPage(memberResult.data.id, null, true);
    } catch {
      setLoadError(true);
    } finally {
      setInitialLoading(false);
    }
  }, [loadCheckInsPage]);

  useEffect(() => {
    void loadInitial();
  }, [loadInitial]);

  // Lazy-load on first tab activation, not on mount (Scope Notes/Task 4).
  useEffect(() => {
    if (activeTab === 'payments' && memberId && !paymentsLoaded) {
      setPaymentsLoaded(true);
      setPaymentsInitialLoading(true);
      setPaymentsLoadError(false);
      void loadPaymentsPageInternal(memberId, null, true).finally(() => setPaymentsInitialLoading(false));
    }
  }, [activeTab, memberId, paymentsLoaded, loadPaymentsPageInternal]);

  // `busy` covers all three load-triggering paths (initial, end-reached,
  // refresh, and the page-retry button) so at most one is ever in flight --
  // otherwise a load-more in flight during a pull-to-refresh (or vice versa)
  // can interleave an append and a replace against the same `checkIns`
  // state (Review finding).
  async function handleEndReached() {
    if (!memberId || busy || !hasMore || initialLoading) return;
    setBusy(true);
    setLoadingMore(true);
    try {
      await loadCheckInsPage(memberId, cursor, false);
    } finally {
      setLoadingMore(false);
      setBusy(false);
    }
  }

  async function handleRefresh() {
    if (!memberId || busy) return;
    setBusy(true);
    setRefreshing(true);
    setLoadError(false);
    try {
      await loadCheckInsPage(memberId, null, true);
    } finally {
      setRefreshing(false);
      setBusy(false);
    }
  }

  async function handlePageRetry() {
    if (!memberId || busy) return;
    setBusy(true);
    setLoadingMore(true);
    try {
      await loadCheckInsPage(memberId, cursor, false);
    } finally {
      setLoadingMore(false);
      setBusy(false);
    }
  }

  // `paymentsBusy` mirrors `busy`'s own per-tab mutual-exclusion discipline
  // -- a load-more in flight during a payments pull-to-refresh (or vice
  // versa) must not interleave an append and a replace against `payments`.
  async function handlePaymentsEndReached() {
    if (!memberId || paymentsBusy || !paymentsHasMore || paymentsInitialLoading) return;
    setPaymentsBusy(true);
    setPaymentsLoadingMore(true);
    try {
      await loadPaymentsPageInternal(memberId, paymentsCursor, false);
    } finally {
      setPaymentsLoadingMore(false);
      setPaymentsBusy(false);
    }
  }

  async function handlePaymentsRefresh() {
    if (!memberId || paymentsBusy) return;
    setPaymentsBusy(true);
    setPaymentsRefreshing(true);
    setPaymentsLoadError(false);
    try {
      await loadPaymentsPageInternal(memberId, null, true);
    } finally {
      setPaymentsRefreshing(false);
      setPaymentsBusy(false);
    }
  }

  async function handlePaymentsPageRetry() {
    if (!memberId || paymentsBusy) return;
    setPaymentsBusy(true);
    setPaymentsLoadingMore(true);
    try {
      await loadPaymentsPageInternal(memberId, paymentsCursor, false);
    } finally {
      setPaymentsLoadingMore(false);
      setPaymentsBusy(false);
    }
  }

  async function handlePaymentsInitialRetry() {
    if (!memberId || paymentsBusy) return;
    setPaymentsBusy(true);
    setPaymentsInitialLoading(true);
    setPaymentsLoadError(false);
    try {
      await loadPaymentsPageInternal(memberId, null, true);
    } finally {
      setPaymentsInitialLoading(false);
      setPaymentsBusy(false);
    }
  }

  // Story 36.9: a retry from the error face keeps the face up with its spinner until it ends. The Payments segment cannot load without a member, so when the first load
  // could not resolve one it shows the error face too, and its retry reloads the member.
  async function retryFromFace(tab: HistoryTab, retry: () => Promise<void>) {
    setRetryingTab(tab);
    try {
      await retry();
    } finally {
      setRetryingTab(null);
    }
  }

  const paymentsMemberFailed = memberId === null && !initialLoading && loadError;
  const checkInsFace = screenStateOf({
    loading: initialLoading,
    hasLoadedOnce: updatedAt !== null,
    hasData: checkIns.length > 0,
    error: loadError,
    offline: !isConnected,
    retrying: retryingTab === 'checkins',
  });
  const paymentsFace = screenStateOf({
    loading: paymentsInitialLoading || (!paymentsLoaded && !paymentsMemberFailed),
    hasLoadedOnce: paymentsUpdatedAt !== null,
    hasData: payments.length > 0,
    error: paymentsLoadError || paymentsMemberFailed,
    offline: !isConnected,
    retrying: retryingTab === 'payments',
  });

  const checkInSections = useMemo(
    () => groupByMonth<HistoryItem>(buildCheckInItems(checkIns, gymName, i18n.language, t), (item) => item.when, i18n.language),
    [checkIns, gymName, i18n.language, t],
  );
  const paymentSections = useMemo(
    () => groupByMonth<HistoryItem>(buildPaymentItems(payments, i18n.language, t), (item) => item.when, i18n.language),
    [payments, i18n.language, t],
  );
  const hero = useMemo(() => historyHero(checkIns, hasMore, payments, i18n.language, t), [checkIns, hasMore, payments, i18n.language, t]);

  const onBack = useCallback(() => (router.canGoBack() ? router.back() : router.replace('/profile')), [router]);
  const onViewPlan = useCallback(() => router.push('/plan'), [router]);
  const onOpenPayment = useCallback((id: string) => router.push(`/history/payment/${id}`), [router]);

  const onPayments = activeTab === 'payments';
  const face = onPayments ? paymentsFace : checkInsFace;
  // The hero card counts this month's check-ins, which load with the screen whichever segment is open; until they have, or if they failed, only "View Plan" is drawn.
  const header =
    checkInsFace.state === 'content' || checkInsFace.state === 'empty' ? (
      <HistoryHero hero={hero} viewPlanLabel={t('history.viewPlan')} onViewPlan={onViewPlan} />
    ) : (
      <View style={styles.hero}>
        <ViewPlanLink label={t('history.viewPlan')} onPress={onViewPlan} />
      </View>
    );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        {/* The title row and the segmented control are never inside the skeleton or the list. */}
        <HistoryHeader title={t('history.title')} onBack={onBack} />

        <View style={styles.segmented}>
          <SegmentedControl
            options={[
              { value: 'payments' as const, label: t('history.tabPayments') },
              { value: 'checkins' as const, label: t('history.tabCheckins') },
            ]}
            value={activeTab}
            onChange={setActiveTab}
          />
        </View>

        {face.refreshFailed ? (
          <View style={styles.banner}>
            <Banner tone="warning" message={t('history.refreshFailed')} />
          </View>
        ) : null}

        {onPayments ? (
          <HistoryList
            key="payments"
            state={paymentsFace.state}
            sections={paymentSections}
            header={header}
            errorTitle={t('history.payments.errorLoadTitle')}
            errorBody={historyErrorBody(isConnected, t)}
            retrying={retryingTab === 'payments'}
            onRetry={() => void retryFromFace('payments', memberId ? handlePaymentsInitialRetry : loadInitial)}
            emptyIcon="wallet"
            emptyTitle={t('history.payments.emptyTitle')}
            emptyBody={t('history.payments.empty')}
            refreshing={paymentsRefreshing}
            onRefresh={() => void handlePaymentsRefresh()}
            updatedAt={paymentsUpdatedAt}
            loadingMore={paymentsLoadingMore}
            pageError={paymentsPageError}
            pageErrorText={t('history.payments.errorLoadFailed')}
            onEndReached={() => void handlePaymentsEndReached()}
            onPageRetry={() => void handlePaymentsPageRetry()}
            onOpenPayment={onOpenPayment}
          />
        ) : (
          <HistoryList
            key="checkins"
            state={checkInsFace.state}
            sections={checkInSections}
            header={header}
            errorTitle={t('history.checkins.errorLoadTitle')}
            errorBody={historyErrorBody(isConnected, t)}
            retrying={retryingTab === 'checkins'}
            onRetry={() => void retryFromFace('checkins', loadInitial)}
            emptyIcon="clock-counter-clockwise"
            emptyTitle={t('history.checkins.emptyTitle')}
            emptyBody={t('history.checkins.empty')}
            emptyAction={{ label: t('history.checkins.checkInButton'), onPress: () => router.push('/checkin') }}
            refreshing={refreshing}
            onRefresh={() => void handleRefresh()}
            updatedAt={updatedAt}
            loadingMore={loadingMore}
            pageError={pageError}
            pageErrorText={t('history.checkins.errorLoadFailed')}
            onEndReached={() => void handleEndReached()}
            onPageRetry={() => void handlePageRetry()}
            onOpenPayment={onOpenPayment}
          />
        )}
      </SafeAreaView>
    </View>
  );
}
