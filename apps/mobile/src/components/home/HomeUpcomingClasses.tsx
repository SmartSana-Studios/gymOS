import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Card } from '@/components/ui/Card';
import { Icon } from '@/components/ui/Icon';
import { ListItem } from '@/components/ui/ListItem';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export interface HomeClassRow {
  id: string;
  title: string;
  /** The time, already formatted. */
  meta: string;
}

/** Story 34.3: the nearest booked classes (the screen has already dropped cancelled ones and applied the limit). */
export function HomeUpcomingClasses({ rows, onPress }: { rows: readonly HomeClassRow[]; onPress: () => void }) {
  const { t } = useTranslation();
  const theme = useTheme();
  return (
    <View style={styles.activitySection}>
      <Pressable accessibilityRole="button" onPress={onPress} style={styles.sectionHeader}>
        <ThemedText type="smallBold">{t('home.upcomingClasses')}</ThemedText>
        <Icon name="caret-right" size="sm" color="text-secondary" />
      </Pressable>
      <Card variant="flat">
        {rows.map((row, index) => (
          <View key={row.id} style={index > 0 ? [styles.rowDivider, { borderTopColor: theme.border }] : undefined}>
            <ListItem icon="calendar-blank" tint="primary" title={row.title} meta={row.meta} />
          </View>
        ))}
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
  rowDivider: {
    borderTopWidth: 1,
    paddingTop: Spacing.two,
  },
});
