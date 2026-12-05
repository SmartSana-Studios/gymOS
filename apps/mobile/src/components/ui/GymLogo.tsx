import { Image } from 'expo-image';
import { memo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useOnForeground } from '@/hooks/use-on-foreground';
import { useTheme } from '@/hooks/use-theme';
import { gymLogoSpec, logoSource } from '@/lib/ui/structureSpec';

/**
 * Story 32.11 (UX-DR185; DESIGN.md "Imagery", EXPERIENCE.md "gym logo"): the
 * gym's logo, shown unclipped (`contain`) on `surface-raised` with radius `sm`
 * and never recoloured (there is no tint prop). It renders nothing at all, not
 * a placeholder box, when there is no logo address or the logo fails to load.
 * Hidden from assistive technology by default, because it sits beside the gym's
 * name; pass `accessibilityLabel` where it stands alone.
 *
 * A failure is not permanent (Story 34.5, Epic 32 closure item 3): a logo that failed to load (a dropped connection, a timeout) is tried again when the app
 * returns to the foreground (`lib/appForeground.ts`), so one transient failure does not hide the gym's logo until the app is restarted.
 *
 * It holds no gym data of its own: the caller passes the active gym's logo
 * address, and the only state is which address last failed, so after a gym
 * switch (a different address) the previous gym's logo or failure cannot remain.
 * The caller keys the accent cache by gym (Story 32.6), not this component.
 *
 * `size` is the square the logo is fitted into (the Home header, the gate
 * screens, the celebration's 120).
 */
export interface GymLogoProps {
  uri: string | null | undefined;
  /** The side of the square, in points. */
  size?: number;
  accessibilityLabel?: string;
  /** Story 36.2: a hairline `border` ring around the logo, for the 24-pt mark on the Profile avatar's corner, where the logo meets a photo. Off by default. */
  outline?: boolean;
  testID?: string;
}

const styles = StyleSheet.create({
  image: { width: '100%', height: '100%' },
});

const HIDDEN = Object.freeze({ accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' } as const);

function GymLogoBase({ uri, size = 40, accessibilityLabel, outline = false, testID }: GymLogoProps) {
  const { colors } = useTheme();
  const spec = gymLogoSpec(colors);
  const [failedUri, setFailedUri] = useState<string | null>(null);
  useOnForeground(() => setFailedUri(null));
  const source = logoSource(uri, failedUri);
  if (source === null) return null;
  const a11y = accessibilityLabel ? { accessible: true, accessibilityRole: 'image' as const, accessibilityLabel } : HIDDEN;
  return (
    <View {...a11y} testID={testID} style={{ width: size, height: size, borderRadius: spec.radius, backgroundColor: spec.background, ...(outline ? { borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border } : null) }}>
      <Image source={{ uri: source }} recyclingKey={source} style={styles.image} contentFit={spec.contentFit} onError={() => setFailedUri(source)} accessible={false} />
    </View>
  );
}

export const GymLogo = memo(GymLogoBase);
