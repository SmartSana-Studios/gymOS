---
title: 'Monthly usage trends'
type: 'feature'
created: '2026-12-23'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '2e86b682'
context: ['{project-root}/_bmad-output/implementation-artifacts/epic-39-context.md']
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The Platform Metrics page shows only running totals, so nobody can see whether gyms and members are really using GymOS.

**Approach:** A super-admin-only database function returns the last 12 months of usage; the page shows one chart per figure (oldest to newest) with a table of the values under them (newest first).

## Boundaries & Constraints

**Always:** Super admin only, enforced in the database; no anon execute. Gyms with `excluded_from_metrics` count nowhere. "Member" is role `member`; staff are `private.staff_roles()`; support counts in neither. A visit is a non-voided attendance record of a member, on its stored `visit_day`. A week is Monday to Sunday, belongs to the month of its Monday, and only finished weeks count. Current month and "finished" are judged on the date in Africa/Douala. Members and staff added use `created_at` in the gym's timezone, including rows later deactivated. Aggregates only: no name, phone or id in any result. Runs within 2 s on 50 gyms and 20,000 members with 12 months of visits. English and French.

**Figures per month:** weekly training members = average over the month's finished weeks of distinct members with a visit that week; active gyms = average over the same weeks of gyms with a visit; visits per active member = distinct (member, visit day) / distinct members with a visit in the month; members added; staff added (shown apart); member retention = of members with a visit in the month before, share with a visit this month; gym retention = same for gyms.

**Never:** No money or city figures (39.3), no per-gym view (39.4), no export (39.5). No new charting dependency. Never show "no data" as zero.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Week across months | Monday 30th, visit on the 2nd | week and its visit count in the earlier month's weekly figures; visit counts in the later month for per-month figures | N/A |
| Unfinished week | visits this week | not in weekly averages | N/A |
| Current month | any | marked in progress; both retentions "no data" | N/A |
| Previous month empty | no visit last month | retention "no data" | N/A |
| No visit / no finished week | month | visit-based figures "no data" | N/A |
| Before first counted gym | month | every figure "no data" | N/A |
| Gym exists, nobody added | month | members added 0, staff added 0 | N/A |
| Left-out gym, voided visit, staff visit | any | not counted | N/A |
| Wrong caller | anon, member, owner, support | refused | permission error |

</frozen-after-approval>

## Code Map

- `supabase/migrations/0198_gym_metrics_exclusion.sql` -- `platform_metrics()`: permission check, revoke/grant and `counted` pattern to copy.
- `supabase/tests/gym_metrics_exclusion.test.sql` -- super-admin and refused-role setup to copy; the database is shared, so assert on deltas or on a controlled baseline.
- `attendance_events` -- has `visit_day`, `voided_at`; check for an index serving a 13-month scan by day.
- `apps/super-admin/services/metrics.ts`, `app/(admin)/metrics/{page.tsx,page.test.tsx,loading.tsx}`, `locales/{en,fr}.json`.
- `apps/super-admin/components/` -- home for a small reusable month column chart (no chart library is installed).
- `packages/types/src/database.ts` -- add the function by hand.

## Tasks & Acceptance

**Execution:**
- [x] `supabase/migrations/0199_*.sql` + `scripts/rollback-0199-*.sql` -- `platform_monthly_usage()`, 12 rows.
- [x] `supabase/tests/` -- pgTAP for every matrix row, using dates relative to now so it never expires.
- [x] `apps/super-admin` -- service, month column chart component, charts and table on the metrics page, en and fr, Vitest.
- [x] `packages/types/src/database.ts` -- types.
- [x] Time the function on a 50-gym, 20,000-member, 12-month data set inside a rolled-back transaction; record the figure in Implementation Notes.

**Acceptance Criteria:**
- Given the page, when a super admin opens it, then 12 months are listed newest first and each figure also has a chart oldest to newest with the current month marked in progress.
- Given a "no data" month, when charted, then it is visibly different from a zero value and every value is readable as text.

## Implementation Notes

- `0199`: `private.compute_platform_monthly_usage()` computes the 12 rows (reads `attendance_counted`, AD-56); `private.refresh_platform_monthly_usage()` stores them in `private.platform_monthly_usage_snapshot` and records the run in `job_runs`; `public.platform_monthly_usage()` reads the snapshot and returns `computed_at`. Cron `platform_monthly_usage` at :20 every hour. The exclusion setter only adds a row to `private.platform_monthly_usage_stale`; cron `platform_monthly_usage_stale` refreshes every minute when there is one.
- Reading of the "no data" rows: a month with no visit gives no data for both retentions too (not 0 percent); weekly averages are no data when the month's finished weeks hold no visit.
- Timing, 50 gyms, 20,000 members, 8 visits a month (1.9 million rows), rolled-back transaction, local container: the page's read takes about 1 ms; the refresh 6.7 s. The exclusion switch no longer computes anything. On committed, vacuumed data the computation takes about 3 s.
- A failed refresh keeps the previous rows, records the failure and clears the stale mark, so the hourly run is the retry. Until it succeeds the stored figures keep the gym's old state.
- All 12 months matched a plain `count(distinct)` query on randomised data (computing query).
- Not looked at in a browser.

## Spec Change Log

- 2026-12-23, speed: the live query takes 2.3-3.6 s on the test set (limit 2 s). Amendment: the 12 rows are stored in a snapshot table that only the database can write or read directly; it is recomputed hourly by a pg_cron job (recorded in job_runs like the other jobs), when `set_gym_excluded_from_metrics()` changes a value, and once by the migration. The super-admin function reads the snapshot (same refusals) and returns when it was computed; the page shows "figures as of <time>". KEEP: the figure definitions, the computing query, the chart component, the existing tests (pointed at the computing function).

## Review Triage Log

| Finding | Verdict | Evidence / route |
|---|---|---|
| Refresh inside the switch: timeout, lock wait, gym row lock, no trace (all layers) | high | 6 s against an 8 s limit; patch: background refresh |
| pgTAP fails on some calendar months (edge) | high | date-derived month; patch |
| Untested: look-back month, week slot, chart heights, error branch, audit row, far timezone (gap, blind) | medium | mutants survived; patch |
| Zero in-progress column draws a border (blind) | low | patch |
| Empty state heading, th scope, wording and definitions, nullable types, joined line (blind, gap) | low | patch |
| Concurrent refreshes not exercised (gap) | low | deferred |
| First month averages weeks before the first gym (blind) | low | rejected: matches the definition; recorded for the owner |
| Last finished month can still change (blind) | low | patch: say so on the page |
| Narrow-screen scroll, keyboard scroll, skeleton, table caption (blind) | low | rejected: super-admin desktop page |
| Share rounds to 0% or 100% (edge) | low | rejected: adds branches for a rare display |

## Design Notes

Load the `dataviz` skill before writing the chart. One series per chart (no legend), one hue from the app's theme, values readable in light and dark. Keep the chart component free of metrics-specific logic: 39.3, 39.4 and Epic 40 reuse it.

## Verification

**Commands:**
- the new and touched pgTAP files through the repo's runner -- expected: pass
- super-admin Vitest, type check, lint, `check:i18n`, `check:migrations` -- expected: pass
