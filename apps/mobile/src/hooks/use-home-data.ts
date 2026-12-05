import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import type { SubscriptionStatus } from '@/constants/subscription-status';
import { useGymBranding } from '@/hooks/use-gym-accent-color';
import { useHomeCelebration } from '@/hooks/use-home-celebration';
import { useHomeEngagement } from '@/hooks/use-home-engagement';
import { homeReadyForCelebration } from '@/lib/celebrationView';
import { upcomingClassesForHome } from '@/lib/classBookings';
import {
  homeSessionsFilterNow,
  mergeRecentActivity,
  RECENT_ACTIVITY_LIMIT,
  UPCOMING_CLASSES_LIMIT,
  type ActivityItem,
} from '@/lib/homeView';
import { useOfflineSync } from '@/lib/offline-sync-context';
import { markScreenReady } from '@/lib/perfMarks';
import type { RewardsData } from '@/lib/rewards';
import { isChargedMember, type ChargingContext, type GuestSessionRow } from '@/lib/sessionState';
import { supabase } from '@/lib/supabase';
import { getRecentCheckIns } from '@/services/checkin';
import { listMyClassBookings, type MyClassBooking } from '@/services/classes';
import { getOwnLoyalty } from '@/services/loyalty';
import { getOccupancyBand, type OccupancyBand } from '@/services/occupancy';
import { getUnreadNotificationCount } from '@/services/notificationHistory';
import { getGymTaraMoneyConnectionStatus, getRecentPayments } from '@/services/payments';
import { getOwnSubscriptionWithPlan } from '@/services/subscriptions';

/** Story 34.3: everything Home loads, moved out of app/(tabs)/index.tsx without a change of behaviour. The screen composes; the rules are in
 * lib/homeView.ts; the pieces are in components/home/.
 *
 * MA-09. On mount: resolves the caller's own `users` row, current `members` row, and that member's most-recent
 * `subscriptions` row (Scope Note #4 -- unlike onboarding/plan.tsx and
 * (tabs)/profile.tsx, this query does **not** filter `.eq('status',
 * 'active')`, since Home must show whichever status the row actually
 * holds). Recent check-ins (AC #3) and the occupancy band (AC #4) are
 * fetched independently and never block the primary load or surface their
 * own error state -- both are best-effort, non-blocking elements. */
export function useHomeData() {
  const { isConnected, pendingCheckInCount, sessionDenials, dismissSessionDenials } = useOfflineSync();
  // Story 30.4: the engagement read (the celebration, the settle and the engagement gate all need this one read) and the toast a goal saved from here
  // leaves behind. Story 31.4: the This week section and the Leaderboard card moved to the Streak tab; Home keeps one streak line that opens it, shown only
  // while the gate says the engagement area is on and the view is a card (never when dark, loading or in error).
  const { view: engagementView, engagement: engagementRow, loadForHome: loadEngagementForHome } = useHomeEngagement(isConnected, pendingCheckInCount, { recordRestoredCard: false });
  const [refreshing, setRefreshing] = useState(false);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  // Story 34.6 (UX-DR163): when the last load of everything Home reads completed without a failure, in epoch milliseconds, for the inline "Updated {time}. Refresh" row.
  // In memory only (never stored, like `hasLoadedOnce`); null until the first successful load. Setting it adds no request.
  const [lastUpdatedAt, setLastUpdatedAt] = useState<number | null>(null);
  // See loadHome()'s own comment below -- gates the blocking spinner/error
  // screen to first-load-only, so a background refresh never discards data
  // already on screen. Mirrored into a ref (read inside loadHome) so
  // loadHome's own identity stays stable across the flip -- `hasLoadedOnce`
  // in loadHome's dependency array would otherwise change loadHome's
  // identity mid-flight, re-triggering the useFocusEffect below a second
  // time for the same visit.
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const hasLoadedOnceRef = useRef(false);
  function markLoadedOnce() {
    hasLoadedOnceRef.current = true;
    setHasLoadedOnce(true);
    markScreenReady('home');
  }

  const [displayName, setDisplayName] = useState<string | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  // Story 34.5 (FR-261): the gym's name and logo come from the gym branding cache (the one `gyms` read in hooks/use-gym-accent-color.tsx, keyed by gym, so
  // another gym never shows the previous identity), not from a read of their own here. The cache read starts in the root provider before Home mounts, so
  // identity lands no later than this hook's own read used to deliver it, and on every later visit it is already there. (This replaces Scope Note #6's live
  // fetch of `name` and `logo_url` on every mount.)
  const { name: gymName, logoUrl: gymLogoUrl } = useGymBranding();

  const [noActivePlan, setNoActivePlan] = useState(false);
  const [subscriptionStatus, setSubscriptionStatus] = useState<SubscriptionStatus | null>(null);
  // Story 30.7: the milestone celebration is pushed over Home about 600 ms after Home has painted, never to an expired plan. It takes the one engagement read.
  const { loadForHome: loadCelebrationForHome } = useHomeCelebration(isConnected, homeReadyForCelebration({ loading, loadError, subscriptionStatus }));
  const [expiryDate, setExpiryDate] = useState<string | null>(null);
  const [planName, setPlanName] = useState<string | null>(null);

  // Story 19.11: per-session charging state. Exempt members (flag off, other
  // plan type, price 0) leave both null/empty and see Home exactly as before.
  const [chargingCtx, setChargingCtx] = useState<ChargingContext | null>(null);
  const [guestSessionRows, setGuestSessionRows] = useState<GuestSessionRow[]>([]);

  const [recentActivity, setRecentActivity] = useState<ActivityItem[]>([]);
  const [occupancyBand, setOccupancyBand] = useState<OccupancyBand | null>(null);
  // Story 20.6: best-effort, non-blocking; null leaves the Rewards card out.
  const [rewardsData, setRewardsData] = useState<RewardsData | null>(null);
  // Story 4.15 (AC #2/#3): whether the gym has Tara Money connected --
  // decides Renew vs. "See front desk" for the CTA below. Best-effort, same
  // non-blocking contract as occupancyBand -- a real RPC failure and "not
  // connected" both resolve to false (no charge risk either way).
  const [taraMoneyConnected, setTaraMoneyConnected] = useState(false);
  // Story 12.4 (AC #1): best-effort, non-blocking -- same treatment as
  // occupancyBand/taraMoneyConnected above.
  const [upcomingClasses, setUpcomingClasses] = useState<MyClassBooking[]>([]);
  const [workoutPlanName, setWorkoutPlanName] = useState<string | null>(null);
  // Story 6.7 (AC #3): the Home header's bell badge -- same best-effort,
  // non-blocking discipline as occupancyBand/upcomingClasses above, does not
  // participate in hasLoadedOnce/loadError gating.
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0);

  // Review finding: rapid tab switching can fire loadHome() again before an
  // earlier call resolves; without this, an older/slower response could
  // resolve after a newer one and overwrite fresher state with stale data.
  // Every setState call below that follows an `await` is guarded by
  // `isCurrent()`, which stays true only for the most recently started call.
  const requestIdRef = useRef(0);

  // Review finding (on-device QA, 2026-09-02): `loadHome()` used to blank
  // every field back to null/[] at the top of every call, including the
  // `useFocusEffect` refetch that fires on every tab revisit -- since React
  // Navigation keeps tab screens mounted (not remounted) across switches,
  // that meant a full spinner + blank flash on every single visit to Home,
  // not just cold app launch. `hasLoadedOnce` gates that: the blocking
  // spinner and the dedicated error screen only show before the first
  // successful load this session: once there is data on screen, a
  // background refresh (or a background failure) leaves it visible instead
  // of discarding it. This is intentionally session-lifetime only (no
  // AsyncStorage/cross-restart persistence) -- matches this codebase's
  // existing documented stance (services/progress.ts's cachedProgressPayload
  // comment) against a persistent cache for subscription/payment-adjacent
  // data. Every field below is set unconditionally on its own success path
  // rather than relying on a blanket reset, so a field that becomes newly
  // false/null on a real refetch (e.g. a plan lapsing) is still correctly
  // updated -- see the explicit `else` branches added below.
  const loadHome = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    const isCurrent = () => requestIdRef.current === requestId;

    if (!hasLoadedOnceRef.current) setLoading(true);
    setLoadError(false);
    // Story 30.4: the engagement read (and its one settle) is detached from the rest of Home like Rewards, never trips loadError, and never throws;
    // loadHome still waits for it at the very end so a pull to refresh spins until the card is current.
    let engagementDone: Promise<unknown> = Promise.resolve();
    let celebrationDone: Promise<void> = Promise.resolve();
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      if (!isCurrent()) return;
      const userId = sessionData.session?.user.id;
      if (!userId) {
        // Review finding: same reasoning as the subscriptionResult 'error'
        // branch below -- a session becoming invalid on a background
        // refetch must not silently leave stale, possibly trust-critical
        // data on screen past the first load.
        setLoadError(true);
        return;
      }

      const [userResult, gymResult, memberResult] = await Promise.all([
        supabase.from('users').select('display_name, photo_url').eq('id', userId).single(),
        supabase.from('gyms').select('charge_guests_per_session, timezone').single(),
        supabase
          .from('members')
          .select('id, gym_id')
          .eq('user_id', userId)
          .is('deactivated_at', null)
          .order('created_at', { ascending: false })
          .order('id', { ascending: false })
          .limit(1)
          .single(),
      ]);
      if (!isCurrent()) return;

      if (
        userResult.error ||
        !userResult.data ||
        gymResult.error ||
        !gymResult.data ||
        memberResult.error ||
        !memberResult.data
      ) {
        // Review finding: same reasoning as the subscriptionResult 'error'
        // branch below -- a member lookup failing on a background refetch
        // (e.g. the member is deactivated mid-session) must not silently
        // leave stale data on screen past the first load.
        setLoadError(true);
        return;
      }

      setDisplayName(userResult.data.display_name);
      setAvatarUrl(userResult.data.photo_url);
      markLoadedOnce();
      const engagementRead = loadEngagementForHome(userId, memberResult.data.gym_id, isCurrent);
      engagementDone = engagementRead;
      celebrationDone = loadCelebrationForHome(userId, memberResult.data.gym_id, isCurrent, engagementRead);

      // Story 4.15: shared with the Renew screen (services/subscriptions.ts)
      // -- same distinction onboarding/plan.tsx's loadPlan already makes
      // between "no subscription row at all" (a non-retryable state, not a
      // load failure) and a real load error.
      const subscriptionResult = await getOwnSubscriptionWithPlan(memberResult.data.id);
      if (!isCurrent()) return;
      if (subscriptionResult.kind === 'no_subscription') {
        setNoActivePlan(true);
        setSubscriptionStatus(null);
        setExpiryDate(null);
        setPlanName(null);
      } else if (subscriptionResult.kind === 'error') {
        // Review finding: a background refresh's subscription-status fetch
        // failing must not silently leave a stale status/expiry showing --
        // unlike the "nothing to show yet" case above, this specific field
        // is trust-critical (a member must never see a stale "Active" after
        // a real expiry), so it always surfaces the error screen, even past
        // the first load.
        setLoadError(true);
        return;
      } else {
        setNoActivePlan(false);
        setSubscriptionStatus(subscriptionResult.data.status);
        setExpiryDate(subscriptionResult.data.expiryDate);
        setPlanName(subscriptionResult.data.planName);
      }

      // Story 19.11: charging state + own paid-session rows. Best-effort and
      // non-blocking; never trips loadError. Local to Home: the check-in
      // screen's offline cache is refreshed by the offline-sync provider.
      const ctx: ChargingContext = {
        chargingEnabled: gymResult.data.charge_guests_per_session,
        planType: subscriptionResult.kind === 'ok' ? subscriptionResult.data.planType : null,
        planPrice: subscriptionResult.kind === 'ok' ? subscriptionResult.data.planPrice : null,
        planCurrency: subscriptionResult.kind === 'ok' ? subscriptionResult.data.planCurrency : null,
        subscriptionStatus: subscriptionResult.kind === 'ok' ? subscriptionResult.data.status : 'none',
        timezone: gymResult.data.timezone,
      };
      setChargingCtx(ctx);
      if (isChargedMember(ctx)) {
        try {
          // Server-side filter: only rows that matter (usable now, or the
          // one covering the gym-local day) so old history can't push them
          // out of the limit.
          const { data: sessionRows, error: sessionError } = await supabase
            .from('guest_sessions')
            .select(
              'usable_until, consumed_at, covered_day, voided_at, validity_mode, covered_kind, covered_attendance_id, covered_booking_id',
            )
            .eq('member_id', memberResult.data.id)
            .is('voided_at', null)
            .or(homeSessionsFilterNow(ctx.timezone))
            .order('usable_until', { ascending: true })
            .limit(50);
          if (isCurrent() && !sessionError && sessionRows) {
            setGuestSessionRows(
              sessionRows.map((r) => ({
                usableUntil: r.usable_until,
                consumedAt: r.consumed_at,
                coveredDay: r.covered_day,
                voidedAt: r.voided_at,
                validityMode: r.validity_mode === 'whole_day' || r.validity_mode === 'single_use' ? r.validity_mode : null,
                coveredKind: r.covered_kind === 'day' || r.covered_kind === 'visit' || r.covered_kind === 'class' ? r.covered_kind : null,
                coveredAttendanceId: r.covered_attendance_id,
                coveredBookingId: r.covered_booking_id,
              })),
            );
          }
        } catch {
          // Keep whatever is on screen.
        }
      } else if (isCurrent()) {
        setGuestSessionRows([]);
      }

      // Story 4.9 AC #3: check-ins and payments fetched in parallel, merged
      // into one tagged-union array, sorted by timestamp descending, capped
      // to the top RECENT_ACTIVITY_LIMIT -- still best-effort/non-blocking
      // (neither feed's own failure trips the outer loadError; both service
      // functions already return `[]` on any error, same contract as before).
      const [recentCheckIns, recentPayments] = await Promise.all([
        getRecentCheckIns(memberResult.data.id, RECENT_ACTIVITY_LIMIT),
        getRecentPayments(memberResult.data.id, RECENT_ACTIVITY_LIMIT),
      ]);
      if (!isCurrent()) return;
      setRecentActivity(mergeRecentActivity(recentCheckIns, recentPayments, RECENT_ACTIVITY_LIMIT));

      // Best-effort, non-blocking (Scope Note #2) -- `band === null` (no
      // capacity configured) and any RPC error are treated identically:
      // render nothing. Locally guarded (unlike `getRecentCheckIns`, which
      // already wraps itself) so an unexpected exception here can't
      // propagate to the outer catch and incorrectly trip `loadError`.
      try {
        const { band } = await getOccupancyBand();
        if (isCurrent()) setOccupancyBand(band);
      } catch {
        if (isCurrent()) setOccupancyBand(null);
      }

      // Story 20.6: Rewards card data. Detached so a slow read never delays the
      // rest of Home; getOwnLoyalty never throws and returns null on any
      // failure or a suspended gym -- the card is simply left out.
      void getOwnLoyalty(memberResult.data.id)
        .then((rewards) => {
          if (isCurrent()) setRewardsData(rewards);
        })
        .catch(() => {
          if (isCurrent()) setRewardsData(null);
        });

      // Story 4.15 (AC #2/#3): also best-effort/non-blocking -- never throws
      // (services/payments.ts's own contract), so no local try/catch needed.
      const connected = await getGymTaraMoneyConnectionStatus();
      if (isCurrent()) setTaraMoneyConnected(connected);

      // Story 12.4 (AC #1): best-effort, non-blocking -- locally guarded
      // (unlike getRecentCheckIns, which already wraps itself) so a failure
      // here can't propagate to the outer catch and incorrectly trip
      // loadError. Unlike listMyClassBookings()'s own Classes-tab contract
      // (null on error), Home treats any failure identically to "no
      // upcoming classes": render nothing.
      try {
        const bookings = await listMyClassBookings();
        if (isCurrent()) setUpcomingClasses(upcomingClassesForHome(bookings ?? [], UPCOMING_CLASSES_LIMIT));
      } catch {
        if (isCurrent()) setUpcomingClasses([]);
      }

      // Story 13.3: best-effort, non-blocking, same discipline as the
      // upcomingClasses fetch above -- a lightweight existence check (just
      // the plan name), not the full exercise list workout-plan.tsx itself
      // fetches on its own mount.
      try {
        const { data: plan } = await supabase
          .from('workout_plans')
          .select('name')
          .eq('member_id', memberResult.data.id)
          .maybeSingle();
        if (isCurrent()) setWorkoutPlanName(plan?.name ?? null);
      } catch {
        if (isCurrent()) setWorkoutPlanName(null);
      }

      // Story 6.7 (AC #3): also best-effort/non-blocking -- never throws
      // (services/notificationHistory.ts's own contract), same pattern as
      // taraMoneyConnected above.
      const unreadCount = await getUnreadNotificationCount(memberResult.data.id);
      if (isCurrent()) {
        setUnreadNotificationCount(unreadCount);
        setLastUpdatedAt(Date.now());
      }
    } catch {
      if (isCurrent() && !hasLoadedOnceRef.current) setLoadError(true);
    } finally {
      if (isCurrent()) setLoading(false);
    }
    await Promise.all([engagementDone, celebrationDone]);
  }, [loadEngagementForHome, loadCelebrationForHome]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await loadHome();
    } finally {
      setRefreshing(false);
    }
  }, [loadHome]);

  // Story 4.15: refetches whenever this tab regains focus (not just on
  // mount) -- returning from the Renew screen after a successful renewal
  // needs the badge/expiry/CTA to update without a manual pull-to-refresh,
  // and expo-router keeps tab screens mounted across navigation, so a plain
  // mount-only effect would never re-run on its own.
  useFocusEffect(
    useCallback(() => {
      void loadHome();
    }, [loadHome]),
  );

  return {
    // Offline sync, as Home shows it.
    pendingCheckInCount,
    sessionDenials,
    dismissSessionDenials,
    // The engagement read the streak line draws from.
    engagementView,
    engagementRow,
    // Load state.
    loading,
    loadError,
    hasLoadedOnce,
    lastUpdatedAt,
    // The connectivity flag the offline sync provider already holds (Home shows "You're offline" when nothing ever loaded).
    isConnected,
    refreshing,
    loadHome,
    handleRefresh,
    // Member, gym and plan.
    displayName,
    avatarUrl,
    gymName,
    gymLogoUrl,
    noActivePlan,
    subscriptionStatus,
    expiryDate,
    planName,
    chargingCtx,
    guestSessionRows,
    // Best-effort, non-blocking reads.
    recentActivity,
    occupancyBand,
    rewardsData,
    taraMoneyConnected,
    upcomingClasses,
    workoutPlanName,
    unreadNotificationCount,
  };
}
