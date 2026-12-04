import {
  Barlow_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/barlow';
import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect, useRef, type ReactNode } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import { I18nextProvider } from 'react-i18next';
import { PostHogProvider } from 'posthog-react-native';
import * as Sentry from '@sentry/react-native';
import { ANALYTICS_EVENT } from '@gymos/types';

import { LaunchOverlay } from '@/components/LaunchOverlay';
import { ThemeCrossFade } from '@/components/ThemeCrossFade';
import { ToastHost } from '@/components/ui/Toast';
import { useReduceMotion } from '@/hooks/use-reduce-motion';
import { GymAccentColorProvider } from '@/hooks/use-gym-accent-color';
import { SessionProvider, useSession } from '@/hooks/use-session';
import { i18n } from '@/lib/i18n';
import { syncPreferredLanguage } from '@/lib/languageSync';
import { defaultLanguageSyncDeps } from '@/lib/languageSyncDefaults';
import { markLaunchResolved } from '@/lib/launchOverlay';
import { captureEvent, posthogClient, resolveAnalyticsEnvironment } from '@/lib/analytics';
import { OfflineSyncProvider } from '@/lib/offline-sync-context';
import { buildNavigationThemes, statusBarStyleFor } from '@/lib/navTheme';
import { SchemeProvider, useScheme, useThemePreferenceReady } from '@/lib/theme-context';
import { resolveColors } from '@/lib/themeResolve';
import { registerPushToken, subscribeToPushTokenChanges } from '@/services/pushTokens';

// Story 14.1 (AC #1, #2): mirrors this file's own `if (!posthogClient)`
// guard style below -- Sentry.init must never run when no DSN is
// configured, e.g. local dev.
const sentryDsn = process.env.EXPO_PUBLIC_SENTRY_DSN;

if (sentryDsn) {
  try {
    Sentry.init({
      dsn: sentryDsn,
      environment: resolveAnalyticsEnvironment(),
    });
  } catch (err) {
    console.error('[sentry] failed to initialize', err);
  }
}

SplashScreen.preventAutoHideAsync();

// Root auth gate (Story 2.6, Task 4; Story 2.7, Task 7). No session, or a
// session whose current membership row still has a null
// `onboarding_completed_at` -> onboarding is the only reachable group; a
// session that has completed the full onboarding flow (MA-06/07/08) -> the
// existing tab experience. Gating on `isOnboarded` (not just session
// presence) is required, not a nicety -- see useSession()'s own comment for
// the race it closes (Review finding, 2026-07-17) and for why the
// underlying signal changed from `users.display_name` (Story 2.7 Scope
// Note #1).
function RootNavigator() {
  const { session, isOnboarded, gymId, isLoading, isSuspended, isAwaitingRegistration } =
    useSession();
  // Story 11.4 (AC #1, #3): a suspended/deactivated gym's member is routed
  // to the neutral full-screen state instead of either onboarding or
  // (tabs) -- mutually exclusive with both other guards below so exactly
  // one Stack.Protected group is ever active at a time.
  const showSuspended = !!session && isSuspended;
  // Story 18.7: registration fee not yet settled. Suspended takes precedence.
  const showAwaiting = !!session && isAwaitingRegistration && !isSuspended;
  const isFullyOnboarded = !!session && isOnboarded && !isSuspended && !showAwaiting;
  const sessionUserId = session?.user.id;

  // Story 32.8 (UX-DR103): with Reduce Motion on, every push, modal and tab switch is a cross-fade instead of a slide. The value is right on the first render
  // (Reanimated's synchronous system read) and follows the setting while the app is open. A screen that sets its own `animation` (the celebration fade) wins.
  const reduceMotion = useReduceMotion();

  // Story 9.5 (Task 6): app_opened, the concrete hook for the non-visit-
  // day-app-opens success metric. Fired once per cold launch (guarded by
  // the ref below, gated on isLoading so gymId reflects the settled
  // session state) and once per foreground-from-background transition
  // (the AppState listener further down) -- never on re-renders.
  const hasCapturedColdLaunch = useRef(false);
  useEffect(() => {
    if (hasCapturedColdLaunch.current || isLoading) return;
    hasCapturedColdLaunch.current = true;
    captureEvent(ANALYTICS_EVENT.APP_OPENED, { gymId });
  }, [isLoading, gymId]);

  // Owner decision 2026-11-25: push notifications follow the language the member sees. Copy the displayed language to users.preferred_language only when it differs from
  // the note kept on this phone (lib/languageSync.ts): normally one local read and no network call, run when the app is idle so it never delays the first screen.
  useEffect(() => {
    if (!sessionUserId || isLoading) return;
    const language = i18n.language === 'fr' ? 'fr' : 'en';
    const task = requestIdleCallback(() => {
      void syncPreferredLanguage(sessionUserId, language, defaultLanguageSyncDeps);
    });
    return () => cancelIdleCallback(task);
  }, [sessionUserId, isLoading]);

  // RN 0.88 types `currentState` as nullable; the first change event always sets a real status.
  const appStateRef = useRef<AppStateStatus | null | undefined>(AppState.currentState as AppStateStatus | null | undefined);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (appStateRef.current?.match(/inactive|background/) && nextState === 'active') {
        captureEvent(ANALYTICS_EVENT.APP_OPENED, { gymId });
      }
      appStateRef.current = nextState;
    });
    return () => subscription.remove();
  }, [gymId]);

  // Story 8.3: Barlow replaces the system font app-wide. Declared
  // unconditionally alongside the other hooks below (Rules of Hooks) --
  // combined with `isLoading` in the single early-return gate further down,
  // so real screens never render in the system font before Barlow is ready.
  // Owner, 2026-12-04: Poppins is the text face, still loaded under the Barlow family names (a rename is owed); numerals (800) stay Barlow, which has tabular figures.
  const [fontsLoaded, fontsError] = useFonts({
    Barlow_400Regular: require('../../assets/fonts-preview/Poppins_400Regular.ttf'),
    Barlow_500Medium: require('../../assets/fonts-preview/Poppins_500Medium.ttf'),
    Barlow_600SemiBold: require('../../assets/fonts-preview/Poppins_600SemiBold.ttf'),
    Barlow_700Bold: require('../../assets/fonts-preview/Poppins_700Bold.ttf'),
    Barlow_800ExtraBold,
  });

  useEffect(() => {
    if (fontsError) {
      console.error('Failed to load Barlow fonts, falling back to system font:', fontsError);
    }
  }, [fontsError]);

  // Story 6.1 AC #1: registration fires once onboarding fully completes --
  // the same gate the auth Stack.Protected guard below already uses -- using
  // only the OS's own native permission dialog (no custom pre-permission
  // screen exists in the UX spec). Fire-and-forget: must not delay hiding
  // the splash screen or block the (tabs)/onboarding navigation switch,
  // which is why registerPushToken is never awaited here. Declared before
  // the isLoading early return below so this hook's call order never
  // changes across renders (Rules of Hooks).
  useEffect(() => {
    if (!isFullyOnboarded || !sessionUserId) return;
    void registerPushToken(sessionUserId);
    return subscribeToPushTokenChanges(sessionUserId);
  }, [isFullyOnboarded, sessionUserId]);

  // Story 32.5: the stored Light/Dark/System choice is read in parallel with the session and the fonts (it starts when the scheme provider's module
  // loads), and the gate below waits for it, success or failure, so the first frame is already in the right theme.
  const themeReady = useThemePreferenceReady();

  // Story 34.2: tell the launch overlay (a sibling above this component) the moment the gate below opens, with the very same condition, so it fades out as the first screen appears.
  useEffect(() => {
    if (!(isLoading || !themeReady || (!fontsLoaded && !fontsError))) markLaunchResolved();
  }, [isLoading, themeReady, fontsLoaded, fontsError]);

  // Keep the native splash visible (LaunchOverlay below still owns
  // hiding it) until the persisted session has been read once, so a
  // returning member never sees a flash of the onboarding flow -- and until
  // Barlow has loaded (or failed), so no screen ever flashes the system font,
  // and until the stored theme choice has been read.
  if (isLoading || !themeReady || (!fontsLoaded && !fontsError)) {
    return null;
  }

  // Story 32.6 (UX-DR183): the gym accent reaches every authenticated route (the five tabs and every stack route, including the ones that had no
  // provider of their own: notifications, progress/entries, progress/photo/[id]). Not enabled for onboarding, the lockout, the two gates, auth and launch,
  // which stay platform-coloured and fetch nothing.
  return (
    <GymAccentColorProvider enabled={isFullyOnboarded}>
      <Stack screenOptions={{ headerShown: false, animation: reduceMotion ? 'fade' : 'default' }}>
        <Stack.Protected guard={isFullyOnboarded}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="plan" options={{ presentation: 'modal', headerShown: false }} />
          <Stack.Screen name="renew" options={{ presentation: 'modal', headerShown: false }} />
          <Stack.Screen name="pay-session" options={{ presentation: 'modal', headerShown: false }} />
          <Stack.Screen name="notifications" options={{ presentation: 'modal', headerShown: false }} />
          {/* Story 30.1 (MA-23): the weekly goal bottom sheet, up to 60% of the screen. Swipe down or Android back dismisses without saving. */}
          <Stack.Screen
            name="goal"
            options={{ presentation: 'formSheet', headerShown: false, sheetAllowedDetents: [0.6], sheetGrabberVisible: false }}
          />
          {/* Review finding: was never registered here despite being reachable
              via router.push('/workout-plan') from Home -- an unregistered
              top-level route still resolves via expo-router's file-based
              routing, but renders outside every Stack.Protected group's own
              JSX subtree, which is what let it reach useOfflineSync() without
              OfflineSyncProvider actually being an ancestor. */}
          <Stack.Screen name="workout-plan" />
          {/* MA-11 and MA-14: History and the payment receipt are pushed stack routes. As unlisted folders under `(tabs)` the native tab bar sent every visit back to Home. */}
          <Stack.Screen name="history/index" />
          <Stack.Screen name="history/payment/[id]" />
          {/* Story 30.5 (MA-18): the attendance calendar, a pushed full-screen route with no tab bar. Registered inside the group for the same reason as
              workout-plan: it reads useOfflineSync(), so it must render under OfflineSyncProvider. */}
          <Stack.Screen name="calendar" />
          {/* Story 30.6 (MA-19): the gym leaderboard, a pushed full-screen route with no tab bar. Same reason as calendar: it reads useOfflineSync(). */}
          <Stack.Screen name="leaderboard" />
          {/* Story 31.3 (MA-21): the Badge Shelf, a pushed full-screen route with no tab bar. Same reason as calendar: it reads useOfflineSync(). */}
          <Stack.Screen name="badges" />
          {/* Story 31.4: Progress (body measurements and photos) left the tab bar for a Profile row, so its three screens are pushed stack routes (the
              same URLs as before, no tab bar, a Back header). A hidden native tab cannot be navigated to, which is why they are not tab screens. They read
              useOfflineSync(), so they sit inside the group like calendar. */}
          <Stack.Screen name="progress/index" />
          <Stack.Screen name="progress/entries" />
          <Stack.Screen name="progress/photo/[id]" />
          {/* MA-27 from the Profile row. The sign-up step under `onboarding` is closed to an onboarded member, so Profile has its own route to the same screen. */}
          <Stack.Screen name="body-profile" />
          {/* Story 30.7 (MA-20): the milestone celebration, pushed once over Home. A fade, and no swipe-down: [Keep going] or Android back closes it. */}
          <Stack.Screen name="celebration/[milestoneId]" options={{ animation: 'fade', gestureEnabled: false }} />
        </Stack.Protected>

        <Stack.Protected guard={showSuspended}>
          <Stack.Screen name="suspended" />
        </Stack.Protected>

        <Stack.Protected guard={showAwaiting}>
          <Stack.Screen name="awaiting-registration" />
        </Stack.Protected>

        <Stack.Protected guard={!isFullyOnboarded && !showSuspended && !showAwaiting}>
          <Stack.Screen name="onboarding" />
        </Stack.Protected>

        {/* Story 32.3: the dev-only design check page (gymos://dev/design-check). The route file requires the page (src/dev/DesignCheck.tsx) only when __DEV__ and redirects home
            otherwise, so release bundles do not carry the page. It is always declared here, closed in release and while registration is awaited: a route file the layout does not
            name stays open, and when a guard closes the router goes to the first open route in its own order (index and group routes first, then by length of name, dynamic ones last),
            which for an awaiting member was this one, not their screen. */}
        <Stack.Protected guard={__DEV__ && !showAwaiting}>
          <Stack.Screen name="dev/design-check" />
        </Stack.Protected>
      </Stack>
    </GymAccentColorProvider>
  );
}

// Story 32.4: the navigation theme is built from the tokens (both themes once, at load, frozen) and follows the scheme in force, which is the member's
// stored choice (Story 32.5; System follows the device). React Navigation's own `fonts` are kept so its header and tab text resolve as before.
const NAVIGATION_THEMES = buildNavigationThemes(DarkTheme.fonts);

// The chrome that follows the scheme: navigation theme, status bar icons, and the native root view colour (so a keyboard resize or a swipe never shows the
// wrong colour behind the app). Check In sets its own light status bar while focused (UX-DR16).
function ThemedChrome({ children }: { children: ReactNode }) {
  const scheme = useScheme();
  const background = resolveColors(scheme).background;
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(background).catch(() => {});
  }, [background]);
  return (
    <ThemeProvider value={NAVIGATION_THEMES[scheme]}>
      <StatusBar style={statusBarStyleFor(scheme)} />
      {children}
    </ThemeProvider>
  );
}

function RootLayout() {
  const content = (
    <I18nextProvider i18n={i18n}>
      <SchemeProvider>
        <SessionProvider>
          {/* Review finding: previously scoped to (tabs) only, on the stated
              rationale that "the sync engine has no reason to run before a
              member is signed in and onboarded" -- true, but the app has two
              real call sites that reach useOfflineSync() from outside that
              wrapper (workout-plan.tsx as an unregistered top-level route, and
              LogEntrySheet when opened from onboarding/body-profile.tsx),
              which crashed instead of the intended graceful "nothing to sync
              yet." Hoisted to the root instead of chasing each call site
              individually -- the provider itself doesn't depend on an
              authenticated session to construct (network state + local SQLite
              queue counts only), so mounting it before sign-in is harmless,
              not just tolerated. */}
          <OfflineSyncProvider>
            <ThemedChrome>
              {/* Story 36.3: the one shared toast host (Story 32.10), mounted once here so a sheet or a screen can call useToast().show(). The Log entry sheet's
                  "Entry saved" is the first caller; the four hand-rolled tab toasts are swapped by their own stories. */}
              <ToastHost>
                <LaunchOverlay />
                <RootNavigator />
                <ThemeCrossFade />
              </ToastHost>
            </ThemedChrome>
          </OfflineSyncProvider>
        </SessionProvider>
      </SchemeProvider>
    </I18nextProvider>
  );

  // Skip the provider entirely when no PostHog key is configured (local
  // dev with no project set up) rather than instantiating a client with an
  // empty api key.
  if (!posthogClient) {
    return content;
  }

  return <PostHogProvider client={posthogClient}>{content}</PostHogProvider>;
}

// Story 14.1: Sentry.wrap is safe to apply even when Sentry.init was never
// called (DSN unset, e.g. local dev) -- the SDK no-ops -- so it does not
// need its own conditional guard, unlike Sentry.init itself above.
export default Sentry.wrap(RootLayout);
