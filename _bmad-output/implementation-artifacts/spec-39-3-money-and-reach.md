---
title: 'Money and reach'
type: 'feature'
created: '2026-12-23'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '4aa9e908'
context: ['{project-root}/_bmad-output/implementation-artifacts/epic-39-context.md', '{project-root}/_bmad-output/implementation-artifacts/spec-39-2-monthly-usage-trends.md']
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The page shows usage but no money or reach, and the existing payments card adds every currency together and labels it XAF.

**Approach:** Extend the stored monthly figures of 39.2 with money and cities, add a time-to-first-check-in summary, and show money per currency everywhere on the page.

## Boundaries & Constraints

**Always:** Same access, exclusion, snapshot, refresh and 2 s rules as 39.2. Aggregates only. Money is never summed across currencies; every amount names its currency. Money recorded for gyms is never called GymOS revenue. English and French.

**Figures per month:** subscription payments received = verified `saas_billing_payments`, per currency (annual payments in the month paid; not recurring revenue). Money recorded for gyms = verified non-voided `payments`, per currency, split cash / mobile money (`mtn_momo`, `orange_money`, `manual_momo`) / bank transfer. Refunds made in the month, per currency, shown separately and not subtracted. Cities with activity = distinct `city_id` among gyms with a member visit in the month; gyms with a visit and no city are counted apart as "city not set". Month membership of a payment follows the same date basis as `gym_revenue_mtd()`, in the gym's timezone.

**Summary:** median whole days from gym creation (gym-local date) to its first member visit, over counted gyms that have one (never below 0), and how many counted gyms have none yet.

**Existing card:** total payments processed shows one line per currency.

**Never:** No currency conversion. No MRR. No per-gym view (39.4) or export (39.5).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Two currencies | XAF and another | separate figures, never added | N/A |
| Voided, unverified, left-out gym | any money row | not counted | N/A |
| Refunded payment | refund in a later month | payment stays in its month; refund in the refund's month | N/A |
| Month with no money | after first counted gym | 0 for that currency; before first gym "no data" | N/A |
| No money ever | empty platform | "no data", no invented currency | N/A |
| Cities | two gyms same city, one without | 1 city, 1 "city not set" | N/A |
| First check-in | no gym has one | median "no data", count of gyms without | N/A |
| Wrong caller | anon, member, owner, support | refused | permission error |

</frozen-after-approval>

## Code Map

- `supabase/migrations/0199_platform_monthly_usage.sql` -- compute function, snapshot table, refresh, public reader (add columns or a sibling; a return-type change needs drop and re-create with the same grants).
- `0198` `platform_metrics()` -- `total_payments_processed` sums all currencies; `0095_gym_revenue_mtd.sql` -- date basis; `0069` `saas_billing_payments`, `0033` `refunds`, `payments` (all carry `currency`); `gyms.city_id` (0169).
- `apps/super-admin/services/metrics.ts`, `app/(admin)/metrics/{page.tsx,MonthlyUsageSection.tsx}`, `components/MonthColumnChart.tsx`, locales, tests.
- `supabase/tests/platform_monthly_usage.test.sql`, `gym_metrics_exclusion.test.sql`, `platform_metrics_voided_fees.test.sql`.
- `packages/types/src/database.ts`.

## Tasks & Acceptance

**Execution:**
- [x] `supabase/migrations/0200_*.sql` + rollback -- money, cities, first check-in; per-currency total.
- [x] `supabase/tests/` -- pgTAP for every matrix row, independent of the run date.
- [x] `apps/super-admin` -- charts and table for the money and city figures, the summary, the card, en and fr, Vitest.
- [x] `packages/types/src/database.ts`.

**Acceptance Criteria:**
- Given the page, when it loads, then money and city figures are charted and listed for the same 12 months, each amount with its currency.
- Given the snapshot, when a gym is left out, then money and reach exclude it after the next refresh.

## Implementation Notes

- `0200`: `private.compute_platform_monthly_money()` (12 rows) and `private.compute_platform_first_check_in()` (1 row) are new; the snapshot gains their columns (the two summary figures repeat on each row) and 0199's refresh, jobs and stale mark apply unchanged. `platform_monthly_usage()` and `platform_metrics()` are dropped and re-created; `total_payments_processed` is now jsonb per currency.
- Mobile money = every method other than `cash` and `bank_transfer`. This is wider than the three names in the frozen text on purpose: gateway (TaraMoney) collections are stored as `mobile_money`, and `method` is open text (0036).
- A figure's currencies are those of any counted row it ever had. Months with none read 0; a figure with no row ever reads "no data".
- Median: `percentile_cont`, rounded half up. A first visit is over all time, not the 12 months.
- Timing, 50 gyms, 20,000 members, 1.9 million visits, 240,000 payments, rolled-back transaction, unvacuumed: money and cities 1.1 s, first check-in 1.1 s, whole refresh 15 s (background job); the page's read 0.5 ms.
- After review: money months go through `private.gym_local_date` (a blank or invalid timezone reads as UTC). It costs about 4.9 s per 240,000 payment rows in the background refresh, on top of the timing above.
- A gym's city change is picked up by the hourly refresh (no stale mark).
- Existing pgTAP files touched for the per-currency total and the two new consumer lists.
- Not looked at in a browser.

## Spec Change Log

## Review Triage Log

| Finding | Verdict | Evidence / route |
|---|---|---|
| Invalid gym timezone stops every monthly figure (edge, blind, gap) | high | unvalidated column, raw `at time zone`; patch |
| Month edges and timezones untested; city window upper edge (gap, blind) | medium | patch |
| Old app or old database shows NaN or blank (edge, blind) | medium | patch in the service; deploy order recorded in the owner file |
| As-of line, all-time tiles, "active" wording, card label, currency in descriptions, French (blind) | low | patch |
| "Month paid" is the month the payment was started (blind) | low | no paid-at column; said on the page, recorded for the owner |
| Loading skeleton lacks the section (blind) | low | rejected: placeholder only |

## Verification

**Commands:**
- the new and touched pgTAP files; full pgTAP run once -- expected: pass
- super-admin Vitest, type check, lint, `check:i18n`, `check:migrations`, `check:attendance-readers`, `check:claims` -- expected: pass
