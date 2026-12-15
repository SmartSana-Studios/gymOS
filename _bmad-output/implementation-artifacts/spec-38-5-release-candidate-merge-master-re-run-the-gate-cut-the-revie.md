---
title: '38-5 Release candidate: merge master, re-run the gate, cut the review build, write the release plan (owner-independent parts)'
type: 'chore'
created: '2026-12-03'
status: 'in-progress'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '4e0a9fa8'
context:
  - '{project-root}/_bmad-output/planning-artifacts/epics-mobile-revamp.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-38-context.md'
  - '{project-root}/docs/deploy-runbook.md'
  - '{project-root}/docs/runbooks/deploy-epic-24.md'
  - '{project-root}/apps/mobile/AGENTS.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** `feat/mobile-revamp` has not taken master since the fork (`b133dc0`), the full local gate has not passed on it since the epics closed, and there is no written order for shipping the revamp, no staged rollout, no rollback and no place for the owner's answer on Apple's duplicate-app risk.

**Approach:** Story 38.5 of `epics-mobile-revamp.md` is the source of truth. This pass does **only what needs no owner input**; the story therefore stays `in-progress` at close.

1. **Merge** master into the branch (a merge, not a rebase) after listing every master change since the fork under `apps/mobile`, `packages/types`, `supabase/migrations` and `docs`, from both `master` and `origin/master`. Screen conflicts keep master's behaviour with the branch's look; logic-frozen areas are read in full; `docs/decisions.md` and `sprint-status.yaml` keep both sides. Routes whose files master touched are marked "changed on master since the fork" in the checklist's Note column (none is marked when none was touched, and the checklist says so).
2. **Gate:** mobile lint, `typecheck`, `check:i18n`, the mobile suite, then one full `scripts/ci-local.sh` on the committed merged HEAD after `node scripts/epic30-31-qa/teardown.mjs`, with no edit to the tree during the run and the load average recorded. A stage that fails on timing is rerun once with `--only`; the gate is called green only when the script itself says so.
3. **From-scratch migration replay:** only against a throwaway database that cannot touch the existing local one; otherwise skipped and reported.
4. **`docs/runbooks/release-mobile-revamp.md`** (new) as the story's criteria ask: the order of release steps; the staged rollout as marked assumptions with empty owner fields; rollback; Apple duplicate-app risk with empty decision fields; the Arabic note; reviewer notes and the review login path; the dependency and permission difference between the 1.8 build commit (checked against `eas build:list`) and the candidate; "What's new" drafts in English and French; the exact commands the owner runs; the 38.6 measurement hand-off. The 1.8 rollback tag is created only if the commit behind the **live** build is verified; otherwise the command is written and left to the owner.
5. **Epic 32 carried item** (in-app licences surface): implemented only if small, presentation only and defined by the planning documents; otherwise declined with a written reason.
6. **Bookkeeping:** `apps/mobile/AGENTS.md` points at the installed SDK's docs; `docs/play-store-data-safety.md` follows the difference found; dated `docs/decisions.md` entry; `deferred-work.md`; sprint-status `38-5` left `in-progress` with a line saying what remains.

## Boundaries & Constraints

**Always:** NFR-030; every claim in the runbook is read from the repository or from a read-only call, or is marked unverified or assumed; an owner field is left empty.

**Never:** push, open a pull request, run `eas build`, `eas submit`, `eas update` or any command that creates a remote build or touches a store; apply anything to production; `supabase db reset` on the existing local database; edit a version field or choose the version; fill the Apple decision, rollout percentages or thresholds; rebase; start another story; close the epic.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Local master ahead of origin | unpushed commits on `master` | merged if harmless, and named | ambiguous: say what was merged |
| Merge conflict needing a product judgment | two behaviours disagree | merge aborted, tree clean | reported to the owner |
| Master touched no route file | empty file list | no Note cell edited; the checklist states it | n/a |
| Gate stage fails on timing | host load | one `--only` rerun; reported as not green if no full green run | no merge stamp claimed |
| Replay not possible without touching the local DB | tool or network limit | skipped | reported, deferred |
| Live 1.8 build not provable | two submitted 1.8 build pairs | no tag; command written for the owner | n/a |
| Licences surface not defined by the spines | no route, copy or placement | declined with reason | deferred-work entry |

</frozen-after-approval>

## Code Map

- `_bmad-output/implementation-artifacts/sprint-status.yaml` (merge, status lines).
- `docs/runbooks/release-mobile-revamp.md` (new); `docs/deploy-runbook.md` (pointer only if needed); `docs/play-store-data-safety.md`; `docs/decisions.md`.
- `_bmad-output/implementation-artifacts/epic-38-owner-review-checklist.md`, `deferred-work.md`, this spec.
- Read only: `apps/mobile/{app.json,app.config.js,package.json,eas.json,metro.config.js,AGENTS.md,THIRD_PARTY_NOTICES.md,perf/}`, `scripts/ci-local.sh`, `scripts/epic19-qa/start-mobile.sh`, `scripts/epic38-qa/README.md`, `supabase/functions/send-sms-hook/index.ts`.

## Tasks & Acceptance

**Execution:**
- [x] list master changes; merge; checklist statement
- [x] lint, typecheck, check:i18n, mobile tests; replay if safe; full `ci-local` (run; not green as one run)
- [x] runbook; data safety; AGENTS.md check; licences item closed or declined
- [x] decisions, deferred-work, sprint-status line, spec notes; one implementation commit with "38-5" in the subject

**Acceptance Criteria (this pass):**
- Given master, then it is merged into the branch and every change taken is named.
- Given the merged HEAD, then the gate's result is recorded stage by stage with the load average, and no green is claimed that the script did not print.
- Given the runbook, then each item of the story's release-plan and store-notes criteria is present, with owner fields empty.
- Given the close, then `38-5` is still `in-progress` and the remaining owner items are listed.

**Owner-dependent, not done here:** the version confirmation and any version edit; the `development` build and its id; iOS device registration; the Apple duplicate-app decision; rollout percentage and thresholds; confirming the review login on production; the store clicks.

## Implementation Notes

Owner-independent pass, 2026-12-03. The story stays `in-progress`.

**Merge.** `99c78bd0` merges local `master` `0da864e3` (one unpushed docs-only commit ahead of `origin/master` `b133dc0`, the fork). No change under `apps/mobile`, `packages/types`, `supabase/migrations` or `docs`; one conflict in `sprint-status.yaml`, both sides kept; no route marked.

**Gate on `99c78bd0`.** Lint 72 warnings, typecheck, `check:i18n`, 4973 mobile tests pass. Full `ci-local`: `pgtap` failed in the runner (copy-out checksums), the other five stages passed (`static`, `unit` from cache); `--only pgtap` rerun passed 244/244. **Not green**, no stamp. Replay of 195 migrations in a throwaway stack passed.

**Written.** The release runbook, the data-safety permission re-check, a pointer in `deploy-runbook.md`, a checklist statement, decisions and deferred-work entries. No application code and no test changed; `apps/mobile/AGENTS.md` and every version field are untouched (AGENTS.md already names SDK 58).

**Declined.** The in-app licences surface (no spine defines it).

**Not done.** The 1.8 rollback tag (the live build cannot be verified); every owner-dependent item listed above. The story's "sets the version in `app.json`" is superseded by Story 33.3 (the root `package.json` is the source).

**After the gate.** The implementation commit changes documents only; the mobile suite, typecheck and `check:i18n` were run again on it before committing (the checklist and `deferred-work.md` are read by `reviewChecklist.source.test.ts`).

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile lint`, `pnpm run typecheck`, `pnpm run check:i18n`, `pnpm --filter @gymos/mobile test` -- expected: pass, warnings not above 73
- `node scripts/epic30-31-qa/teardown.mjs` then `E2E_LANDING_PORT=3240 bash scripts/ci-local.sh` -- expected: all six stages PASS, stamp written
- `uv run .claude/skills/bmad-sprint-planning/scripts/sprint_plan.py validate --status-file _bmad-output/implementation-artifacts/sprint-status.yaml` -- expected: valid
</content>

## Implementation Notes, 2026-12-15 update

The runbook was read against the repository as it is now. `feat/mobile-revamp` was merged to master by PR #148 on 2026-12-05 (merge commit `3eb58415`) and deleted, so the story's "merge master into the branch" premise is satisfied by history and Step 2 of the runbook is done. A section 0 at the head of `docs/runbooks/release-mobile-revamp.md` now says so and lists what stays open. The story remains `in-progress`: every item of "Owner-dependent, not done here" above is unchanged and is still the owner's. No push, no build, no store action, no version edit.
