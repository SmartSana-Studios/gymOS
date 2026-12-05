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
- [x] sentinel in `--check` with tests; failing run against a bundle that holds it
- [x] `perfGuards.source.test.ts`, shown able to fail; findings written down
- [x] local exports; planned deltas measured and recorded; size table
- [x] Sentry reference (not captured: no token; owner queries written); threshold proposals in the runbook
- [x] logout record and options; owner steps; results table; deferred-work marks
- [x] decisions, sprint-status line, spec notes; one implementation commit with "38-6" in the subject

**Acceptance Criteria (this pass):**
- Given a release export that holds the design page, when `perf:bundle -- --check` runs, then it exits non-zero.
- Given `baseline.json`, then no `plannedDeltas` entry has a null `measuredDelta` and `sumPlannedDeltas` reports no problem.
- Given `perfGuards.source.test.ts`, then it pins only guards the code has, and each missing one is named in the decision entry.
- Given the close, then `38-6` is still `in-progress` and the owner's items are listed.

**Owner-dependent, not done here:** the two measurement builds, installed sizes, cold-start runs, screen recordings, the budget confirmation, any over-budget choice, the pause thresholds, the logout-signal choice.

## Implementation Notes

Owner-independent pass, 2026-12-03. The story stays `in-progress`.

**Built.** `checkDevPageAbsent` in `budget.mjs` and its use in `measure-bundle.mjs --check`; an exported sentinel drawn on the dev design check page; `lib/perfGuards.source.test.ts` (13 tests) and 6 tests in `perfBudget.test.ts`. The sentinel check failed (exit 1) on a real export with the route's `__DEV__` guard removed, and the guard test failed (2 tests) against the `7d0dc274` tab bar and `package.json`. Development bundles for Android and iOS built from Metro.

**Measured.** Candidate Android export: JS 9,613,156 + assets 1,910,305 = 11,523,461 B, 1,386,825 under the 32.1 bundle. New deltas: 34.1 +17,656, 34.2 +18,342, light-theme asset files 0; sum of 7 summable entries -2,059,478, none pending. The first two historical export attempts failed (registry fetch) and hung (install, stopped); the one retry, time-limited, worked.

**Not captured.** The Sentry 1.8 reference: no `~/.sentry-token`; nothing was sent to Sentry.

**Findings.** No "one skeleton value per screen" (leaderboard 2, calendar 2, Streak up to 3 groups); no 24 h branding cache; sign-out is on four screens, not three.

**Test edits.** `perfBudget.test.ts`: the expected sum and count of `baseline.json` retargeted to the new measurements, with a stricter "nothing pending" line. No other existing test edited.

**Not done.** Every device number, the two builds, the budget confirmation, the thresholds, the logout choice.

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile test`, `pnpm run typecheck`, `pnpm run check:i18n`, `pnpm --filter @gymos/mobile lint` -- expected: pass, warnings not above 73
- `pnpm --filter @gymos/mobile run perf:bundle -- --check` -- expected: PASS on the tree, FAIL on a bundle that holds the sentinel
- `bash scripts/ci-local.sh --only static` then `--only unit` -- expected: PASS per stage
- `uv run .claude/skills/bmad-sprint-planning/scripts/sprint_plan.py validate --status-file _bmad-output/implementation-artifacts/sprint-status.yaml` -- expected: valid
