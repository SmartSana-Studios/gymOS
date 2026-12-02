import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Image, Pressable } from 'react-native';

import { profileStyles as styles } from '@/components/profile/profileStyles';
import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui/Card';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  loading: boolean;
  loadError: boolean;
  onRetry: () => void;
  /** The photo being shown (the picked one while editing, otherwise the stored one), or null for the empty circle. */
  photoUri: string | null;
  editing: boolean;
  onPressAvatar: () => void;
  displayName: string | null;
  gymName: string | null;
  noActivePlan: boolean;
  planName: string | null;
};

/** Story 36.1 (MA-12): the identity block, as the screen drew it before the split (old styling, Story 36.2 restyles): the loading spinner, the load error card with Try
 * again, and, once loaded, the avatar (a button only while editing), the name and the "gym · plan" line. Props only: no data, no navigation. */
export function ProfileIdentity({ loading, loadError, onRetry, photoUri, editing, onPressAvatar, displayName, gymName, noActivePlan, planName }: Props) {
  const { t } = useTranslation();
  const theme = useTheme();

  return (
    <>
      {loading && <ActivityIndicator style={styles.loadingIndicator} />}

      {!loading && loadError && (
        <Card style={styles.card}>
          <ThemedText type="small" style={styles.error}>
            {t('profile.errorLoadFailed')}
          </ThemedText>
          <Pressable accessibilityRole="button" onPress={onRetry}>
            <ThemedText type="link">{t('common.tryAgain')}</ThemedText>
          </Pressable>
        </Card>
      )}

      {!loading && !loadError && (
        <>
          <Pressable
            accessibilityRole={editing ? 'button' : undefined}
            disabled={!editing}
            onPress={onPressAvatar}
            style={[styles.avatar, { backgroundColor: theme.surfaceElevated }]}>
            {photoUri ? (
              <Image source={{ uri: photoUri }} style={styles.avatarImage} />
            ) : editing ? (
              <ThemedText type="small" style={styles.avatarPlaceholderText}>
                {t('onboarding.profile.addPhoto')}
              </ThemedText>
            ) : null}
          </Pressable>

          <ThemedText type="subtitle" style={styles.centered}>
            {displayName}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" style={styles.centered}>
            {gymName} · {noActivePlan ? t('profile.noActivePlan') : planName}
          </ThemedText>
        </>
      )}
    </>
  );
}
