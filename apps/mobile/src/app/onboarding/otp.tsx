import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Animated, Keyboard, StyleSheet, View } from 'react-native';

import { AuthScreen } from '@/components/ladder/AuthScreen';
import { PHOTOS } from '@/components/ladder/photos';
import { useSignUpTheme } from '@/components/ladder/StepScreen';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { LiveAlert } from '@/components/ui/LiveAlert';
import { OtpInput } from '@/components/ui/OtpInput';
import { Text } from '@/components/ui/Text';
import { spacingTokens } from '@/constants/tokens';
import { useReduceMotion } from '@/hooks/use-reduce-motion';
import { useSession } from '@/hooks/use-session';
import { announce } from '@/lib/a11y';
import { useOfflineSync } from '@/lib/offline-sync-context';
import { useOnboardingProgress } from '@/lib/onboarding-context';
import {
  maskPhone,
  OTP_ERROR_KEYS,
  otpErrorTone,
  otpFailureKind,
  phoneLastDigits,
  resendCountdownText,
  resendLineVisible,
  signUpStepToOpen,
  wrongCodeFeedback,
  type OtpErrorKind,
  type SignUpStep,
} from '@/lib/otpView';
import { spokenCountdown } from '@/lib/spoken';
import { supabase } from '@/lib/supabase';
import { withTimeout } from '@/lib/withTimeout';

const CODE_LENGTH = 6;
const INITIAL_COUNTDOWN_SECONDS = 60;
// The code keyboard opens once the screen has arrived (the push takes about 350 ms), so the layout hears it open and lifts the boxes above it.
const KEYBOARD_DELAY_MS = 500;
// The longest the spinner waits for the account state after a correct code.
const ACCOUNT_READ_TIMEOUT_MS = 8000;

const styles = StyleSheet.create({
  heading: { gap: spacingTokens['2'] },
  upper: { textTransform: 'uppercase' },
  // At least 24 high (never fixed, so a wrapped line at 200% grows it): the spinner or the error, so nothing jumps when either appears.
  statusLine: { minHeight: 24, justifyContent: 'center' },
  errorLine: { flexDirection: 'row', alignItems: 'flex-start', gap: spacingTokens['2'] },
  errorIcon: { paddingTop: 2 },
  errorText: { flex: 1 },
  resendRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', columnGap: spacingTokens['3'], rowGap: spacingTokens['2'] },
});

export default function OtpScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  // The screen sits outside the frame's dark scope: asked for plainly, the colours would follow the Light setting onto the dark page.
  const { colors } = useSignUpTheme();
  const reduceMotion = useReduceMotion();
  const { isConnected } = useOfflineSync();
  const { phone, setOtpVerified } = useOnboardingProgress();
  const { refresh, isOnboarded, isSuspended, isAwaitingRegistration } = useSession();
  const [code, setCode] = useState('');
  const [error, setError] = useState<OtpErrorKind | null>(null);
  // Bumped on every failure, so the same words are announced again on a second one.
  const [errorAttempt, setErrorAttempt] = useState(0);
  const [checking, setVerifying] = useState(false);
  // Held from the accepted code until the account state is read. A correct code opens the session before the app knows whether sign-up is finished, so opening a step at once
  // drew it for a member who was about to leave it for Home (found 2026-12-04).
  const [heldStep, setHeldStep] = useState<SignUpStep | null>(null);
  const verifying = checking || heldStep !== null;
  const [countdown, setCountdown] = useState(INITIAL_COUNTDOWN_SECONDS);
  const [resending, setResending] = useState(false);
  // Lazy useState initialiser rather than `useRef(...).current`: this value is
  // read during render (the shake transform, below), and reading a ref's
  // `.current` during render is what react-hooks/refs forbids. The
  // initialiser runs once and the value is never reassigned, so the
  // Animated.Value's identity is as stable as the ref's was.
  const [shake] = useState(() => new Animated.Value(0));
  // The connectivity flag at the moment a call fails, not at the moment this render was made.
  const isConnectedRef = useRef(isConnected);
  useEffect(() => {
    isConnectedRef.current = isConnected;
  }, [isConnected]);

  function showError(kind: OtpErrorKind) {
    setError(kind);
    setErrorAttempt((attempt) => attempt + 1);
  }

  // Epic 37 review: the spinner is silent without a name, so the start of a verification is announced once (the sixth digit has just been typed), never per render.
  useEffect(() => {
    if (verifying) announce(t('onboarding.otp.verifying'));
  }, [verifying, t]);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => setCountdown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  // A member who is finished, suspended or awaiting registration is not sent anywhere: the root guards take them out of onboarding, under this screen's spinner.
  useEffect(() => {
    const step = signUpStepToOpen(heldStep, { isOnboarded, isSuspended, isAwaitingRegistration });
    if (step !== null) router.replace(step);
  }, [heldStep, isOnboarded, isSuspended, isAwaitingRegistration, router]);

  function playShake() {
    Animated.sequence([
      Animated.timing(shake, { toValue: 8, duration: 50, useNativeDriver: true }),
      Animated.timing(shake, { toValue: -8, duration: 50, useNativeDriver: true }),
      Animated.timing(shake, { toValue: 8, duration: 50, useNativeDriver: true }),
      Animated.timing(shake, { toValue: 0, duration: 50, useNativeDriver: true }),
    ]).start();
  }

  // Story 37.3 (UX-DR103, UX-DR105): a wrong code shakes unless Reduce Motion is on, and plays the Warning haptic either way.
  function playWrongCodeFeedback() {
    const feedback = wrongCodeFeedback(reduceMotion);
    if (feedback.shake) playShake();
    if (feedback.haptic) void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
  }

  // Takes the code to verify as an argument rather than reading the `code`
  // state. It is now called straight from the input's onChangeText, where the
  // six-digit value exists as a local before setCode has been applied -- so
  // reading state here would verify the five-digit previous value.
  async function verifyCode(codeToVerify: string) {
    if (!phone) return;
    setVerifying(true);
    setError(null);
    try {
      const { data, error: verifyError } = await supabase.auth.verifyOtp({
        phone,
        token: codeToVerify,
        type: 'sms',
      });

      if (verifyError || !data.session) {
        showError('incorrect');
        setCode('');
        playWrongCodeFeedback();
        return;
      }

      // Scope Note #2: "new account" = users.display_name IS NULL for the
      // now-authenticated user -- decides MA-05 vs. the MA-06 placeholder.
      // A failed lookup here must not silently default to "new account" --
      // that would send an existing member back through profile setup on a
      // transient error (Review finding, 2026-07-17).
      const { data: userRow, error: userError } = await supabase
        .from('users')
        .select('display_name')
        .eq('id', data.session.user.id)
        .single();

      if (userError) {
        showError(otpFailureKind(isConnectedRef.current));
        return;
      }

      Keyboard.dismiss();
      setOtpVerified(true);
      // Resolves once the account state is committed. When it cannot be read, or not in time, the step opens; a state committed later still lets the root guards move the member.
      await withTimeout(refresh(), ACCOUNT_READ_TIMEOUT_MS);
      setHeldStep(userRow?.display_name ? '/onboarding/goal' : '/onboarding/profile');
    } catch {
      showError(otpFailureKind(isConnectedRef.current));
      setCode('');
    } finally {
      setVerifying(false);
    }
  }

  // Auto-submit on the 6th digit -- no confirm button (EXPERIENCE.md).
  //
  // This was a `useEffect` keyed on [code], with an eslint-disable to keep
  // `verifying` out of the dependency list. It is now driven from the input's
  // own change handler, which is where React wants a user-initiated side
  // effect to live: typing the sixth digit IS the submit gesture, so it does
  // not need to round-trip through render and an effect to be expressed.
  //
  // Two things this fixes beyond the lint rule. The effect could re-fire on
  // any render where `code` happened to be six digits, so it needed the
  // disable comment to avoid double-submitting; a handler fires exactly once
  // per keystroke, so the deliberate dependency omission disappears with it.
  // And `code` is the only route to six digits -- every other write in this
  // file sets it to '' -- so triggering on the transition is equivalent.
  //
  // `verifying` is still checked, guarding a paste that lands while a
  // previous verification is in flight.
  function handleCodeChange(next: string) {
    const digits = next.replace(/[^0-9]/g, '').slice(0, CODE_LENGTH);
    setCode(digits);
    if (digits.length === CODE_LENGTH && !verifying) {
      void verifyCode(digits);
    }
  }

  async function handleResend() {
    // Re-entrancy guard: without it, a rapid double-tap before `countdown`
    // re-renders could fire two concurrent record_otp_resend calls,
    // consuming two attempts for one user action (Review finding,
    // 2026-07-25).
    if (countdown > 0 || !phone || resending) return;
    setResending(true);

    try {
      const { data: resendResult, error: rpcError } = await supabase.rpc('record_otp_resend', { p_phone: phone });
      const result = Array.isArray(resendResult) ? resendResult[0] : resendResult;

      if (rpcError || !result) {
        showError(otpFailureKind(isConnectedRef.current));
        return;
      }

      if (!result.allowed) {
        router.replace({ pathname: '/onboarding/lockout', params: { lockedUntil: result.locked_until ?? '' } });
        return;
      }

      // record_otp_resend already consumed one of the 3 attempts above --
      // if signInWithOtp then fails (e.g. a network drop), the member has
      // lost an attempt without ever receiving a new code. Surface a
      // distinct message pointing at the resend link rather than the
      // generic network error, since retrying costs them another attempt
      // (Review finding, 2026-07-17; a full fix would need the RPC and the
      // send to be atomic, which needs server-side infrastructure this
      // story doesn't add).
      const { error: otpError } = await supabase.auth.signInWithOtp({ phone });
      if (otpError) {
        showError(otpFailureKind(isConnectedRef.current));
        return;
      }
      setCountdown(INITIAL_COUNTDOWN_SECONDS);
      setCode('');
    } finally {
      setResending(false);
    }
  }

  const errorMessage = error ? t(OTP_ERROR_KEYS[error]) : null;
  const errorTone = error ? otpErrorTone(error) : null;
  const errorColor = errorTone === 'warning' ? colors.status.warning.text : colors.status.danger.text;
  // A wrong code marks the boxes while nothing has been typed since; the first edit returns them to normal.
  const boxesInvalid = error === 'incorrect' && code.length === 0;

  return (
    <AuthScreen photo={PHOTOS.dumbbell} onBack={() => router.back()}>
      <View style={styles.heading}>
        <Text variant="headline" accessibilityRole="header" style={styles.upper}>
          {t('onboarding.otp.title')}
        </Text>
        {phone && (
          <Text variant="body" themeColor="textSecondary" accessibilityLabel={t('onboarding.otp.subtitleSentToSpoken', { lastDigits: phoneLastDigits(phone) })}>
            {t('onboarding.otp.subtitleSentTo', { maskedPhone: maskPhone(phone) })}
          </Text>
        )}
      </View>

      <OtpInput
        value={code}
        onChangeText={handleCodeChange}
        length={CODE_LENGTH}
        editable={!verifying}
        autoFocusDelayMs={KEYBOARD_DELAY_MS}
        shakeValue={shake}
        invalid={boxesInvalid}
        accessibilityLabel={t('onboarding.otp.codeLabel', { count: CODE_LENGTH })}
        accessibilityHint={errorMessage ?? undefined}
      />

      <View style={styles.statusLine}>
        {verifying ? (
          <ActivityIndicator color={colors.textSecondary} accessibilityLabel={t('onboarding.otp.verifying')} />
        ) : errorMessage ? (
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

      <View style={styles.resendRow}>
        <Button variant="tertiary" label={t('onboarding.otp.resendLink')} disabled={countdown > 0 || verifying} loading={resending} onPress={handleResend} />
        {resendLineVisible(countdown) ? (
          <Text variant="body-small" themeColor="textSecondary" accessibilityLabel={t('onboarding.otp.resendIn', { countdown: spokenCountdown(t, countdown) })}>
            {t('onboarding.otp.resendIn', { countdown: resendCountdownText(countdown) })}
          </Text>
        ) : null}
      </View>
    </AuthScreen>
  );
}
