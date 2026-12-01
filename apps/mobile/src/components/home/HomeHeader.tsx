import { Image, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Icon } from '@/components/ui/Icon';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** Story 34.3: the Home header, drawn from props. Gym logo and name at the start; the bell (with its unread badge) and the avatar at the end. */
export function HomeHeader({
  gymLogoUrl,
  gymName,
  avatarUrl,
  unreadNotificationCount,
  onBellPress,
  onAvatarPress,
}: {
  gymLogoUrl: string | null;
  gymName: string | null;
  avatarUrl: string | null;
  unreadNotificationCount: number;
  onBellPress: () => void;
  onAvatarPress: () => void;
}) {
  const { t } = useTranslation();
  const theme = useTheme();
  return (
    <View style={styles.header}>
      <View style={styles.headerBranding}>
        {gymLogoUrl && <Image source={{ uri: gymLogoUrl }} style={styles.gymLogo} />}
        {gymName && (
          <ThemedText type="smallBold" numberOfLines={1} style={styles.gymName}>
            {gymName}
          </ThemedText>
        )}
      </View>
      <View style={styles.headerActions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('notifications.title')}
          onPress={onBellPress}
          hitSlop={Spacing.two}
          style={styles.bellButton}>
          <Icon name="bell" size="md" color="text-primary" />
          {unreadNotificationCount > 0 && (
            <View style={styles.bellBadge}>
              <ThemedText type="small" style={styles.bellBadgeText}>
                {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
              </ThemedText>
            </View>
          )}
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('profile.title')}
          onPress={onAvatarPress}
          style={[styles.avatar, { backgroundColor: theme.surfaceElevated }]}>
          {avatarUrl ? <Image source={{ uri: avatarUrl }} style={styles.avatarImage} /> : null}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Spacing.two,
  },
  headerBranding: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    flexShrink: 1,
  },
  gymLogo: {
    width: 40,
    height: 40,
    borderRadius: Spacing.one,
  },
  gymName: {
    flexShrink: 1,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  bellButton: {
    padding: Spacing.one,
  },
  bellBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 3,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F87171',
  },
  bellBadgeText: {
    color: '#0A0F17',
    fontSize: 10,
    lineHeight: 12,
    fontWeight: '700',
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    overflow: 'hidden',
  },
  avatarImage: {
    width: 36,
    height: 36,
  },
});
