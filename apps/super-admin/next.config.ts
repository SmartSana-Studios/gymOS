import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";
import { buildId } from "./lib/app-env";
import { appVersion } from "./lib/app-version";

const nextConfig: NextConfig = {
  // app/(admin)/layout.tsx, app/layout.tsx, and gyms/[id]/page.tsx all read
  // auth claims/locale inside explicit <Suspense> boundaries (Suspense-wrap
  // fix applied), so Cache Components no longer hard-fails a real `next
  // build`.
  cacheComponents: true,
  // Dev-only "validate instant UI" checks otherwise run on every page and trip over the auth redirect whenever a
  // session has just ended (the overlay then reports a NEXT_REDIRECT as an error). Validate only segments that opt in.
  // No effect on `next build`.
  experimental: {
    instantInsights: {
      validationLevel: "manual-warning",
    },
  },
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
  // @gymos/types gained real runtime code in Story 1.5 (Zod schemas,
  // mapSupabaseError) — previously `export {}` only, so this was harmless to
  // omit (flagged as deferred in Story 1.1's review). Now load-bearing:
  // without it, Next.js won't transpile the workspace package's TS source.
  transpilePackages: ["@gymos/types"],
  // The commit this build came from; UpdateNotice compares it with /api/version.
  env: {
    NEXT_PUBLIC_BUILD_ID: buildId(),
    // Story 33.3: the product version (root package.json), shown as a quiet label by VersionLabel.
    NEXT_PUBLIC_APP_VERSION: appVersion(),
    // Story 24-3: local-HTTP dev gate for the unprefixed session cookie, readable by the browser client (lib/supabase/cookie-options.ts).
    NEXT_PUBLIC_AUTH_COOKIE_UNPREFIXED: process.env.AUTH_COOKIE_UNPREFIXED ?? "",
  },
};

// Story 14.1: mirrors apps/dashboard/next.config.ts's own rationale -- no
// SENTRY_AUTH_TOKEN/ORG/PROJECT exist in this repo's CI or local env,
// `silent: true` keeps the source-map-upload step's absence from becoming a
// build warning-as-error (AC #2).
export default withSentryConfig(nextConfig, {
  silent: true,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
});
