import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { spacingTokens } from '@/constants/tokens';
import { useTheme } from '@/hooks/use-theme';
import { TOUCH_MIN } from '@/lib/a11y';

/** Story 34.7: the title row of Check In (the title, and the close button that returns Home through `onClose`). Story 34.8 (UX-DR58): it sits on a
 * `scanner-scrim` band that also covers the top safe area, the title at the start and a Phosphor `x` at the end, both in `scanner-text` (theme-invariant, so
 * they read on the camera in the light theme too). Props only. */
export function CheckInHeader({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.band, { backgroundColor: colors.scannerScrim, paddingTop: insets.top }]}>
      <View style={styles.row}>
        <Text variant="heading" style={[styles.title, { color: colors.scannerText }]}>
          {t('checkin.title')}
        </Text>
        <Pressable accessibilityRole="button" accessibilityLabel={t('common.close')} onPress={onClose} style={styles.close}>
          <Icon name="x" size="md" color="scanner-text" />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  band: {
    alignSelf: 'stretch',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingStart: spacingTokens['screen-margin'],
    paddingEnd: spacingTokens['2'],
    minHeight: TOUCH_MIN.android + spacingTokens['2'],
  },
  title: {
    flex: 1,
  },
  close: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: TOUCH_MIN.android,
    minHeight: TOUCH_MIN.android,
  },
});
