import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Card } from '@/components/ui/Card';
import { ListItem } from '@/components/ui/ListItem';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { HomeActivityRow } from '@/lib/homeView';

/** Story 34.3: the merged check-in and payment feed, newest first. Rows arrive built (`buildActivityRows`); a tap hands back the row's kind and id. */
export function HomeRecentActivity({ rows, onCheckInPress, onPaymentPress }: { rows: readonly HomeActivityRow[]; onCheckInPress: () => void; onPaymentPress: (id: string) => void }) {
  const { t } = useTranslation();
  const theme = useTheme();
  return (
    <View style={styles.activitySection}>
      <ThemedText type="smallBold">{t('home.recentActivity')}</ThemedText>
      {rows.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          {t('home.recentActivityEmpty')}
        </ThemedText>
      ) : (
        <Card variant="flat">
          {rows.map((row, index) => (
            <View key={row.key} style={index > 0 ? [styles.rowDivider, { borderTopColor: theme.border }] : undefined}>
              {row.kind === 'checkin' ? (
                <ListItem icon="check-circle" tint="accent" title={row.title} meta={row.meta} onPress={onCheckInPress} />
              ) : (
                <ListItem icon="wallet" tint="success" title={row.title} meta={row.meta} onPress={() => onPaymentPress(row.id)} />
              )}
            </View>
          ))}
        </Card>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  activitySection: {
    gap: Spacing.two,
  },
  rowDivider: {
    borderTopWidth: 1,
    paddingTop: Spacing.two,
  },
});
