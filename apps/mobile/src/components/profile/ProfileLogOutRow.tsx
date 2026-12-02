import { useTranslation } from 'react-i18next';

import { ListItem } from '@/components/ui/ListItem';

/** Story 36.1 (MA-12): the Log out row at the bottom of the screen. The destructive confirm and the cache-clearing sequence are `handleLogOut` in `hooks/use-profile.ts`. */
export function ProfileLogOutRow({ onLogOut }: { onLogOut: () => void }) {
  const { t } = useTranslation();
  return <ListItem icon="sign-out" tint="danger" title={t('profile.logOut')} onPress={onLogOut} />;
}
