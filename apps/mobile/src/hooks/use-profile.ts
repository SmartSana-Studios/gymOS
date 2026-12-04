import { profileSetupSchema } from '@gymos/types';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

import { TOAST_MS, useFocusToast } from '@/hooks/use-focus-toast';
import { useBadgeRows } from '@/hooks/use-badges';
import { useLeaderboardNotice } from '@/hooks/use-leaderboard-notice';
import { useSession } from '@/hooks/use-session';
import type { MobileLocale } from '@/lib/i18n';
import { noteLanguageSynced } from '@/lib/languageSyncDefaults';
import { openPhotoPicker, pickPhoto, uploadPhoto } from '@/lib/photo-upload';
import { supabase } from '@/lib/supabase';
import { myVisitsRowAfterRead, myVisitsRowFromCache } from '@/lib/calendarView';
import { buildAnonymousRowView, buildNoticeView, decideToggle, gateFromResult, mayKeepSettingsCopy, profileSettingsPlan, readLeaderboardCache, settingsAfterNotice, settingsAfterToggle, settingsFromDeviceCopy, writeLeaderboardSettings } from '@/lib/leaderboardView';
import { useOfflineSync } from '@/lib/offline-sync-context';
import { profileEditView } from '@/lib/profileEdit';
import { profileStats, streakWeeksAfterRead } from '@/lib/profileStats';
import { profileGoalValue } from '@/lib/weeklyGoalSheet';
import { readEngagementCache } from '@/lib/weeklyRing';
import { buildStreakReminderRow, streakReminderAfterToggle } from '@/lib/streakReminder';
import { getMemberPreferences, getStreakReminderHour, updateMemberPreferences } from '@/services/notificationPreferences';
import { appVersion } from '@/lib/appVersionDefaults';
import { clearBadgesCache, earnedCount, profileBadgesValue } from '@/lib/badgesView';
import { clearShown } from '@/lib/celebrationView';
import { clearCachedProgressPayload } from '@/services/progress';
import { clearShieldNotices } from '@/services/shieldNotices';
import { clearCachedWorkoutPlan } from '@/services/workoutPlan';
import { getMyEngagement } from '@/services/engagement';
import { getMyLeaderboardSettings, setLeaderboardVisibility, type LeaderboardSettings } from '@/services/leaderboard';
import { getMyWeeklyGoal, type WeeklyGoal } from '@/services/weeklyGoal';

// Narrows the untyped embedded-select response, same discipline as
// onboarding/plan.tsx's `isSubscriptionRow` (Review finding there) -- a
// shape mismatch falls through to the existing loadError handling instead
// of masking itself as a generic failure with no signal.
interface PlanNameRow {
  plans: { name: string } | null;
}
function isPlanNameRow(value: unknown): value is PlanNameRow {
  if (!value || typeof value !== 'object') return false;
  const row = value as Record<string, unknown>;
  return typeof row.plans === 'object';
}

/** Story 36.1: everything Profile loads, saves and toggles, moved out of `app/(tabs)/profile.tsx` as the same text with no change of behaviour. The screen composes
 * (it keeps the router, the safe-area insets and the gym accent); the presentation is in `components/profile/*` and the edit dirty check is the pure `lib/profileEdit.ts`.
 *
 * MA-12. On mount, resolves the caller's own `users` row
 * (`self_read_own_user`), gym name (`"read own gym"`, scoped via JWT claim,
 * no explicit gym_id filter needed -- Story 2.8 Scope Note #1), and current
 * plan name via the same member-id tie-break + active-subscription->plan
 * join pattern onboarding/plan.tsx's `loadPlan` already uses (Story 2.7
 * Scope Note #3), but only needs `plans.name`. */
export function useProfile() {
  const { t, i18n } = useTranslation();
  const mountedRef = useRef(true);
  const saveErrorTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    // Set on every run: React re-runs effects on a mounted screen (a live code update does), and a flag left false makes every later load return early.
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (saveErrorTimerRef.current) clearTimeout(saveErrorTimerRef.current);
    };
  }, []);

  const [userId, setUserId] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState<string | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [phone, setPhone] = useState<string | null>(null);
  const [gymName, setGymName] = useState<string | null>(null);
  // Story 36.2 (UX-DR184): the gym's logo address from the same `gyms` read, for the 24-pt mark on the avatar's corner.
  const [gymLogoUrl, setGymLogoUrl] = useState<string | null>(null);
  const [planName, setPlanName] = useState<string | null>(null);
  const [noActivePlan, setNoActivePlan] = useState(false);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editPhotoUri, setEditPhotoUri] = useState<string | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const [editSubmitting, setEditSubmitting] = useState(false);

  const [langPending, setLangPending] = useState(false);

  const [memberId, setMemberId] = useState<string | null>(null);
  const [quietGymAlertsOptedOut, setQuietGymAlertsOptedOut] = useState(false);
  const [classReminderOptedOut, setClassReminderOptedOut] = useState(false);
  const [quietGymAlertsPending, setQuietGymAlertsPending] = useState(false);
  const [classReminderPending, setClassReminderPending] = useState(false);
  // Story 31.2 (FR-233): the streak reminder (N-08) off-switch, the hour the server's window opens (null = unread, the helper line is then left out)
  // and the existing toast element carrying a failed save.
  const [streakReminderOptedOut, setStreakReminderOptedOut] = useState(false);
  const [streakReminderPending, setStreakReminderPending] = useState(false);
  const [streakReminderHour, setStreakReminderHour] = useState<number | null>(null);
  const [saveErrorToast, setSaveErrorToast] = useState<string | null>(null);
  const [notificationsLoadError, setNotificationsLoadError] = useState(false);

  const [logEntrySheetVisible, setLogEntrySheetVisible] = useState(false);

  // Story 30.1 (FR-219): the Training card's weekly goal, re-read whenever the screen takes focus (the /goal sheet closes onto it), and the
  // one-shot toast the sheet leaves behind.
  const [weeklyGoal, setWeeklyGoal] = useState<WeeklyGoal | null>(null);
  // Story 30.5: the "My visits" row opens the calendar, so it shows only while the engagement area is on for this member (the operator has set the
  // release week). Home's device copy of the row answers first (so the row shows offline and does not pop in), the live read then confirms or turns it
  // off, and a failed read leaves what is showing: a dark area (no copy, or a copy that says disabled) looks exactly as it did before.
  const { session, gymId } = useSession();
  const sessionUserId = session?.user.id ?? null;
  const [engagementEnabled, setEngagementEnabled] = useState(false);
  // Story 36.2: the settled streak from the `getMyEngagement` result this screen already reads (the stat strip); null when no run is active.
  const [streakWeeks, setStreakWeeks] = useState<number | null>(null);
  // Story 30.6 (MA-12, FR-227): the Anonymous row of the Training card. The settings are read only while the engagement area is on (a dark area calls
  // no leaderboard function), the toggle shows the stored choice, and turning it off while the first-open notice is unseen opens the notice instead.
  const { isConnected } = useOfflineSync();
  const [leaderboardSettings, setLeaderboardSettings] = useState<LeaderboardSettings | null>(null);
  const [anonymousPending, setAnonymousPending] = useState(false);
  // Read by the focus effect: a settings read that returns during a save must not overwrite the optimistic value.
  const anonymousPendingRef = useRef(false);
  const [noticeOpen, setNoticeOpen] = useState(false);
  // The same first-open notice as /leaderboard, in a full-screen modal. Choosing saves; leaving (header back, Android back) closes it and marks nothing.
  const notice = useLeaderboardNotice(
    useCallback(
      async (_choice, outcome) => {
        const current = leaderboardSettings;
        if (!current) return;
        // A written hide stands even when the mark failed (hidden and un-noticed, never named); the notice is chosen on only when the whole choice succeeded.
        const after = settingsAfterNotice(current, outcome);
        setLeaderboardSettings(after);
        if (outcome.ok) {
          if (sessionUserId && gymId && mayKeepSettingsCopy(after)) void writeLeaderboardSettings(sessionUserId, gymId, { hidden: after.hidden, ownLabel: after.ownLabel });
          setNoticeOpen(false);
        }
      },
      [leaderboardSettings, sessionUserId, gymId],
    ),
  );
  const toast = useFocusToast();

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      void getMyWeeklyGoal().then((result) => {
        if (!cancelled && result.status === 'success') setWeeklyGoal(result.goal);
      });
      let liveAnswered = false;
      if (sessionUserId && gymId) {
        void readEngagementCache(sessionUserId, gymId).then((cached) => {
          if (!cancelled && !liveAnswered) setEngagementEnabled(myVisitsRowFromCache(cached));
        });
      }
      void getMyEngagement().then(async (result) => {
        liveAnswered = true;
        if (!cancelled) setEngagementEnabled((current) => myVisitsRowAfterRead(current, result));
        if (!cancelled) setStreakWeeks((current) => streakWeeksAfterRead(current, result));
        // One pure plan (lib/leaderboardView.ts): read the settings only when the area is on, clear the row when it is dark, and when the read failed use the
        // device copy of the settings only if the device copy of the engagement row says the area is on.
        const gate = gateFromResult(result);
        const deviceCopy = gate === 'unknown' && sessionUserId && gymId ? await readEngagementCache(sessionUserId, gymId) : null;
        if (cancelled) return;
        const plan = profileSettingsPlan(gate, myVisitsRowFromCache(deviceCopy));
        // A read that returns while a toggle save is pending must not undo the optimistic flip: the save's own result decides.
        const commitSettings = (next: LeaderboardSettings | null) => {
          if (!anonymousPendingRef.current) setLeaderboardSettings(next);
        };
        if (plan === 'clear') {
          commitSettings(null);
        } else if (plan === 'read') {
          const settings = await getMyLeaderboardSettings();
          if (cancelled) return;
          if (settings.status === 'success') commitSettings(settings.settings);
          else if (settings.status === 'unavailable') commitSettings(null);
          else if (sessionUserId && gymId) {
            // A failed read: the device copy (it exists only once the notice was chosen on) keeps the row; with none, the row stays as it was.
            const copy = settingsFromDeviceCopy(await readLeaderboardCache(sessionUserId, gymId));
            if (!cancelled && copy && !anonymousPendingRef.current) setLeaderboardSettings((current) => current ?? copy);
          }
        } else if (plan === 'device' && sessionUserId && gymId) {
          const copy = settingsFromDeviceCopy(await readLeaderboardCache(sessionUserId, gymId));
          if (!cancelled && copy && !anonymousPendingRef.current) setLeaderboardSettings((current) => current ?? copy);
        }
      });
      return () => {
        cancelled = true;
      };
    }, [sessionUserId, gymId]),
  );

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    setNoActivePlan(false);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const uid = sessionData.session?.user.id;
      if (!uid) {
        if (mountedRef.current) setLoadError(true);
        return;
      }
      if (mountedRef.current) setUserId(uid);

      const [userResult, gymResult, memberResult] = await Promise.all([
        supabase.from('users').select('display_name, photo_url, phone').eq('id', uid).single(),
        supabase.from('gyms').select('name, logo_url').single(),
        supabase
          .from('members')
          .select('id')
          .eq('user_id', uid)
          .is('deactivated_at', null)
          .order('created_at', { ascending: false })
          .order('id', { ascending: false })
          .limit(1)
          .single(),
      ]);

      if (!mountedRef.current) return;

      if (userResult.error || !userResult.data || gymResult.error || !gymResult.data) {
        setLoadError(true);
        return;
      }

      setDisplayName(userResult.data.display_name);
      setPhotoUrl(userResult.data.photo_url);
      setPhone(userResult.data.phone);
      setGymName(gymResult.data.name);
      setGymLogoUrl(gymResult.data.logo_url);

      // PGRST116 = PostgREST's "no rows" code for `.single()` -- a member
      // with no currently-active membership row is a distinct, non-retryable
      // state (no plan to show), not a load failure.
      if (memberResult.error?.code === 'PGRST116') {
        setNoActivePlan(true);
        return;
      }
      if (memberResult.error || !memberResult.data) {
        setLoadError(true);
        return;
      }

      const resolvedMemberId = memberResult.data.id;
      if (mountedRef.current) setMemberId(resolvedMemberId);

      // Preferences load only depends on the member row existing (guaranteed
      // by migration 0047's auto-create trigger), not on an active
      // subscription -- fetched alongside subscription rather than gated
      // behind noActivePlan (Story 6.4 AC #2).
      const [subscriptionResult, preferences, reminderHour] = await Promise.all([
        // Same PGRST116 distinction as above -- a member with no active
        // subscription is a distinct, non-retryable state from a real
        // network/connectivity failure (same distinction onboarding/plan.tsx's
        // loadPlan already makes).
        supabase
          .from('subscriptions')
          .select('plans(name)')
          .eq('member_id', resolvedMemberId)
          .eq('status', 'active')
          .order('created_at', { ascending: false })
          .limit(1)
          .single(),
        getMemberPreferences(resolvedMemberId),
        getStreakReminderHour(),
      ]);

      if (!mountedRef.current) return;

      if (subscriptionResult.error?.code === 'PGRST116') {
        setNoActivePlan(true);
      } else if (
        subscriptionResult.error ||
        !isPlanNameRow(subscriptionResult.data) ||
        !subscriptionResult.data.plans
      ) {
        setLoadError(true);
        return;
      } else {
        setPlanName(subscriptionResult.data.plans.name);
      }

      // A notifications-load failure is isolated to its own section (inline
      // retry) rather than failing the whole profile -- this is an inert,
      // non-critical feature (Story 6.4 AC #5), unlike the user/gym/member
      // fetches above which are load-bearing for the rest of the screen.
      if (preferences) {
        setNotificationsLoadError(false);
        setQuietGymAlertsOptedOut(preferences.quietGymAlertsOptedOut);
        setClassReminderOptedOut(preferences.classReminderOptedOut);
        setStreakReminderOptedOut(preferences.streakReminderOptedOut);
        setStreakReminderHour(reminderHour);
      } else {
        setNotificationsLoadError(true);
      }
    } catch {
      if (mountedRef.current) setLoadError(true);
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  function handleStartEdit() {
    setEditName(displayName ?? '');
    setEditPhotoUri(null);
    setEditError(null);
    setEditing(true);
  }

  function handleCancelEdit() {
    setEditing(false);
    setEditError(null);
    setEditPhotoUri(null);
  }

  function handleOpenPhotoPicker() {
    openPhotoPicker(handlePickPhoto, t);
  }

  async function handlePickPhoto(source: 'camera' | 'library') {
    const result = await pickPhoto(source);
    if ('error' in result) {
      if (result.error === 'permission_denied') {
        setEditError(t('onboarding.profile.errorPhotoPermissionDenied'));
      } else if (result.error === 'too_large') {
        setEditError(t('onboarding.profile.errorPhotoTooLarge'));
      } else {
        setEditError(t('onboarding.profile.errorPhotoUploadFailed'));
      }
      return;
    }
    if ('canceled' in result) return;
    setEditError(null);
    setEditPhotoUri(result.uri);
  }

  async function handleSaveProfile() {
    if (!userId) return;
    const trimmedName = editName.trim();
    if (trimmedName.length > 100) {
      setEditError(t('onboarding.profile.errorNameTooLong'));
      return;
    }

    setEditSubmitting(true);
    setEditError(null);
    try {
      let nextPhotoUrl = photoUrl;
      if (editPhotoUri) {
        const uploaded = await uploadPhoto(userId, editPhotoUri);
        if (!uploaded) {
          setEditError(t('onboarding.profile.errorPhotoUploadFailed'));
          return;
        }
        nextPhotoUrl = uploaded;
      }

      const parsed = profileSetupSchema.safeParse({ displayName: trimmedName, photoUrl: nextPhotoUrl });
      if (!parsed.success) {
        setEditError(t('profile.errorSaveFailed'));
        return;
      }

      // `.select()` + row-count check (Story 2.7's review-fixed discipline
      // for self-writes) -- a zero-row update returns `error: null` under
      // PostgREST and must not be silently treated as success.
      const { data, error } = await supabase
        .from('users')
        .update({ display_name: parsed.data.displayName, photo_url: parsed.data.photoUrl ?? null })
        .eq('id', userId)
        .select('id');

      if (error || !data || data.length === 0) {
        setEditError(t('profile.errorSaveFailed'));
        return;
      }

      setDisplayName(parsed.data.displayName);
      setPhotoUrl(parsed.data.photoUrl ?? null);
      setEditPhotoUri(null);
      setEditing(false);
    } catch {
      setEditError(t('profile.errorSaveFailed'));
    } finally {
      setEditSubmitting(false);
    }
  }

  // Exact optimistic-update/rollback shape as
  // apps/dashboard/components/shared/LanguageToggle.tsx's `handleChange` --
  // referenced directly rather than reinvented for mobile (Story 2.8 Task
  // 4). No separate error toast: the toggle visually reverting is the
  // user-visible feedback on a failed persist.
  async function handleLanguageChange(code: MobileLocale) {
    if (code === i18n.language || langPending || !userId) return;
    const previous = i18n.language;
    setLangPending(true);
    void i18n.changeLanguage(code);
    try {
      const { error } = await supabase.from('users').update({ preferred_language: code }).eq('id', userId);
      if (error) {
        void i18n.changeLanguage(previous);
        return;
      }
      // The write landed: note it, so the next start does not copy the same language again (lib/languageSync.ts).
      void noteLanguageSynced(userId, code);
    } finally {
      if (mountedRef.current) setLangPending(false);
    }
  }

  // Same optimistic-update/rollback shape as handleLanguageChange above --
  // no separate error toast, the toggle visually reverting is the
  // user-visible feedback on a failed persist (Story 6.4 AC #3). Each row
  // has its own pending flag (not a single shared one) so toggling one
  // category doesn't visually disable the other while its write is in
  // flight -- confirmed on-device that a shared flag made the untouched
  // switch look like it was reacting too.
  async function handleToggleQuietGymAlerts() {
    if (quietGymAlertsPending || !memberId) return;
    const previous = quietGymAlertsOptedOut;
    setQuietGymAlertsPending(true);
    setQuietGymAlertsOptedOut(!previous);
    try {
      const ok = await updateMemberPreferences(memberId, { quietGymAlertsOptedOut: !previous });
      if (!ok && mountedRef.current) setQuietGymAlertsOptedOut(previous);
    } finally {
      if (mountedRef.current) setQuietGymAlertsPending(false);
    }
  }

  async function handleToggleClassReminder() {
    if (classReminderPending || !memberId) return;
    const previous = classReminderOptedOut;
    setClassReminderPending(true);
    setClassReminderOptedOut(!previous);
    try {
      const ok = await updateMemberPreferences(memberId, { classReminderOptedOut: !previous });
      if (!ok && mountedRef.current) setClassReminderOptedOut(previous);
    } finally {
      if (mountedRef.current) setClassReminderPending(false);
    }
  }

  // Story 31.2 (FR-233): the Streak reminder toggle. Optimistic flip, saved at once, with its own pending flag; a failed save puts the previous
  // value back (lib/streakReminder.ts decides) and shows the existing toast element with the profile's save-failed message.
  async function handleToggleStreakReminder() {
    if (streakReminderPending || !memberId) return;
    const previous = streakReminderOptedOut;
    setStreakReminderPending(true);
    setStreakReminderOptedOut(!previous);
    try {
      const saved = await updateMemberPreferences(memberId, { streakReminderOptedOut: !previous });
      const after = streakReminderAfterToggle(previous, saved);
      if (!mountedRef.current) return;
      setStreakReminderOptedOut(after.optedOut);
      if (after.showError) {
        if (saveErrorTimerRef.current) clearTimeout(saveErrorTimerRef.current);
        setSaveErrorToast(t('profile.errorSaveFailed'));
        saveErrorTimerRef.current = setTimeout(() => setSaveErrorToast(null), TOAST_MS);
      }
    } finally {
      if (mountedRef.current) setStreakReminderPending(false);
    }
  }

  // Story 30.6 (FR-227): the Anonymous toggle shows the stored choice (on = hidden). On saves at once, optimistic, reverted on failure, with its own
  // pending flag; off while the notice is unseen saves nothing and opens the notice.
  async function handleToggleAnonymous(nextHidden: boolean) {
    const current = leaderboardSettings;
    if (!current || anonymousPending || !isConnected) return;
    if (decideToggle(nextHidden, current.noticeSeen) === 'openNotice') {
      notice.reset();
      setNoticeOpen(true);
      return;
    }
    anonymousPendingRef.current = true;
    setAnonymousPending(true);
    setLeaderboardSettings(settingsAfterToggle(current, nextHidden, true));
    try {
      const result = await setLeaderboardVisibility(nextHidden);
      const ok = result.status === 'success';
      // The save's own result decides: the new choice on success, the previous one (the optimistic flip reverted) on failure.
      const after = settingsAfterToggle(current, nextHidden, ok);
      if (mountedRef.current) setLeaderboardSettings(after);
      // The device copy is written only for a member who has chosen on the notice (every reader treats a copy as noticeSeen: true).
      if (ok && sessionUserId && gymId && mayKeepSettingsCopy(after)) void writeLeaderboardSettings(sessionUserId, gymId, { hidden: after.hidden, ownLabel: after.ownLabel });
    } finally {
      anonymousPendingRef.current = false;
      if (mountedRef.current) setAnonymousPending(false);
    }
  }

  async function handleRetryNotifications() {
    if (!memberId) return;
    const [preferences, reminderHour] = await Promise.all([getMemberPreferences(memberId), getStreakReminderHour()]);
    if (!mountedRef.current) return;
    if (preferences) {
      setNotificationsLoadError(false);
      setQuietGymAlertsOptedOut(preferences.quietGymAlertsOptedOut);
      setClassReminderOptedOut(preferences.classReminderOptedOut);
      setStreakReminderOptedOut(preferences.streakReminderOptedOut);
      setStreakReminderHour(reminderHour);
    }
  }

  function handleLogOut() {
    Alert.alert(t('profile.logOutConfirmTitle'), undefined, [
      {
        text: t('profile.logOut'),
        style: 'destructive',
        onPress: () => {
          // Review finding: clears the Progress screen's in-memory cache so
          // a different member signing in on the same device never sees a
          // prior member's cached weight/measurements/photos.
          clearCachedProgressPayload();
          void clearShown();
          void clearBadgesCache();
          void clearShieldNotices();
          clearCachedWorkoutPlan();
          void supabase.auth.signOut().then((result) => { if (result?.error) Alert.alert(t('profile.errorSaveFailed')); }).catch(() => Alert.alert(t('profile.errorSaveFailed')));
        },
      },
      { text: t('common.cancel'), style: 'cancel' },
    ]);
  }

  const streakReminderRow = buildStreakReminderRow({
    optedOut: streakReminderOptedOut,
    pending: streakReminderPending,
    hour: streakReminderHour,
    language: i18n.language,
    t,
  });
  const goalRowValue = weeklyGoal ? profileGoalValue(weeklyGoal, t, i18n.language === 'fr' ? 'fr' : 'en') : null;
  const goalRowLabel = goalRowValue ? `${t('engage.profile.goal.row')}, ${goalRowValue}` : null;
  // Story 31.3 (MA-12): the Badges row's "2 of 5", from the device copy and one read per focus; hidden with the rest of the area while it is dark.
  const badgeRows = useBadgeRows(engagementEnabled, isConnected, session?.user.id ?? null, gymId);
  const badgesRowValue = profileBadgesValue(badgeRows, t);
  const badgesRowLabel = badgesRowValue ? `${t('engage.profile.badges.row')}, ${badgesRowValue}` : t('engage.profile.badges.row');

  const { displayPhotoUri, canSave: canSaveEdit } = profileEditView({ editing, editName, editPhotoUri, displayName, photoUrl, submitting: editSubmitting });

  // Story 36.2: the stat strip (empty unless the engagement area is on and a value exists), the one line under the Anonymous switch while offline, the version line and
  // whether the edit error is the photo-permission sentence (derived, so `handlePickPhoto` is not edited).
  const stats = profileStats({
    engagementEnabled,
    streakWeeks,
    goalDays: weeklyGoal?.currentGoal ?? null,
    badgesEarned: badgeRows ? earnedCount(badgeRows) : null,
    t,
  });
  const anonymousOfflineReason = isConnected ? undefined : t('profile.anonymousOffline');
  const version = appVersion();
  const photoPermissionDenied = editing && editError === t('onboarding.profile.errorPhotoPermissionDenied');

  // The Anonymous row's view (null while the settings are unread, which is also what hides the row) and the first-open notice's view (the same words as /leaderboard).
  const anonymousRow = leaderboardSettings ? buildAnonymousRowView({ settings: leaderboardSettings, pending: anonymousPending, connected: isConnected, t }) : null;
  const noticeView = leaderboardSettings
    ? buildNoticeView({ ownLabel: leaderboardSettings.ownLabel, gymName, busy: notice.busy, failed: notice.failed, connected: isConnected, t })
    : null;

  return {
    // Load and identity.
    loading,
    loadError,
    loadProfile,
    displayName,
    gymName,
    gymLogoUrl,
    planName,
    noActivePlan,
    phone,
    displayPhotoUri,
    memberId,
    // Edit in place.
    editing,
    editName,
    setEditName,
    editError,
    photoPermissionDenied,
    editSubmitting,
    canSaveEdit,
    handleStartEdit,
    handleCancelEdit,
    handleOpenPhotoPicker,
    handlePickPhoto,
    handleSaveProfile,
    // Language.
    language: i18n.language,
    langPending,
    handleLanguageChange,
    // Training rows.
    goalRowValue,
    goalRowLabel,
    engagementEnabled,
    stats,
    badgesRowValue,
    badgesRowLabel,
    anonymousRow,
    anonymousOfflineReason,
    handleToggleAnonymous,
    // The first-open notice.
    noticeOpen,
    noticeView,
    closeNotice: () => setNoticeOpen(false),
    chooseNotice: (choice: Parameters<typeof notice.choose>[0]) => void notice.choose(choice),
    // Notifications.
    notificationsLoadError,
    quietGymAlertsOptedOut,
    quietGymAlertsPending,
    classReminderOptedOut,
    classReminderPending,
    streakReminderRow,
    handleToggleQuietGymAlerts,
    handleToggleClassReminder,
    handleToggleStreakReminder,
    handleRetryNotifications,
    // The Log entry sheet, the toast and log out.
    logEntrySheetVisible,
    openLogEntry: () => setLogEntrySheetVisible(true),
    closeLogEntry: () => setLogEntrySheetVisible(false),
    toastMessage: saveErrorToast ?? toast,
    handleLogOut,
    version,
  };
}
