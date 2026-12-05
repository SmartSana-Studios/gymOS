import { memo, type ReactNode, type Ref } from 'react';
import { Pressable, StyleSheet, View, type AccessibilityRole, type HostInstance, type ViewStyle } from 'react-native';

import { FocusRing, useFocusRing } from '@/components/ui/FocusRing';
import { radiusTokens, spacingTokens } from '@/constants/tokens';
import { useAccent } from '@/hooks/use-gym-accent-color';
import { useTheme } from '@/hooks/use-theme';

/** Story 35.9 (UX-DR44): the `tile`, a generic block with no selection behaviour and no words of its own (the badge shelf is its only user). Fill `surface`,
 * `lg` radius, content inset 16 pt measured INSIDE the border: the border is 1 pt `border`, or 2 pt `accent-fill` when `earned`, and the padding is reduced by
 * the border so a tile of either state has the same content box. `minHeight` is at least 44. With `onPress` it is one button (pressed fill `surface-raised`,
 * the shared keyboard focus ring), taking `ref` so a sheet can hand the screen reader's focus back to it; without, a plain block. Prop-only: the caller passes
 * the label and every word. */
export interface TileProps {
  children: ReactNode;
  /** The earned look: a 2 pt border in the gym accent instead of the 1 pt `border`. */
  earned?: boolean;
  /** A minimum height; never below 44. */
  minHeight?: number;
  onPress?: () => void;
  accessibilityLabel?: string;
  accessibilityRole?: AccessibilityRole;
  ref?: Ref<HostInstance>;
}

const TILE_INSET = spacingTokens['4'];
const BORDER_REST = 1;
const BORDER_EARNED = 2;
const TOUCH_MIN = spacingTokens['touch-min'];

const styles = StyleSheet.create({
  tile: { borderRadius: radiusTokens.lg, alignSelf: 'stretch', flexGrow: 1 },
});

function TileBase({ children, earned = false, minHeight, onPress, accessibilityLabel, accessibilityRole, ref }: TileProps) {
  const theme = useTheme();
  const accent = useAccent();
  const focus = useFocusRing();
  const borderWidth = earned ? BORDER_EARNED : BORDER_REST;
  const floor = minHeight !== undefined && minHeight > TOUCH_MIN ? minHeight : TOUCH_MIN;
  const frame: ViewStyle = {
    minHeight: floor,
    borderWidth,
    borderColor: earned ? accent.fill : theme.colors.border,
    padding: TILE_INSET - borderWidth,
  };
  if (!onPress) {
    return (
      <View ref={ref} style={[styles.tile, frame, { backgroundColor: theme.colors.surface }]} accessible={accessibilityLabel ? true : undefined} accessibilityLabel={accessibilityLabel} accessibilityRole={accessibilityRole}>
        {children}
      </View>
    );
  }
  return (
    <Pressable
      ref={ref}
      accessibilityRole={accessibilityRole ?? 'button'}
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      onFocus={focus.onFocus}
      onBlur={focus.onBlur}
      style={({ pressed }) => [styles.tile, frame, { backgroundColor: pressed ? theme.colors.surfaceRaised : theme.colors.surface }]}>
      {children}
      <FocusRing visible={focus.focused} radius={radiusTokens.lg} />
    </Pressable>
  );
}

export const Tile = memo(TileBase);
