import { profileSetupSchema } from '@gymos/types';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Alert, Image, Modal, Pressable, ScrollView, StyleSheet, Switch, TextInput, View } from 'react-native';
import { MaterialIcons } from '@react-native-vector-icons/material-icons';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppearanceControl } from '@/components/AppearanceControl';
import { LeaderboardNotice } from '@/components/LeaderboardNotice';
import { LogEntrySheet } from '@/components/LogEntrySheet';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { IconChip } from '@/components/ui/IconChip';
import { ListItem } from '@/components/ui/ListItem';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { useSession } from '@/hooks/use-session';
import { useTheme } from '@/hooks/use-theme';
import { useGymAccentColor } from '@/hooks/use-gym-accent-color';
import { TOAST_MS, useFocusToast } from '@/hooks/use-focus-toast';
import { useBadgeRows } from '@/hooks/use-badges';
import { useLeaderboardNotice } from '@/hooks/use-leaderboard-notice';
import { getContrastTextColor } from '@/lib/color-contrast';
import type { MobileLocale } from '@/lib/i18n';
import { noteLanguageSynced } from '@/lib/languageSyncDefaults';
import { openPhotoPicker, pickPhoto, uploadPhoto } from '@/lib/photo-upload';
import { supabase } from '@/lib/supabase';
import { myVisitsRowAfterRead, myVisitsRowFromCache } from '@/lib/calendarView';
import { buildAnonymousRowView, buildNoticeView, decideToggle, gateFromResult, mayKeepSettingsCopy, profileSettingsPlan, readLeaderboardCache, settingsAfterNotice, settingsAfterToggle, settingsFromDeviceCopy, writeLeaderboardSettings } from '@/lib/leaderboardView';
import { useOfflineSync } from '@/lib/offline-sync-context';
import { profileGoalValue } from '@/lib/weeklyGoalSheet';
import { readEngagementCache } from '@/lib/weeklyRing';
import { buildStreakReminderRow, streakReminderAfterToggle } from '@/lib/streakReminder';
import { getMemberPreferences, getStreakReminderHour, updateMemberPreferences } from '@/services/notificationPreferences';
import { clearBadgesCache, profileBadgesValue } from '@/lib/badgesView';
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

/** MA-12. On mount, resolves the caller's own `users` row
 * (`self_read_own_user`), gym name (`"read own gym"`, scoped via JWT claim,
 * no explicit gym_id filter needed -- Story 2.8 Scope Note #1), and current
 * plan name via the same member-id tie-break + active-subscription->plan
 * join pattern onboarding/plan.tsx's `loadPlan` already uses (Story 2.7
 * Scope Note #3), but only needs `plans.name`. */
export default function ProfileScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const accent = useGymAccentColor();
  const mountedRef = useRef(true);
  const saveErrorTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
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
        supabase.from('gyms').select('name').single(),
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

  function renderAnonymousRow() {
    if (!leaderboardSettings) return null;
    const row = buildAnonymousRowView({ settings: leaderboardSettings, pending: anonymousPending, connected: isConnected, t });
    return (
      <View style={[styles.goalRow, styles.rowDivider, { borderTopColor: theme.border }]}>
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <IconChip icon="visibility-off" tint="primary" />
        </View>
        <View style={styles.goalRowText}>
          <ThemedText type="smallBold">{row.label}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {row.helper}
          </ThemedText>
          <Pressable accessibilityRole="link" onPress={() => router.push('/leaderboard')} hitSlop={Spacing.one}>
            <ThemedText type="link">{row.linkLabel}</ThemedText>
          </Pressable>
        </View>
        <Switch
          accessibilityRole="switch"
          accessibilityLabel={row.accessibilityLabel}
          accessibilityState={{ checked: row.checked, disabled: row.disabled }}
          disabled={row.disabled}
          value={row.checked}
          onValueChange={(next) => void handleToggleAnonymous(next)}
        />
      </View>
    );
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
          void supabase.auth.signOut().catch(() => Alert.alert(t('profile.errorSaveFailed')));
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

  const displayPhotoUri = editing ? (editPhotoUri ?? photoUrl) : photoUrl;
  const isDirty = editName.trim() !== (displayName ?? '') || editPhotoUri !== null;
  const canSaveEdit = isDirty && editName.trim().length > 0 && !editSubmitting;

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: insets.bottom + BottomTabInset + Spacing.three },
          ]}>
          <ThemedText type="subtitle">{t('profile.title')}</ThemedText>

          {loading && <ActivityIndicator style={styles.loadingIndicator} />}

        {!loading && loadError && (
          <Card style={styles.card}>
            <ThemedText type="small" style={styles.error}>
              {t('profile.errorLoadFailed')}
            </ThemedText>
            <Pressable accessibilityRole="button" onPress={() => void loadProfile()}>
              <ThemedText type="link">{t('common.tryAgain')}</ThemedText>
            </Pressable>
          </Card>
        )}

        {!loading && !loadError && (
          <>
            <Pressable
              accessibilityRole={editing ? 'button' : undefined}
              disabled={!editing}
              onPress={handleOpenPhotoPicker}
              style={[styles.avatar, { backgroundColor: theme.surfaceElevated }]}>
              {displayPhotoUri ? (
                <Image source={{ uri: displayPhotoUri }} style={styles.avatarImage} />
              ) : editing ? (
                <ThemedText type="small" style={styles.avatarPlaceholderText}>
                  {t('onboarding.profile.addPhoto')}
                </ThemedText>
              ) : null}
            </Pressable>

            <ThemedText type="subtitle" style={styles.centered}>
              {displayName}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary" style={styles.centered}>
              {gymName} · {noActivePlan ? t('profile.noActivePlan') : planName}
            </ThemedText>

            <Card variant="flat">
              <ListItem
                icon="person"
                tint="primary"
                title={t(editing ? 'common.cancel' : 'profile.editProfile')}
                meta={editing ? '×' : '→'}
                onPress={editing ? handleCancelEdit : handleStartEdit}
              />

              {editing && (
                <View style={styles.editSection}>
                  <ThemedText type="small">{t('onboarding.profile.nameLabel')}</ThemedText>
                  <TextInput
                    value={editName}
                    onChangeText={setEditName}
                    autoCapitalize="words"
                    placeholderTextColor={theme.textSecondary}
                    style={[styles.nameInput, { borderColor: theme.border, color: theme.text }]}
                  />

                  <ThemedText
                    type="small"
                    themeColor="textSecondary"
                    accessibilityLabel={`${phone}. ${t('profile.phoneNotEditable')}`}>
                    {phone}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {t('profile.phoneNotEditable')}
                  </ThemedText>

                  {editError && (
                    <ThemedText type="small" style={styles.error}>
                      {editError}
                    </ThemedText>
                  )}

                  <View style={styles.saveButton}>
                    <Button
                      label={t('common.save')}
                      disabled={!canSaveEdit}
                      loading={editSubmitting}
                      onPress={handleSaveProfile}
                    />
                  </View>
                </View>
              )}

              {/* Story 12.4: completes Story 10.3's explicitly deferred
                  History->Profile-row move -- the tab-bar's own `history`
                  trigger is removed in this same story, this row is its
                  replacement entry point. */}
              <View style={[styles.rowDivider, { borderTopColor: theme.border }]}>
                <ListItem
                  icon="history"
                  tint="primary"
                  title={t('profile.history')}
                  meta="→"
                  onPress={() => router.push('/history')}
                />
              </View>

              <View style={[styles.rowDivider, { borderTopColor: theme.border }]}>
                <ListItem
                  icon="language"
                  tint="primary"
                  title={t('profile.language')}
                  trailing={
                    <View style={styles.languageToggle}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityState={{ selected: i18n.language === 'en', disabled: langPending }}
                        disabled={langPending}
                        onPress={() => void handleLanguageChange('en')}
                        style={[
                          styles.languageOption,
                          { backgroundColor: theme.surfaceElevated },
                          i18n.language === 'en' && { backgroundColor: accent },
                        ]}>
                        <ThemedText
                          type="smallBold"
                          style={i18n.language === 'en' && { color: getContrastTextColor(accent) }}>
                          {t('profile.languageEn')}
                        </ThemedText>
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityState={{ selected: i18n.language === 'fr', disabled: langPending }}
                        disabled={langPending}
                        onPress={() => void handleLanguageChange('fr')}
                        style={[
                          styles.languageOption,
                          { backgroundColor: theme.surfaceElevated },
                          i18n.language === 'fr' && { backgroundColor: accent },
                        ]}>
                        <ThemedText
                          type="smallBold"
                          style={i18n.language === 'fr' && { color: getContrastTextColor(accent) }}>
                          {t('profile.languageFr')}
                        </ThemedText>
                      </Pressable>
                    </View>
                  }
                />
              </View>
              <AppearanceControl withDivider />
            </Card>

            {/* Story 30.1 (MA-12, FR-219): the Training card, between the account card and the rest. One row for now: the weekly goal, which
                opens the MA-23 sheet. The Badges and Anonymous rows come with later stories. */}
            <ThemedText type="default">{t('engage.profile.section')}</ThemedText>
            <Card variant="flat">
              {/* Not a ListItem: its title is a single line and its meta a short label, and this row's value ("3 days, then 4 from Mon 24 Nov") and
                  French title must wrap rather than clip at 360pt and large text sizes. */}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={goalRowLabel ?? t('engage.profile.goal.row')}
                onPress={() => router.push('/goal')}
                style={styles.goalRow}>
                <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                  <IconChip icon="flag" tint="primary" />
                </View>
                <View style={styles.goalRowText}>
                  <ThemedText type="smallBold">{t('engage.profile.goal.row')}</ThemedText>
                  {goalRowValue && (
                    <ThemedText type="small" themeColor="textSecondary">
                      {goalRowValue}
                    </ThemedText>
                  )}
                </View>
                <MaterialIcons name="chevron-right" size={20} color={theme.textSecondary} />
              </Pressable>
              {/* Story 30.5 (FR-224): the calendar of visit days, pushed full screen. */}
              {engagementEnabled && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('engage.calendar.title')}
                  onPress={() => router.push('/calendar')}
                  style={[styles.goalRow, styles.rowDivider, { borderTopColor: theme.border }]}>
                  <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                    <IconChip icon="event" tint="primary" />
                  </View>
                  <View style={styles.goalRowText}>
                    <ThemedText type="smallBold">{t('engage.calendar.title')}</ThemedText>
                  </View>
                  <MaterialIcons name="chevron-right" size={20} color={theme.textSecondary} />
                </Pressable>
              )}
              {/* Story 31.3 (MA-12, FR-230): the Badges row, "2 of 5", opens the shelf. */}
              {engagementEnabled && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={badgesRowLabel}
                  onPress={() => router.push('/badges')}
                  style={[styles.goalRow, styles.rowDivider, { borderTopColor: theme.border }]}>
                  <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                    <IconChip icon="military-tech" tint="primary" />
                  </View>
                  <View style={styles.goalRowText}>
                    <ThemedText type="smallBold">{t('engage.profile.badges.row')}</ThemedText>
                    {badgesRowValue && (
                      <ThemedText type="small" themeColor="textSecondary">
                        {badgesRowValue}
                      </ThemedText>
                    )}
                  </View>
                  <MaterialIcons name="chevron-right" size={20} color={theme.textSecondary} />
                </Pressable>
              )}
              {/* Story 30.6 (MA-12, FR-227): the Anonymous toggle (on = hidden), its helper line and the link to the board. */}
              {engagementEnabled && renderAnonymousRow()}
              {/* Story 31.4: Progress (body measurements and photos, screens unchanged) left the tab bar for good and is reached from here, in every
                  gate state: this row sits outside the engagementEnabled blocks, so the Training card renders for a dark gym with the Weekly goal row and
                  this one. It pushes the root stack route /progress (a Back header, no tab bar). */}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('engage.profile.progress.row')}
                onPress={() => router.push('/progress')}
                style={[styles.goalRow, styles.rowDivider, { borderTopColor: theme.border }]}>
                <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                  <IconChip icon="show-chart" tint="primary" />
                </View>
                <View style={styles.goalRowText}>
                  <ThemedText type="smallBold">{t('engage.profile.progress.row')}</ThemedText>
                </View>
                <MaterialIcons name="chevron-right" size={20} color={theme.textSecondary} />
              </Pressable>
            </Card>

            {/* Story 10.1 AC #2's "or visit Progress at any later time" --
                an interim entry point before Story 10.3 formally adds this
                to the Progress tab. Reuses /onboarding/body-profile itself
                (skippable-safe to revisit; no dependency on
                onboarding_completed_at). A second row underneath opens
                LogEntrySheet directly for AC #3's "log an entry." Its own
                Card, separate from the account settings Card above (Story
                15.4 AC #1) -- not a new IA slot inside it. */}
            <Card variant="flat">
              <ListItem
                icon="monitor-weight"
                tint="primary"
                title={t('profile.bodyProfile')}
                meta="→"
                onPress={() => router.push({ pathname: '/onboarding/body-profile', params: { from: 'profile' } })}
              />
              <View style={[styles.rowDivider, { borderTopColor: theme.border }]}>
                <ListItem
                  icon="add-circle"
                  tint="accent"
                  title={t('profile.logProgressEntry')}
                  onPress={() => setLogEntrySheetVisible(true)}
                />
              </View>
            </Card>

            {memberId && (
              <View style={styles.activitySection}>
                <ThemedText type="default">{t('profile.notifications.title')}</ThemedText>

                {notificationsLoadError ? (
                  <View style={styles.notificationRow}>
                    <ThemedText type="small" style={styles.error}>
                      {t('profile.errorLoadFailed')}
                    </ThemedText>
                    <Pressable accessibilityRole="button" onPress={() => void handleRetryNotifications()}>
                      <ThemedText type="link">{t('common.tryAgain')}</ThemedText>
                    </Pressable>
                  </View>
                ) : (
                  <Card variant="flat">
                    <ListItem
                      icon="notifications"
                      tint="primary"
                      title={t('profile.notifications.quietGymAlerts')}
                      trailing={
                        <Switch
                          accessibilityRole="switch"
                          accessibilityLabel={t('profile.notifications.quietGymAlerts')}
                          accessibilityState={{ checked: !quietGymAlertsOptedOut, disabled: quietGymAlertsPending }}
                          disabled={quietGymAlertsPending}
                          value={!quietGymAlertsOptedOut}
                          onValueChange={() => void handleToggleQuietGymAlerts()}
                        />
                      }
                    />
                    <ThemedText type="small" themeColor="textSecondary">
                      {t('profile.notifications.quietGymAlertsDescription')}
                    </ThemedText>

                    <View style={[styles.rowDivider, { borderTopColor: theme.border }]}>
                      <ListItem
                        icon="notifications"
                        tint="primary"
                        title={t('profile.notifications.classReminder')}
                        trailing={
                          <Switch
                            accessibilityRole="switch"
                            accessibilityLabel={t('profile.notifications.classReminder')}
                            accessibilityState={{ checked: !classReminderOptedOut, disabled: classReminderPending }}
                            disabled={classReminderPending}
                            value={!classReminderOptedOut}
                            onValueChange={() => void handleToggleClassReminder()}
                          />
                        }
                      />
                    </View>
                    <ThemedText type="small" themeColor="textSecondary">
                      {t('profile.notifications.classReminderDescription')}
                    </ThemedText>

                    <View style={[styles.rowDivider, { borderTopColor: theme.border }]}>
                      <ListItem
                        icon="notifications"
                        tint="primary"
                        title={streakReminderRow.label}
                        trailing={
                          <Switch
                            accessibilityRole="switch"
                            accessibilityLabel={streakReminderRow.accessibilityLabel}
                            accessibilityState={{ checked: streakReminderRow.checked, disabled: streakReminderRow.disabled }}
                            disabled={streakReminderRow.disabled}
                            value={streakReminderRow.checked}
                            onValueChange={() => void handleToggleStreakReminder()}
                          />
                        }
                      />
                    </View>
                    {streakReminderRow.helper !== null && (
                      <ThemedText type="small" themeColor="textSecondary">
                        {streakReminderRow.helper}
                      </ThemedText>
                    )}
                  </Card>
                )}
              </View>
            )}

            <ListItem icon="logout" tint="danger" title={t('profile.logOut')} onPress={handleLogOut} />
          </>
          )}
        </ScrollView>

        {(saveErrorToast ?? toast) && (
          <View
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
            style={[styles.toast, { bottom: insets.bottom + BottomTabInset + Spacing.three }]}>
            <ThemedText type="small" style={styles.toastText}>
              {saveErrorToast ?? toast}
            </ThemedText>
          </View>
        )}
      </SafeAreaView>
      {leaderboardSettings && (
        <Modal visible={noticeOpen} animationType="slide" presentationStyle="fullScreen" onRequestClose={() => setNoticeOpen(false)}>
          <ThemedView style={styles.noticeModal}>
            <SafeAreaView style={styles.noticeSafeArea}>
              <Pressable accessibilityRole="button" accessibilityLabel={t('common.back')} onPress={() => setNoticeOpen(false)} style={styles.noticeBack}>
                <ThemedText type="default">←</ThemedText>
              </Pressable>
              <LeaderboardNotice
                view={buildNoticeView({ ownLabel: leaderboardSettings.ownLabel, gymName, busy: notice.busy, failed: notice.failed, connected: isConnected, t })}
                onChoose={(choice) => void notice.choose(choice)}
              />
            </SafeAreaView>
          </ThemedView>
        </Modal>
      )}
      <LogEntrySheet
        visible={logEntrySheetVisible}
        onClose={() => setLogEntrySheetVisible(false)}
        onSaved={() => setLogEntrySheetVisible(false)}
      />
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
  scrollContent: {
    paddingHorizontal: Spacing.four,
    gap: Spacing.three,
  },
  loadingIndicator: {
    marginTop: Spacing.four,
  },
  card: {
    gap: Spacing.one,
  },
  error: {
    color: '#F87171',
  },
  centered: {
    textAlign: 'center',
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: 64,
    height: 64,
  },
  avatarPlaceholderText: {
    textAlign: 'center',
    paddingHorizontal: Spacing.one,
  },
  activitySection: {
    gap: Spacing.two,
  },
  rowDivider: {
    borderTopWidth: 1,
    paddingTop: Spacing.two,
  },
  notificationRow: {
    marginTop: Spacing.two,
  },
  editSection: {
    marginTop: Spacing.three,
    gap: Spacing.two,
  },
  nameInput: {
    borderWidth: 1,
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
    fontSize: 16,
  },
  saveButton: {
    marginTop: Spacing.two,
    marginBottom: Spacing.two,
  },
  noticeModal: {
    flex: 1,
  },
  noticeSafeArea: {
    flex: 1,
    paddingHorizontal: Spacing.three,
  },
  noticeBack: {
    minWidth: 44,
    minHeight: 44,
    justifyContent: 'center',
  },
  goalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: 44,
  },
  goalRowText: {
    flex: 1,
    gap: Spacing.half,
  },
  toast: {
    position: 'absolute',
    left: Spacing.four,
    right: Spacing.four,
    backgroundColor: '#1F2937',
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    alignItems: 'center',
  },
  toastText: {
    color: '#F9FAFB',
  },
  languageToggle: {
    flexDirection: 'row',
    gap: Spacing.one,
  },
  languageOption: {
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
    borderRadius: Spacing.one,
  },
});
