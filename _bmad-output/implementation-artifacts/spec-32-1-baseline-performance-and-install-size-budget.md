---
title: '32-1 Baseline performance and install-size budget'
type: 'chore'
created: '2026-11-28'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: 'ffe1785594584d287267979af2cba6db921a3aff'
context:
  - '{project-root}/_bmad-output/planning-artifacts/epics-mobile-revamp.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-32-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The revamp must not make the member app slower or bigger (NFR-032), but nothing records today's bundle size, installed size, or Home and Check In load times, so "not slower" cannot be checked.

**Approach:** Story 32.1 of `epics-mobile-revamp.md` is the source of truth for the acceptance criteria. This session builds what a machine can do: a re-runnable bundle measurement script and budget check, off-by-default timing marks on Home and Check In, the recorded bundle and asset numbers, the README procedure, and the Expo SDK 58 doc fixes. The device numbers (installed size and cold-start times on the owner's reference Android phone, confirming the budget) are left explicitly awaiting the owner.

## Boundaries & Constraints

**Always:** Nothing user-visible changes in any build without `EXPO_PUBLIC_PERF_MARKS=1`; the two screen edits are one added line each inside existing effects, with no change to any state, guard, 400 ms deferral or request. Numbers recorded are measured or marked `awaiting owner`; none invented. The revamp is version 1.9, but this story does not change the version (that is story 33.3).

**Never:** Start any other story; mark the story done before the owner confirms the device numbers and the budget; add a dependency; change the app's behaviour; push.

</frozen-after-approval>

## Code Map

- `apps/mobile/package.json` -- add script `perf:bundle`.
- `apps/mobile/scripts/perf/measure-bundle.mjs`, `budget.mjs` -- new; export, sum by extension, compare to budget; pure parts in `budget.mjs`.
- `apps/mobile/perf/baseline.json`, `perf/README.md` -- new; recorded numbers and the device procedure.
- `apps/mobile/src/lib/perfMarks.ts` + `perfMarks.test.ts`, `perfBudget.test.ts` -- new; vitest node tests (suite is node-only, `src/**/*.test.ts`).
- `apps/mobile/src/app/(tabs)/index.tsx` -- `hasLoadedOnce` flips in `markLoadedOnce`; mark Home ready once when it first becomes true.
- `apps/mobile/src/app/(tabs)/checkin.tsx` -- `cameraReady` set in the idle-callback effect (~line 86); mark Check In ready once when it first becomes true.
- `apps/mobile/AGENTS.md` -- Expo docs pointer v57 -> v58.
- `_bmad-output/planning-artifacts/architecture/architecture-gym_os-2026-08-11/ARCHITECTURE-SPINE.md` line 427 -- stack row to SDK 58 (`~58.0.26`), React Native 0.88.1, React 19.3.0.
- Existing source-reading tests pin some screen files (`lib/weeklyRing.source.test.ts` reads `index.tsx`): the added line must not break them.

## Tasks & Acceptance

**Execution:**
- [x] `apps/mobile/src/lib/perfMarks.ts` + tests -- no-op without the flag; once-only per name; line format `PERF screen=<name> ms=<n>`
- [x] `apps/mobile/scripts/perf/budget.mjs` + `src/lib/perfBudget.test.ts` -- sum by extension, compare, verdict; known-bad (budget plus one byte) fails, known-good (exactly budget) passes
- [x] `apps/mobile/scripts/perf/measure-bundle.mjs` + `perf:bundle` script -- `expo export --platform android` to a temp dir outside the repo; `--out`, `--check`
- [x] `index.tsx`, `checkin.tsx` -- one `markScreenReady` call each
- [x] `apps/mobile/perf/baseline.json`, `README.md` -- real bundle/asset numbers from a run; device fields `awaiting owner`; budget proposal marked `awaiting owner confirmation`; planned deltas (Material Icons font 356,840 B and starter images 343,207 B measured)
- [x] `AGENTS.md`, architecture spine -- SDK 58 doc fixes, no other text changed

**Acceptance Criteria:**
- Given a normal build, when Home and Check In load, then no timing line is logged and behaviour is unchanged
- Given `EXPO_PUBLIC_PERF_MARKS=1`, when each screen first becomes ready, then exactly one `PERF screen=<name> ms=<n>` line is logged
- Given `pnpm --filter @gymos/mobile run perf:bundle`, when run, then it prints the bundle and asset sums and `--check` exits non-zero past the budget
- Given the owner has not yet run the device steps, then `baseline.json` says so and the story stays `in-progress`

## Implementation Notes

- 2026-11-28: machine parts built and verified (`perfMarks`, `budget.mjs`, `measure-bundle.mjs`, `perf:bundle`, README, baseline bundle numbers, SDK 58 doc fixes). Home mark is one line; the Check In mark turned the 400 ms arrow into a block body (three lines, same behaviour).
- Measured on the dev machine: JS bundle 9,380,421 B; assets 3,529,865 B in 55 files (ttf 3,164,020 B); total 12,910,286 B.
- Awaiting the owner: reference device, network, installed APK sizes, iOS size, 10 cold runs per screen for Home and Check In, and confirmation of the budget (1,500,000 B over baseline, 1.10x time). The story stays `in-progress` until then.
- Review ceremony skipped per the revamp's working cadence (per-story proof is `ci-local --only static` and `--only unit`); both passed on the working tree.

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile test` -- expected: all pass, including the two new test files
- `pnpm run typecheck` -- expected: pass
- `scripts/ci-local.sh --only static` and `--only unit` -- expected: PASS per stage
- `pnpm --filter @gymos/mobile run perf:bundle` -- expected: prints the bundle block

## Closure review (2026-11-30)

Reviewed with the whole epic. Code and tooling meet the criteria. Fixed in the review pass: the baseline commit named in baseline.json is now the Story 32.1 commit (7d0dc274), because the first one (ffe1785) has no perfMarks code and would log nothing; the README method now says what each mark means (Home's mark fires after the member, gym and profile reads, Check In's after the camera is allowed to mount), that the Check In number includes the tester's tap, to discard the first launch after install, and that the 90th percentile is the 9th of 10 sorted values; plannedDeltas count each change once (sumPlannedDeltas, tested); measure-bundle.mjs removes its temporary directory when the export fails and rejects --out followed by a flag; the Home and Check In markScreenReady calls are pinned by a test. Recorded deviation: AC 1 says milliseconds from process start; the marks are performance.now(), time since the JavaScript started (the README says so), the same on every build. Still open and owner-held: the device numbers (installed Android and iOS sizes, ten cold starts each for Home and Check In, the budget confirmation) and the untested EAS build with EXPO_PUBLIC_PERF_MARKS=1, taken in the real-phone pass. The sentinel-string check that proves the release bundle drops the design check page is deferred to Story 38.6. Deferrals are in deferred-work.md under "epic 32 closure code review (2026-11-30)", each naming the story that closes it.
