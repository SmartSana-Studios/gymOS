import '@/global.css';

import { Platform } from 'react-native';

import { legacyColors, resolveColors } from '@/lib/themeResolve';

// Story 32.2: the legacy eight-key colour sets are derived from the token file
// (constants/tokens.ts) through lib/themeResolve.ts; nothing is written out by
// hand here. `light` is now the real light set (background #FAFAF7), no longer
// the old placeholder, and is still not served: useTheme() returns dark until
// the scheme provider arrives (Story 32.4). Per-gym accent lives exclusively in
// `useGymAccentColor()` (hooks/use-gym-accent-color.tsx).
export const Colors = {
  light: legacyColors(resolveColors('light')),
  dark: legacyColors(resolveColors('dark')),
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
