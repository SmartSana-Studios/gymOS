import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ScrollView } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { LogEntrySheet } from '@/components/LogEntrySheet';
import { ProfileAccountRows } from '@/components/profile/ProfileAccountRows';
import { ProfileBodyRows } from '@/components/profile/ProfileBodyRows';
import { ProfileIdentity } from '@/components/profile/ProfileIdentity';
import { ProfileLogOutRow } from '@/components/profile/ProfileLogOutRow';
import { ProfileNoticeModal } from '@/components/profile/ProfileNoticeModal';
import { ProfileNotifications } from '@/components/profile/ProfileNotifications';
import { ProfilePreferences } from '@/components/profile/ProfilePreferences';
import { profileStyles as styles } from '@/components/profile/profileStyles';
import { ProfileToast } from '@/components/profile/ProfileToast';
import { ProfileTrainingRows } from '@/components/profile/ProfileTrainingRows';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Card } from '@/components/ui/Card';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { useGymAccentColor } from '@/hooks/use-gym-accent-color';
import { useProfile } from '@/hooks/use-profile';

/** MA-12. Story 36.1: the screen only composes. The loading, the edit-in-place save, the language, notification and Anonymous toggles, the focus-time engagement and
 * leaderboard reads, the first-open notice state and the log-out sequence are in `hooks/use-profile.ts`; the pieces are `components/profile/*` (props only, old styling
 * until Story 36.2); the edit dirty check is `lib/profileEdit.ts`. The router, the safe-area insets and the gym accent stay here, so a piece never imports them:
 * every destination reaches it as a callback. `LogEntrySheet` is hosted here because it owns a service. */
export default function ProfileScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const accent = useGymAccentColor();
  const profile = useProfile();
  const ready = !profile.loading && !profile.loadError;

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: insets.bottom + BottomTabInset + Spacing.three },
          ]}>
          <ThemedText type="subtitle">{t('profile.title')}</ThemedText>

          <ProfileIdentity
            loading={profile.loading}
            loadError={profile.loadError}
            onRetry={() => void profile.loadProfile()}
            photoUri={profile.displayPhotoUri}
            editing={profile.editing}
            onPressAvatar={profile.handleOpenPhotoPicker}
            displayName={profile.displayName}
            gymName={profile.gymName}
            noActivePlan={profile.noActivePlan}
            planName={profile.planName}
          />

          {ready && (
            <>
              <Card variant="flat">
                <ProfileAccountRows
                  editing={profile.editing}
                  onStartEdit={profile.handleStartEdit}
                  onCancelEdit={profile.handleCancelEdit}
                  edit={{
                    editName: profile.editName,
                    onChangeName: profile.setEditName,
                    phone: profile.phone,
                    editError: profile.editError,
                    canSave: profile.canSaveEdit,
                    submitting: profile.editSubmitting,
                    onSave: profile.handleSaveProfile,
                  }}
                  onOpenHistory={() => router.push('/history')}
                />
                <ProfilePreferences
                  language={profile.language}
                  langPending={profile.langPending}
                  accent={accent}
                  onChangeLanguage={(code) => void profile.handleLanguageChange(code)}
                />
              </Card>

              <ProfileTrainingRows
                goalRowLabel={profile.goalRowLabel}
                goalRowValue={profile.goalRowValue}
                engagementEnabled={profile.engagementEnabled}
                badgesRowLabel={profile.badgesRowLabel}
                badgesRowValue={profile.badgesRowValue}
                anonymousRow={profile.anonymousRow}
                onToggleAnonymous={(next) => void profile.handleToggleAnonymous(next)}
                onOpenGoal={() => router.push('/goal')}
                onOpenCalendar={() => router.push('/calendar')}
                onOpenBadges={() => router.push('/badges')}
                onOpenLeaderboard={() => router.push('/leaderboard')}
                onOpenProgress={() => router.push('/progress')}
              />

              <ProfileBodyRows
                onOpenBodyProfile={() => router.push({ pathname: '/onboarding/body-profile', params: { from: 'profile' } })}
                onLogEntry={profile.openLogEntry}
              />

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

              <ProfileLogOutRow onLogOut={profile.handleLogOut} />
            </>
          )}
        </ScrollView>

        <ProfileToast message={profile.toastMessage} bottom={insets.bottom + BottomTabInset + Spacing.three} />
      </SafeAreaView>
      {profile.noticeView && (
        <ProfileNoticeModal visible={profile.noticeOpen} onClose={profile.closeNotice} view={profile.noticeView} onChoose={profile.chooseNotice} />
      )}
      <LogEntrySheet visible={profile.logEntrySheetVisible} onClose={profile.closeLogEntry} onSaved={profile.closeLogEntry} />
    </ThemedView>
  );
}
