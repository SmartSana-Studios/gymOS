import { Image } from 'expo-image';
import { type ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { FocusRing, useFocusRing } from '@/components/ui/FocusRing';
import { Text } from '@/components/ui/Text';
import { colorTokens, radiusTokens, spacingTokens } from '@/constants/tokens';
import { ThemeScope } from '@/lib/theme-context';

const WHITE = colorTokens['scanner-text'];
const BLACK = colorTokens['scanner-ground'];

/** The dark wash that keeps white words readable on any photo. */
export function Scrim() {
  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" preserveAspectRatio="none">
      <Defs>
        <LinearGradient id="scrim" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={BLACK} stopOpacity="0.35" />
          <Stop offset="0.4" stopColor={BLACK} stopOpacity="0.1" />
          <Stop offset="1" stopColor={BLACK} stopOpacity="0.92" />
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="100%" height="100%" fill="url(#scrim)" />
    </Svg>
  );
}

/** After the Ladder workout cards on Mobbin: a tall photo, a small tag at the top start, a large uppercase title at the bottom. `height` is the card's least height:
 * at large text the words make the card taller instead of being clipped. */
export function PhotoCard({
  photo,
  height,
  tag,
  title,
  subtitle,
  lead,
  children,
  onPress,
  accessibilityLabel,
  style,
}: {
  photo: number;
  height: number;
  tag?: string;
  title?: string;
  subtitle?: string;
  /** Drawn above the subtitle: the large numeral. */
  lead?: ReactNode;
  children?: ReactNode;
  onPress?: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const focus = useFocusRing();
  const body = (
    <>
      <Image source={photo} style={StyleSheet.absoluteFill} contentFit="cover" />
      <Scrim />
      {tag ? (
        <View style={styles.tag}>
          <Text variant="body-small-strong" style={styles.words}>
            {tag}
          </Text>
        </View>
      ) : null}
      {/* Words and controls on a photo take the dark colours whatever the theme: the photo under them is dark. */}
      <ThemeScope scheme="dark">
        <View style={styles.foot}>
          {title ? (
            <Text variant="headline" style={[styles.words, styles.upper]}>
              {title}
            </Text>
          ) : null}
          {lead}
          {subtitle ? (
            <Text variant="body-small" style={styles.words}>
              {subtitle}
            </Text>
          ) : null}
          {children}
        </View>
      </ThemeScope>
    </>
  );
  if (!onPress) return <View style={[styles.card, { minHeight: height }, style]}>{body}</View>;
  return (
    // The ring is drawn outside the card, so the button around it does not clip; the card inside it does.
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} onPress={onPress} onFocus={focus.onFocus} onBlur={focus.onBlur} style={({ pressed }) => [style, pressed && styles.pressed]}>
      <View style={[styles.card, styles.fill, { minHeight: height }]}>{body}</View>
      <FocusRing visible={focus.focused} radius={radiusTokens.xl} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radiusTokens.xl, overflow: 'hidden', justifyContent: 'flex-end', backgroundColor: BLACK },
  fill: { flexGrow: 1 },
  pressed: { opacity: 0.85 },
  tag: { position: 'absolute', top: 0, start: spacingTokens['4'], paddingHorizontal: spacingTokens['3'], paddingVertical: spacingTokens['2'], borderBottomStartRadius: 12, borderBottomEndRadius: 12, backgroundColor: colorTokens['scanner-scrim'] },
  foot: { padding: spacingTokens['5'], gap: spacingTokens['2'] },
  words: { color: WHITE },
  upper: { textTransform: 'uppercase' },
});
