import { Image, type ImageSource } from 'expo-image';
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/hooks/use-theme';
import { backdropLayers } from '@/lib/celebrationLayout';

/** Story 35.10 (UX-DR35 image 2, EXPERIENCE MA-20 "Backdrop contrast"): the backdrop slot of the milestone celebration. Which layers draw is `backdropLayers`: with no
 * image nothing at all (the plain `background` of the screen shows, nothing is laid out), with one the image filling the screen and `celebration-scrim` (`background`
 * at 75%) over it, so the text on top keeps 9.57:1 in Light and 16.78:1 in Dark over the brightest duotone pixel. Absolutely positioned behind the content, never
 * touchable, decorative and hidden from assistive technology. Prop-only: `source` comes from `celebrationBackdropImage.ts`. */
export interface CelebrationBackdropProps {
  source: ImageSource | number | null;
}

const styles = StyleSheet.create({
  fill: StyleSheet.absoluteFill,
});

function CelebrationBackdropBase({ source }: CelebrationBackdropProps) {
  const theme = useTheme();
  const layers = backdropLayers(source !== null);
  if (!layers.image || source === null) return null;
  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.fill}>
      <Image source={source} contentFit="cover" accessible={false} style={styles.fill} />
      {layers.scrim ? <View style={[styles.fill, { backgroundColor: theme.colors.celebrationScrim }]} /> : null}
    </View>
  );
}

export const CelebrationBackdrop = memo(CelebrationBackdropBase);
