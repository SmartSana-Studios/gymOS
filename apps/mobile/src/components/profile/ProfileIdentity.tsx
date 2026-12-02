import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { ProfileSkeleton } from '@/components/profile/ProfileSkeleton';
import { profileStyles as styles } from '@/components/profile/profileStyles';
import { Avatar } from '@/components/ui/Avatar';
import { ErrorFace } from '@/components/ui/ErrorFace';
import { LiveAlert } from '@/components/ui/LiveAlert';
import { GymLogo } from '@/components/ui/GymLogo';
import { Text } from '@/components/ui/Text';

type Props = {
  loading: boolean;
  loadError: boolean;
  onRetry: () => void;
  /** The photo being shown (the picked one while editing, otherwise the stored one), or null for the initial or silhouette. */
  photoUri: string | null;
  editing: boolean;
  onPressAvatar: () => void;
  displayName: string | null;
  gymName: string | null;
  /** The gym's logo address from the same read as its name; null or blank draws no mark. */
  gymLogoUrl: string | null;
  noActivePlan: boolean;
  planName: string | null;
};

/** Story 36.2 (MA-12, UX-DR124, UX-DR184): the identity block, the dominant element of Profile. Loading is the skeleton shaped like the screen, a failed core load is the
 * shared `ErrorFace` with "Try again", and once loaded it is the 72 pt `Avatar` with the 24 pt gym mark on its end-bottom corner (nothing when the gym has no logo), the
 * name in `headline` and one `body` line "gym · plan" ("No active plan" when there is none). The avatar is a button only while editing. Props only. */
export function ProfileIdentity({ loading, loadError, onRetry, photoUri, editing, onPressAvatar, displayName, gymName, gymLogoUrl, noActivePlan, planName }: Props) {
  const { t } = useTranslation();

  if (loading) return <ProfileSkeleton />;

  if (loadError) {
    return (
      <LiveAlert message={[t('profile.errorLoadTitle'), t('profile.errorLoadFailed')]} role="alert" style={styles.padded}>
        <ErrorFace title={t('profile.errorLoadTitle')} body={t('profile.errorLoadFailed')} onRetry={onRetry} />
      </LiveAlert>
    );
  }

  const avatar = (
    <View style={styles.avatarSlot}>
      <Avatar name={displayName} photoUri={photoUri} size={72} />
      <View style={styles.avatarMark}>
        <GymLogo uri={gymLogoUrl} size={24} outline />
      </View>
    </View>
  );
  const line = [gymName, noActivePlan ? t('profile.noActivePlan') : planName].filter((part): part is string => Boolean(part)).join(' · ');

  return (
    <View style={styles.identity}>
      {editing ? (
        <Pressable accessibilityRole="button" accessibilityLabel={t('profile.changePhoto')} onPress={onPressAvatar}>
          {avatar}
        </Pressable>
      ) : (
        avatar
      )}
      <Text variant="headline">{displayName}</Text>
      {line ? <Text variant="body">{line}</Text> : null}
    </View>
  );
}
