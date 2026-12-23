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
| Identifiers, User ID | pseudonymous analytics identifier (section 7) | Analytics | **Yes** |
| Identifiers, Device ID | PostHog anonymous id; Expo push token | Analytics; App Functionality | **Yes** |
| Usage Data, Product Interaction | PostHog events | Analytics | **Yes** |
| Diagnostics, Crash Data | Sentry | App Functionality | No |
| Diagnostics, Other Diagnostic Data | Sentry; PostHog device, OS and app version | Analytics; App Functionality | **Yes** (the PostHog part) |
| Location | not collected | | |

## 6. What is sent

Every event carries `environment`. Reasons are fixed words. Anything not listed is
dropped in code. `role` is the new account's role in `staff_created` and the
acting staff member's role in every other event.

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
`gym_suspended`, `not_approved`, `cancelled`, `other`.

How to read them:

- **Offline check-in:** not counted at the scan. It is counted once when it syncs,
  with `offline: true`. A scan the phone could not save is `check_in_failed` / `other`
  with `offline: true`, at once. A scan kept in the queue (already checked in, gym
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

With the switch of section 7 on, signed-in events are linked to the person's
pseudonymous identifier. A new dashboard page must be added to `apps/dashboard/lib/analytics-address.ts`
(a test fails otherwise).

The mobile SDK still downloads the project's remote config at start (version
4.63.3 offers no way to stop it). The local settings keep it from turning
anything on. After a PostHog SDK upgrade, re-check the options in
`apps/dashboard/lib/analytics-options.ts` and `apps/mobile/src/lib/analytics.ts`.

## 7. Counting people: switching the identifier on

The identifier ships **off**. Off, events are tied to the device's anonymous id
only. It is a keyed hash of the user id (`analytics_id()`, migration 0206) whose
secret is generated in the database and readable by no app role. Never copy the
secret anywhere.

Before switching on, all of these must be true:

1. Migration 0206 is applied, **then** the dashboard with this code is deployed (the code calls
   `analytics_id()`, so the migration goes first).
2. The privacy policy at `/privacy` shows the pseudonymous identifier (English and French).
3. Play Console's Data safety form matches `docs/play-store-data-safety.md`.
4. App Store Connect's App Privacy matches section 5.

Then, in the Supabase SQL editor of the production project:

```sql
update private.analytics_identity set enabled = true;
```

To switch off again, set it to `false`. Both take effect the next time the app
is started (or someone signs in) and at the next full page load of the
dashboard; a stored identity is reset then. Verify: sign in on the app and the
dashboard with one account; both show the same `distinct_id` starting with
`u_`, and after signing out new events show another one.

What to know when reading the figures:

- Events sent before sign-in stay anonymous; they are not merged into the person.
- GymOS Support and Super Admin never get an identifier.
- We send no person property. PostHog itself may copy technical event
  properties (operating system, browser, app version) onto the person.
- If the identifier cannot be read, the event goes out without it (app and
  browser: anonymous or the stored one; server: `server`).

## 8. Account deletion: delete the analytics data too

Do this for every deletion request, **before** the account row is removed (the
script refuses an unknown id). Find the account's `public.users.id` by phone or by
email:

```sql
select id from public.users where phone = '+237...';
select id from auth.users where lower(email) = lower('name@example.com');
select user_id from public.members where lower(email) = lower('name@example.com'); -- contact email
```

Then block its sign-in with the Auth admin API (the same id; `SUPABASE_URL` and
the service role key as below). No new code or session is issued from then on;
`"ban_duration":"none"` lifts it if the request is withdrawn.

```bash
curl -X PUT "$SUPABASE_URL/auth/v1/admin/users/<id>" \
  -H "apikey: $SUPABASE_SERVICE_ROLE_KEY" -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY" \
  -H "Content-Type: application/json" -d '{"ban_duration":"876000h"}'
```

Create a PostHog **personal** API key with the scopes `person:read` and
`person:write`, limited to this project. Keep all values in your shell only:

```bash
export SUPABASE_URL=...              # the production project URL
export SUPABASE_SERVICE_ROLE_KEY=...
export POSTHOG_API_HOST=https://eu.posthog.com   # or https://us.posthog.com; not the .i. host
export POSTHOG_PROJECT_ID=...
export POSTHOG_PERSONAL_API_KEY=...

node scripts/analytics-delete-person.mjs --user <id>           # dry run
node scripts/analytics-delete-person.mjs --user <id> --apply   # delete
```

- PostHog removes the events in the background, not at once.
- **Wait, then check again.** A device still signed in can keep sending after the
  account is blocked (its token lasts up to an hour), and a deletion only covers
  events stored before the request. After a day, run the dry run again and, in
  PostHog's Activity view, filter on the `distinct_id` it printed. If there are
  events, run `--apply` again and re-check; a repeated request may not cover them,
  so then delete them from PostHog by hand or ask PostHog support.
- Remove the account row only after that check.
- "No person found" does not prove there are no events: check the same way.
- Events not linked to the identifier (before sign-in, or while the switch was
  off) are not linked to the person and are not found.
