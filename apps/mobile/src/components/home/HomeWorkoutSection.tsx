import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Card } from '@/components/ui/Card';
import { Icon } from '@/components/ui/Icon';
import { ListItem } from '@/components/ui/ListItem';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';

/** Story 13.3, drawn from props in Story 34.3: no mockup covers a workout-plan entry point on the member app, so it mirrors the upcoming classes
 * precedent (shown only when applicable, not an always-visible empty state) rather than a third quick action. */
export function HomeWorkoutSection({ planName, onPress }: { planName: string; onPress: () => void }) {
  const { t } = useTranslation();
  return (
    <View style={styles.activitySection}>
      <Pressable accessibilityRole="button" onPress={onPress} style={styles.sectionHeader}>
        <ThemedText type="smallBold">{t('home.myWorkoutPlan')}</ThemedText>
        <Icon name="caret-right" size="sm" color="text-secondary" />
      </Pressable>
      <Card variant="flat">
        <ListItem icon="barbell" tint="primary" title={planName} />
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  activitySection: {
    gap: Spacing.two,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
