# Play Console Data Safety Form — GymOS (Android)

Answers for Play Console → Policy → App content → Data safety, grounded in
the actual schema (`supabase/migrations/`), the analytics/error-monitoring
SDKs actually wired into `apps/mobile`, and `apps/mobile/app.json`'s
declared permissions — not generic boilerplate. Re-derive this if the
schema, the third-party SDKs, or the permissions change; don't hand-edit
Play Console without updating this file to match.

**Last re-derived: 2026-09-06**, against migrations `0001`–`0084`.
The previous revision predated Epic 10 (body metrics + progress photos),
Story 9.5 (PostHog), Story 14.1 (Sentry), and the Notch Pay → Tara Money
payment-provider switch — all four materially change the answers below.
See "What changed since the last revision" at the bottom.

**Partly re-checked 2026-12-03** (mobile revamp 1.9 against the 1.8 build commit
`4644cb52`, Story 38.5): permissions and third-party SDKs only. No permission
changed; no SDK that collects or sends data was added, removed or re-versioned
(five UI packages left `apps/mobile`: `@expo/ui`, `expo-symbols`,
`expo-glass-effect`, `react-native-gesture-handler`, the Material Icons set;
`expo-glass-effect` stays linked through `expo-router`, and `react-native-gesture-handler` stays linked as a peer of the router's drawer). No answer below changes
because of the revamp. **The data-type tables were not re-derived** against the
migrations added after `0084` (production was at `0195` when last recorded), so
do not read this note as a current full derivation.

## Does your app collect or share any of the required user data types?

**Yes.**

## Data types collected

### Personal info
| Type | Collected? | Shared with third parties? | Required or optional | Purpose |
|---|---|---|---|---|
| Name | Yes (`members.name`) | No | Required | App functionality (member identification) |
| Phone number | Yes (`members.phone`, `users.phone`) | Yes — messaging providers (see below), to deliver the login one-time code and member invites | Required | Account management (OTP login), app functionality |
| Email address | Yes, optional (`members.email`) | No | Optional | App functionality |
| User IDs | Yes (the account id; a pseudonymous analytics identifier derived from it, Story 41.3) | Yes — the pseudonymous identifier only, to PostHog | Required | Account management; analytics |
| Date of birth | Yes, optional (`members.dob`) | No | Optional | App functionality |
| Other info (emergency contact) | Yes, optional (`members.emergency_contact`) | No | Optional | App functionality (safety) |
| Other info (year of birth, profession, neighborhood) | Yes, optional (`members.birth_year`, `members.profession`, `members.neighborhood`); entered by gym staff in the dashboard, not collected or shown by the mobile app | No | Optional | App functionality (the gym knows who its members are) |

The phone number is shared with whichever messaging provider in
`send-sms-hook`'s ordered fallback chain actually delivers the message —
**Evolution API (self-hosted WhatsApp), Twilio (WhatsApp), Twilio (SMS),
sent.dm**, in that order (`supabase/functions/send-sms-hook/index.ts`).
Declare all four, or whichever subset is actually configured in the
production environment at submission time.

### Health and fitness
| Type | Collected? | Shared? | Required or optional | Purpose |
|---|---|---|---|---|
| Fitness info | **Yes** (`progress_entries.weight_kg`, `waist_cm`, `chest_cm`, `hips_cm`, `arms_cm`, `thighs_cm`, and the member's free-text `note`) | No | Optional | App functionality (member-logged body-measurement progress tracking, Epic 10) |
| Health info | No | — | — | No clinical/medical data is collected |

**This is the answer that changed.** The previous revision declared health
and fitness **not** collected, with an explicit caveat that adding weight or
body metrics would require revisiting — Story 10.1 (`0066_body_profile_progress_entry_logging.sql`)
added exactly that. Body measurements a member logs about themselves are
**Fitness info** under Play's taxonomy and must be declared.

`members.goal` / `members.experience_level` (`0020`) remain free-text
onboarding selections (e.g. "lose weight", "beginner"), not clinical health
data — they are covered under App activity below, not here.

### Photos
| Type | Collected? | Shared? | Required or optional | Purpose |
|---|---|---|---|---|
| Photos | Yes — profile photos (`members.photo_url`, `users.photo_url`, `member-photos` bucket) and progress photos (`progress_photos.photo_path`, `progress-photos` bucket) | No | Optional | App functionality (identification at check-in; member-logged progress tracking) |

Two distinct photo classes, with **different storage-privacy postures** —
worth knowing before answering any follow-up question Play asks about
photo handling:
- `member-photos` is a **public** bucket (`0019`, `public = true`), path-scoped
  to `{user_id}/photo.{ext}`.
- `progress-photos` is a **private** bucket (`0067`, `public = false`),
  served only via short-lived signed URLs, member-only by default, with
  per-photo opt-in sharing to the member's assigned coach
  (`progress_photos.shared_with_coach`, default `false`).

### Financial info
| Type | Collected? | Shared? | Required or optional | Purpose |
|---|---|---|---|---|
| Purchase history | Yes (`payments`: amount, currency, method, status, `provider_transaction_ref`) | Yes — **Tara Money**, the payment processor, to process the transaction | Required (for paid memberships) | App functionality |

**No raw card or payment-instrument numbers are stored** —
`payments.provider_transaction_ref` only; instrument data is handled
entirely by Tara Money and never touches GymOS's database.

**Note:** the payment processor is **Tara Money**, not Notch Pay. Notch Pay
was the originally-planned provider and was replaced during Epic 4; every
Notch Pay reference in an earlier revision of this file was stale. Gyms
connect their **own** Tara Money merchant credentials (FR-126, Story 4.13),
stored encrypted in Supabase Vault — so a member's payment is processed
against their own gym's merchant account, not a single platform-wide one.

### App activity
| Type | Collected? | Shared? | Required or optional | Purpose |
|---|---|---|---|---|
| App interactions | Yes (`attendance_events` check-in/check-out timestamps; `class_bookings`; `workout_plan_completions`; `notifications` history; `member_preferences`) | Yes — PostHog, for product analytics (see below) | Required | App functionality, analytics |
| Other user-generated content | Yes (`session_notes` — coach-authored session notes; `progress_entries.note` — member's own free-text note; `members.goal` / `experience_level`) | No | Optional | App functionality (coach–member interaction, progress tracking) |

**Analytics (PostHog, Story 9.5)** — `apps/mobile` sends a deliberately
narrow set of product-analytics events to PostHog: `app_opened`,
`progress_entry_logged`, `workout_plan_exercise_completed` and the journey
events of Story 41.2 listed below
(`packages/types/src/analytics.ts`). The payload interfaces are closed and
named by design, and **carry no body-measurement value, photo, note text,
name, phone, or email** — `progress_entry_logged` sends only booleans and a
count (`hasWeight`, `measurementCount`, `hasPhoto`, `hasNote`,
`loggedOffline`) plus `gymId`.

**Story 41.3 (2026-12-23): usage is linked to a pseudonymous identifier.**
While a member or staff user is signed in (and the database switch is on), the
app and the dashboard call PostHog's `identify()` with a keyed hash of the user
id, derived on the server with a secret no app can read. No name, phone, email,
user id or person property is sent with it. Signing out resets it. Before
sign-in the SDK's anonymous ID is used. So in Play Console: **User IDs** is
collected and shared for Analytics, and the PostHog rows (App interactions,
Diagnostics) are **not** anonymous. GymOS Support and Super Admin get no
identifier. Deleting an account includes its PostHog person and events
(`docs/runbooks/analytics.md`, section 8).

**Story 41.2 (2026-12-23)** adds these app events, each with `gymId`:
`check_in_succeeded` (`offline`), `check_in_failed` (`reason`, `offline`),
`renewal_started`, `renewal_completed`, `renewal_failed` (`reason`),
`calendar_opened`, `leaderboard_opened`, `class_booked`, `class_cancelled` and
`share_used`. Reasons are fixed words, never server text. No amount, payment or
booking id, or class name. All fall under **App interactions**, purpose
Analytics; the data types declared do not change.

**Re-checked for PostHog 2026-12-23** (Story 41.1, posthog-react-native
4.63.3): touch, screen and app-lifecycle autocapture, session recording,
surveys, error capture and push capture are off in code. With each event the
SDK adds on its own: its anonymous distinct/device and session IDs, device
type, manufacturer and model, OS name and version, app name, bundle ID,
version and build, emulator flag, locale, time zone, screen size, SDK name
and version. The IP address reaches PostHog as with any request; location
lookup is switched off in code (`disableGeoip`) and the PostHog project must
be set to discard IP data (`docs/runbooks/analytics.md`), so **Location stays
"not collected"**. This data falls under **Device or other IDs**, **App
interactions** and **Diagnostics** (below), for the purpose Analytics.

### App info and performance
| Type | Collected? | Shared? | Required or optional | Purpose |
|---|---|---|---|---|
| Crash logs | Yes (Sentry, Story 14.1) | Yes — Sentry, the error-monitoring provider | Required | Analytics (diagnosing production crashes, NFR-007) |
| Diagnostics | Yes (Sentry — stack traces, device/OS context, environment tag; PostHog — device model, OS and app version) | Yes — Sentry, PostHog | Required | Analytics |

`Sentry.init()` runs with no `sendDefaultPii` override, i.e. the SDK
default `sendDefaultPii: false` (`apps/mobile/src/app/_layout.tsx`);
no session replay, no request-body capture, no user-identity attachment is
configured. Sentry initializes only when `EXPO_PUBLIC_SENTRY_DSN` is set
for the build.

### Device or other IDs
| Type | Collected? | Shared? | Required or optional | Purpose |
|---|---|---|---|---|
| Device or other IDs | Yes — Expo push token (`device_push_tokens.expo_push_token`); PostHog's anonymous device ID | Yes — Expo's push notification service; PostHog | Required | App functionality (notification delivery), analytics |

## Data types explicitly NOT collected
- **Location** — no GPS/location permission is requested anywhere in `app.json`
- **Health info** (clinical/medical sense) — see Health and fitness above; only self-logged body measurements are collected, declared as Fitness info
- **Contacts, calendar, web browsing history, search history**
- **Audio/voice recordings** — no microphone usage anywhere in the app. **Corrected 2026-09-06:** an earlier revision of this file claimed `RECORD_AUDIO` was "not among `app.json`'s declared Android permissions". That was true of the static config but *false of the built app* — `expo-image-picker`'s config plugin adds `android.permission.RECORD_AUDIO` unless `microphonePermission: false` is set explicitly, and it was not, so every build up to and including TestFlight build 5 shipped a microphone permission the app never uses. `microphonePermission: false` is now set (which also *blocks* any other plugin from re-adding it), and `npx expo config --json --full` confirms the resolved Android manifest declares `android.permission.CAMERA` only. Verify against the **resolved** config, not `app.json`, when re-deriving this section
- **Messages** — OTP and invite delivery happens server-side in Edge Functions; the app itself never reads or sends SMS/WhatsApp
- **Payment instrument numbers** — see Financial info above

## Permissions declared (grounding for the answers above)
Taken from the **resolved** Expo config (`npx expo config --json --full`), not
from `app.json` alone — config plugins add permissions of their own, and
reading only the static file is what produced the `RECORD_AUDIO` error
corrected below:
- `android.permission.CAMERA` — QR check-in scanning (`expo-camera`) and taking a profile/progress photo (`expo-image-picker`)
- Photo library access (`expo-image-picker`'s `photosPermission`) — choosing an existing profile/progress photo
- Notifications (`expo-notifications`) — delivering the notification types in `public.notifications`

**As resolved on 2026-12-03** (`expo config --type introspect`, the same for the
1.8 commit and the 1.9 candidate): besides `CAMERA`, the resolved config and
manifest also carry `INTERNET`, `READ_EXTERNAL_STORAGE` and
`WRITE_EXTERNAL_STORAGE` (both `maxSdkVersion` 32), `VIBRATE` and
`SYSTEM_ALERT_WINDOW`, with `RECORD_AUDIO` removed. The 2026-09-06 sentence above
that says the manifest declares `CAMERA` only no longer describes it. Permissions
that libraries merge in at Gradle time do not appear in that output; read the
uploaded bundle in Play Console's App bundle explorer before the next submission
of this form.

## Third parties data is shared with
| Party | What | Why |
|---|---|---|
| Tara Money | Payment amount/currency/reference | Processing the member's payment |
| Expo (push service) | Device push token | Delivering notifications |
| Evolution API / Twilio / sent.dm | Phone number, message body | Delivering login OTP codes and member invites |
| PostHog | Anonymous device ID, pseudonymous user identifier (Story 41.3), the app events above, `gymId`, device/OS/app-version details, IP address in transit (the dashboard separately sends page views and the staff events `staff_created`, `member_added`, `roster_imported`, `manual_payment_recorded` and `front_desk_alert_acted_on`, with a role: the new account's in `staff_created`, the acting staff member's in the others; nothing from GymOS support sessions) | Product analytics |
| Sentry | Crash/diagnostic data | Error monitoring |
| Supabase | All of the above, as the hosting/database processor | Infrastructure |

GymOS does not sell user data and does not share it for advertising or
third-party marketing purposes.

## Security practices
- **Data encrypted in transit: Yes** (HTTPS/TLS to Supabase and to every third party above)
- **Data encrypted at rest:** Yes at the platform level (Supabase); per-gym payment credentials additionally encrypted in Supabase Vault (NFR-017)
- **Users can request data deletion: Yes** — satisfied by a **documented manual process**, not an in-app delete button (Play permits this provided the instructions are published and the contact route works). Decided 2026-09-06; see `docs/privacy-policy.md`.
  - **Analytics data is included** (Story 41.3): the deletion covers the account's PostHog person and events. Events not linked to the identifier (before sign-in, or while it was off) cannot be found.
  - **Method to declare in Play Console:** account-deletion request via a published contact route (no in-app flow).
  - **Published instructions:** §6 of the hosted policy (`/privacy`) — the member contacts their gym or writes to the support address; GymOS confirms identity via the gym, deletes what it is not legally required to keep, and confirms completion.
  - **What is retained regardless:** payment and audit records required for financial/legal record-keeping (`audit_log` is append-only by design, Story 1.4). The policy states this explicitly rather than promising total erasure.
  - **Contact route:** `hello@gymosapps.com` (set 2026-09-06, moved from info@smartsana.com 2026-10-02). The declaration is only truthful while that inbox is actually monitored and deletion requests are actioned — treat it as an operational commitment, not just a form field.
  - No in-app deletion flow was built for V1: erasure would cross ~40 tables and conflicts with `audit_log`'s append-only design and with financial-record retention. Available as a future story if the manual process proves insufficient.

## Still needed before this form can be submitted
1. ~~A live **privacy policy URL**~~ — **done (2026-09-06)**: served at `/privacy` from `apps/dashboard` (public, unauthenticated, EN + FR), with all five operator-supplied values filled. The remaining step is deploying the dashboard so the URL resolves publicly.
2. ~~A decision on the **data-deletion** question~~ — **done (2026-09-06)**: documented manual process via `hello@gymosapps.com` (the address changed 2026-10-02 — see note below), see Security practices above.
3. Confirm whether **Tara Money's** DPA / data-sharing terms need to be referenced explicitly (this was previously worded against Notch Pay, the wrong provider).
4. Confirm which **messaging providers** are actually enabled in the production environment, so the phone-number sharing declaration lists the real set rather than all four chain members.
5. Counsel review of the hosted policy text in **both languages** (`apps/dashboard/lib/legal/privacy-policy.ts`) — the French text was authored alongside the English, not translated from a reviewed source.
6. ~~**Target audience declaration**~~ — **decided (2026-09-06)**: minimum age **18**, so Play's "Target audience and content" section takes the **18+ bracket only**, avoiding the 13–17 branch's additional child-safety, ads and content-rating requirements. Note that nothing in the app enforces this — there is no age gate and `members.dob` is optional — so it is a declaration about intent, not a technical control.
7. **Retention is a manual promise, not an enforced one.** The policy commits to deleting member data one year after a membership ends; no retention/purge job exists in the codebase (`deactivated_at` is a soft-delete). Either keep this as an operational commitment or schedule the work.

8. **PostHog project set to discard client IP data** (`docs/runbooks/analytics.md`, section 1) before the key is set. "Location: not collected" relies on it.

## What changed since the last revision (2026-09-06)
| Change | Why |
|---|---|
| Payment processor: Notch Pay → **Tara Money** | Provider switched during Epic 4; the old name was factually wrong and would have been a false declaration |
| Health and fitness: "not collected" → **Fitness info collected** | Story 10.1 added `progress_entries` body measurements — the previous revision's own caveat called for exactly this revisit |
| Photos: one class → **two** (public profile bucket, private progress bucket) | Story 10.2 added `progress_photos` with its own private bucket and per-photo coach-sharing consent |
| Added: **App info and performance** (crash logs, diagnostics) | Story 14.1 wired Sentry into the mobile app |
| Added: **analytics sharing with PostHog**, and the anonymous PostHog device ID under Device or other IDs | Story 9.5 wired PostHog into the mobile app |
| Added: phone-number **sharing with the messaging provider chain** | Previously omitted entirely; OTP/invite delivery has always sent the number to a third party |
| Added: App activity now names `class_bookings`, `workout_plan_completions`, `notifications`, `member_preferences` | Epics 12, 13, and Story 6.7 shipped after the previous revision |
| Added (2026-10-23, Story 26.1): **Other info** row for optional year of birth, profession and neighborhood, entered by gym staff | New optional member profile fields (migration 0154); privacy policy Identity row and date updated to match |
| Added: required-vs-optional column, permissions grounding, third-party summary table | Play Console asks for required/optional per data type; the form was previously unanswerable from this file alone |
| Added (2026-12-23, Epic 41): journey events (check-in, renewal, calendar, leaderboard, class booking, share) under App interactions; dashboard page views and staff events; a pseudonymous analytics identifier under **User IDs**, so the PostHog rows are no longer anonymous; deletion covers the linked analytics data | Stories 41.1 to 41.3; PostHog is being switched on, with the identifier off until the owner turns it on |
