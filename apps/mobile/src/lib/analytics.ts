import PostHog, { type PostHogOptions } from 'posthog-react-native';
import { ANALYTICS_EVENT, type AnalyticsEventName, type AnalyticsEventProperties } from '@gymos/types';

// AD-10 does not apply to PostHog (scoped only to payments/OTP/messaging) --
// a direct SDK wrapper is the correct amount of structure here, matching
// apps/dashboard/lib/analytics.ts's own reasoning.

const apiKey = process.env.EXPO_PUBLIC_POSTHOG_KEY;

/** The only events that may leave the phone. Anything the SDK raises on its own is dropped. */
const ALLOWED_EVENTS: ReadonlySet<string> = new Set(Object.values(ANALYTICS_EVENT));

/** Story 41.1: everything posthog-react-native is allowed to do, checked against 4.63.3. There is no PostHogProvider, so there is no
 * touch or screen autocapture. The SDK always fetches the project's remote config (`disableRemoteConfig` is a no-op in this version);
 * the local settings below are what keep it from turning anything on. */
export const POSTHOG_OPTIONS: PostHogOptions = {
  host: process.env.EXPO_PUBLIC_POSTHOG_HOST,
  // "Application Installed / Opened / Backgrounded" and the like.
  captureAppLifecycleEvents: false,
  enableSessionReplay: false,
  disableSurveys: true,
  errorTracking: { autocapture: false },
  capturePushNotificationSubscriptions: false,
  capturePushNotificationOpened: false,
  disableRemoteFeatureFlags: true,
  preloadFeatureFlags: false,
  sendFeatureFlagEvent: false,
  setDefaultPersonProperties: false,
  personProfiles: 'identified_only',
  // No location is derived from the network address.
  disableGeoip: true,
  before_send: (event) => {
    if (!event || !ALLOWED_EVENTS.has(event.event)) return null;
    const properties: NonNullable<typeof event.properties> = { ...event.properties, environment: resolveAnalyticsEnvironment() };
    // Story 41.3: no person property is ever sent, nor the anonymous id that would join earlier events to the person.
    delete properties.$set;
    delete properties.$set_once;
    delete properties.$anon_distinct_id;
    return { ...event, properties, $set: undefined, $set_once: undefined };
  },
};

// Review finding: a throwing constructor (malformed key, bad host, etc.)
// would previously crash root-layout import / app startup -- guarded to
// match this file's own "never throws" discipline below.
function createPosthogClient(): PostHog | null {
  if (!apiKey) return null;
  try {
    return new PostHog(apiKey, POSTHOG_OPTIONS);
  } catch (err) {
    console.error('[analytics] failed to initialize posthog-react-native', err);
    return null;
  }
}

const posthogClient = createPosthogClient();

/** For lib/analyticsIdentity.ts only; events go through captureEvent. */
export function analyticsClient(): PostHog | null {
  return posthogClient;
}

let hold: Promise<void> | null = null;
let identityGeneration = 0;

/** Story 41.3: the account changed. Events still held were raised under the one before and are not sent. */
export function dropHeldEvents(): void {
  identityGeneration += 1;
}

/** Story 41.3: events raised while the identity is being read wait for it, so they carry it. `settled` never rejects. Nothing
 * that called captureEvent waits. */
export function holdEventsUntil(settled: Promise<void>): void {
  hold = settled;
  void settled.then(() => {
    if (hold === settled) hold = null;
  });
}

/** Mirrors apps/dashboard/lib/analytics.ts's resolveAnalyticsEnvironment(),
 * but sourced from EXPO_PUBLIC_APP_ENV (set per EAS build profile in
 * eas.json, since mobile has no VERCEL_ENV equivalent) rather than
 * VERCEL_ENV -- see docs/decisions.md for why both apps share this same
 * dev/staging/prod convention. */
export function resolveAnalyticsEnvironment(): 'prod' | 'staging' | 'dev' {
  if (process.env.EXPO_PUBLIC_APP_ENV === 'production') return 'prod';
  if (process.env.EXPO_PUBLIC_APP_ENV === 'preview') return 'staging';
  return 'dev';
}

/** Never throws: an analytics failure must never fail the underlying
 * user-facing action, matching apps/dashboard/lib/analytics.ts's own
 * non-blocking discipline. `properties` is typed per `event` (review
 * finding: previously a generic `Record<string, unknown>`, undercutting the
 * closed payload interfaces in packages/types/src/analytics.ts). */
export function captureEvent<E extends AnalyticsEventName>(event: E, properties: AnalyticsEventProperties[E]): void {
  const send = () => {
    try {
      posthogClient?.capture(event, { ...properties, environment: resolveAnalyticsEnvironment() });
    } catch (err) {
      console.error(`[analytics] failed to capture event "${event}"`, err);
    }
  };
  if (!hold) return send();
  const raised = identityGeneration;
  void hold.then(() => {
    if (raised === identityGeneration) send();
  });
}
