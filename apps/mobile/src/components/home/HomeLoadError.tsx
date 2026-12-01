import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** Story 34.3: the blocking error shown when Home could not load (first load, or a failed subscription read at any time). */
export function HomeLoadError({ onRetry }: { onRetry: () => void }) {
  const { t } = useTranslation();
  const theme = useTheme();
  return (
    <View style={[styles.card, { borderColor: theme.border }]}>
      <ThemedText type="small" style={styles.error}>
        {t('home.errorLoadFailed')}
      </ThemedText>
      <Pressable accessibilityRole="button" onPress={onRetry}>
        <ThemedText type="link">{t('common.tryAgain')}</ThemedText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
    gap: Spacing.one,
  },
  error: {
    color: '#F87171',
  },
});
