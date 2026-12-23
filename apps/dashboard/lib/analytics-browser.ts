/** Story 41.2: everything the browser sends goes through here. A GymOS Support session sends nothing, page views included, and when
 * the session cannot be read nothing is sent either. The SDK and the Supabase client are both loaded on demand. */
import type { PostHog } from "posthog-js";
// Types only: this module is on the first-load path (instrumentation-client), which must not pull in the shared package.
import type { ANALYTICS_EVENT, AnalyticsEventProperties } from "@gymos/types";
import { syncIdentity } from "./analytics-identity";
import { mayBeSupport, staffFromClaims } from "./analytics-session";
import { hasCurrentSessionCookie, PREFIXED_COOKIE_NAME, UNPREFIXED_COOKIE_NAME } from "./supabase/cookie-options";

// posthog-js is the largest script in the bundle (~200 KB), so it is fetched after the page has loaded and the
// browser is idle, never on the critical path of a slow connection. Events that happen before it arrives wait
// on the same promise instead of being dropped.
let posthogReady: Promise<PostHog | null> | null = null;

// Read now: by the time the SDK arrives the visitor may have moved on.
const landingUrl = typeof window !== "undefined" ? window.location.href : null;

/** Pages only Support uses: silent even before there is a session to read. */
const SUPPORT_PATH = /^\/(support-|auth\/mfa)/;

let supabaseModule: Promise<typeof import("./supabase/client")> | null = null;

const loadSupabase = () => (supabaseModule ??= import("./supabase/client"));

/** The caller's own identifier (Story 41.3), or null. */
async function readAnalyticsId(): Promise<string | null> {
  const { createClient } = await loadSupabase();
  const { data, error } = await createClient().rpc("analytics_id");
  if (error) throw error;
  return data ?? null;
}

/** The claims of the session in this browser: null when signed out, "unknown" when it cannot be read. */
async function sessionClaims(): Promise<Record<string, unknown> | null | "unknown"> {
  try {
    // No session cookie: signed out, and the Supabase client is not loaded for it (public pages).
    const names = document.cookie.split(";").map((cookie) => cookie.split("=")[0].trim());
    if (![PREFIXED_COOKIE_NAME, UNPREFIXED_COOKIE_NAME].some((name) => hasCurrentSessionCookie(names, name))) return null;
    const { createClient } = await loadSupabase();
    const { data, error } = await createClient().auth.getSession();
    if (error) return "unknown";
    if (!data.session) return null;
    const payload = data.session.access_token.split(".")[1];
    return JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/"))) as Record<string, unknown>;
  } catch {
    return "unknown";
  }
}

type Claims = ReturnType<typeof sessionClaims>;

// The first page's session, read at that view.
const landingClaims: Claims | null = landingUrl && process.env.NEXT_PUBLIC_POSTHOG_KEY ? sessionClaims() : null;

/** `session` is read when the page is viewed: the SDK may only arrive after the person has signed out, or in. */
async function capturePageview(posthog: PostHog, url: string, session: Claims) {
  try {
    const claims = await session;
    // Before the view: it must carry the right identity, or none.
    if (claims !== "unknown") await syncIdentity(posthog, claims, readAnalyticsId);
    const { pathname } = new URL(url, window.location.origin);
    if (SUPPORT_PATH.test(pathname)) return;
    // A signed-out visitor is not a support session.
    if (claims === "unknown" || (claims !== null && mayBeSupport(claims))) return;
    // $pathname too: at transition start the SDK would still read the page being left.
    posthog.capture("$pageview", { $current_url: url, $pathname: pathname });
  } catch (err) {
    console.error("[analytics] failed to capture $pageview", err);
  }
}

/** Also records the page of the full load, once: this promise is created once. */
export function loadPosthog(): Promise<PostHog | null> {
  // The options are fetched with the SDK, so neither weighs on the first load.
  posthogReady ??= Promise.all([import("posthog-js"), import("./analytics-options")])
    .then(([{ default: posthog }, { posthogBrowserConfig }]) => {
      const environment = process.env.NEXT_PUBLIC_ANALYTICS_ENV ?? "dev";
      // Every option, and the address cleaning, lives in lib/analytics-options.ts (Story 41.1).
      posthog.init(process.env.NEXT_PUBLIC_POSTHOG_KEY as string, posthogBrowserConfig(process.env.NEXT_PUBLIC_POSTHOG_HOST, environment));
      // See next.config.ts for why this reads NEXT_PUBLIC_ANALYTICS_ENV rather than VERCEL_ENV directly.
      posthog.register({ environment });
      if (landingUrl && landingClaims) void capturePageview(posthog, landingUrl, landingClaims);
      return posthog;
    })
    .catch((err) => {
      // Matches lib/analytics.ts's own non-blocking discipline: an analytics
      // failure must never break client hydration.
      console.error("[analytics] failed to initialize posthog-js", err);
      return null;
    });
  return posthogReady;
}

export function trackPageview(url: string): void {
  if (!process.env.NEXT_PUBLIC_POSTHOG_KEY) return;
  const session = sessionClaims();
  void loadPosthog().then((posthog) => (posthog ? capturePageview(posthog, url, session) : undefined));
}

/** A staff action done in the browser. Fire and forget: never throws, never awaited by the action. */
export async function captureFrontDeskAlertActedOn(): Promise<void> {
  try {
    if (!process.env.NEXT_PUBLIC_POSTHOG_KEY) return;
    const claims = await sessionClaims();
    const staff = claims === "unknown" ? null : staffFromClaims(claims);
    if (!staff) return;
    const event: typeof ANALYTICS_EVENT.FRONT_DESK_ALERT_ACTED_ON = "front_desk_alert_acted_on";
    const properties: AnalyticsEventProperties[typeof event] = staff;
    const posthog = await loadPosthog();
    if (!posthog) return;
    await syncIdentity(posthog, claims as Record<string, unknown>, readAnalyticsId);
    posthog.capture(event, { ...properties });
  } catch (err) {
    console.error("[analytics] failed to capture a front-desk alert action", err);
  }
}
