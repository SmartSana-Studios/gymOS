import { useRouter } from 'expo-router';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { LogEntrySheet } from '@/components/LogEntrySheet';
import { ProfileAccountRows } from '@/components/profile/ProfileAccountRows';
import { ProfileIdentity } from '@/components/profile/ProfileIdentity';
import { ProfileLogOutRow } from '@/components/profile/ProfileLogOutRow';
import { ProfileNoticeModal } from '@/components/profile/ProfileNoticeModal';
import { ProfileNotifications } from '@/components/profile/ProfileNotifications';
import { ProfilePreferences } from '@/components/profile/ProfilePreferences';
import { profileStyles as styles } from '@/components/profile/profileStyles';
import { ProfileStatStrip } from '@/components/profile/ProfileStatStrip';
import { ProfileToast } from '@/components/profile/ProfileToast';
import { ProfileTrainingRows } from '@/components/profile/ProfileTrainingRows';
import { ProfileVersionLine } from '@/components/profile/ProfileVersionLine';
import { Text } from '@/components/ui/Text';
import { BottomTabInset } from '@/constants/theme';
import { spacingTokens } from '@/constants/tokens';
import { useAnnounceOnChange } from '@/hooks/use-announce-on-change';
import { useProfile } from '@/hooks/use-profile';
import { useTheme } from '@/hooks/use-theme';
import { statStripStacks } from '@/lib/profileLayout';

/** MA-12. Story 36.1 split Profile; Story 36.2 redraws it as "Identity, stat strip, grouped list". The screen only composes. The loading, the edit-in-place save, the
 * language, notification and Anonymous toggles, the focus-time engagement and leaderboard reads, the first-open notice state and the log-out sequence are in
 * `hooks/use-profile.ts`; the pieces are `components/profile/*` (props only); the pure rules are `lib/profileEdit.ts`, `lib/profileStats.ts` and `lib/profileLayout.ts`.
 * Top to bottom: the title, the identity block (the skeleton or the error face while it loads or fails), the stat strip, then the groups in `PROFILE_GROUPS` order
 * (Account, Training, Preferences, Notifications), Log out and the version line. The router, the safe-area insets and the font scale stay here, so a piece never imports
 * them: every destination reaches it as a callback. `LogEntrySheet` is hosted here because it owns a service. */
export default function ProfileScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { fontScale } = useWindowDimensions();
  const profile = useProfile();
  const ready = !profile.loading && !profile.loadError;
  useAnnounceOnChange(i18n.language, t('profile.title'));

  const openHistory = useCallback(() => router.push('/history'), [router]);
  const openGoal = useCallback(() => router.push('/goal'), [router]);
  const openCalendar = useCallback(() => router.push('/calendar'), [router]);
  const openBadges = useCallback(() => router.push('/badges'), [router]);
  const openLeaderboard = useCallback(() => router.push('/leaderboard'), [router]);
  const openProgress = useCallback(() => router.push('/progress'), [router]);
  const openBodyProfile = useCallback(() => router.push({ pathname: '/onboarding/body-profile', params: { from: 'profile' } }), [router]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + BottomTabInset + spacingTokens['4'] }]}>
          <View style={styles.title}>
            <Text variant="subheading" accessibilityRole="header">
              {t('profile.title')}
            </Text>
          </View>

          <ProfileIdentity
            loading={profile.loading}
            loadError={profile.loadError}
            onRetry={() => void profile.loadProfile()}
            photoUri={profile.displayPhotoUri}
            editing={profile.editing}
            onPressAvatar={profile.handleOpenPhotoPicker}
            displayName={profile.displayName}
            gymName={profile.gymName}
            gymLogoUrl={profile.gymLogoUrl}
            noActivePlan={profile.noActivePlan}
            planName={profile.planName}
          />

          {ready && (
            <>
              <ProfileStatStrip stats={profile.stats} stacked={statStripStacks(fontScale)} />

              <ProfileAccountRows
                editing={profile.editing}
                onStartEdit={profile.handleStartEdit}
                onCancelEdit={profile.handleCancelEdit}
                edit={{
                  editName: profile.editName,
                  onChangeName: profile.setEditName,
                  phone: profile.phone,
                  editError: profile.editError,
                  photoPermissionDenied: profile.photoPermissionDenied,
                  hasPhoto: profile.displayPhotoUri !== null,
                  onPickPhoto: profile.handleOpenPhotoPicker,
                  canSave: profile.canSaveEdit,
                  submitting: profile.editSubmitting,
                  onSave: profile.handleSaveProfile,
                }}
                onOpenHistory={openHistory}
              />

              <ProfileTrainingRows
                goalRowLabel={profile.goalRowLabel}
                goalRowValue={profile.goalRowValue}
                engagementEnabled={profile.engagementEnabled}
                badgesRowLabel={profile.badgesRowLabel}
                badgesRowValue={profile.badgesRowValue}
                anonymousRow={profile.anonymousRow}
                anonymousOfflineReason={profile.anonymousOfflineReason}
                onToggleAnonymous={(next) => void profile.handleToggleAnonymous(next)}
                onOpenGoal={openGoal}
                onOpenCalendar={openCalendar}
                onOpenBadges={openBadges}
                onOpenLeaderboard={openLeaderboard}
                onOpenProgress={openProgress}
                onOpenBodyProfile={openBodyProfile}
                onLogEntry={profile.openLogEntry}
              />

              <ProfilePreferences language={profile.language} onChangeLanguage={(code) => void profile.handleLanguageChange(code)} />

              {profile.memberId && (
                <ProfileNotifications
                  loadError={profile.notificationsLoadError}
                  onRetry={() => void profile.handleRetryNotifications()}
                  quietGymAlertsOptedOut={profile.quietGymAlertsOptedOut}
                  quietGymAlertsPending={profile.quietGymAlertsPending}
                  onToggleQuietGymAlerts={() => void profile.handleToggleQuietGymAlerts()}
                  classReminderOptedOut={profile.classReminderOptedOut}
                  classReminderPending={profile.classReminderPending}
                  onToggleClassReminder={() => void profile.handleToggleClassReminder()}
                  streakReminderRow={profile.streakReminderRow}
                  onToggleStreakReminder={() => void profile.handleToggleStreakReminder()}
                />
              )}

            </>
          )}

          {/* Epic 36 review: Log out stays available when the profile could not load (a member whose profile fails must still be able to leave); only the loading skeleton hides it. */}
          {!profile.loading && <ProfileLogOutRow onLogOut={profile.handleLogOut} />}
          {ready && <ProfileVersionLine version={profile.version} />}
        </ScrollView>

        <ProfileToast message={profile.toastMessage} bottom={insets.bottom + BottomTabInset + spacingTokens['4']} />
      </SafeAreaView>
      {profile.noticeView && (
        <ProfileNoticeModal visible={profile.noticeOpen} onClose={profile.closeNotice} view={profile.noticeView} onChoose={profile.chooseNotice} />
      )}
      <LogEntrySheet visible={profile.logEntrySheetVisible} onClose={profile.closeLogEntry} onSaved={profile.closeLogEntry} />
    </View>
  );
}
