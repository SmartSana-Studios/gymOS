import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";
import { resolveAnalyticsEnvironment } from "./lib/analytics-environment";
import { buildId } from "./lib/app-env";
import { appVersion } from "./lib/app-version";

const nextConfig: NextConfig = {
  // app/layout.tsx and app/(dashboard)/layout.tsx both read locale/auth
  // context inside explicit <Suspense> boundaries (Suspense-wrap fix
  // applied), so Cache Components no longer hard-fails a real `next build`.
  cacheComponents: true,
  // Story 24.6: page media uploads go through a Server Action and may be up to 4 MiB (Vercel caps a request body near 4.5 MB, so
  // the limit stays below it); the 1 MB default would reject them.
  experimental: { serverActions: { bodySizeLimit: "5mb" } },
  // Next 16 blocks cross-origin requests to dev-only endpoints, treating any
  // host other than the one the dev server initialized with (`localhost`) as
  // cross-origin. Browsing dev over `127.0.0.1` therefore got the HMR
  // WebSocket upgrade at `/_next/hmr` rejected with a malformed non-HTTP
  // response, which the browser reports as `ERR_INVALID_HTTP_RESPONSE`.
  // Because Turbopack's dev runtime bootstraps the client through that
  // socket, React then never hydrated: every page rendered as inert HTML, so
  // the login form fell through to a native GET and no auth request was ever
  // made. Dev-only; `next build` ignores it.
  allowedDevOrigins: ["127.0.0.1", "[::1]"],
  // VERCEL_ENV isn't NEXT_PUBLIC_-prefixed, so it isn't inlined into the
  // client bundle by default -- `env` here inlines it under a
  // NEXT_PUBLIC_ name so instrumentation-client.ts (Story 9.5) can tag
  // client-side PostHog events the same way lib/analytics.ts tags
  // server-side ones.
  env: {
    // The commit this build came from; UpdateNotice compares it with /api/version.
    NEXT_PUBLIC_BUILD_ID: buildId(),
    // Story 33.3: the product version (root package.json), shown as a quiet label by VersionLabel.
    NEXT_PUBLIC_APP_VERSION: appVersion(),
    // Story 24-3: local-HTTP dev gate for the unprefixed session cookie, readable by the browser client (lib/supabase/cookie-options.ts).
    NEXT_PUBLIC_AUTH_COOKIE_UNPREFIXED: process.env.AUTH_COOKIE_UNPREFIXED ?? "",
    NEXT_PUBLIC_ANALYTICS_ENV: resolveAnalyticsEnvironment(),
  },
};

// Story 14.1: no SENTRY_AUTH_TOKEN/ORG/PROJECT exist in this repo's CI or
// local env (same gap PostHog's own no-DSN no-op already relies on) --
// `silent: true` keeps the source-map-upload step's absence from becoming a
// build warning-as-error, matching AC #2's "must not block CI or local dev".
export default withSentryConfig(nextConfig, {
  silent: true,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
});
