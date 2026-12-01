import type { ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, View, type PressableProps } from 'react-native';
import { useTranslation } from 'react-i18next';

import { BellBadge } from '@/components/home/BellBadge';
import { FocusRing, useFocusRing } from '@/components/ui/FocusRing';
import { Avatar } from '@/components/ui/Avatar';
import { GymLogo } from '@/components/ui/GymLogo';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { radiusTokens, spacingTokens } from '@/constants/tokens';
import { useReduceMotion } from '@/hooks/use-reduce-motion';
import { TOUCH_GAP } from '@/lib/a11y';
import { bellLabel, headerTargetSize } from '@/lib/homeView';
import { textActionLook } from '@/lib/ui/buttonSpec';

/**
 * Story 34.3 / 34.5 (MA-09, FR-261, UX-DR83, UX-DR184, UX-DR185): the Home header, drawn from props. At the start the gym's `GymLogo` (40, nothing at all when
 * there is no logo or it failed) and the gym name in `body-strong`, wrapping to two lines before an ellipsis; at the end the bell with its `BellBadge` and
 * the 36 pt `Avatar` (no gym mark: Profile adds it in Story 36.2). Only start and end offsets. The bell and the avatar sit in 44 (iOS) or 48 (Android) hit
 * areas with 8 between them, and never shrink, so a long name at 200% font scale wraps instead of pushing them off the screen.
 */
export function HomeHeader({
  gymLogoUrl,
  gymName,
  displayName,
  avatarUrl,
  unreadNotificationCount,
  onBellPress,
  onAvatarPress,
}: {
  gymLogoUrl: string | null;
  gymName: string | null;
  displayName: string | null;
  avatarUrl: string | null;
  unreadNotificationCount: number;
  onBellPress: () => void;
  onAvatarPress: () => void;
}) {
  const { t } = useTranslation();
  const side = headerTargetSize(Platform.OS);
  return (
    <View style={styles.header}>
      <View style={styles.branding}>
        <GymLogo uri={gymLogoUrl} size={40} />
        {gymName ? (
          <Text variant="body-strong" truncate="two-lines" style={styles.gymName}>
            {gymName}
          </Text>
        ) : null}
      </View>
      <View style={styles.actions}>
        <HeaderControl side={side} accessibilityLabel={bellLabel(unreadNotificationCount, t)} onPress={onBellPress}>
          <Icon name="bell" size="md" color="text-primary" />
          <BellBadge count={unreadNotificationCount} />
        </HeaderControl>
        <HeaderControl side={side} accessibilityLabel={t('profile.title')} onPress={onAvatarPress}>
          <Avatar size={36} name={displayName} photoUri={avatarUrl} />
        </HeaderControl>
      </View>
    </View>
  );
}

/** A header control: a hit area of `side` by `side` with its content centred, the tertiary press feedback and the shared focus ring. */
function HeaderControl({ side, accessibilityLabel, onPress, children }: { side: number; accessibilityLabel: string; onPress: PressableProps['onPress']; children: ReactNode }) {
  const focus = useFocusRing();
  const reduceMotion = useReduceMotion();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      onFocus={focus.onFocus}
      onBlur={focus.onBlur}
      style={({ pressed }) => {
        const look = textActionLook(pressed, false, reduceMotion);
        return [styles.control, { width: side, height: side }, pressed ? { opacity: look.opacity, transform: [{ scale: look.scale }] } : null];
      }}>
      {children}
      <FocusRing visible={focus.focused} radius={radiusTokens.control} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacingTokens['3'],
    paddingTop: spacingTokens['2'],
  },
  branding: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacingTokens['3'],
    flexShrink: 1,
  },
  gymName: {
    flexShrink: 1,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: TOUCH_GAP,
    flexShrink: 0,
  },
  control: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
