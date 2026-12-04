import { StyleSheet, Text, type TextProps } from 'react-native';

import { ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useTextSize } from '@/lib/textSizeStore';

export type ThemedTextProps = TextProps & {
  type?: 'default' | 'title' | 'small' | 'smallBold' | 'subtitle' | 'link' | 'statNumeral';
  themeColor?: ThemeColor;
};

export function ThemedText({ style, type = 'default', themeColor, ...rest }: ThemedTextProps) {
  const theme = useTheme();
  const size = useTextSize();

  return (
    <Text
      style={[
        { color: theme[themeColor ?? 'text'] },
        type === 'default' && styles.default,
        type === 'title' && styles.title,
        type === 'small' && styles.small,
        type === 'smallBold' && styles.smallBold,
        type === 'subtitle' && styles.subtitle,
        type === 'link' && styles.link,
        type === 'statNumeral' && styles.statNumeral,
        size === 'large' ? null : scaled(styles[type], size),
        style,
      ]}
      {...rest}
    />
  );
}

// Story 8.3: Barlow replaces the system font app-wide. title/subtitle use
// the heavier weights uppercased + letter-spaced (the reference design's
// bold condensed-header look); default/small/smallBold use the lighter
// weights for body copy. fontWeight is omitted on these -- the weight lives
// in which Barlow font-family is selected, setting a numeric fontWeight
// alongside a specific static font-family is ignored by RN and would be
// misleading here.
const SCALE = { small: 0.86, standard: 0.93, xlarge: 1.12 } as const;

/** PREVIEW: the styles below are the Large sizes; the other choices scale them. */
function scaled(base: { fontSize?: number; lineHeight?: number }, size: keyof typeof SCALE) {
  return { fontSize: Math.round((base.fontSize ?? 14) * SCALE[size]), lineHeight: Math.round((base.lineHeight ?? 21) * SCALE[size]) };
}

// Owner, 2026-12-04: these base sizes are the Large text size; `SCALE` derives the other three.
const styles = StyleSheet.create({
  small: {
    fontFamily: 'Barlow_500Medium',
    fontSize: 13,
    lineHeight: 19,
  },
  smallBold: {
    fontFamily: 'Barlow_600SemiBold',
    fontSize: 13,
    lineHeight: 19,
  },
  default: {
    fontFamily: 'Barlow_400Regular',
    fontSize: 14,
    lineHeight: 21,
  },
  title: {
    fontFamily: 'Barlow_800ExtraBold',
    fontSize: 32,
    lineHeight: 40,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  subtitle: {
    fontFamily: 'Barlow_700Bold',
    fontSize: 21,
    lineHeight: 28,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  statNumeral: {
    fontFamily: 'Barlow_800ExtraBold',
    fontSize: 32,
    lineHeight: 36,
    fontVariant: ['tabular-nums'],
  },
  link: {
    fontFamily: 'Barlow_500Medium',
    lineHeight: 28,
    fontSize: 13,
  },
});
