import type { PostHog } from "posthog-js";
import * as Sentry from "@sentry/nextjs";
import { resolveAnalyticsEnvironment } from "./lib/analytics-environment";

// Confirmed current for Next.js 16.3.0 (apps/dashboard/node_modules/next/dist/docs/
// 01-app/03-api-reference/03-file-conventions/instrumentation-client.md) --
// this file runs after the HTML document loads, before hydration.

const apiKey = process.env.NEXT_PUBLIC_POSTHOG_KEY;

// posthog-js is the largest script in the bundle (~200 KB), so it is fetched after the page has loaded and the
// browser is idle, never on the critical path of a slow connection. Pageviews that happen before it arrives wait
// on the same promise instead of being dropped.
let posthogReady: Promise<PostHog | null> | null = null;

// Read now: by the time the SDK arrives the visitor may have moved on.
const landingUrl = typeof window !== "undefined" ? window.location.href : null;

// capture_pageview is off, so every page view, the first included, goes through here and lib/analytics-options.ts's cleaning.
function capturePageview(posthog: PostHog, url: string) {
  try {
    // $pathname too: at transition start the SDK would still read the page being left.
    posthog.capture("$pageview", { $current_url: url, $pathname: new URL(url, window.location.origin).pathname });
  } catch (err) {
    console.error("[analytics] failed to capture $pageview", err);
  }
}

function loadPosthog(): Promise<PostHog | null> {
  // The options are fetched with the SDK, so neither weighs on the first load.
  posthogReady ??= Promise.all([import("posthog-js"), import("./lib/analytics-options")])
    .then(([{ default: posthog }, { posthogBrowserConfig }]) => {
      const environment = process.env.NEXT_PUBLIC_ANALYTICS_ENV ?? "dev";
      // Every option, and the address cleaning, lives in lib/analytics-options.ts (Story 41.1).
      posthog.init(apiKey as string, posthogBrowserConfig(process.env.NEXT_PUBLIC_POSTHOG_HOST, environment));
      // See next.config.ts for why this reads NEXT_PUBLIC_ANALYTICS_ENV rather than VERCEL_ENV directly.
      posthog.register({ environment });
      // Once per full page load: this promise is created once.
      if (landingUrl) capturePageview(posthog, landingUrl);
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

if (apiKey && typeof window !== "undefined") {
  const start = () => void loadPosthog();
  if (document.readyState === "complete") {
    setTimeout(start, 2000);
  } else {
    window.addEventListener("load", () => setTimeout(start, 2000), { once: true });
  }
}

// Story 14.1 (AC #1, #2): mirrors PostHog's own no-DSN-configured guard
// immediately above -- Sentry.init must never run (and never throw) when no
// DSN is configured, e.g. local dev.
const sentryDsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

if (sentryDsn) {
  try {
    Sentry.init({
      dsn: sentryDsn,
      environment: resolveAnalyticsEnvironment(),
    });
  } catch (err) {
    console.error("[sentry] failed to initialize", err);
  }
}

// Composed export (Dev Notes "instrumentation-client.ts -- dashboard already
// has one, don't clobber it"): both PostHog's existing pageview capture and
// Sentry's own router-transition capture share this single exported hook
// rather than two conflicting exports of the same name.
export function onRouterTransitionStart(
  url: string,
  navigationType: "push" | "replace" | "traverse",
) {
  if (apiKey) {
    void loadPosthog().then((posthog) => {
      if (posthog) capturePageview(posthog, url);
    });
  }
  if (sentryDsn) {
    Sentry.captureRouterTransitionStart(url, navigationType);
  }
}
