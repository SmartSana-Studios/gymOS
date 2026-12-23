---
title: 'Trustworthy totals and leaving test gyms out'
type: 'feature'
created: '2026-12-23'
status: 'done'
baseline_commit: '04ee22cc1f8884a889def28486c0753607aaf8dd'
route: 'dispatch'
review_loop_iteration: 0
context: ['{project-root}/_bmad-output/implementation-artifacts/epic-39-context.md']
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Platform totals include test gyms, and "total members" also counts staff and deactivated members, so no figure can be quoted.

**Approach:** A super admin can leave a gym out of metrics (audit logged). `platform_metrics()` skips left-out gyms everywhere, counts only non-deactivated `member` rows as members, and reports staff apart.

## Boundaries & Constraints

**Always:** Super admin only, enforced in the database; no anon execute. The flag changes only through the audited function, including for a super admin's direct update. Staff means every gym role except `member` and `support`. Labels in English and French. A left-out gym is in no total: gyms, status counts, members, staff, payments.

**Never:** No gym-side control. No change to how a left-out gym works. No monthly trends (39.2). No production action.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Leave out | super admin turns it on | saved; audit row with actor; gym leaves every total | N/A |
| Same value again | already on | no change, no audit row | N/A |
| Wrong caller | anon, member, owner, support calls either function | refused | permission error |
| Direct update | owner or super admin updates the column | value unchanged | silently preserved |
| Deactivated or support row | in any gym | counted in neither members nor staff | N/A |

</frozen-after-approval>

## Code Map

- `supabase/migrations/0136_support_excluded_from_staff_counts.sql:417` -- latest known `platform_metrics()`; confirm no later redefinition. Return type changes, so drop and re-create, then redo revoke/grant.
- `private.protect_super_admin_only_gym_columns()` -- trigger guarding gym columns. Re-create from its LATEST definition (several migrations redefine it; check 0140 and 0193) with a new bypass setting for the flag.
- `supabase/migrations/0123_gym_category.sql` `set_gym_category` -- pattern for an audited super-admin setter.
- `apps/super-admin/services/metrics.ts`, `app/(admin)/metrics/page.tsx` -- cards; add total staff and the left-out note.
- `apps/super-admin/services/gyms.ts` (`set_gym_category` call near line 887), `app/(admin)/gyms/actions.ts`, `app/(admin)/gyms/[id]/components/GymCategoryEditor.tsx`, `GymDetailPageClient.tsx` -- pattern and place for the switch; the audit tab may need a label for the new action.
- `apps/super-admin/locales/{en,fr}.json` -- strings.
- `packages/types/src/database.ts` -- splice the new column and functions by hand.
- `supabase/tests/platform_metrics_voided_fees.test.sql`, `support_excluded_from_counts.test.sql`, `support_role_live_gate.test.sql`, `tiers_and_gym_lifecycle_rls.test.sql` -- existing consumers; keep passing.

## Tasks & Acceptance

**Execution:**
- [x] `supabase/migrations/0198_*.sql` -- `gyms.excluded_from_metrics boolean not null default false`, audited setter, trigger guard, new `platform_metrics()` (adds `total_staff`, `excluded_gyms`); rollback script following the repo convention.
- [x] `supabase/tests/` -- new pgTAP file covering every matrix row.
- [x] `apps/super-admin` -- switch on gym detail with confirmation of effect, staff card, left-out note, en and fr, Vitest tests following neighbouring ones.
- [x] `packages/types/src/database.ts` -- types.

**Acceptance Criteria:**
- Given a gym left out, when Platform Metrics loads, then its gym, members, staff and payments are in no total.
- Given any gym-side app, when it is used, then there is no control that reads or changes the flag.
- Given the new functions, when the repo's scans for gated functions run, then they cover them.

## Implementation Notes

- The flag has its own pin trigger (`private.pin_gym_metrics_exclusion`, insert and update) instead of a new bypass in `private.protect_super_admin_only_gym_columns()`: the epic context (AD-32) says not to branch the shared function. Same behaviour as the frozen intent.
- Three existing pgTAP files were updated for the new definition of "member" and the loss of the `support` literal in `platform_metrics()`.
- The release (not this story) still owes: before/after figures, turning SmartSana on, and a `scripts/prod-apply.mjs` entry if that path is used for 0198.

## Spec Change Log

## Review Triage Log

| Finding | Verdict | Evidence / route |
|---|---|---|
| Gym audit log shows the raw action code (edge, blind) | medium | gym staff can read the gym's audit rows; patch: dashboard labels |
| Admin trail does not show direction (edge, blind) | medium | only a label rendered; patch |
| Stale savedValue after another change (edge, blind, gap) | low | patch: trivial reset |
| Status live region mounted with its text (blind) | low | patch: follow category editor |
| pgTAP gaps: deactivated count, null, unknown gym, bypass reset (gap, blind) | medium | no assertion existed; patch |
| Action and service never executed (gap, blind) | medium | patch |
| Denied-gate list omits the action (gap, edge) | medium | patch |
| Gym detail mapping, metrics page, audit label untested (gap, blind) | low | patch |
| Confirm button repeats label, focus lost (blind) | low | rejected: rare super-admin screen, fix adds focus handling |
| Left-out gyms not listed on metrics page or gym list (blind) | low | rejected: one gym expected; detail page shows it |
| Deactivated gyms still count members, staff, payments (blind) | low | rejected: matches intent; recorded for the owner |
| Owner/super-admin update tests could pass without the pin (blind) | low | rejected: the table-owner update proves the trigger |
| Deploy order not written (blind) | low | spec edit; recorded in the owner decisions file |
| Gated-function scans acceptance (blind) | low | covered by the denied-list patch and server-action-gate scan |

## Design Notes

Recording the before and after figures and turning the flag on for SmartSana gym happen at release, not in this story (see `epics-39-41-decisions-for-owner.md`).

## Verification

**Commands:**
- `bash scripts/pgtap-run.sh` (or the repo's usual pgTAP runner) -- expected: all files pass
- `npm run check:migrations`, `check:i18n`, type check and super-admin Vitest -- expected: pass
