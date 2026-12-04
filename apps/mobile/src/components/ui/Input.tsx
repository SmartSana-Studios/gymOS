import { useEffect, useMemo, useState, type Ref } from 'react';
import { Platform, StyleSheet, TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';

import { FocusRing, useFocusRing } from '@/components/ui/FocusRing';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { spacingTokens } from '@/constants/tokens';
import { useBoldText } from '@/hooks/use-bold-text';
import { useAccent } from '@/hooks/use-gym-accent-color';
import { useTheme } from '@/hooks/use-theme';
import { useTextSize } from '@/lib/textSizeStore';
import { announce } from '@/lib/a11y';
import { resolveTypography } from '@/lib/typography';
import { useScheme } from '@/lib/theme-context';
import { fieldErrorAnnouncement, inputSpec } from '@/lib/ui/inputSpec';

/**
 * Story 32.9 (UX-DR50, UX-DR51; DESIGN.md "Input"): a labelled text field. The
 * label is always visible above the field (sentence case, never a placeholder
 * in its place); `surface` fill, `border-strong` border, radius 12, 52-pt
 * minimum height. Focus switches the border to a 2-pt `accent-fill` and adds
 * the focus ring; an error switches it to `status-danger-text` and shows an
 * error line under the field, a `warning-circle` and words (colour is never the
 * only cue). The keyboard follows the app theme (iOS `keyboardAppearance`).
 *
 * Controlled by the caller: `error` is whatever `lib/fieldValidation.ts`
 * returned, so when it shows is the one validation rule, not this component's.
 * The error is linked to the field for assistive technology as far as React
 * Native 0.88 allows: it is the field's `accessibilityHint` (VoiceOver and
 * TalkBack read it with the label and value), and the error line is a polite
 * live region on Android; React Native has no prop that sets the Android
 * `TextInput.setError` (recorded in `docs/decisions.md`). A screen announces a
 * submit-time error with `announce()`.
 *
 * Story 37.5 (Epic 32 closure item): iOS has no live regions, so an error that appears on blur was silent there. The component now speaks a new error (or new words) once
 * through `announce()` on every platform but Android, which has the live region (`fieldErrorAnnouncement`, one of the two for a given message). A screen that announces its
 * own submit-time summary passes `announceError={false}`.
 */
export interface InputProps extends Omit<TextInputProps, 'style' | 'editable' | 'placeholderTextColor' | 'keyboardAppearance' | 'accessibilityLabel' | 'accessibilityHint' | 'accessibilityState'> {
  /** The visible label above the field. */
  label: string;
  /** The error showing under the field, or null. */
  error?: string | null;
  /** A persistent helper line under the field (hidden while an error shows). */
  helper?: string;
  disabled?: boolean;
  /** Story 37.5: speak a new error once on iOS (default true); off for a screen that announces its own summary. */
  announceError?: boolean;
  ref?: Ref<TextInputInstance>;
}

const styles = StyleSheet.create({
  wrap: { gap: spacingTokens['2'] },
  box: { justifyContent: 'center' },
  input: { paddingVertical: spacingTokens['3'], flexShrink: 1 },
  errorLine: { flexDirection: 'row', alignItems: 'flex-start', gap: spacingTokens['2'] },
  errorIcon: { paddingTop: 2 },
  errorText: { flex: 1 },
});

export function Input({ label, error = null, helper, disabled = false, announceError = true, ref, onFocus, onBlur, onChangeText, value, defaultValue, multiline, ...rest }: InputProps) {
  const theme = useTheme();
  const scheme = useScheme();
  const accent = useAccent();
  const bold = useBoldText();
  const size = useTextSize();
  const focus = useFocusRing({ disabled, onFocus, onBlur });
  const [uncontrolledFilled, setUncontrolledFilled] = useState((defaultValue ?? '') !== '');
  const filled = value !== undefined ? value !== '' : uncontrolledFilled;
  const showError = error !== null && error !== '';
  const spoken = fieldErrorAnnouncement(Platform.OS, announceError, error);
  useEffect(() => {
    if (spoken !== null) announce(spoken);
  }, [spoken]);

  const spec = useMemo(
    () => inputSpec({ focused: focus.focused, filled, error: showError, disabled }, theme.colors, accent),
    [focus.focused, filled, showError, disabled, theme.colors, accent],
  );
  const boxStyle = useMemo(
    () => [
      styles.box,
      {
        backgroundColor: spec.background,
        borderColor: spec.border,
        borderWidth: spec.borderWidth,
        borderRadius: spec.radius,
        minHeight: spec.minHeight,
        paddingHorizontal: spec.paddingHorizontal,
      },
    ],
    [spec],
  );
  const type = resolveTypography('body', bold, size);
  const inputStyle = useMemo(
    () => [styles.input, { color: spec.textColor, fontFamily: type.fontFamily, fontSize: type.fontSize }, multiline ? { minHeight: type.lineHeight * 3 } : null],
    [spec.textColor, type, multiline],
  );
  const handleChangeText = (text: string) => {
    if (value === undefined) setUncontrolledFilled(text !== '');
    onChangeText?.(text);
  };

  return (
    <View style={styles.wrap}>
      <Text variant="label" style={{ color: spec.labelColor }}>
        {label}
      </Text>
      <View style={boxStyle}>
        <TextInput
          {...rest}
          ref={ref}
          value={value}
          defaultValue={defaultValue}
          multiline={multiline}
          editable={!disabled}
          onChangeText={handleChangeText}
          onFocus={focus.onFocus}
          onBlur={focus.onBlur}
          keyboardAppearance={scheme}
          placeholderTextColor={spec.placeholderColor}
          accessibilityLabel={label}
          accessibilityHint={showError ? error : helper}
          accessibilityState={{ disabled }}
          style={inputStyle}
        />
        <FocusRing visible={spec.ring} radius={spec.radius} />
      </View>
      {showError ? (
        <View style={styles.errorLine} accessibilityLiveRegion="polite">
          <View style={styles.errorIcon}>
            <Icon name={spec.errorIcon} size="sm" color="status-danger-text" />
          </View>
          <Text variant="body-small" style={[styles.errorText, { color: spec.errorColor }]}>
            {error}
          </Text>
        </View>
      ) : helper ? (
        <Text variant="body-small" style={{ color: spec.helperColor }}>
          {helper}
        </Text>
      ) : null}
    </View>
  );
}
