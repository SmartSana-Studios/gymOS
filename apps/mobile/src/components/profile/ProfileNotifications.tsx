import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { ProfileSwitchBlock } from '@/components/profile/ProfileSwitchBlock';
import { profileStyles as styles } from '@/components/profile/profileStyles';
import { Button } from '@/components/ui/Button';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { SwitchRow } from '@/components/ui/SwitchRow';
import { Text } from '@/components/ui/Text';
import type { StreakReminderRowView } from '@/lib/streakReminder';

type Props = {
  loadError: boolean;
  onRetry: () => void;
  quietGymAlertsOptedOut: boolean;
  quietGymAlertsPending: boolean;
  onToggleQuietGymAlerts: () => void;
  classReminderOptedOut: boolean;
  classReminderPending: boolean;
  onToggleClassReminder: () => void;
  streakReminderRow: StreakReminderRowView;
  onToggleStreakReminder: () => void;
};

/** Story 36.2 (MA-12): the Notifications group (the screen shows it only for a member who has a member row): the section header, then either the inline load error with
 * "Try again" (it keeps its own retry inside the group) or the three `SwitchRow`s (Quiet gym alerts, Class reminder, Streak reminder), each with its helper line. A
 * switch is on while the member is NOT opted out (`checked = !optedOut`). The OS push-permission note is not built (no read of the OS permission exists). Props only; the
 * optimistic write with rollback per switch is in `hooks/use-profile.ts`. */
export function ProfileNotifications({
  loadError,
  onRetry,
  quietGymAlertsOptedOut,
  quietGymAlertsPending,
  onToggleQuietGymAlerts,
  classReminderOptedOut,
  classReminderPending,
  onToggleClassReminder,
  streakReminderRow,
  onToggleStreakReminder,
}: Props) {
  const { t } = useTranslation();

  return (
    <>
      <SectionHeader title={t('profile.notifications.title')} />
      {loadError ? (
        <View style={styles.notificationsError}>
          <Text variant="body">{t('profile.errorLoadFailed')}</Text>
          <View style={styles.action}>
            <Button label={t('common.tryAgain')} variant="tertiary" size="compact" onPress={onRetry} />
          </View>
        </View>
      ) : (
        <>
          <ProfileSwitchBlock>
            <SwitchRow
              label={t('profile.notifications.quietGymAlerts')}
              helper={t('profile.notifications.quietGymAlertsDescription')}
              value={!quietGymAlertsOptedOut}
              disabled={quietGymAlertsPending}
              onValueChange={() => onToggleQuietGymAlerts()}
            />
          </ProfileSwitchBlock>
          <ProfileSwitchBlock>
            <SwitchRow
              label={t('profile.notifications.classReminder')}
              helper={t('profile.notifications.classReminderDescription')}
              value={!classReminderOptedOut}
              disabled={classReminderPending}
              onValueChange={() => onToggleClassReminder()}
            />
          </ProfileSwitchBlock>
          <ProfileSwitchBlock divider={false}>
            <SwitchRow
              label={streakReminderRow.label}
              helper={streakReminderRow.helper ?? undefined}
              value={streakReminderRow.checked}
              disabled={streakReminderRow.disabled}
              onValueChange={() => onToggleStreakReminder()}
            />
          </ProfileSwitchBlock>
        </>
      )}
    </>
  );
}
