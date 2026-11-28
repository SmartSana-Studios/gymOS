import { Platform, View, type ViewProps } from 'react-native';

import { useScheme } from '@/lib/theme-context';
import { cardLook, type CardVariant } from '@/lib/cardLook';

export type { CardVariant };

export interface CardProps extends ViewProps {
  variant?: CardVariant;
}

// React Native's `boxShadow` draws on Android from API 28. On older Android
// (the 7.0 floor) a native elevation stands in so a light raised card still
// lifts off the paper.
const NEEDS_ELEVATION = Platform.OS === 'android' && Number(Platform.Version) < 28;
const LEGACY_ANDROID_ELEVATION = { elevation: 3 } as const;

/** DESIGN.md's Elevation & Depth spec (Story 32.4, UX-DR13). `flat` (default)
 * is a passive container: `surface` with a hairline border in both themes.
 * `raised` is for the one lifted element on a screen: dark is `surface-raised`
 * with a hairline border and no shadow; light is white `surface-raised` with
 * a soft two-layer shadow and no border. The look is precomputed per theme
 * (lib/cardLook.ts). */
export function Card({ style, variant = 'flat', ...rest }: CardProps) {
  const look = cardLook(variant, useScheme());
  const raisedLight = variant === 'raised' && look.boxShadow !== undefined;

  return (
    <View
      style={[
        { borderRadius: 16, padding: 16 },
        look,
        raisedLight && NEEDS_ELEVATION ? LEGACY_ANDROID_ELEVATION : null,
        style,
      ]}
      {...rest}
    />
  );
}
