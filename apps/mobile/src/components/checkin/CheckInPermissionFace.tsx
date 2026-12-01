import { useTranslation } from 'react-i18next';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';

/** Story 34.7: what Check In shows instead of the camera until the camera permission is settled: a spinner while it is pending, and the denied face with an
 * Open settings button (`onOpenSettings`) once it is refused. `accent` is the gym accent the spinner is drawn in. Props only. */
export function CheckInPermissionFace({
  pending,
  accent,
  onOpenSettings,
}: {
  pending: boolean;
  accent: string;
  onOpenSettings: () => void;
}) {
  const { t } = useTranslation();
  if (pending) {
    return (
      <View style={styles.centeredContent}>
        <ActivityIndicator color={accent} />
      </View>
    );
  }
  return (
    <View style={styles.centeredContent}>
      <ThemedText style={styles.lockIcon}>🔒</ThemedText>
      <ThemedText type="subtitle" style={styles.centeredText}>
        {t('checkin.permissionDeniedTitle')}
      </ThemedText>
      <ThemedText type="default" themeColor="textSecondary" style={styles.centeredText}>
        {t('checkin.permissionDeniedBody')}
      </ThemedText>
      <View style={styles.primaryButton}>
        <Button label={t('checkin.openSettings')} onPress={onOpenSettings} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  centeredContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.five,
    gap: Spacing.two,
  },
  centeredText: {
    textAlign: 'center',
  },
  lockIcon: {
    fontSize: 40,
  },
  primaryButton: {
    marginTop: Spacing.three,
    width: '100%',
  },
});
