import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { ListRow } from '@/components/ui/ListRow';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Text } from '@/components/ui/Text';
import { spacingTokens } from '@/constants/tokens';
import type { HomeActivityRow } from '@/lib/homeView';

/** Story 34.3, rebuilt in Story 34.6: the merged check-in and payment feed, newest first, as plain divided rows (a check-in opens the history, a payment its receipt),
 * or "No recent activity" in `body` `text-secondary` when there are none. Rows arrive built (`buildActivityRows`); a tap hands back the row's kind and id. */
export function HomeRecentActivity({ rows, onCheckInPress, onPaymentPress }: { rows: readonly HomeActivityRow[]; onCheckInPress: () => void; onPaymentPress: (id: string) => void }) {
  const { t } = useTranslation();
  return (
    <View>
      <SectionHeader title={t('home.recentActivity')} />
      {rows.length === 0 ? (
        <Text variant="body" themeColor="textSecondary" style={styles.empty}>
          {t('home.recentActivityEmpty')}
        </Text>
      ) : (
        rows.map((row, index) => (
          <ListRow
            key={row.key}
            icon={row.kind === 'checkin' ? 'check-circle' : 'wallet'}
            title={row.title}
            meta={row.meta}
            divider={index < rows.length - 1}
            onPress={row.kind === 'checkin' ? onCheckInPress : () => onPaymentPress(row.id)}
            accessibilityRole="button"
          />
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  empty: {
    paddingHorizontal: spacingTokens['screen-margin'],
    paddingVertical: spacingTokens['3'],
  },
});
