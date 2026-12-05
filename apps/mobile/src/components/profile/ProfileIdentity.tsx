import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';

import { PHOTOS } from '@/components/ladder/photos';
import { Scrim } from '@/components/ladder/PhotoCard';

import { ProfileSkeleton } from '@/components/profile/ProfileSkeleton';
import { profileStyles as styles } from '@/components/profile/profileStyles';
import { Avatar } from '@/components/ui/Avatar';
import { ErrorFace } from '@/components/ui/ErrorFace';
import { FocusRing, useFocusRing } from '@/components/ui/FocusRing';
import { LiveAlert } from '@/components/ui/LiveAlert';
import { GymLogo } from '@/components/ui/GymLogo';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { colorTokens, radiusTokens } from '@/constants/tokens';
import { useAccent } from '@/hooks/use-gym-accent-color';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  loading: boolean;
  loadError: boolean;
  onRetry: () => void;
  /** The photo being shown (the picked one while editing, otherwise the stored one), or null for the initial or silhouette. */
  photoUri: string | null;
  /** Opens the edit drawer: the avatar and the round pencil on the cover. */
  onStartEdit: () => void;
  displayName: string | null;
  gymName: string | null;
  /** The gym's logo address from the same read as its name; null or blank draws no mark. */
  gymLogoUrl: string | null;
  noActivePlan: boolean;
  planName: string | null;
};

/** Story 36.2 (MA-12, UX-DR124, UX-DR184): the identity block, the dominant element of Profile. Loading is the skeleton shaped like the screen, a failed core load is the
 * shared `ErrorFace` with "Try again", and once loaded it is the 72 pt `Avatar` with the 24 pt gym mark on its end-bottom corner (nothing when the gym has no logo), the
 * name in `headline` and one `body` line "gym · plan" ("No active plan" when there is none). The avatar and the pencil on the cover open the edit drawer. Props only. */
export function ProfileIdentity({ loading, loadError, onRetry, photoUri, onStartEdit, displayName, gymName, gymLogoUrl, noActivePlan, planName }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const accent = useAccent();
  const editFocus = useFocusRing();
  const avatarFocus = useFocusRing();

  if (loading) return <ProfileSkeleton />;

  if (loadError) {
    return (
      <LiveAlert message={[t('profile.errorLoadTitle'), t('profile.errorLoadFailed')]} role="alert" style={styles.padded}>
        <ErrorFace title={t('profile.errorLoadTitle')} body={t('profile.errorLoadFailed')} onRetry={onRetry} />
      </LiveAlert>
    );
  }

  // 2026-12-04: cover band, overlapping avatar and large name, after the Ladder and Tonal profiles on Mobbin.
  const avatar = (
    <View style={[styles.avatarRing, { backgroundColor: colors.background }]}>
      <Avatar name={displayName} photoUri={photoUri} size={96} />
    </View>
  );
  const plan = noActivePlan ? t('profile.noActivePlan') : planName;

  return (
    <View>
      <View style={styles.cover}>
        <Image source={PHOTOS.ropes} style={StyleSheet.absoluteFill} contentFit="cover" />
        <Scrim />
        <Pressable accessibilityRole="button" accessibilityLabel={t('profile.editProfile')} onPress={onStartEdit} onFocus={editFocus.onFocus} onBlur={editFocus.onBlur} style={styles.coverEdit}>
          <Icon name="pencil-simple" size="sm" color="scanner-text" />
          {/* White and inside the dark disc, so it reads over any photo in either theme. */}
          <FocusRing visible={editFocus.focused} radius={radiusTokens.full} color={colorTokens['scanner-text']} inside />
        </Pressable>
      </View>
      <View style={styles.identity}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('profile.changePhoto')} onPress={onStartEdit} onFocus={avatarFocus.onFocus} onBlur={avatarFocus.onBlur} style={styles.avatarButton}>
          {avatar}
          {/* Inside the ground-coloured rim, so it never lands on the cover photo. */}
          <FocusRing visible={avatarFocus.focused} radius={radiusTokens.full} inside />
        </Pressable>
        <Text variant="headline" accessibilityRole="header" style={styles.name}>
          {displayName}
        </Text>
        {gymName ? (
          <View style={styles.coverGym}>
            <GymLogo uri={gymLogoUrl} size={24} outline />
            <Text variant="body-small-strong" themeColor="textSecondary">
              {gymName}
            </Text>
          </View>
        ) : null}
        {plan ? (
          <View style={[styles.planChip, { backgroundColor: accent.muted }]}>
            <Icon name="ticket" size="xs" tint={accent.text} />
            <Text variant="body-small-strong" style={{ color: accent.text }}>
              {plan}
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}
