---
title: 'Members who stopped coming'
type: 'feature'
created: '2026-12-23'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '230a5860'
context: ['{project-root}/_bmad-output/implementation-artifacts/epic-40-context.md', '{project-root}/_bmad-output/implementation-artifacts/spec-40-1-renewals-and-lost-members.md']
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** An owner cannot see who has paid but no longer comes, and so cannot reach out before they leave.

**Approach:** Two lists on the Insights page: members with a live membership who have not visited for 14 days, and pay-per-session guests who stopped coming.

## Boundaries & Constraints

**Always:** Same roles, refusals, gym isolation, clock and language rules as 40.1. Days are the gym's local dates. A visit is a non-voided attendance record on its `visit_day`. Staff and deactivated members are never listed. The page says visit figures count recorded check-ins only. Each list is paged and shows the total. 2 s at the largest tier's member cap. The 14 days, 2 visits and 90 days are fixed values, defined once.

**Stopped coming:** members with a live (not expired, not before start) monthly or coach-inclusive membership that started at least 14 days ago, and no visit for 14 days or more (today minus last visit >= 14; never visited counts from the membership start). Longest absent first. Shows name, phone, last visit ("never" when none), expiry date, link to the member. Class-only and pay-per-session memberships do not qualify.

**Guests:** pay-per-session members with at least 2 visits in the last 90 days whose last visit is 14 days or more ago; a member who also qualifies above, or holds a live time-based membership, is not listed as a guest. Longest absent first: name, phone, last visit, link.

**Never:** No messaging or export. No setting to change the thresholds. No change to the renewal figures.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| 13 vs 14 days | last visit | 13 not listed, 14 listed | N/A |
| Membership 13 days old, no visit | | not listed | N/A |
| Never visited, started 14+ days ago | | listed first as "never" | N/A |
| Voided visit only | | counts as no visit | N/A |
| Expired or future membership | | not in first list | N/A |
| Class-only | | in neither list | N/A |
| Guest with 1 visit in 90 days | | not listed | N/A |
| Guest with 2 visits, last 20 days ago | | listed | N/A |
| Deactivated, staff | | never listed | N/A |
| Two live memberships | | listed once, latest expiry | N/A |
| Other gym, wrong role, anon | call | refused | permission error |

</frozen-after-approval>

## Code Map

- `supabase/migrations/0202_*` -- role check, shape of the lost list and its paging to copy.
- `apps/dashboard/app/(dashboard)/insights/`, `services/insights.ts`, locales -- extend; `LostMembersList` and its pending/redirect-on-past-end behaviour are the pattern.
- `attendance_counted`, `guest_session` handling (how pay-per-session membership is recorded), `plans` type column.
- Support catalog pgTAP files and `packages/types/src/database.ts`.

## Tasks & Acceptance

**Execution:**
- [x] `supabase/migrations/0203_*.sql` + rollback.
- [x] `supabase/tests/` -- every matrix row, independent of the run date.
- [x] `apps/dashboard` -- both lists, en and fr, Vitest.
- [x] `packages/types/src/database.ts`.
- [x] Time at the largest member cap with 12 months of visits, rolled back.

**Acceptance Criteria:**
- Given an Owner, Manager or Supervisor, when they open Insights, then both lists show with totals and each name opens the member.

## Implementation Notes

- 0203: `gym_absent_members(limit, offset)`, `gym_absent_guests(limit, offset)`; the rule and the three values are in `private.gym_absences`. `apps/dashboard/lib/absence-rule.ts` repeats them for the page's wording, with a test that fails if they differ.
- Choices where the spec was silent or ambiguous: "started" is the start of the unbroken run of monthly / coach-inclusive memberships (grace period bridges a gap); order is by last visit, else run start; guest means the latest membership row is pay-per-session (0107); guest visits are distinct days; the 90-day window is today and the 89 days before.
- Timing on a local gym with 2,000 members and 307,000 visits (rolled back): 0.10 to 0.15 s per list.

## Spec Change Log

- Whole-epic review (2026-12-23): members in their grace period are listed; nobody is absent from before the gym's first counted check-in (decisions file).

## Review Triage Log

| Finding | Verdict | Evidence / route |
|---|---|---|
| Renewal hides an absent member (edge, blind) | high | patch: unbroken run |
| Never-visited outrank long-absent (blind) | low | patch: sort by absence start |
| Guest visits counted per row (blind) | low | patch: distinct days |
| Month redirect drops other lists' paging (edge, blind); wording; section labels | low | patch |
| Guest exclusion, 14-day guest edge, errors, size change, explanation numbers, drift test (gap, blind, edge) | medium | patch |
| Changing two lists while one is pending drops a choice (edge, blind) | low | rejected: needs shared state for a rare double click |
| Zero-price drop-in plan; rule computed twice; page timing; loading skeleton (edge, blind) | low | rejected |

## Verification

**Commands:**
- full pgTAP run -- expected: pass
- dashboard Vitest, type check, lint, `check:i18n`, `check:migrations`, `check:client-boundary`, `check:claims`, `check:attendance-readers` -- expected: pass
