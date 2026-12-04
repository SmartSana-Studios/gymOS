import { Pressable, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';

import { BellBadge } from '@/components/home/BellBadge';
import { AppHeader } from '@/components/ladder/AppHeader';
import { Avatar } from '@/components/ui/Avatar';
import { Icon } from '@/components/ui/Icon';
import { useAccent } from '@/hooks/use-gym-accent-color';
import { bellLabel } from '@/lib/homeView';

/** PREVIEW (2026-12-04): Home's header bar: the member's ringed avatar, the gym's name and the bell. */
export function HomeBar({
  gymName,
  displayName,
  avatarUrl,
  unreadNotificationCount,
  onBellPress,
  onAvatarPress,
}: {
  gymName: string | null;
  displayName: string | null;
  avatarUrl: string | null;
  unreadNotificationCount: number;
  onBellPress: () => void;
  onAvatarPress: () => void;
}) {
  const { t } = useTranslation();
  const accent = useAccent();
  return (
    <AppHeader
      title={gymName ?? ''}
      start={
        <Pressable accessibilityRole="button" accessibilityLabel={t('profile.title')} onPress={onAvatarPress} hitSlop={4} style={[styles.avatarRing, { borderColor: accent.fill }]}>
          <Avatar size={36} name={displayName} photoUri={avatarUrl} />
        </Pressable>
      }
      end={
        <Pressable accessibilityRole="button" accessibilityLabel={bellLabel(unreadNotificationCount, t)} onPress={onBellPress} style={styles.bell}>
          <Icon name="bell" size="md" color="text-primary" />
          <BellBadge count={unreadNotificationCount} />
        </Pressable>
      }
    />
  );
}

const styles = StyleSheet.create({
  avatarRing: { width: 40, height: 40, borderRadius: 20, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  bell: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
});
