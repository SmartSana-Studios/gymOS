import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { FocusRing, useFocusRing } from '@/components/ui/FocusRing';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { radiusTokens, spacingTokens } from '@/constants/tokens';
import { useTheme } from '@/hooks/use-theme';

/** Story 34.7: what Check In shows instead of the camera until the camera permission is settled: a spinner while it is pending, and the denied face with an
 * Open settings button (`onOpenSettings`) once it is refused. Story 34.8 (UX-DR148): both are on `scanner-ground` in the theme-invariant scanner colours: the
 * spinner in `scanner-text`; the denied face a 48-point `lock-simple`, the existing title and sentence in `scanner-text`, and "Open settings" as an outline
 * button in `scanner-frame`. Story 34.9: both faces carry a label (the spinner face is one labelled element; on the denied face the lock glyph is labelled, the title is a
 * `header` and the button has a hint), and the button shows the `FocusRing` in `scanner-text`. Props only. */
export function CheckInPermissionFace({ pending, onOpenSettings }: { pending: boolean; onOpenSettings: () => void }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const focus = useFocusRing();
  if (pending) {
    return (
      <View style={[styles.face, { backgroundColor: colors.scannerGround }]} accessible accessibilityLabel={t('checkin.a11y.permissionPendingLabel')}>
        <ActivityIndicator color={colors.scannerText} />
      </View>
    );
  }
  return (
    <View style={[styles.face, { backgroundColor: colors.scannerGround }]}>
      <Icon name="lock-simple" size="xl" tint={colors.scannerText} accessibilityLabel={t('checkin.a11y.permissionDeniedLabel')} />
      <Text variant="body-strong" accessibilityRole="header" style={[styles.centeredText, { color: colors.scannerText }]}>
        {t('checkin.permissionDeniedTitle')}
      </Text>
      <Text variant="body" style={[styles.centeredText, { color: colors.scannerText }]}>
        {t('checkin.permissionDeniedBody')}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityHint={t('checkin.a11y.openSettingsHint')}
        onPress={onOpenSettings}
        onFocus={focus.onFocus}
        onBlur={focus.onBlur}
        style={[styles.outlineButton, { borderColor: colors.scannerFrame }]}>
        <Text variant="button" style={[styles.centeredText, { color: colors.scannerFrame }]}>
          {t('checkin.openSettings')}
        </Text>
        <FocusRing visible={focus.focused} radius={radiusTokens.control} color={colors.scannerText} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  face: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacingTokens['screen-margin'],
    gap: spacingTokens['3'],
  },
  centeredText: {
    textAlign: 'center',
  },
  outlineButton: {
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: spacingTokens['control-height'],
    marginTop: spacingTokens['3'],
    borderWidth: 2,
    borderRadius: radiusTokens.control,
    paddingHorizontal: spacingTokens['5'],
  },
});
