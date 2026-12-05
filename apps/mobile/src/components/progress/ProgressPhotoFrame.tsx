import { memo } from 'react';
import { ActivityIndicator, Image, Platform, StyleSheet, View } from 'react-native';

import { LiveAlert } from '@/components/ui/LiveAlert';
import { Text } from '@/components/ui/Text';
import { radiusTokens, spacingTokens } from '@/constants/tokens';
import { useTheme } from '@/hooks/use-theme';
import type { PhotoViewerState } from '@/lib/progressEntriesView';

const SPINNER_SIZE = Platform.OS === 'android' ? 24 : 'small';

const styles = StyleSheet.create({
  box: { width: '100%', borderRadius: radiusTokens.lg, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  image: { width: '100%', height: '100%' },
  failure: { padding: spacingTokens['4'] },
});

type Props = {
  state: PhotoViewerState;
  /** The signed address; read only in the `ready` state. */
  uri: string | null;
  /** The box height, `photoBoxHeight(windowHeight)`: at most 60% of the window. */
  height: number;
  /** What a screen reader says for the photo ("Progress photo, 10 Nov"). */
  label: string;
  /** What a screen reader says while it loads. */
  loadingLabel: string;
  /** "Couldn't load this photo." */
  failureText: string;
  onImageError: () => void;
};

/** MA-29 "Photo viewer" (UX-DR139): the photo contained (letterboxed, no zoom) on `surface` in a box of the full content width and the given height. Loading is the one
 * accepted non-skeleton load (the content is one image): a single 24 pt `text-secondary` spinner centred in the box. A photo that cannot load is the failure sentence in the
 * same box. The address comes from the screen and is never stored or logged here. Props only. */
function ProgressPhotoFrameBase({ state, uri, height, label, loadingLabel, failureText, onImageError }: Props) {
  const { colors } = useTheme();
  return (
    <View style={[styles.box, { height, backgroundColor: colors.surface }]}>
      {state === 'loading' ? (
        <View accessible accessibilityRole="progressbar" accessibilityLabel={loadingLabel}>
          <ActivityIndicator size={SPINNER_SIZE} color={colors.textSecondary} />
        </View>
      ) : null}
      {state === 'ready' && uri ? <Image source={{ uri }} style={styles.image} resizeMode="contain" accessibilityRole="image" accessibilityLabel={label} onError={onImageError} /> : null}
      {state === 'failed' ? (
        <LiveAlert message={failureText} style={styles.failure}>
          <Text variant="body-small" themeColor="textSecondary">
            {failureText}
          </Text>
        </LiveAlert>
      ) : null}
    </View>
  );
}

export const ProgressPhotoFrame = memo(ProgressPhotoFrameBase);
