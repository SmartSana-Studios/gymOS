---
title: 'Revenue against last month'
type: 'feature'
created: '2026-12-23'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: 'cdf49f0b'
context: ['{project-root}/_bmad-output/implementation-artifacts/epic-40-context.md', '{project-root}/_bmad-output/implementation-artifacts/spec-40-1-renewals-and-lost-members.md']
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** An owner sees only this month's revenue, not whether the business is growing.

**Approach:** On Insights, 12 months of revenue split into memberships, registration fees and sessions, revenue per paying member, and refunds, with this month compared fairly with last month.

## Boundaries & Constraints

**Always:** Same roles, refusals, gym isolation, gym-local months, "no data" and language rules as 40.1. Revenue is verified, non-voided payments, under the same rules as the Overview revenue card, so the current month's net figure equals that card for the same data. Money is never summed across currencies; every amount names its currency. Refunds of the month are shown separately, and the net (revenue minus refunds) is shown. Revenue per paying member = the month's revenue before refunds / distinct members who paid in that month. The current month is compared with the same number of days of the previous month. Months before the gym's first record read "no data". 2 s at volume.

**Never:** No forecasts, no export, no change to the Overview card.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Split | membership, fee, session payments | each in its own series; total equals the sum | N/A |
| Voided or unverified | | not counted | N/A |
| Refund of an earlier month | | in the refund's month, separately | N/A |
| Current month | same data as Overview | net equals the card | N/A |
| Day 31 vs shorter previous month | today the 31st | previous month compared whole | N/A |
| Month with no payment | after first record | 0; per paying member "no data" | N/A |
| Guest session without a member | if possible in the data | counted in revenue, not as a paying member | N/A |
| Wrong role, other gym, anon | call | refused | permission error |

</frozen-after-approval>

## Code Map

- `gym_revenue_mtd()` -- LATEST definition is in `0113_session_refunds_revenue_line.sql` (also 0101 for voids); read it before writing: session refunds and fee voids have their own rules.
- `payments.purpose`, `voided_at`, `status`; `refunds`.
- `apps/dashboard/app/(dashboard)/insights/`, `services/insights.ts`, `components/MonthColumnChart.tsx`; `apps/dashboard/app/(dashboard)/page.tsx` for the card.
- Support catalog pgTAP files; `packages/types/src/database.ts`.

## Tasks & Acceptance

**Execution:**
- [x] `supabase/migrations/0204_*.sql` + rollback.
- [x] `supabase/tests/` -- every matrix row, including equality with `gym_revenue_mtd()` on mixed data, independent of the run date.
- [x] `apps/dashboard` -- charts, table, comparison line, en and fr, Vitest.
- [x] `packages/types/src/database.ts`.

**Acceptance Criteria:**
- Given the Insights page, when it loads, then 12 months are charted and listed, split three ways, with refunds and revenue per paying member, and this month is compared with the same days of last month.

## Implementation Notes

- 0204: `gym_revenue_months()`, one row per month and currency; the rule is proven at fixed dates through `private.gym_revenue_months_at`.
- Net = `gym_revenue_mtd()` + `gym_session_revenue_mtd()`: the card's headline leaves sessions out (0113). The page says so.
- After review: last month is cut at the same gym-local time of day; no comparison for a gym created after that month's first day.
- Choices where the spec was silent: the comparison is on net; the first record is the gym's creation month; currency is XAF when a gym has no payment.
- Timing on a local gym with 2,000 members and 48,000 payments (rolled back): 0.16 s.

## Spec Change Log

## Review Triage Log

| Finding | Verdict | Evidence / route |
|---|---|---|
| Partial today against a whole day (blind) | medium | patch: same time of day |
| Days before the gym existed read 0 (edge, blind) | medium | patch |
| Card note false with two currencies or hidden session line (edge, blind) | medium | patch |
| Untested: staff payer, local today, zero previous, shared scale, no change (gap, blind) | medium | patch |
| Payment month, 0% text, French wording, section at the bottom (blind) | low | patch |
| Role change moves a past payer out of the count; refunds own scale; no net chart; skeleton (blind) | low | rejected |
| Net equals card plus sessions, not the card alone (blind) | low | recorded for the owner (decision 28) |

## Design Notes

Load the `dataviz` skill before adding charts.

## Verification

**Commands:**
- full pgTAP run -- expected: pass
- dashboard Vitest, type check, lint, `check:i18n`, `check:migrations`, `check:client-boundary`, `check:claims` -- expected: pass
