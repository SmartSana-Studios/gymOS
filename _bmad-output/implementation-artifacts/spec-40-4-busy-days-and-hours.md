---
title: 'Busy days and hours'
type: 'feature'
created: '2026-12-23'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: 'b82276b7'
context: ['{project-root}/_bmad-output/implementation-artifacts/epic-40-context.md', '{project-root}/_bmad-output/implementation-artifacts/spec-40-2-members-who-stopped-coming.md']
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** An owner cannot see when members come, to plan staff and classes.

**Approach:** A day-of-week by hour grid on Insights showing average check-ins over the last 4 or 12 weeks.

## Boundaries & Constraints

**Always:** Same roles, refusals, gym isolation and language rules as 40.1. Counted (non-voided) visits of members only; staff excluded. Day and hour are gym-local. The window is the last 4 or 12 finished weeks (Monday to Sunday), so every weekday has the same number of days; the average is visits divided by the number of weeks. Weeks before the gym's first record are not divided by: the window shortens and says so; with no finished week it reads "no data". Every cell shows its number as text, not only colour, and is readable by a screen reader with its day and hour. Only hours with any visit in the window are shown (the continuous range from first to last), all seven days. The page says it counts recorded check-ins only. Usable on a phone without widening the page. 2 s at volume.

**Never:** No export, no per-class breakdown, no charting dependency.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Visit at 23:30 local | zone away from UTC | counted on the local day and hour | N/A |
| Current week | visits this week | excluded | N/A |
| 4 vs 12 weeks | toggle | different window and divisor; kept in the URL | N/A |
| Gym 2 weeks old | | divided by 2, window stated | N/A |
| No visits in window | | "no data", no empty grid | N/A |
| Voided or staff visit | | not counted | N/A |
| Manually entered visit with no real time | if the data has such rows | decide from the data model and state it in Implementation Notes and on the page | N/A |
| Wrong role, other gym, anon | call | refused | permission error |

</frozen-after-approval>

## Code Map

- `attendance_counted`, `attendance_events.source`, `checked_in_at` (check how staff-entered and offline visits are timed).
- `apps/dashboard/app/(dashboard)/insights/`, `services/insights.ts`; page, locales, tests.
- Support catalog pgTAP files; `packages/types/src/database.ts`.

## Tasks & Acceptance

**Execution:**
- [x] `supabase/migrations/0205_*.sql` + rollback.
- [x] `supabase/tests/` -- every matrix row, independent of the run date.
- [x] `apps/dashboard` -- grid and 4/12 week toggle, en and fr, Vitest.
- [x] `packages/types/src/database.ts`.

**Acceptance Criteria:**
- Given counted visits, when the owner picks 4 or 12 weeks, then the grid shows the average per day and hour with each value readable as a number.

## Implementation Notes

- 0205: `gym_busy_times(p_weeks)`; the rule is in `private.gym_busy_times_at`. It returns one row per weekday and hour with a visit, each carrying the window (`weeks`, `from_day`, `to_day`); a window without visits, or without a finished week, is a single row with NULL cell fields.
- Manually entered visits (matrix row 36): no path takes a typed time. `source = 'staff'` rows carry the time the desk recorded them; a session-covered offline scan outside the trust window carries its sync time (0174). Both count, and the page says so.
- Choices where the spec was silent: the gym's "first record" is its first counted member check-in, and only full weeks count (from the first Monday on or after that day); a deactivated member's visits count; any period other than 12 reads as 4; the week, weekday and hour all come from `checked_in_at` in the gym's current timezone, not the stored `visit_day`.
- The grid has weekdays as columns and hours as rows, so it fits a 360 px screen (checked by rendering the component with the app's CSS, light and dark).
- Timing on a local gym with 2,000 members and 484,000 visits (rolled back): 0.13 s for 4 weeks, 0.27 to 0.29 s for 12.

## Spec Change Log

## Review Triage Log

| Finding | Verdict | Evidence / route |
|---|---|---|
| Averages divided by weeks before any check-in, partial first week (blind) | medium | patch |
| Day from stored visit_day, hour from current zone (edge, blind) | low | patch |
| Untested: 12 weeks through the public door, deactivated member, local week edge (gap, blind) | medium | patch |
| Possible clipping, unexplained shading (blind) | low | patch |
| Screen reader repetition, hour format, link size, skeleton, extra shade tests, volume script (blind) | low | rejected |

## Design Notes

Load the `dataviz` skill first. One hue, light to dark, with text that stays readable on every step in light and dark themes.

## Verification

**Commands:**
- full pgTAP run -- expected: pass
- dashboard Vitest, type check, lint, `check:i18n`, `check:migrations`, `check:client-boundary`, `check:claims`, `check:attendance-readers` -- expected: pass
