---
title: 'Count people, not devices'
type: 'feature'
created: '2026-12-23'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: 'deb3d44b'
context: ['{project-root}/_bmad-output/implementation-artifacts/epic-41-context.md', '{project-root}/_bmad-output/implementation-artifacts/spec-41-1-switch-analytics-on-safely.md', '{project-root}/_bmad-output/implementation-artifacts/spec-41-2-follow-the-main-journeys.md']
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Events are tied to a device, so we cannot say how many members use the app.

**Approach:** A pseudonymous identifier per user, derived on the server with a secret, used as the analytics identity on both apps.

## Boundaries & Constraints

**Always:** The identifier is derived in the database (keyed hash of the user id with a secret generated in the database, never in the repository, never readable by any app role), the same for one user on every device and app, and random-looking. A signed-in member or staff user can obtain only their own. Support sessions and Super Admin get none. It ships **off**: a database switch, default off, that the owner turns on with a written step after privacy policy and store answers match; while off, behaviour is exactly as before. Signing out (and switching account) resets the SDK identity. Server-side events use the same identifier. No name, phone, email, database id or person property is sent with it. Never blocks or slows sign-in or any action. Privacy policy (en, fr, docs copy), Play data-safety answers and App Store answers say usage is linked to a pseudonymous identifier. Account deletion covers analytics data: a written step and a script that, given the account, deletes that person and their events from PostHog using a personal API key from the environment, with a dry run by default.

**Never:** No person properties. No identifier for anonymous visitors. No real key or secret committed. No call to a real PostHog from tests.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Same user, phone and dashboard | switch on | same identifier | N/A |
| Two users | | different | N/A |
| Sign out, then another user on the device | | SDK reset before the next identify | N/A |
| Cold start with a stored session | | identified without waiting on screen | failure: stays anonymous |
| Switch off | | no identifier requested to be applied; previous identity reset | N/A |
| Support session / Super Admin / anon | call | no identifier | null, not an error |
| User in several gyms | | one identifier | N/A |
| Deletion script | dry run; apply; person absent; no key | says what it would do; deletes; says none found; refuses with a message | non-zero exit on failure |

</frozen-after-approval>

## Code Map

- New migration (next is 0206) with rollback; pgTAP; support catalog files; `packages/types/src/database.ts`.
- Mobile: `lib/analytics.ts`, `lib/journeyEvents.ts`, session hook. Dashboard: `lib/analytics*.ts`, `instrumentation-client.ts`, sign-out path.
- `docs/runbooks/analytics.md`, privacy texts, store answers; PostHog's person deletion API (check current documentation, do not rely on memory).

## Tasks & Acceptance

**Execution:**
- [x] Migration, rollback, pgTAP.
- [x] Identify and reset on both apps and server events, with tests.
- [x] Deletion script with tests, switch-on step, privacy and store texts.

**Acceptance Criteria:**
- Given the switch on and a signed-in user, when events are sent, then they carry that user's identifier; after sign-out they do not.

## Implementation Notes

**Database.** `0206_analytics_identity.sql`: `private.analytics_identity` (switch, default off; 32-byte secret), `analytics_id()` and, for the deletion script only, `analytics_id_for_deletion()` (service_role). The identifier is `u_` + HMAC-SHA256 of the user id; the prefix is how the apps recognise a stored identity. No support catalog entry was needed (neither function admits support).

**Apps.** Mobile `src/lib/analyticsIdentity.ts`, dashboard `lib/analytics-identity.ts` and the server capture in `lib/analytics.ts`. `$identify` is not on the allow-list, so it is never sent: earlier anonymous events are not merged. `before_send` strips `$set`, `$set_once` and `$anon_distinct_id`. Events raised while the identifier is being read wait for it (3 s at most); no screen or action waits.

**Limits.** A change of the switch takes effect at the next app start or sign-in, and the next full dashboard load. PostHog itself may copy technical event properties onto a person. Nothing was run against a real PostHog; verify on device at QA (runbook section 7).

## Spec Change Log

## Review Triage Log

| Finding | Verdict | Evidence / route |
|---|---|---|
| Events credited to the previous account (restart, held events, other tab) (edge, blind, gap) | high | patch |
| Device id links anonymous and identified events (blind) | medium | patch |
| Server read unbounded; retries; page view lost on close (edge, blind) | medium | patch |
| Deletion reports success for a wrong id; plain http; runbook gaps (edge, blind) | medium | patch |
| Identifier equality and other paths untested (gap, blind) | medium | patch |
| Root layout call untested (gap) | low | rejected: checked at QA (same id on phone and dashboard) |

## Verification

**Commands:**
- full pgTAP -- expected: pass
- dashboard and mobile Vitest, type check, lint, `check:i18n`, `check:migrations`, `check:claims`, `check:client-boundary` -- expected: pass
