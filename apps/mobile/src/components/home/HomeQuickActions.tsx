import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/Button';
import { Spacing } from '@/constants/theme';

/** Story 34.3: the pay-a-session button and the row of quick actions. Which of them exist is decided by `deriveHomeActions` (lib/homeView.ts); this only
 * draws them. `renewAvailable` is whether Tara Money is connected: Renew when it is, "See front desk" when it is not. */
export function HomeQuickActions({
  showSessionPay,
  showRenew,
  renewAvailable,
  showCheckIn,
  onPaySession,
  onRenew,
  onSeeFrontDesk,
  onCheckIn,
  onViewPlan,
}: {
  showSessionPay: boolean;
  showRenew: boolean;
  renewAvailable: boolean;
  showCheckIn: boolean;
  onPaySession: () => void;
  onRenew: () => void;
  onSeeFrontDesk: () => void;
  onCheckIn: () => void;
  onViewPlan: () => void;
}) {
  const { t } = useTranslation();
  return (
    <>
      {showSessionPay && <Button label={t('home.paySession')} onPress={onPaySession} />}

      <View style={styles.quickActions}>
        {showRenew && (
          <View style={styles.quickActionButton}>
            {renewAvailable ? (
              <Button label={t('home.renew')} onPress={onRenew} />
            ) : (
              <Button label={t('home.seeFrontDesk')} onPress={onSeeFrontDesk} />
            )}
          </View>
        )}
        {showCheckIn && (
          <View style={styles.quickActionButton}>
            <Button label={t('home.checkIn')} onPress={onCheckIn} />
          </View>
        )}
        <View style={styles.quickActionButton}>
          <Button label={t('home.viewPlan')} variant="secondary" onPress={onViewPlan} />
        </View>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  quickActions: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  quickActionButton: {
    flex: 1,
  },
});
