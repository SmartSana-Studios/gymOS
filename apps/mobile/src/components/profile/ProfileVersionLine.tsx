import { useTranslation } from 'react-i18next';
import { Image, Linking, Pressable, View } from 'react-native';

import { profileStyles as styles } from '@/components/profile/profileStyles';
import { Text } from '@/components/ui/Text';

// The one copy of the policy (apps/dashboard serves it; this is the address registered in both store consoles).
const PRIVACY_URL = 'https://owner.gymosapps.com/privacy';
const APP_NAME = 'GymOS';

/** MA-12 footer (owner, 2026-12-04, after the Ladder settings footer): the app's mark beside its name and version, and the privacy policy link under it. The version is
 * `appVersion()`, read by the hook; the footer is omitted when it is blank. */
export function ProfileVersionLine({ version }: { version: string }) {
  const { t } = useTranslation();
  if (version === '') return null;
  return (
    <View style={styles.version}>
      <View style={styles.versionRow}>
        <Image style={styles.versionMark} source={require('@/assets/images/icon.png')} accessible={false} />
        <Text variant="body-small" themeColor="textSecondary">
          {`${APP_NAME} · ${t('profile.version', { version })}`}
        </Text>
      </View>
      <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(PRIVACY_URL).catch(() => {})} style={styles.versionLink}>
        <Text variant="body-small" themeColor="textSecondary" style={styles.versionLinkText}>
          {t('profile.privacy')}
        </Text>
      </Pressable>
    </View>
  );
}
