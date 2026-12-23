---
title: 'Renewals and lost members'
type: 'feature'
created: '2026-12-23'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '9e76d91e'
context: ['{project-root}/_bmad-output/implementation-artifacts/epic-40-context.md']
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** A gym owner cannot see how many members renewed each month or who did not, so lost members are never followed up.

**Approach:** A new "Insights" page in the owner dashboard with a 12-month renewal rate and members lost (chart plus table), and a list of the lost members.

## Boundaries & Constraints

**Always:** Manager, Supervisor and Owner only, the same set as the gym-health cards; other roles get no navigation entry, no page, and are refused by the database functions. A gym sees only its own figures, enforced in the database; no anon execute; support access follows the rules the gym-health figures follow. Staff are never counted. Months are in the gym's timezone. A month with nothing to measure reads "no data", not zero, including months before the gym's first record. 2 s at the largest tier's member cap. English and French. Charts have their values under them.

**Renewal:** population of a month = members whose time-based membership (monthly, coach-inclusive, class-only) expired in that month (the expiry date lies in the past). Renewed = the member has a later-expiring time-based membership at this gym starting no later than the old expiry plus the gym's grace period. Rate = renewed / population. Lost = population minus renewed, once that member's grace period has ended. A month where any member's grace period has not ended is marked "provisional". Pay-per-session memberships never count. Correcting a plan (edit in place) is not a renewal. Each member counts once per month.

**Lost list:** for a chosen month (default the latest month with a lost member), name, phone, plan, expiry date, each linking to the member; members not yet past their grace period are not listed as lost.

**Never:** No "stopped coming" list (40.2), revenue (40.3) or busy hours (40.4). No new charting dependency. No export. No messaging.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Renewed early or in grace | new membership starting by expiry + grace | renewed | N/A |
| Renewed late | starts after expiry + grace | lost in that month | N/A |
| Grace still running | expired 1 day ago, grace 3 | not lost yet, month provisional | N/A |
| Plan corrected | same row edited | not a renewal | N/A |
| Expiry moved (hold, extension) | same row's expiry later | counted in the month of its current expiry | N/A |
| Pay-per-session | expired | not counted | N/A |
| Current month | some expiries in the future | only past expiries counted; provisional | N/A |
| Deactivated member | expired, not renewed | counted as lost | N/A |
| Other gym, wrong role, anon | call | refused or nothing | permission error |

</frozen-after-approval>

## Code Map

- `apps/dashboard/app/(dashboard)/page.tsx` -- gym-health cards: role gate, `gym_revenue_mtd`, how cards load; navigation is defined with the dashboard layout.
- `supabase/migrations/0095_gym_revenue_mtd.sql` -- `private.gym_local_month_bounds`, caller-scoped pattern; the gym-health functions' role checks.
- `subscriptions`, `plans` (find the plan-type column), `gyms.grace_period_days`; find how renewal, plan correction and holds write rows (renew/correct functions) before writing the renewal rule.
- `apps/super-admin/components/MonthColumnChart.tsx` -- chart to reuse in the dashboard (apps share no components: copy, or move to a shared package if one already serves both).
- `supabase/tests/` -- role-refusal and coverage scans a new gym function must join.
- `packages/types/src/database.ts`; dashboard locales.

## Tasks & Acceptance

**Execution:**
- [x] `supabase/migrations/0202_*.sql` + rollback -- monthly renewal figures and lost list.
- [x] `supabase/tests/` -- pgTAP for every matrix row, independent of the run date.
- [x] `apps/dashboard` -- Insights page and navigation, chart, table, lost list, en and fr, Vitest.
- [x] `packages/types/src/database.ts`.
- [x] Time both functions on a gym at the largest member cap with 24 months of memberships, rolled back.

**Acceptance Criteria:**
- Given a Manager, Supervisor or Owner, when they open Insights, then 12 months of renewal rate and lost members show, and a lost member opens from the list.
- Given any other role, when they look for Insights, then there is no entry and the page is refused.

## Implementation Notes

- 0202: `gym_renewal_months()` and `gym_lost_members(month, limit, offset)`; the rule is in `private.gym_membership_expiries`, proven at fixed dates through the private `*_at` forms.
- Choices where the spec was silent: the gym's first record is its creation month; a member with two expiries in a month is judged on the latest; the running month is always provisional; a suspended gym is refused; GymOS Support is not admitted (classified `excludes`).
- Timing on a local gym with 2,000 members and 24 memberships each (rolled back): 0.4 to 0.55 s per function (13 s before the `gym` CTE was materialized).
- `apps/dashboard/components/MonthColumnChart.tsx` copies the super-admin one, plus `relative` on the scroll box (without it the page is wider than a phone screen).

## Spec Change Log

## Review Triage Log

| Finding | Verdict | Evidence / route |
|---|---|---|
| Page past the end or huge page (all) | medium | patch |
| Came-back members unmarked in the lost list (blind) | medium | patch: mark |
| No-data month reads "no lost members"; no pending state; French wording (blind) | low | patch |
| Newest chart months off screen on a phone (blind) | medium | patch, both apps |
| Public wrapper, default month, paging, charts untested (gap) | medium | patch |
| Backdated renewal counts as renewed; past months can change (blind) | low | follows the definition; said on the page, recorded for the owner |
| Correction to pay-per-session drops that membership from past figures (blind) | low | rejected: rare, follows "edit in place" |
| Figures failure also hides the list (blind, gap) | low | rejected: rare, error is shown |

## Design Notes

Load the `dataviz` skill before touching the chart.

## Verification

**Commands:**
- full pgTAP run -- expected: pass
- dashboard Vitest, type check, lint, `check:i18n`, `check:migrations`, `check:client-boundary`, `check:claims` -- expected: pass
