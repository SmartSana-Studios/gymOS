---
title: '38-6 Performance and install-size gate against the Epic 32 baseline (owner-independent parts)'
type: 'chore'
created: '2026-12-03'
status: 'in-progress'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '258aaac3'
context:
  - '{project-root}/_bmad-output/planning-artifacts/epics-mobile-revamp.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-38-context.md'
  - '{project-root}/apps/mobile/perf/README.md'
  - '{project-root}/docs/runbooks/release-mobile-revamp.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The revamp has no comparison against the Story 32.1 baseline: the planned size deltas are partly unmeasured, nothing proves the release bundle drops the dev design-check page, the UX-DR190 guards are not pinned, the 1.8 Sentry reference is not captured, and the owner has no single list of device steps or a results table to fill.

**Approach:** Story 38.6 of `epics-mobile-revamp.md` is the source of truth. This pass does **only what needs no owner input and no phone**; the story therefore stays `in-progress` at close.

1. **Guards.** `apps/mobile/src/lib/perfGuards.source.test.ts` pins the UX-DR190 guards a source read can show and earlier stories built. A guard the code does not have is reported as a finding, not claimed and not pinned. The test claims nothing about speed.
2. **Sentinel (carried item 1).** `perf:bundle -- --check` fails when a string only `src/dev/DesignCheck.tsx` contains is in the exported Hermes bundle; shown to fail against a real local export that holds it.
3. **Planned deltas (carried item 2).** Every null estimate in `baseline.json` is measured from local release exports on this machine (before and after the commit that added the weight, or a listing of the exported assets), the 34.2 splash entry is added, and the entries are added with `sumPlannedDeltas`. The size table says which figures are bundle bytes; installed size is the owner's.
4. **Sentry 1.8 reference.** Read only, with `~/.sentry-token`, by release, over a stated window. Without a readable token no number is written; the exact read-only queries go to the owner. Pause thresholds are proposed, marked `[ASSUMPTION]`, in a proposal column of the release runbook; the owner's fields stay empty.
5. **Logout signal.** What the code does is recorded; the two options are put to the owner; neither is built.
6. **Owner steps and results table.** Exact device steps from `perf/README.md`; a dated results table in `docs/decisions.md` (item, baseline, now, delta, budget, verdict) with the measured bundle rows filled and the device rows empty.
7. **Deferred work.** Entries that name 38.6 are folded into the owner's steps and marked; no code change for them.

## Boundaries & Constraints

**Always:** NFR-030; every number is measured on this machine or read from a record, and says which; owner fields and device fields stay empty; check-in code is logic-frozen.

**Never:** push; `eas build`, `eas submit`, `eas update`; touch production; invent a device number or an owner threshold; add telemetry; change a budget; mark the story done; start another story; send anything to Sentry but read queries; print a token.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Release export without the design page | normal tree | `--check` passes the sentinel | n/a |
| Export that holds the sentinel | `__DEV__` guard removed in a throwaway edit | `--check` exits non-zero and names the page | edit restored, tree verified |
| The search itself cannot find text | positive control string absent | `--check` fails rather than passing on nothing | message says the search is broken |
| Guard the code lacks | e.g. one pulse value per screen | finding in the report and the decision entry | not pinned |
| Sentry token absent or refused | no readable `~/.sentry-token` | reference rows empty; queries written for the owner | no other credential is looked for |
| Device or installed-size number | no phone, no build | row left empty, marked owner | n/a |

</frozen-after-approval>

## Code Map

- `apps/mobile/scripts/perf/budget.mjs`, `measure-bundle.mjs`; `src/lib/perfBudget.test.ts`; `src/dev/DesignCheck.tsx` (the sentinel only).
- `apps/mobile/src/lib/perfGuards.source.test.ts` (new).
- `apps/mobile/perf/baseline.json`, `README.md`.
- `docs/decisions.md`, `docs/runbooks/release-mobile-revamp.md`, `deferred-work.md`, `sprint-status.yaml`, this spec.
- Read only: `components/ui/Skeleton.tsx`, `hooks/use-count-up.ts`, `components/CountUpNumeral.tsx`, `lib/accent.ts`, `lib/gymAccentCache.ts`, `hooks/use-gym-accent-color.tsx`, `components/app-tabs.tsx`, `assets/images/tabIcons/`, `hooks/use-session.tsx`, `lib/logOut.ts`, `hooks/use-profile.ts`.

## Tasks & Acceptance

**Execution:**
- [ ] sentinel in `--check` with tests; failing run against a bundle that holds it
- [ ] `perfGuards.source.test.ts`, shown able to fail; findings written down
- [ ] local exports; planned deltas measured and recorded; size table
- [ ] Sentry reference (or the owner queries); threshold proposals in the runbook
- [ ] logout record and options; owner steps; results table; deferred-work marks
- [ ] decisions, sprint-status line, spec notes; one implementation commit with "38-6" in the subject

**Acceptance Criteria (this pass):**
- Given a release export that holds the design page, when `perf:bundle -- --check` runs, then it exits non-zero.
- Given `baseline.json`, then no `plannedDeltas` entry has a null `measuredDelta` and `sumPlannedDeltas` reports no problem.
- Given `perfGuards.source.test.ts`, then it pins only guards the code has, and each missing one is named in the decision entry.
- Given the close, then `38-6` is still `in-progress` and the owner's items are listed.

**Owner-dependent, not done here:** the two measurement builds, installed sizes, cold-start runs, screen recordings, the budget confirmation, any over-budget choice, the pause thresholds, the logout-signal choice.

## Implementation Notes

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile test`, `pnpm run typecheck`, `pnpm run check:i18n`, `pnpm --filter @gymos/mobile lint` -- expected: pass, warnings not above 73
- `pnpm --filter @gymos/mobile run perf:bundle -- --check` -- expected: PASS on the tree, FAIL on a bundle that holds the sentinel
- `bash scripts/ci-local.sh --only static` then `--only unit` -- expected: PASS per stage
- `uv run .claude/skills/bmad-sprint-planning/scripts/sprint_plan.py validate --status-file _bmad-output/implementation-artifacts/sprint-status.yaml` -- expected: valid
