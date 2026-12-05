import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { profileStyles as styles } from '@/components/profile/profileStyles';
import { Button } from '@/components/ui/Button';

/** Story 36.2 (MA-12): Log out, a full-width destructive button at the end of the groups. The confirm alert and the cache-clearing sequence are `handleLogOut` in
 * `hooks/use-profile.ts`. */
export function ProfileLogOutRow({ onLogOut }: { onLogOut: () => void }) {
  const { t } = useTranslation();
  return (
    <View style={styles.logOut}>
      <Button label={t('profile.logOut')} variant="destructive" onPress={onLogOut} />
    </View>
  );
}
