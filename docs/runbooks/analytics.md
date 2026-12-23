# Product analytics (PostHog): switching it on

Without a key, the dashboard and the mobile app send nothing and show no error.
Never commit a key.

## 1. Project settings, before any key is set

In the PostHog project:

1. **Discard client IP data: on** (project settings, IP data capture). The
   privacy policy and the Play data-safety answers rely on it.
2. Turn off session replay, autocapture, heatmaps, dead clicks, surveys,
   exception autocapture, web vitals / performance and console log capture.
   The code already refuses all of them; this is the second lock.
3. Do not add a GeoIP transformation. The code asks for no location lookup.
4. Authorized domains for web analytics, if asked: `https://owner.gymosapps.com`
   and `https://portal.gymosapps.com`.

## 2. Variables

Use the **project API key** (public, starts with `phc_`), never a personal API
key. The host must match the project's region:

| Region | Host |
|---|---|
| US | `https://us.i.posthog.com` |
| EU | `https://eu.i.posthog.com` |

| App | Variables | Where |
|---|---|---|
| Dashboard | `NEXT_PUBLIC_POSTHOG_KEY`, `NEXT_PUBLIC_POSTHOG_HOST` | Vercel project `gymos_dashboard`, Settings, Environment Variables, **Production** scope. Redeploy: the values are built into the bundle. |
| Mobile | `EXPO_PUBLIC_POSTHOG_KEY`, `EXPO_PUBLIC_POSTHOG_HOST` | EAS environment **`production`** (`eas env:create --environment production`), visibility plain text. Takes effect in the next build. |

The super-admin and the marketing site send nothing. Leave Preview and
development unset unless you are testing.

## 3. Telling production from preview and development

Every event carries `environment`: `prod`, `staging` (preview) or `dev`. The
dashboard derives it from `APP_ENV`, else `VERCEL_ENV`; the mobile app from
`EXPO_PUBLIC_APP_ENV` (set per build profile in `apps/mobile/eas.json`).
Filter saved views on `environment = prod`.

## 4. Verify

- **App open:** install a production build made after the variables were set and
  open it. In PostHog's activity view one `app_opened` appears (the app batches,
  allow about 30 seconds, or background the app) with `environment = prod`.
  There must be no `Application Opened` and no `$screen`.
- **Page view:** in production, open `/members?q=test` on the dashboard and wait
  5 seconds (the script loads after the page). One `$pageview` appears, with
  `$current_url` ending in `/members` and no query. Then **click a link** in the
  menu: one more appears for the destination. On a coach's page it shows
  `/coach/:id`. There must be no `$autocapture` and no recording.
- A blocker extension in the browser hides the events; use a clean profile.

## 5. Before releasing the mobile build: App Store "App Privacy"

In App Store Connect, App Privacy, make sure these are declared (the other data
types follow the tables in `docs/play-store-data-safety.md`). Tracking: **No**.

| Data type | Collected by | Purpose | Linked to the user |
|---|---|---|---|
| Identifiers, Device ID | PostHog anonymous id; Expo push token | Analytics; App Functionality | Yes (the push token is stored with the account) |
| Usage Data, Product Interaction | PostHog events | Analytics | No |
| Diagnostics, Crash Data | Sentry | App Functionality | No |
| Diagnostics, Other Diagnostic Data | Sentry; PostHog device, OS and app version | Analytics; App Functionality | No |
| Location | not collected | | |

## 6. What is sent

Events: `$pageview` (dashboard), `staff_created` (dashboard server),
`app_opened`, `progress_entry_logged`, `workout_plan_exercise_completed`
(mobile). Anything else is dropped in code. A new dashboard page must be added
to `apps/dashboard/lib/analytics-address.ts` (a test fails otherwise).

The mobile SDK still downloads the project's remote config at start (version
4.63.3 offers no way to stop it). The local settings keep it from turning
anything on. After a PostHog SDK upgrade, re-check the options in
`apps/dashboard/lib/analytics-options.ts` and `apps/mobile/src/lib/analytics.ts`.
