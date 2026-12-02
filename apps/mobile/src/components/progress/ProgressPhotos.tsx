import { memo } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';

import { progressStyles as styles } from '@/components/progress/progressStyles';
import { FocusRing, useFocusRing } from '@/components/ui/FocusRing';
import { Icon } from '@/components/ui/Icon';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Text } from '@/components/ui/Text';
import { radiusTokens } from '@/constants/tokens';
import { useTheme } from '@/hooks/use-theme';
import { photoThumbState } from '@/lib/progressView';

const THUMB = 72;

const thumb = StyleSheet.create({
  frame: { width: THUMB, height: THUMB, borderRadius: radiusTokens.sm, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  image: { width: '100%', height: '100%' },
  lock: { position: 'absolute', top: 4, end: 4, width: 22, height: 22, borderRadius: radiusTokens.full, alignItems: 'center', justifyContent: 'center' },
});

export interface PhotoDisplay {
  id: string;
  photoPath: string;
  sharedWithCoach: boolean;
  /** The entry's logged date (ISO), passed to the viewer as its optional `loggedAt` param so the photo there carries a date label (Story 36.6). */
  loggedAt: string;
  /** What a screen reader says: the date and, when private or failed, that (the label replaces the children, so it carries the lock). */
  label: string;
}

type ThumbProps = {
  id: string;
  photoPath: string;
  shared: boolean;
  loggedAt: string;
  label: string;
  /** The signed address, or undefined while it is being asked for or after it failed. */
  uri: string | undefined;
  failed: boolean;
  onOpen: (id: string, photoPath: string, shared: boolean, loggedAt: string) => void;
  onImageError: (id: string) => void;
};

/** One 72 pt thumbnail (UX-DR147): `sm` radius, a button labelled by its date and lock state, the photo, a `camera` placeholder while the signed address resolves or a
 * `warning-circle` when it failed (Phosphor, no emoji), and a `lock-simple` badge at the end top corner while it is not shared with the coach. Memoised, every prop a
 * primitive or a stable callback, so a long grid does not re-render when one photo changes. Props only. */
const ProgressPhotoThumb = memo(function ProgressPhotoThumb({ id, photoPath, shared, loggedAt, label, uri, failed, onOpen, onImageError }: ThumbProps) {
  const { colors } = useTheme();
  const focus = useFocusRing();
  const state = photoThumbState(uri, failed);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => onOpen(id, photoPath, shared, loggedAt)}
      onFocus={focus.onFocus}
      onBlur={focus.onBlur}
      style={[thumb.frame, { backgroundColor: colors.surface }]}>
      {state === 'ready' ? <Image source={{ uri }} style={thumb.image} accessible={false} onError={() => onImageError(id)} /> : null}
      {state === 'loading' ? <Icon name="camera" size="md" color="text-tertiary" /> : null}
      {state === 'failed' ? <Icon name="warning-circle" size="md" tint={colors.status.warning.text} /> : null}
      {!shared ? (
        <View style={[thumb.lock, { backgroundColor: colors.inverseSurface }]}>
          <Icon name="lock-simple" size="xs" color="inverse-text" />
        </View>
      ) : null}
      <FocusRing visible={focus.focused} radius={radiusTokens.sm} />
    </Pressable>
  );
});

type Props = {
  title: string;
  /** "No photos yet.", shown when there is no photo. */
  emptyText: string;
  photos: PhotoDisplay[];
  signedUrls: Record<string, string>;
  failedIds: Set<string>;
  onOpen: (id: string, photoPath: string, shared: boolean, loggedAt: string) => void;
  onImageError: (id: string) => void;
};

/** Story 36.5 (MA-15, UX-DR147): the photos under a section header: a wrapping grid of 72 pt thumbnails, or "No photos yet.". Privacy is unchanged: private by default, the
 * lock badge shows what is not shared, the signed addresses come from the screen. Props only. */
function ProgressPhotosBase({ title, emptyText, photos, signedUrls, failedIds, onOpen, onImageError }: Props) {
  return (
    <View>
      <SectionHeader title={title} />
      {photos.length === 0 ? (
        <View style={styles.photosEmpty}>
          <Text variant="body-small" themeColor="textSecondary">
            {emptyText}
          </Text>
        </View>
      ) : (
        <View style={styles.photoGrid}>
          {photos.map((photo) => (
            <ProgressPhotoThumb
              key={photo.id}
              id={photo.id}
              photoPath={photo.photoPath}
              shared={photo.sharedWithCoach}
              loggedAt={photo.loggedAt}
              label={photo.label}
              uri={signedUrls[photo.id]}
              failed={failedIds.has(photo.id)}
              onOpen={onOpen}
              onImageError={onImageError}
            />
          ))}
        </View>
      )}
    </View>
  );
}

export const ProgressPhotos = memo(ProgressPhotosBase);
