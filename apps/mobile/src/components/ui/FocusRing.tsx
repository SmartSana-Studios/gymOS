import { memo, useCallback, useState } from 'react';
import type { NativeSyntheticEvent, TargetedEvent } from 'react-native';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/hooks/use-theme';
import { insideRingGeometry, nextFocusState, ringColor, ringGeometry, ringVisible } from '@/lib/ui/focusRingSpec';

/**
 * Story 32.9 (UX-DR38, UX-DR161): the focus ring. A 2-pt ring in `text-primary`
 * drawn 2 pt outside the control, on every focusable control, for hardware
 * keyboard and switch access focus. Never the accent and never used for
 * selection. `Button`, `Input`, `SwitchRow` and `SegmentedControl` use it; the
 * rule and the geometry are pure (`lib/ui/focusRingSpec.ts`).
 *
 * `useFocusRing` tracks focus for one control (a state boolean and two stable
 * callbacks); `FocusRing` draws the ring as the control's last child, so it
 * costs nothing while the control is not focused. The control must not clip its
 * children.
 */

type FocusHandler = (event: NativeSyntheticEvent<TargetedEvent>) => void;

export function useFocusRing({
  disabled = false,
  onFocus,
  onBlur,
}: {
  disabled?: boolean;
  onFocus?: FocusHandler | null;
  onBlur?: FocusHandler | null;
} = {}) {
  const [focused, setFocused] = useState(false);
  const handleFocus = useCallback<FocusHandler>(
    (event) => {
      setFocused((current) => nextFocusState(current, 'focus', disabled));
      onFocus?.(event);
    },
    [disabled, onFocus],
  );
  const handleBlur = useCallback<FocusHandler>(
    (event) => {
      setFocused((current) => nextFocusState(current, 'blur', disabled));
      onBlur?.(event);
    },
    [disabled, onBlur],
  );
  return { focused: ringVisible(focused, disabled), onFocus: handleFocus, onBlur: handleBlur };
}

const styles = StyleSheet.create({
  ring: { position: 'absolute', pointerEvents: 'none' },
});

/** `color` is for a control on a surface that ignores the theme (Check In's scanner, Story 34.9: `scanner-text` so the ring stays visible on black); everywhere
 * else the ring is `text-primary`. */
/** `inside` (Story 36.2) draws the ring inside the control instead of 2 pt outside it, for a control that runs to the screen edge (a full-bleed `ListRow`). */
function FocusRingBase({ visible, radius, color, inside = false }: { visible: boolean; radius: number; color?: string; inside?: boolean }) {
  const theme = useTheme();
  if (!visible) return null;
  const { inset, borderWidth, borderRadius } = inside ? insideRingGeometry(radius) : ringGeometry(radius);
  return (
    <View
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={[styles.ring, { top: inset, bottom: inset, start: inset, end: inset, borderWidth, borderRadius, borderColor: color ?? ringColor(theme.colors) }]}
    />
  );
}

export const FocusRing = memo(FocusRingBase);
