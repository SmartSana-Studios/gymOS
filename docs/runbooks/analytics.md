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

Every event carries `environment`. Reasons are fixed words. Anything not listed is
dropped in code.

| Event | From | Properties | Sent when |
|---|---|---|---|
| `$pageview` | dashboard | cleaned address | a page is shown |
| `app_opened` | mobile | `gymId` | cold start or return to the foreground |
| `progress_entry_logged` | mobile | `gymId`, `hasWeight`, `measurementCount`, `hasPhoto`, `hasNote`, `loggedOffline` | an entry is saved |
| `workout_plan_exercise_completed` | mobile | `gymId`, `loggedOffline` | a completion is saved |
| `check_in_succeeded` | mobile | `gymId`, `offline` | the server records the visit |
| `check_in_failed` | mobile | `gymId`, `reason`, `offline` | a scan is refused or fails |
| `renewal_started` | mobile | `gymId` | the member sends the payment request |
| `renewal_completed` | mobile | `gymId` | the app sees the payment verified |
| `renewal_failed` | mobile | `gymId`, `reason` | the request is refused, not approved or cancelled |
| `calendar_opened` | mobile | `gymId` | the Calendar screen is opened |
| `leaderboard_opened` | mobile | `gymId` | the Leaderboard screen is opened |
| `class_booked`, `class_cancelled` | mobile | `gymId` | the server accepts it |
| `share_used` | mobile | `gymId` | the share sheet was opened and closed |
| `staff_created` | dashboard server | `gymId`, `role` (the new account's), `isExistingAccount` | a staff account is created |
| `member_added` | dashboard server | `gymId`, `role` | a member is created by hand |
| `roster_imported` | dashboard server | `gymId`, `role`, `memberCount`, `awaitingCount` | a CSV import succeeds |
| `manual_payment_recorded` | dashboard server | `gymId`, `role` | staff record a payment, registration fee, session payment or desk renewal |
| `front_desk_alert_acted_on` | dashboard browser | `gymId`, `role` | staff dismiss an alert, or renew or take a session payment from it |

Reasons for `check_in_failed`: `expired`, `wrong_gym`, `already_checked_in`,
`session_required`, `gym_suspended`, `network`, `other`. For `renewal_failed`:
`provider_unavailable`, `permission_denied`, `no_active_plan`, `not_eligible`,
`already_pending`, `gym_suspended`, `not_approved`, `cancelled`, `other`.

How to read them:

- **Offline check-in:** not counted at the scan. It is counted once when it syncs,
  with `offline: true`. A scan kept in the queue (already checked in, gym
  suspended, app never reopened online) is not counted yet, or at all. A queued
  scan lost to a network error during sync (the app deletes it) reads as
  `check_in_failed` with `network`.
- **Renewal:** `completed` and `not_approved` are only seen while the Renew screen
  is open, or when it is reopened while the payment is still pending. A member who
  leaves before approving shows a start with no end, even if they paid. Renewals
  taken at the desk or outside the app are not `renewal_*` events. A payment the
  app saw as not approved and that is applied later (late confirmation) stays
  `not_approved`. A start whose answer was lost, timed out or found another
  payment pending has no `renewal_failed`. A cancel whose answer was lost counts
  as `cancelled` if the payment is later reported not approved.
- **Manual payments:** `manual_payment_recorded` counts entries made by staff,
  not confirmed money: later voids, flags and refunds are not subtracted.
- **Session payments in the app** (Pay for session) are not tracked.
- **No gym id:** an app opened offline with an expired session sends no journey
  events until the session is refreshed.
- **Calendar, leaderboard:** once per opening of the screen; returning to it from a
  screen on top does not count. The calendar shown inside the Streak tab and the
  week row on Home are not counted.
- **Share used:** the sheet was opened. Nothing says that anything was sent.
- **Front-desk alert:** automatic dismissal after the time limit is not counted.
- **GymOS support sessions** send nothing, page views included. A dashboard session
  that cannot be read, or has no role, sends nothing either.

A new dashboard page must be added to `apps/dashboard/lib/analytics-address.ts`
(a test fails otherwise).

The mobile SDK still downloads the project's remote config at start (version
4.63.3 offers no way to stop it). The local settings keep it from turning
anything on. After a PostHog SDK upgrade, re-check the options in
`apps/dashboard/lib/analytics-options.ts` and `apps/mobile/src/lib/analytics.ts`.
