import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BackHandler, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { spacingTokens } from '@/constants/tokens';
import { useTheme } from '@/hooks/use-theme';
import { announce } from '@/lib/a11y';
import { lockoutAnnouncement, lockoutCountdownText, lockoutRegionHeight, lockoutSpokenCountdown } from '@/lib/otpView';
import { supabase } from '@/lib/supabase';
import { useOnboardingProgress } from '@/lib/onboarding-context';

// Persists across an app kill -- OnboardingProgressProvider's `phone` and
// the route's `lockedUntil` param are both in-memory/navigation-state only
// and reset on a cold relaunch, which could otherwise strand a relaunched
// member on a permanently-disabled "Try Again" with no phone to resync
// against (Review finding, 2026-07-17). The server's `locked_until` (via
// check_otp_resend_allowed below) remains the actual source of truth --
// this is only a local hint to resync with, so a lockout can't outlive its
// own record.
const LOCKOUT_STORAGE_KEY = 'gymos.onboarding.lockout';

async function persistLockoutHint(phone: string, lockedUntil: string | null) {
  try {
    if (lockedUntil) {
      await AsyncStorage.setItem(LOCKOUT_STORAGE_KEY, JSON.stringify({ phone, lockedUntil }));
    } else {
      await AsyncStorage.removeItem(LOCKOUT_STORAGE_KEY);
    }
  } catch {
    // Best-effort only -- a failed local persist just means a relaunch mid-lockout
    // falls back to the unrecoverable state this fix is meant to reduce, not a
    // functional regression versus before this fix existed.
  }
}

async function readLockoutHint(): Promise<{ phone: string; lockedUntil: string } | null> {
  try {
    const raw = await AsyncStorage.getItem(LOCKOUT_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/** MA-04. No back button rendered, and the Android hardware-back gesture
 * is intercepted here (the Stack.Screen's `gestureEnabled: false`,
 * onboarding/_layout.tsx, only blocks the iOS swipe gesture). The
 * countdown is derived from the server's `locked_until` on every tick, not
 * a plain local `setInterval` counter -- EXPERIENCE.md: "Countdown
 * continues even if app is backgrounded; uses elapsed time on foreground
 * return." A resync call on mount protects against a stale `locked_until`
 * route param (e.g. the app was killed and relaunched mid-lockout). */
export default function LockoutScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();
  const { height: windowHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { phone: contextPhone } = useOnboardingProgress();
  const params = useLocalSearchParams<{ lockedUntil?: string }>();
  // `resolvedPhone` is derived, not stored: it is the context phone when we
  // have one, otherwise whatever the persisted hint yielded. Only the hint --
  // the genuinely asynchronous half -- is state. Previously both halves were
  // held in one state variable that an effect kept in sync with contextPhone,
  // which is a synchronous setState in an effect body
  // (react-hooks/set-state-in-effect) and the classic "state mirroring a
  // prop" shape: it rendered one frame with the stale phone whenever
  // contextPhone changed.
  const [hintPhone, setHintPhone] = useState<string | null>(null);
  const resolvedPhone = contextPhone ?? hintPhone;
  const [lockedUntil, setLockedUntil] = useState<Date | null>(
    params.lockedUntil ? new Date(params.lockedUntil) : null,
  );
  const [remainingSeconds, setRemainingSeconds] = useState(0);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => subscription.remove();
  }, []);

  // Falls back to the persisted hint when context/params are both empty --
  // the app-kill-during-lockout case (see LOCKOUT_STORAGE_KEY above).
  useEffect(() => {
    if (contextPhone) return;
    readLockoutHint().then((hint) => {
      if (hint) {
        setHintPhone(hint.phone);
        setLockedUntil((current) => current ?? new Date(hint.lockedUntil));
      }
    });
  }, [contextPhone]);

  useEffect(() => {
    if (!resolvedPhone) return;
    supabase.rpc('check_otp_resend_allowed', { p_phone: resolvedPhone }).then(({ data }) => {
      const result = Array.isArray(data) ? data[0] : data;
      if (result?.locked_until) {
        setLockedUntil(new Date(result.locked_until));
        void persistLockoutHint(resolvedPhone, result.locked_until);
      } else {
        // Server says this phone isn't actually locked (e.g. it expired
        // while the app was killed) -- clear the local hint too.
        setLockedUntil(null);
        void persistLockoutHint(resolvedPhone, null);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resolvedPhone]);

  useEffect(() => {
    if (!lockedUntil) return;
    const tick = () => {
      const seconds = Math.ceil((lockedUntil.getTime() - Date.now()) / 1000);
      setRemainingSeconds(Math.max(0, seconds));
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [lockedUntil]);

  const expired = remainingSeconds <= 0 && lockedUntil !== null;

  useEffect(() => {
    if (expired && resolvedPhone) {
      void persistLockoutHint(resolvedPhone, null);
    }
  }, [expired, resolvedPhone]);

  // The two announcements of the lockout: when it starts and when it expires, once each, never per second (the numeral below is not a live region).
  const startAnnounced = useRef(false);
  useEffect(() => {
    const moment = lockoutAnnouncement(startAnnounced.current, remainingSeconds, lockedUntil !== null);
    if (moment === 'start') {
      startAnnounced.current = true;
      announce(t('onboarding.lockout.announceStart', { countdown: lockoutSpokenCountdown(t, remainingSeconds) }));
    } else if (moment === 'expired') {
      startAnnounced.current = false;
      announce(t('onboarding.lockout.announceExpired'));
    }
  }, [remainingSeconds, lockedUntil, t]);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      {/* The safe area takes all four edges once; there is no frame and no second inset. */}
      <SafeAreaView style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* The region is 80% of the free height with the block centred in it, so the block's centre is at 40%; a minimum, so a large font grows it and the screen scrolls. */}
          <View style={[styles.region, { minHeight: lockoutRegionHeight(windowHeight, insets.top, insets.bottom) }]}>
            <View style={styles.block}>
              <Icon name="lock-simple" size="xl" />
              <Text variant="heading" accessibilityRole="header" style={styles.centered}>
                {t('onboarding.lockout.title')}
              </Text>
              <Text variant="body" themeColor="textSecondary" style={styles.centered}>
                {t('onboarding.lockout.explanation')}
              </Text>

              {!expired && (
                <Text
                  variant="hero-numeral"
                  accessible
                  accessibilityRole="timer"
                  accessibilityLabel={lockoutSpokenCountdown(t, remainingSeconds)}
                  style={styles.centered}>
                  {lockoutCountdownText(remainingSeconds)}
                </Text>
              )}

              <View style={styles.button}>
                <Button label={t('onboarding.lockout.tryAgain')} disabled={!expired} onPress={() => router.replace('/onboarding/phone')} />
              </View>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: spacingTokens['screen-margin'],
  },
  region: {
    width: '100%',
    maxWidth: spacingTokens['content-max-width'],
    alignSelf: 'center',
    justifyContent: 'center',
    paddingVertical: spacingTokens['4'],
  },
  block: {
    alignItems: 'center',
    gap: spacingTokens['3'],
  },
  centered: {
    textAlign: 'center',
  },
  button: {
    marginTop: spacingTokens['3'],
    alignSelf: 'stretch',
  },
});
