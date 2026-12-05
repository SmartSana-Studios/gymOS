import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { GymLogo } from '@/components/ui/GymLogo';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { spacingTokens } from '@/constants/tokens';
import { frontDeskDetails } from '@/lib/homeView';

/**
 * Story 34.5 (MA-09, UX-DR45; DESIGN.md "sheet-front-desk"): what "See front desk" opens instead of an OS alert, on the shared `BottomSheet` (title "See the
 * front desk" in `heading`). In the body: the `info` glyph at 32, the unchanged `home.seeFrontDeskBody`, a "Show this at the desk" block with the gym name (and
 * the 40 pt logo when there is one) and the member's name in `body-strong`, and one secondary "Close". No payment method is named and no member ID is shown.
 * Prop-only and offline: it reads nothing, so it opens with no network. The block is left out when neither name is known.
 */
export function FrontDeskSheet({
  visible,
  onClose,
  gymName,
  gymLogoUrl,
  memberName,
}: {
  visible: boolean;
  onClose: () => void;
  gymName: string | null;
  gymLogoUrl: string | null;
  memberName: string | null;
}) {
  const { t } = useTranslation();
  const details = frontDeskDetails(gymName, memberName);
  return (
    <BottomSheet visible={visible} onClose={onClose} title={t('home.frontDesk.title')}>
      <Icon name="info" size="lg" color="text-secondary" />
      <Text variant="body">{t('home.seeFrontDeskBody')}</Text>
      {details ? (
        <View style={styles.block}>
          <Text variant="label" themeColor="textSecondary">
            {t('home.frontDesk.showThis')}
          </Text>
          {details.gymName ? (
            <View style={styles.gymRow}>
              <GymLogo uri={gymLogoUrl} size={40} />
              <Text variant="body-strong" style={styles.name}>
                {details.gymName}
              </Text>
            </View>
          ) : null}
          {details.memberName ? <Text variant="body-strong">{details.memberName}</Text> : null}
        </View>
      ) : null}
      <Button variant="secondary" label={t('common.close')} onPress={onClose} />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  block: { gap: spacingTokens['2'] },
  gymRow: { flexDirection: 'row', alignItems: 'center', gap: spacingTokens['3'] },
  name: { flexShrink: 1 },
});
