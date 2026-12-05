import { Pressable, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';

import { BellBadge } from '@/components/home/BellBadge';
import { AppHeader } from '@/components/ladder/AppHeader';
import { Avatar } from '@/components/ui/Avatar';
import { FocusRing, useFocusRing } from '@/components/ui/FocusRing';
import { GymLogo } from '@/components/ui/GymLogo';
import { Icon } from '@/components/ui/Icon';
import { radiusTokens } from '@/constants/tokens';
import { useAccent } from '@/hooks/use-gym-accent-color';
import { bellLabel } from '@/lib/homeView';

/** Home's header bar: the member's ringed avatar, the gym's logo beside the gym's name, and the bell. A gym with no logo (or one that fails to load) draws the name
 * alone: `GymLogo` renders nothing then, never a placeholder. */
export function HomeBar({
  gymName,
  gymLogoUrl,
  displayName,
  avatarUrl,
  unreadNotificationCount,
  onBellPress,
  onAvatarPress,
}: {
  gymName: string | null;
  gymLogoUrl: string | null;
  displayName: string | null;
  avatarUrl: string | null;
  unreadNotificationCount: number;
  onBellPress: () => void;
  onAvatarPress: () => void;
}) {
  const { t } = useTranslation();
  const accent = useAccent();
  const avatarFocus = useFocusRing();
  const bellFocus = useFocusRing();
  return (
    <AppHeader
      title={gymName ?? ''}
      start={
        <>
          <Pressable accessibilityRole="button" accessibilityLabel={t('profile.title')} onPress={onAvatarPress} onFocus={avatarFocus.onFocus} onBlur={avatarFocus.onBlur} hitSlop={4} style={[styles.avatarRing, { borderColor: accent.fill }]}>
            <Avatar size={36} name={displayName} photoUri={avatarUrl} />
            <FocusRing visible={avatarFocus.focused} radius={radiusTokens.full} />
          </Pressable>
          <GymLogo uri={gymLogoUrl} size={40} />
        </>
      }
      end={
        <Pressable accessibilityRole="button" accessibilityLabel={bellLabel(unreadNotificationCount, t)} onPress={onBellPress} onFocus={bellFocus.onFocus} onBlur={bellFocus.onBlur} style={styles.bell}>
          <Icon name="bell" size="md" color="text-primary" />
          <BellBadge count={unreadNotificationCount} />
          <FocusRing visible={bellFocus.focused} radius={radiusTokens.full} />
        </Pressable>
      }
    />
  );
}

const styles = StyleSheet.create({
  avatarRing: { width: 40, height: 40, borderRadius: 20, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  bell: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
});
