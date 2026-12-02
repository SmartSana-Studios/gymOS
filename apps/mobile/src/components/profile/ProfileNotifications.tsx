import { useTranslation } from 'react-i18next';
import { Pressable, Switch, View } from 'react-native';

import { profileStyles as styles } from '@/components/profile/profileStyles';
import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui/Card';
import { ListItem } from '@/components/ui/ListItem';
import { useTheme } from '@/hooks/use-theme';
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

/** Story 36.1 (MA-12): the Notifications section (the screen shows it only for a member who has a member row): the heading, then either the inline load error with Try
 * again or the card with the three switches (Quiet gym alerts, Class reminder, Streak reminder), each with its description line. A switch is on while the member is NOT
 * opted out (`checked = !optedOut`). Props only; the optimistic write with rollback per switch is in `hooks/use-profile.ts`. */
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
  const theme = useTheme();

  return (
    <View style={styles.activitySection}>
      <ThemedText type="default">{t('profile.notifications.title')}</ThemedText>

      {loadError ? (
        <View style={styles.notificationRow}>
          <ThemedText type="small" style={styles.error}>
            {t('profile.errorLoadFailed')}
          </ThemedText>
          <Pressable accessibilityRole="button" onPress={onRetry}>
            <ThemedText type="link">{t('common.tryAgain')}</ThemedText>
          </Pressable>
        </View>
      ) : (
        <Card variant="flat">
          <ListItem
            icon="bell"
            tint="primary"
            title={t('profile.notifications.quietGymAlerts')}
            trailing={
              <Switch
                accessibilityRole="switch"
                accessibilityLabel={t('profile.notifications.quietGymAlerts')}
                accessibilityState={{ checked: !quietGymAlertsOptedOut, disabled: quietGymAlertsPending }}
                disabled={quietGymAlertsPending}
                value={!quietGymAlertsOptedOut}
                onValueChange={() => onToggleQuietGymAlerts()}
              />
            }
          />
          <ThemedText type="small" themeColor="textSecondary">
            {t('profile.notifications.quietGymAlertsDescription')}
          </ThemedText>

          <View style={[styles.rowDivider, { borderTopColor: theme.border }]}>
            <ListItem
              icon="bell"
              tint="primary"
              title={t('profile.notifications.classReminder')}
              trailing={
                <Switch
                  accessibilityRole="switch"
                  accessibilityLabel={t('profile.notifications.classReminder')}
                  accessibilityState={{ checked: !classReminderOptedOut, disabled: classReminderPending }}
                  disabled={classReminderPending}
                  value={!classReminderOptedOut}
                  onValueChange={() => onToggleClassReminder()}
                />
              }
            />
          </View>
          <ThemedText type="small" themeColor="textSecondary">
            {t('profile.notifications.classReminderDescription')}
          </ThemedText>

          <View style={[styles.rowDivider, { borderTopColor: theme.border }]}>
            <ListItem
              icon="bell"
              tint="primary"
              title={streakReminderRow.label}
              trailing={
                <Switch
                  accessibilityRole="switch"
                  accessibilityLabel={streakReminderRow.accessibilityLabel}
                  accessibilityState={{ checked: streakReminderRow.checked, disabled: streakReminderRow.disabled }}
                  disabled={streakReminderRow.disabled}
                  value={streakReminderRow.checked}
                  onValueChange={() => onToggleStreakReminder()}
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
  );
}
