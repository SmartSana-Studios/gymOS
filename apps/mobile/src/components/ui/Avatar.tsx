import { Image } from 'expo-image';
import { memo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/hooks/use-theme';
import { avatarContent } from '@/lib/ui/avatarContent';
import { avatarSpec, type AvatarSize } from '@/lib/ui/structureSpec';

/**
 * Story 32.11 (UX-DR64; DESIGN.md "Avatar"): a circle in 36 (Home header), 72
 * (Profile) or 96 (onboarding) on `surface-raised` with a `border` hairline. It
 * shows the photo (cover), else the first letter of the first name in `heading`
 * and `text-primary`, else a `user` silhouette in `text-secondary` while no name
 * exists (`lib/ui/avatarContent.ts` decides). A photo that fails to load falls
 * back to the letter or silhouette. The gym accent is never used here, and the
 * 24-pt gym mark on the Profile avatar's corner is Story 36.2's.
 *
 * The size is fixed, so a list of them never reflows; the image library is the
 * one the app already uses (`expo-image`), which caches on disk and decodes at
 * the drawn size. Hidden from assistive technology unless the caller passes an
 * `accessibilityLabel`: beside a name it adds nothing.
 */
export interface AvatarProps {
  /** The member's display name; the first letter of its first word is shown when there is no photo. */
  name?: string | null;
  /** A photo address. */
  photoUri?: string | null;
  size?: AvatarSize;
  accessibilityLabel?: string;
  testID?: string;
}

const styles = StyleSheet.create({
  photo: { width: '100%', height: '100%' },
});

const HIDDEN = Object.freeze({ accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' } as const);

function AvatarBase({ name, photoUri, size = 72, accessibilityLabel, testID }: AvatarProps) {
  const spec = avatarSpec(size, useTheme().colors);
  // A failure belongs to an address, so a new photo is tried afresh without an effect.
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const content = avatarContent(name, photoUri && photoUri.trim() === failedUri ? null : photoUri);
  const a11y = accessibilityLabel ? { accessible: true, accessibilityRole: 'image' as const, accessibilityLabel } : HIDDEN;
  return (
    <View
      {...a11y}
      testID={testID}
      style={spec.circle}>
      {content.kind === 'photo' ? (
        <Image
          source={{ uri: content.uri }}
          // Epic 32 review: keyed on the address, so a gym or member switch blanks the old bitmap before the new one decodes.
          recyclingKey={content.uri}
          style={styles.photo}
          contentFit="cover"
          onError={() => setFailedUri(content.uri)}
          accessible={false}
        />
      ) : content.kind === 'letter' ? (
        <Text variant={spec.letterType} maxFontSizeMultiplier={spec.letterMaxScale} style={spec.letterStyle}>
          {content.letter}
        </Text>
      ) : (
        <Icon name="user" size={spec.silhouette} tint={spec.silhouetteColor} />
      )}
    </View>
  );
}

export const Avatar = memo(AvatarBase);
