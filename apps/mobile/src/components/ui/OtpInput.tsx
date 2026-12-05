import { useEffect, useMemo, useRef } from 'react';
import { Animated, Pressable, StyleSheet, TextInput, useWindowDimensions, View, type TextInputInstance, type ViewStyle } from 'react-native';

import { FocusRing, useFocusRing } from '@/components/ui/FocusRing';
import { Text } from '@/components/ui/Text';
import { radiusTokens } from '@/constants/tokens';
import { useAccent } from '@/hooks/use-gym-accent-color';
import { useTheme } from '@/hooks/use-theme';
import { OTP_BOX_INPUT_FLAGS, otpActiveBox, otpBoxMetrics, otpBoxState, type OtpBoxState } from '@/lib/otpView';
import { useScheme } from '@/lib/theme-context';
import { inputSpec } from '@/lib/ui/inputSpec';

export interface OtpInputProps {
  value: string;
  onChangeText: (value: string) => void;
  length: number;
  editable?: boolean;
  autoFocus?: boolean;
  /** Focus the field this long after it appears, for a screen that is still sliding in. */
  autoFocusDelayMs?: number;
  /** Animated.Value driving a horizontal shake on error -- owned/triggered
   * by the screen (onboarding/otp.tsx, Story 8.6), same as today. */
  shakeValue?: Animated.Value;
  /** Story 37.3: a wrong code is showing and nothing has been typed since, so every box takes the danger border. */
  invalid?: boolean;
  /** Story 37.3: the one name a screen reader gives the field ("Verification code, 6 digits"); the drawn boxes are hidden from it. */
  accessibilityLabel: string;
  /** The error showing, if any: read with the field. */
  accessibilityHint?: string;
}

const STATES: readonly OtpBoxState[] = ['empty', 'filled', 'invalid', 'disabled'];

const styles = StyleSheet.create({
  // The code is a string of Western digits read left to right, so the row never mirrors (DESIGN "Input", OTP).
  boxRow: { flexDirection: 'row', direction: 'ltr', justifyContent: 'center', alignSelf: 'center' },
  box: { alignItems: 'center', justifyContent: 'center' },
  digit: { textAlign: 'center' },
  hiddenInput: { position: 'absolute', opacity: 0, height: 1, width: 1 },
});

/** Presentational restyle of the existing 6-box OTP entry (onboarding/otp.tsx) -- the same "one hidden TextInput drives N visual boxes" pattern for auto-advance and
 * paste-fill, unchanged. The screen keeps owning `value`, the verification and the shake, including the digit filter on `onChangeText`; this component renders it and
 * passes the raw text straight through. Story 37.3: the boxes are the shared `input` look (a filled box takes the accent border, a running verification disables them,
 * a wrong code marks them), 44 by 56 (40 wide on a narrow window), one tap target that focuses the input, and hidden from assistive technology, which sees the one field. */
export function OtpInput({ value, onChangeText, length, editable = true, autoFocus, autoFocusDelayMs, shakeValue, invalid = false, accessibilityLabel, accessibilityHint }: OtpInputProps) {
  const scheme = useScheme();
  const theme = useTheme();
  const accent = useAccent();
  const { width: windowWidth } = useWindowDimensions();
  const inputRef = useRef<TextInputInstance>(null);
  const focus = useFocusRing({ disabled: !editable });
  const metrics = otpBoxMetrics(windowWidth, length);

  useEffect(() => {
    if (autoFocusDelayMs === undefined) return;
    const timer = setTimeout(() => inputRef.current?.focus(), autoFocusDelayMs);
    return () => clearTimeout(timer);
  }, [autoFocusDelayMs]);

  // The four looks are built once per theme and accent, not per box.
  const looks = useMemo(() => {
    const out = {} as Record<OtpBoxState, { box: ViewStyle; digitColor: string }>;
    for (const state of STATES) {
      const spec = inputSpec(OTP_BOX_INPUT_FLAGS[state], theme.colors, accent);
      out[state] = {
        box: { backgroundColor: spec.background, borderColor: spec.border, borderWidth: spec.borderWidth, borderRadius: spec.radius },
        digitColor: spec.textColor,
      };
    }
    return out;
  }, [theme.colors, accent]);

  const sizeStyle = useMemo(() => ({ width: metrics.boxWidth, height: metrics.boxHeight }), [metrics.boxWidth, metrics.boxHeight]);
  const rowStyle = useMemo(
    () => [styles.boxRow, { width: metrics.rowWidth, columnGap: metrics.gap }, shakeValue ? { transform: [{ translateX: shakeValue }] } : null],
    [metrics.rowWidth, metrics.gap, shakeValue],
  );
  const active = otpActiveBox(value.length, length);

  return (
    <>
      {/* One target at least as high as a box (56) that focuses the hidden input; it and the boxes are hidden from assistive technology, which sees the field below. */}
      <Pressable onPress={() => inputRef.current?.focus()} accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Animated.View style={rowStyle}>
          {Array.from({ length }).map((_, i) => {
            const state = otpBoxState(i, value.length, { disabled: !editable, invalid });
            const look = looks[state];
            return (
              <View key={i} style={[styles.box, sizeStyle, look.box]}>
                <Text variant="stat-numeral" style={[styles.digit, { color: look.digitColor }]}>
                  {value[i] ?? ''}
                </Text>
                <FocusRing visible={focus.focused && i === active} radius={radiusTokens.control} />
              </View>
            );
          })}
        </Animated.View>
      </Pressable>
      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={onChangeText}
        keyboardAppearance={scheme}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="sms-otp"
        autoFocus={autoFocus}
        editable={editable}
        maxLength={length}
        onFocus={focus.onFocus}
        onBlur={focus.onBlur}
        accessibilityLabel={accessibilityLabel}
        accessibilityHint={accessibilityHint}
        accessibilityState={{ disabled: !editable }}
        style={styles.hiddenInput}
      />
    </>
  );
}
