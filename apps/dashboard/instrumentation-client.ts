import * as Sentry from "@sentry/nextjs";
import { loadPosthog, trackPageview } from "./lib/analytics-browser";
import { resolveAnalyticsEnvironment } from "./lib/analytics-environment";

// Confirmed current for Next.js 16.3.0 (apps/dashboard/node_modules/next/dist/docs/
// 01-app/03-api-reference/03-file-conventions/instrumentation-client.md) --
// this file runs after the HTML document loads, before hydration.

const apiKey = process.env.NEXT_PUBLIC_POSTHOG_KEY;

// capture_pageview is off, so every page view, the first included, goes through lib/analytics-browser.ts (support silence) and
// lib/analytics-options.ts's cleaning.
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
  trackPageview(url);
  if (sentryDsn) {
    Sentry.captureRouterTransitionStart(url, navigationType);
  }
}
