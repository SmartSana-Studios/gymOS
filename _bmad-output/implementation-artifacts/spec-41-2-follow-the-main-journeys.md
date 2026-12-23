---
title: 'Follow the main journeys'
type: 'feature'
created: '2026-12-23'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: 'f9b62b50'
context: ['{project-root}/_bmad-output/implementation-artifacts/epic-41-context.md', '{project-root}/_bmad-output/implementation-artifacts/spec-41-1-switch-analytics-on-safely.md']
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** We cannot see which features are used or where people give up.

**Approach:** Named events with closed payloads for the main member and staff journeys.

## Boundaries & Constraints

**Always:** Mobile events (each with `gymId`): check-in succeeded; check-in failed with a reason code from a closed list; renewal started, completed, failed (with a reason code); calendar opened; leaderboard opened; class booked; class cancelled; share used. Dashboard events (each with `gymId` and the staff role): member added; roster imported (counts only); manual payment recorded; front-desk alert acted on. Reason codes are fixed words, never error messages or any server text. An event is sent once per real outcome: not on re-render, retry of the same attempt, or background replay counted twice. Support sessions send no events at all, including the ones that already exist and page views. An analytics failure or slow network never blocks, delays or changes the action. New event names added to the allow-lists from 41.1; every payload a closed interface in `packages/types/src/analytics.ts`. Privacy policy (en, fr, docs copy) and store answers list what is now sent.

**Never:** No name, phone, email, amount, photo, measurement, note text, class name or any record id except `gymId`. No person identifier (41.3). No new dependency.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Offline check-in queued, synced later | | counted once, when its real outcome is known; if not knowable, counted as queued with a flag — state which | N/A |
| Check-in refused | expired, wrong gym, already in, network | failed with the matching code; unknown cause `other` | N/A |
| Renewal paid outside the app flow or pending | | completed only when the app learns it succeeded; state what cannot be seen | N/A |
| Payment provider page abandoned | | started with no completion | N/A |
| Screen re-focused | calendar, leaderboard | state the rule (once per opening) | N/A |
| Share sheet dismissed | | state whether "used" means opened; do not claim it was sent | N/A |
| Support session in the dashboard | any action or page | nothing sent | if unknown whether support, send nothing |
| Server action fails | member not added | no success event | N/A |
| No key | | silent no-op | N/A |

</frozen-after-approval>

## Code Map

- `packages/types/src/analytics.ts`; `apps/mobile/src/lib/analytics.ts` (allow-list, `before_send`); `apps/dashboard/lib/analytics.ts`, `lib/analytics-options.ts`, `instrumentation-client.ts`.
- Mobile check-in (scan, offline queue), renewal, calendar, leaderboard, class booking, `lib/shareFlow.ts` — its header and `shareFlow.test.ts` forbid analytics inside that file: capture from the callers and correct the comment.
- Dashboard server actions / services for member add, roster import, manual payment, front-desk alerts; how a support session is recognised server-side and in the browser.

## Tasks & Acceptance

**Execution:**
- [x] Types and allow-lists; mobile events; dashboard events; support sessions silent.
- [x] Tests per event, including failure paths and support silence.
- [x] Privacy policy, store answers, `docs/runbooks/analytics.md` event list.

**Acceptance Criteria:**
- Given each listed journey, when it happens, then exactly one event with the stated payload is captured, and the action behaves the same if capture throws.

## Implementation Notes

**Where.** Mobile: `src/lib/journeyEvents.ts` (gym id from the stored session) and its callers. Dashboard: `lib/analytics.ts` (server, sent in `after()`), `lib/analytics-browser.ts` (page views and the alert event), `lib/analytics-session.ts` (support rule).

**Rules chosen.** Full list in `docs/runbooks/analytics.md` section 6. Offline check-in: counted at sync with `offline: true`, only once it has left the queue. Renewal: completion seen only by the Renew screen. Calendar and leaderboard: once per mount of their own screen; the calendar inside the Streak tab is not counted. Share used: the sheet was opened and closed. Manual payment: payment, registration fee, session payment and desk renewal. Support: aal2, role `support`, no role, or an unreadable session sends nothing; `/support-*` and `/auth/mfa` never send.

**Also changed.** `staff_created` is now silent for support and no longer awaited. `scripts/claim-inventory.exempt.json` has two new entries (claims read only to decide and label analytics).

**Found, not changed.** `syncPendingCheckIns` deletes a queued scan when supabase-js returns (rather than throws) a network error; such a scan is now reported as `check_in_failed` / `network`.

## Spec Change Log

## Review Triage Log

| Finding | Verdict | Evidence / route |
|---|---|---|
| Alert cleared by a session payment never counted (edge) | medium | patch |
| Renewal cancel/decline race, lost response, unknown initiate outcome (edge, blind, gap) | medium | patch |
| Dead isConnected guards; thrown network error reads other (blind) | medium | patch |
| Support judged late; public pages load the auth client (blind) | low | patch |
| Events dropped offline with an expired token (edge, gap) | medium | patch |
| Scanner and renew choices tested only by source text; missing cases (gap, blind) | medium | patch |
| What the events cannot see (blind) | low | patch: runbook |
| Offline queue deletes on network error (blind) | high | pre-existing; open for the owner (decisions) |
| App session payments not tracked; server claims read in after() (blind) | low | rejected: not in the story; proxy refreshes each request |

## Verification

**Commands:**
- dashboard and mobile Vitest, type check, lint, `check:i18n`, `check:claims`, `check:client-boundary` -- expected: pass
- mobile: request the development bundle from Metro if a dev-only file changed -- expected: builds
