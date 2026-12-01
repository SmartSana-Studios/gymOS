import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';

/** Story 34.7: the title row of Check In (the title, and the close button that returns Home through `onClose`). Props only. */
export function CheckInHeader({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  return (
    <View style={styles.header}>
      <ThemedText type="subtitle">{t('checkin.title')}</ThemedText>
      <Pressable accessibilityRole="button" accessibilityLabel={t('common.close')} onPress={onClose}>
        <ThemedText type="subtitle">✕</ThemedText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
  },
});
