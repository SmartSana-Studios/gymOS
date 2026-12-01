import { Pressable, StyleSheet } from 'react-native';

import { FocusRing, useFocusRing } from '@/components/ui/FocusRing';
import { Text } from '@/components/ui/Text';
import { radiusTokens, spacingTokens } from '@/constants/tokens';

/** Story 34.8 (UX-DR91): the button of a Check In result overlay. The overlay's `on-fill` is its background and the overlay's `fill` its label, so the pair
 * reads at least 4.56:1 in both themes (`checkInOverlayColors`, `lowOverlayContrastPairs`). `rounded.control`, at least 52 high, the `button` type; the label
 * wraps and the button grows rather than clipping. Story 34.9: it shows the `FocusRing` in `ringColor` (the overlay's `on-fill`, the colour proven against the
 * overlay's `fill`) for a hardware keyboard or switch access. Props only. */
export function OverlayButton({
  label,
  background,
  labelColor,
  ringColor,
  onPress,
}: {
  label: string;
  background: string;
  labelColor: string;
  ringColor: string;
  onPress: () => void;
}) {
  const focus = useFocusRing();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      onFocus={focus.onFocus}
      onBlur={focus.onBlur}
      style={[styles.button, { backgroundColor: background }]}>
      <Text variant="button" style={[styles.label, { color: labelColor }]}>
        {label}
      </Text>
      <FocusRing visible={focus.focused} radius={radiusTokens.control} color={ringColor} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: spacingTokens['control-height'],
    borderRadius: radiusTokens.control,
    paddingVertical: spacingTokens['3'],
    paddingHorizontal: spacingTokens['5'],
  },
  label: {
    textAlign: 'center',
  },
});
