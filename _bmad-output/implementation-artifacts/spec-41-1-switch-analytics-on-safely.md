---
title: 'Switch analytics on safely'
type: 'feature'
created: '2026-12-23'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: 'fe565ac7'
context: ['{project-root}/_bmad-output/implementation-artifacts/epic-41-context.md']
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Analytics is wired (Story 9.5) but has never been switched on in production, and nobody has checked that the SDKs send only what we intend.

**Approach:** Lock both SDKs down to our named events and cleaned page views, write the steps for setting the keys, and check the privacy texts against what is sent.

## Boundaries & Constraints

**Always:** Verify every SDK option against the installed version's source or types (posthog-react-native 4.63.3, posthog-js 1.418.6, posthog-node), not memory. Explicit settings in our code must win over PostHog project settings: no click, touch or screen autocapture, no session recording, no surveys, heatmaps, dead or rage clicks, exception or performance capture, and no other automatically added events. Dashboard page addresses and every other address-like property (current URL, pathname, referrer, initial and session-entry variants) are sent with record ids, tokens, query strings and fragments removed; this holds on every page the dashboard app serves, including public and member pages. No name, phone, email or record id in any event (`gymId` is the one allowed id, as in Story 9.5). Every event carries `environment`. Without a key, everything is a silent no-op. An analytics failure never breaks or slows anything.

**Never:** No real key or secret in the repository. No change to any vendor account. No new events (41.2) and no person identifier (41.3).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Page with a record id | `/members/<uuid>` | sent as `/members/:id` | N/A |
| Token or slug-like secret in path | invite, reset, check-in or unsubscribe links, if such routes exist | token replaced | find the real routes |
| Query or fragment | `?q=<name>`, `#access_token=…` | removed | N/A |
| Referrer from our own app | | cleaned the same way | N/A |
| Unparseable address | | dropped, not sent raw | N/A |
| Mobile app running | taps and navigation | only our named events | N/A |
| Project settings turn recording on | remote config | still no recording | N/A |
| No key | | nothing sent, no error | N/A |

</frozen-after-approval>

## Code Map

- `apps/dashboard/instrumentation-client.ts`, `lib/analytics.ts`, `lib/analytics-environment.ts`.
- `apps/mobile/src/lib/analytics.ts`, `src/app/_layout.tsx` (`PostHogProvider` — check its autocapture default).
- `apps/dashboard/lib/legal/privacy-policy.ts`, `docs/privacy-policy.md`, `docs/play-store-data-safety.md`, `apps/mobile/app.json` (iOS privacy manifest, if present).
- `docs/deploy-runbook.md`, `apps/mobile/eas.json`, `.env.example` files.

## Tasks & Acceptance

**Execution:**
- [x] Mobile and dashboard SDK settings locked down; address cleaning as a pure, tested function.
- [x] `docs/runbooks/analytics.md`: variable names, where to set them (EAS `production` environment, the dashboard's Vercel project), region hosts, how to tell prod from preview and development, the PostHog project settings to check (including discarding IP data), and how to verify one app open and one page view.
- [x] Privacy policy (en, fr, docs copy) and data-safety answers checked against what is actually sent, and corrected where wrong. List in Implementation Notes everything the SDKs add on their own (device, OS, version, network address, location derived from it).

**Acceptance Criteria:**
- Given the locked-down setup, when the tests run, then they prove the options are passed and that no record id, token or query reaches an event.

## Implementation Notes

**Lock-down.** Dashboard: `lib/analytics-options.ts` (options + `before_send`) and `lib/analytics-address.ts` (pure cleaning). Path segments not named literally by a route become `:id`; queries and fragments are removed; other sites are cut to their origin. Mobile: `POSTHOG_OPTIONS` in `src/lib/analytics.ts`; `PostHogProvider` removed (screen autocapture was on by default). Both drop any event that is not ours.

**Token routes found.** All use query strings, none a path: `/support-invite?t=`, `/support-reset-cancel?t=`, `/auth/confirm?token_hash=`. The only dynamic page is `/coach/[memberId]`.

**Fixed on the way.** `staff_created` used the caller's user id as `distinctId` (a record id); it is now `server` until 41.3. Client page views reported the previous page as `$pathname`.

**What the SDKs add on their own.**
- Browser (posthog-js 1.418.6): anonymous distinct/device id, session and window ids, pageview ids and time on the previous page, insert id, time, `$browser`, `$browser_version`, `$browser_language` (+prefix), `$raw_user_agent`, `$os`, `$os_version`, `$device`, `$device_type`, screen and viewport size, `$timezone` (+offset), `$host`, `$current_url`, `$pathname`, `$referrer`, `$referring_domain`, their session-entry forms, `$lib`, `$lib_version`, `$lib_custom_api_host`, `$is_identified`, `$process_person_profile`, `$config_defaults`, `token`, `$sdk_debug_retry_queue_size`.
- Mobile (posthog-react-native 4.63.3): anonymous distinct/device id, session id, `$app_name`, `$app_namespace`, `$app_version`, `$app_build`, `$device_type`, `$device_manufacturer`, `$device_name` (model), `$os_name`, `$os_version`, `$is_emulator`, `$locale`, `$timezone`, screen size, `$lib`, `$lib_version`, `$is_identified`, `$process_person_profile`.
- Server (posthog-node 5.49.2): `$lib`, `$lib_version`, `$is_server`, `$geoip_disable`.
- Network: PostHog sees the sender's IP address (for server events, the server's). Location derived from it is switched off in all three (`disableGeoip` / `$geoip_disable`); discarding the IP itself is a project setting (runbook step 1).

**Limits.** Mobile remote config is still fetched (`disableRemoteConfig` is a no-op in 4.63.3). The browser SDK keeps the raw first address and referrer of a session in localStorage on the device (stated in the policy; not sent raw). It has no option to stop only that; `persistence: 'memory'` would also give a new identifier on every load.

**After review.** The first page of a full load is now recorded once; `$prev_pageview_*` is dropped; server events build no person and give up after 2 s with no retry.

## Spec Change Log

## Review Triage Log

| Finding | Verdict | Evidence / route |
|---|---|---|
| Full load records no page view (blind) | medium | patch |
| Wrong previous-page properties; all server events one person; server capture can block (blind) | medium | patch |
| Privacy text omits referrer and stored values; App Store answers missing; runbook check cannot work (edge, blind) | medium | patch |
| Browser wiring untested; request test cannot see requests (gap, blind) | medium | patch |
| Mobile options proven only against a mock (blind) | low | rejected: verify on device at QA |
| gymId is a record id (edge) | low | rejected: allowed by the spec |

## Verification

**Commands:**
- dashboard and mobile Vitest, type check, lint, `check:i18n`, `check:claims`, `check:client-boundary` -- expected: pass
- mobile: request the development bundle from Metro if a source file used only there changed -- expected: builds
