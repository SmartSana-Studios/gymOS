import { phoneEntrySchema } from '@gymos/types';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, StyleSheet, View, type TextInputInstance } from 'react-native';

import { AuthScreen } from '@/components/ladder/AuthScreen';
import { PHOTOS } from '@/components/ladder/photos';
import { PillButton } from '@/components/ladder/PillButton';
import { useSignUpTheme } from '@/components/ladder/StepScreen';
import { Icon } from '@/components/ui/Icon';
import { LiveAlert } from '@/components/ui/LiveAlert';
import { PhoneInput } from '@/components/ui/PhoneInput';
import { Text } from '@/components/ui/Text';
import { spacingTokens } from '@/constants/tokens';
import { useOfflineSync } from '@/lib/offline-sync-context';
import { useOnboardingProgress } from '@/lib/onboarding-context';
import { errorAfterEdit, PHONE_ERROR_KEYS, phoneErrorTone, phoneFieldInvalid, sendFailureKind, showInvalidOnBlur, type PhoneErrorKind } from '@/lib/phoneEntry';
import { supabase } from '@/lib/supabase';

const styles = StyleSheet.create({
  heading: { gap: spacingTokens['2'] },
  upper: { textTransform: 'uppercase' },
  field: { gap: spacingTokens['2'] },
  errorLine: { flexDirection: 'row', alignItems: 'flex-start', gap: spacingTokens['2'] },
  errorIcon: { paddingTop: 2 },
  errorText: { flex: 1 },
});

export default function PhoneScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  // The screen sits outside the frame's dark scope: asked for plainly, the colours would follow the Light setting onto the dark page.
  const { colors } = useSignUpTheme();
  const { isConnected } = useOfflineSync();
  const { phone: prefillPhone, setPhone } = useOnboardingProgress();
  // Story 16.2: PhoneInput itself parses `prefillPhone` (any country, not
  // just Cameroon) into country + national number on mount -- no prefix
  // check needed here anymore.
  const [phone, setPhoneValue] = useState<string | null>(prefillPhone ?? null);
  const [error, setError] = useState<PhoneErrorKind | null>(null);
  const [submitting, setSubmitting] = useState(false);
  // Story 37.1 (the one validation rule): Continue is disabled only while the number field is empty; an error shows on blur after an edit and on a Continue tap, never per keystroke.
  const [fieldEmpty, setFieldEmpty] = useState(!prefillPhone);
  const [edited, setEdited] = useState(false);
  // Bumped on every Continue tap that finds the number invalid, so the same words are announced again.
  const [errorAttempt, setErrorAttempt] = useState(0);
  const numberRef = useRef<TextInputInstance>(null);
  // The connectivity flag at the moment a send fails, not at the moment this render was made.
  const isConnectedRef = useRef(isConnected);
  useEffect(() => {
    isConnectedRef.current = isConnected;
  }, [isConnected]);

  const handleChange = useCallback((next: string | null) => {
    setPhoneValue(next);
    setEdited(true);
    setError((current) => errorAfterEdit(current, next));
  }, []);

  function handleNumberBlur() {
    if (showInvalidOnBlur(edited, fieldEmpty, phone)) setError('invalid');
  }

  async function handleContinue() {
    const parsed = phoneEntrySchema.safeParse({ phone });
    if (!parsed.success) {
      setError('invalid');
      setErrorAttempt((attempt) => attempt + 1);
      numberRef.current?.focus();
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      // Existence check BEFORE signInWithOtp -- an unregistered number
      // never reaches Twilio (Story 2.6 Scope Note #3's cost-abuse
      // mitigation), and satisfies EXPERIENCE.md's own documented error
      // state.
      const { data: hasMembership, error: rpcError } = await supabase.rpc('phone_has_membership', {
        p_phone: parsed.data.phone,
      });
      if (rpcError) {
        setError(sendFailureKind(isConnectedRef.current));
        return;
      }
      if (!hasMembership) {
        setError('notRegistered');
        return;
      }

      const { error: otpError } = await supabase.auth.signInWithOtp({ phone: parsed.data.phone });
      if (otpError) {
        setError(sendFailureKind(isConnectedRef.current));
        return;
      }

      // The code screen must arrive with the keyboard down: a screen that mounts under an open keyboard gets no keyboard event, so its boxes stay behind it.
      Keyboard.dismiss();
      setPhone(parsed.data.phone);
      router.push('/onboarding/otp');
    } catch {
      setError(sendFailureKind(isConnectedRef.current));
    } finally {
      setSubmitting(false);
    }
  }

  const errorMessage = error ? t(PHONE_ERROR_KEYS[error]) : null;
  const errorTone = error ? phoneErrorTone(error) : null;
  const errorColor = errorTone === 'warning' ? colors.status.warning.text : colors.status.danger.text;
  const subtitle = t('onboarding.phone.subtitle');

  return (
    <AuthScreen photo={PHOTOS.dumbbell} onBack={() => router.back()}>
      <View style={styles.heading}>
        <Text variant="headline" accessibilityRole="header" style={styles.upper}>
          {t('onboarding.phone.title')}
        </Text>
        <Text variant="body" themeColor="textSecondary">
          {subtitle}
        </Text>
      </View>

      <View style={styles.field}>
        <PhoneInput
          ref={numberRef}
          countries="global"
          value={phone}
          onChange={handleChange}
          autoFocus
          accessibilityLabel={t('onboarding.phone.title')}
          accessibilityHint={errorMessage ? `${errorMessage} ${subtitle}` : subtitle}
          showExample
          exampleFallback={t('onboarding.phone.helper')}
          onEmptyChange={setFieldEmpty}
          onNumberBlur={handleNumberBlur}
          invalid={phoneFieldInvalid(error)}
          telephoneAutofill
        />

        {errorMessage ? (
          <LiveAlert key={`${error}-${errorAttempt}`} message={errorMessage} style={styles.errorLine}>
            <View style={styles.errorIcon}>
              <Icon name="warning-circle" size="sm" color={errorTone === 'warning' ? 'status-warning-text' : 'status-danger-text'} />
            </View>
            <Text variant="body-small" style={[styles.errorText, { color: errorColor }]}>
              {errorMessage}
            </Text>
          </LiveAlert>
        ) : null}
      </View>

      <PillButton label={t('common.continue')} disabled={fieldEmpty} loading={submitting} onPress={() => void handleContinue()} />
    </AuthScreen>
  );
}
