import { Stack, usePathname, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { useSignUpTheme } from '@/components/ladder/StepScreen';
import { useReduceMotion } from '@/hooks/use-reduce-motion';
import { useSession } from '@/hooks/use-session';
import { OnboardingProgressProvider, useOnboardingProgress } from '@/lib/onboarding-context';
import { factsForUser, needsEntryRead, signedInEntryStep, type EntryFacts } from '@/lib/signedInEntry';
import { supabase } from '@/lib/supabase';
import { withTimeout } from '@/lib/withTimeout';

/** The longest the spinner waits for the one read of a signed-in member's name and sign-up state; after it she stays where today's entry puts her. */
const ENTRY_READ_TIMEOUT_MS = 6000;

/** UX-DR6 sequencing guard: linear, non-skippable, blocks direct
 * navigation into any step out of order. Pre-auth steps key off local
 * OnboardingProgressProvider state (no session exists yet to check);
 * MA-05/MA-06 key off `otpVerified`, which is only ever set true after a
 * real `verifyOtp` success (Task 7). Redirects, rather than blocking
 * render, so a stale/direct deep-navigation attempt always lands back on
 * the correct step instead of a blank/broken screen. */
function SequencingGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { language, phone, otpVerified, goal, experienceLevel, setOtpVerified } = useOnboardingProgress();
  const { t } = useTranslation();
  const { colors } = useSignUpTheme();
  const { session, isLoading, isOnboarded, isSuspended, isAwaitingRegistration } = useSession();
  const userId = session?.user.id ?? null;
  // Fix pass 2026-12-15: a member who is already signed in (her awaiting-registration gate has just cleared, or she relaunched part-way through sign-up) never typed a code on
  // this mount. A live session is proof the code was accepted, so the steps that key off `otpVerified` open for her, and she enters at her first missing step instead of the
  // language step. A signed-out member is untouched: no session, no read, no redirect.
  const [nameRead, setNameRead] = useState<EntryFacts | null>(null);
  const account = { signedIn: userId !== null, isLoading, isOnboarded, isSuspended, isAwaitingRegistration, pathname };
  const needsRead = needsEntryRead(account);
  const facts = factsForUser(nameRead, userId);
  const entry = signedInEntryStep({ ...account, displayName: facts ? facts.name : undefined, readFailed: facts?.failed ?? false });
  // The session is the proof the code was accepted: the guard below treats a member with a session as verified in the same render (no detour through the language step while a
  // state update lands), and the progress state follows the session both ways, so a sign-out in the same run does not leave the later steps open to the next visitor.
  const verified = otpVerified || userId !== null;

  useEffect(() => {
    setOtpVerified(userId !== null);
  }, [userId, setOtpVerified]);

  useEffect(() => {
    if (!needsRead || userId === null || facts !== null) return;
    let cancelled = false;
    void (async () => {
      // A read that fails, times out or finds her sign-up already finished must not guess "new account" (the rule `otp.tsx` keeps): she stays where today's entry puts her.
      let read: EntryFacts = { userId, name: null, failed: true };
      try {
        const results = await withTimeout(
          Promise.all([
            supabase.from('users').select('display_name').eq('id', userId).single(),
            // The same current-membership row `useSession` reads: a finished member whose account state could not be read must not be opened into the steps again.
            supabase
              .from('members')
              .select('onboarding_completed_at')
              .eq('user_id', userId)
              .is('deactivated_at', null)
              .order('created_at', { ascending: false })
              .order('id', { ascending: false })
              .limit(1)
              .maybeSingle(),
          ]),
          ENTRY_READ_TIMEOUT_MS,
        );
        if (results) {
          const [user, member] = results;
          read = { userId, name: user.data?.display_name ?? null, failed: user.error !== null || member.error !== null || member.data?.onboarding_completed_at != null };
        }
      } catch {
        // stays failed
      }
      if (!cancelled) setNameRead(read);
    })();
    return () => {
      cancelled = true;
    };
  }, [needsRead, userId, facts]);

  const openStep = entry.kind === 'open' ? entry.step : null;
  useEffect(() => {
    if (openStep !== null) router.replace(openStep);
  }, [openStep, router]);

  useEffect(() => {
    if (pathname.startsWith('/onboarding/phone') && language === null) {
      router.replace('/onboarding/language');
      return;
    }
    if ((pathname.startsWith('/onboarding/otp') || pathname.startsWith('/onboarding/lockout')) && phone === null) {
      // Covers /onboarding/lockout too (Review finding, 2026-07-17) --
      // reaching it also requires a phone, same prerequisite as /otp.
      router.replace(language === null ? '/onboarding/language' : '/onboarding/phone');
      return;
    }
    if (
      (pathname.startsWith('/onboarding/profile') || pathname.startsWith('/onboarding/goal')) &&
      !verified
    ) {
      // Redirect to the nearest missing prerequisite step, not always back
      // to the start -- previously this branch always sent an out-of-order
      // nav attempt all the way to /language, discarding any already-entered
      // phone, unlike every other branch here (Review finding, 2026-07-17).
      if (language === null) {
        router.replace('/onboarding/language');
      } else if (phone === null) {
        router.replace('/onboarding/phone');
      } else {
        router.replace('/onboarding/otp');
      }
      return;
    }
    // Story 2.7 Task 8: same "nearest missing prerequisite" discipline
    // extended one/two steps further -- /experience requires a goal
    // selection (MA-06) and /plan requires an experience-level selection
    // (MA-07), each falling back through every earlier prerequisite too.
    if (pathname.startsWith('/onboarding/experience') && goal === null) {
      if (language === null) {
        router.replace('/onboarding/language');
      } else if (phone === null) {
        router.replace('/onboarding/phone');
      } else if (!verified) {
        router.replace('/onboarding/otp');
      } else {
        router.replace('/onboarding/goal');
      }
      return;
    }
    if (pathname.startsWith('/onboarding/plan') && experienceLevel === null) {
      if (language === null) {
        router.replace('/onboarding/language');
      } else if (phone === null) {
        router.replace('/onboarding/phone');
      } else if (!verified) {
        router.replace('/onboarding/otp');
      } else if (goal === null) {
        router.replace('/onboarding/goal');
      } else {
        router.replace('/onboarding/experience');
      }
    }
  }, [pathname, language, phone, verified, goal, experienceLevel, router]);

  const holding = entry.kind !== 'none';
  return (
    <View style={styles.fill}>
      {/* While the member is being moved, the step under the spinner is hidden from assistive tech too, so it is neither read nor reached. */}
      <View style={styles.fill} importantForAccessibility={holding ? 'no-hide-descendants' : 'auto'} accessibilityElementsHidden={holding}>
        {children}
      </View>
      {holding ? (
        // Over the language step until the member has been moved, so it is never drawn for a member who is already signed in.
        <View style={[styles.holding, { backgroundColor: colors.background }]} accessibilityViewIsModal>
          <ActivityIndicator color={colors.textSecondary} accessibilityLabel={t('common.loading')} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  holding: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center' },
});

export default function OnboardingLayout() {
  // Story 37.1 (the Epic 32 closure item): the onboarding Stack is its own navigator, so the root Stack's Reduce Motion rule (Story 32.8) does not reach it: under Reduce Motion a
  // step is an opacity fade, not a slide (UX-DR100). A screen that sets its own `animation` wins.
  const reduceMotion = useReduceMotion();
  return (
    <OnboardingProgressProvider>
      <SequencingGuard>
        <Stack screenOptions={{ headerShown: false, animation: reduceMotion ? 'fade' : 'default' }}>
          <Stack.Screen name="language" />
          <Stack.Screen name="phone" />
          <Stack.Screen name="otp" />
          {/* MA-04: back-navigation intercepted/disabled (EXPERIENCE.md) --
              gestureEnabled: false blocks the iOS swipe-back gesture; the
              screen itself (Task 8) has no back arrow to tap and also
              overrides the Android hardware-back gesture. */}
          <Stack.Screen name="lockout" options={{ gestureEnabled: false }} />
          <Stack.Screen name="profile" />
          <Stack.Screen name="goal" />
          <Stack.Screen name="experience" />
          <Stack.Screen name="plan" />
        </Stack>
      </SequencingGuard>
    </OnboardingProgressProvider>
  );
}
