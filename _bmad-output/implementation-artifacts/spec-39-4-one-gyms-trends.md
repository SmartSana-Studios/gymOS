---
title: 'One gym trends'
type: 'feature'
created: '2026-12-23'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: 'c7897878'
context: ['{project-root}/_bmad-output/implementation-artifacts/epic-39-context.md', '{project-root}/_bmad-output/implementation-artifacts/spec-39-3-money-and-reach.md']
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** A super admin can see the platform's months but not which gym is growing and which is going quiet.

**Approach:** The gym detail page shows the 12-month charts and figures for that gym, with the platform definitions; the gym list shows each gym's last visit date.

## Boundaries & Constraints

**Always:** Super admin only, enforced in the database; no anon execute. Aggregates only. The definitions, "no data" rules, per-currency money and clock of 39.2 and 39.3 apply, computed by the same code so they cannot drift. A gym left out of metrics still shows its own figures, with a note that it is left out, and stays out of every platform figure. Computed live, within 2 s for a gym of 2,000 members with 12 months of visits. English and French.

**Figures for one gym:** weekly training members, visits per active member, members added, staff added, member retention, subscription payments received, money recorded by method, refunds, days from creation to first check-in. "Before the first gym" means before this gym's creation month. No active gyms, gym retention or city figures.

**Gym list:** the date of each gym's last visit (latest non-voided visit of a member, any age), "no visit yet" when none.

**Never:** No member names or ids in any result. No export (39.5). No new charting code where the existing components serve.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Active gym | visits and payments | its figures only, none from other gyms | N/A |
| Left-out gym | flag on | own figures shown with a note; platform figures unchanged | N/A |
| New gym | created this month | earlier months "no data" | N/A |
| Never visited | no visit | list and page say so; visit figures "no data" | N/A |
| Voided or staff visit | any | not counted, not the last visit date | N/A |
| Unknown gym id | super admin | refused or empty, page shows not found as today | error |
| Wrong caller | anon, member, the gym's own owner, support | refused | permission error |

</frozen-after-approval>

## Code Map

- `supabase/migrations/0199`, `0200` -- private compute functions; give them an optional gym filter (which also ignores the left-out flag for that gym) rather than copying them; the platform snapshot results must not change.
- `apps/super-admin/app/(admin)/gyms/[id]/` (detail page, `GymDetailPageClient.tsx`), `gyms/page.tsx` and its components, `services/gyms.ts` -- support sessions and data-access escalation rules on the detail page must stay as they are (these figures are aggregates).
- `apps/super-admin/app/(admin)/metrics/{MonthlyUsageSection,MoneyReachSection}.tsx` -- reuse; `components/MonthColumnChart.tsx`.
- `packages/types/src/database.ts`; locales; tests.

## Tasks & Acceptance

**Execution:**
- [x] `supabase/migrations/0201_*.sql` + rollback -- per-gym readers and last-visit dates for the list.
- [x] `supabase/tests/` -- pgTAP for every matrix row, independent of the run date; existing platform tests still pass unchanged.
- [x] `apps/super-admin` -- detail section, list column, en and fr, Vitest.
- [x] Time the per-gym read on a 2,000-member gym in a rolled-back transaction; record it.

**Acceptance Criteria:**
- Given a gym's detail page, when it loads, then it shows that gym's 12-month charts and figures, and gym retention is absent.
- Given the gym list, when it loads, then each gym shows its last visit date.

## Implementation Notes

- `0201`: the three 0199/0200 computations gain a `(p_gym_id uuid)` form; the zero-argument forms call it with NULL, so the refresh and the existing tests are unchanged. `gym_monthly_trends()` (no rows for an unknown or NULL id) and `gym_last_visits()` are the public readers. The rollback restores the 0199/0200 bodies exactly (checked by hash).
- In the money computation, `private.gym_local_date` now runs only for rows within 14 h of a month edge (the rule 0199 uses for members added): same months. Without it the per-gym read took 3.3 to 4.9 s.
- Timing, one gym of 2,000 members and 312,000 visits, 24,000 payments, among 5 gyms (10,000 members, 1.56 million visits), rolled-back transaction, unvacuumed inserts: per-gym read 1.2 to 1.6 s; last visits for 5 gyms 0.27 s.
- The trends have their own tab (`?tab=trends`) on the gym page and are computed only while it is selected. A failed last-visit read shows a dash in the list, never "no visit yet".
- After review, 50 gyms, 20,000 members, 1.9 million visits, 240,000 payments, rolled back, unvacuumed: the list read for 50 gyms 0.27 to 0.36 s; the platform refresh 7.6 s.
- Verified: full pgTAP 250/250 files; pg_prove on the new and money files; super-admin Vitest 874 passed, 1 skipped; type check; lint (0 errors); check:i18n, check:migrations, check:attendance-readers, check:claims, check:client-boundary. Not looked at in a browser; ci-local not run.

## Spec Change Log

## Review Triage Log

| Finding | Verdict | Evidence / route |
|---|---|---|
| Trends recompute on every tab change and page turn; sit under all tabs (edge, blind) | medium | patch: own tab, computed only there |
| Untested: trends on the page, "—" state, UTC month shortcut, visit date timezone (gap) | medium | patch |
| Platform wording, freshness, date formats, "member" visit (blind) | low | patch |
| List read and platform refresh not timed at size (blind) | medium | patch: time, fix if slow |
| Quiet gym reads "No data", not 0 (blind) | low | rejected: the story's rule; recorded for the owner |
| Creation month averages weeks before the gym (edge) | low | rejected: same definition as decision 10 |
| Sorting by last visit, error label, deploy note (blind) | low | rejected: outside the story; deploy order recorded in the owner file |

## Verification

**Commands:**
- full pgTAP run -- expected: pass
- super-admin Vitest, type check, lint, `check:i18n`, `check:migrations`, `check:attendance-readers`, `check:claims` -- expected: pass
