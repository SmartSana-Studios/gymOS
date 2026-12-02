import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { profileStyles as styles } from '@/components/profile/profileStyles';
import { Text } from '@/components/ui/Text';

/** Story 36.2 (Story 33.3 line): "Version 1.9" as a quiet line at the end of the screen, not a row and not pressable. The version is `appVersion()`, read by the hook;
 * the line is omitted when it is blank. */
export function ProfileVersionLine({ version }: { version: string }) {
  const { t } = useTranslation();
  if (version === '') return null;
  return (
    <View style={styles.version}>
      <Text variant="body-small" themeColor="textSecondary">
        {t('profile.version', { version })}
      </Text>
    </View>
  );
}
