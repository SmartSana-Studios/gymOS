---
title: '36-4 Progress: extract the pure view logic (MA-15, extraction only)'
type: 'refactor'
created: '2026-12-02'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '629597da'
context:
  - '{project-root}/_bmad-output/planning-artifacts/epics-mobile-revamp.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-36-context.md'
  - '{project-root}/apps/mobile/AGENTS.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** `app/progress/index.tsx` (651 lines) holds its calculations inline: the `MEASUREMENT_FIELDS` list, the two chart constants, `formatChartDate`, `buildWeightChartGeometry`, `buildMeasurementRows`, `resolveDeltaColor` (which returns a hex-free colour read from the theme, so it cannot be tested without a theme) and the weight summary expressions (`currentWeight`, `baselineWeight`, `deltaKg`). None of it has a test, so the redesign in 36.5 could change a number, a point or the goal rule by accident. `formatDelta` and `formatMeasurement` were already moved to `lib/progressFormat.ts` by Story 33.2 and have tests there.

**Approach:** Story 36.4 of `epics-mobile-revamp.md` (with the Epic 36 intro, the "Extraction before restyle" rule and DoD-S1 to DoD-S6) is the source of truth. The helpers move to a new pure `lib/progressView.ts` with bodies unchanged, except that `resolveDeltaColor` returns a role name (`success` or `neutral`) and the screen maps the role to the same status token it read before. The weight summary expressions move as the same expressions into one pure function. `lib/progressView.test.ts` pins the delta rule, the chart geometry and the measurement rows. The screen imports them and behaves exactly as before: presentation, data flow and every string are untouched. This is an extraction, not a redesign (36.5 redesigns).

## Boundaries & Constraints

**Always:** the visible screen is unchanged: same numbers, same chart, same measurements, same photos, same colours (the success role reads `colors.status[STATUS_COLORS.active].text`, neutral reads `colors.status[STATUS_COLORS.no_plan].text`, as the old function did), same copy, same styles. The moved function bodies are the same text (diffed), apart from `resolveDeltaColor` (role in, no `colors` argument, role out) and the names that must now be exported. `buildMeasurementRows` keeps its `t` argument. `formatDelta` and `formatMeasurement` stay in `lib/progressFormat.ts` (not duplicated, not re-exported). Data flow untouched and pinned as text: `getCachedProgressPayload`, `getCurrentMember`, `loadProgressScreenData`, the `requestIdRef` guard, `useFocusEffect` refetch, the selected-point reset on a new payload, `getProgressPhotoSignedUrl` for the missing photos, a failed secondary read degrading to empty (in `services/progress.ts`, frozen), the cache cleared at sign-out (frozen). `services/progress.ts`, `lib/photo-upload.ts`, `lib/offline-sync-context.tsx` and `lib/decimalInput.ts` stay byte-identical to HEAD (already pinned by `epic36Screens.source.test.ts`). `lib/progressView.ts` is pure: no React, no react-native, no expo, no supabase, no service import other than `import type`. No copy, no literal sentence, no hex, no physical side. No new dependency, no new key, no new route. The `engagementGate.test.ts` assertions for `app/progress/*` pass unchanged (Back handler text, no `BottomTabInset`, `router.push('/progress/entries')`, the own `GymAccentColorProvider`, no engagement code). `eslint/hex-allowlist.json` may only shrink: the `progress/index.tsx` entry stays (its styles still hold the hex colours until 36.5 removes them). No test is added that claims to render the screen (the suite has no renderer).

**Pure rules (what the tests pin):**
- Delta role: `lose_weight` with a falling weight (delta < 0) is `success`; `build_muscle` with a rising weight (delta > 0) is `success`; every other goal, a null goal, a null delta, a zero delta or the opposite direction is `neutral`. The function can only return `success` or `neutral`: never a danger role (the delta is never red, EXPERIENCE "never red on this screen").
- Chart geometry: fewer than two weight entries gives no path and no points (an entry with a null weight does not count); the oldest entry maps to x = `CHART_PADDING` and the newest to x = width - `CHART_PADDING`; every point stays inside the padded box (x from padding to width - padding, y from padding to height - padding); the heaviest weight is at the top (y = padding), the lightest at the bottom; equal weights or equal times do not divide by zero (the `|| 1` spans); the path starts with `M` and continues with `L`.
- Measurement rows: a row exists only for a field with two or more recorded values (null values are skipped, they do not count), in the `MEASUREMENT_FIELDS` order, carrying the latest value, the difference to the previous recorded value and the translated label.
- Weight summary: the current weight is the last non-null weight, the baseline is `startingWeightKg` when set, else the first non-null weight, the delta is current minus baseline, null when either is missing.
- Chart date: `formatChartDate` keeps its `toLocaleDateString(locale, { dateStyle: 'medium' })` body (the raw call moves with it; `localeFormat.source.test.ts`'s ceiling for it moves from the screen to `lib/progressView.ts`, same count, story 36.5).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Lose weight, falling | goal `lose_weight`, delta -1.5 | `success` | N/A |
| Build muscle, rising | goal `build_muscle`, delta +0.8 | `success` | N/A |
| Opposite direction | `lose_weight` with +1, `build_muscle` with -1 | `neutral` | N/A |
| Other goal | `improve_fitness`, `general_wellness`, null | `neutral` at any delta | N/A |
| No delta / zero | delta null / 0 | `neutral` | N/A |
| Never red | any goal, any delta (swept) | result is `success` or `neutral` only | N/A |
| Chart, no data | 0 or 1 weight entry, or entries without weight | `{ path: '', points: [] }` | N/A |
| Chart, two or more | oldest, newest | start x = padding, end x = width - padding, all points in the box | N/A |
| Chart, flat | all weights equal / all times equal | y = bottom of box (span 1) / x = start; no NaN | N/A |
| Chart, entry order | entries with a null weight between values | skipped, others kept in order | N/A |
| Measurement row | field with 1 value / 2 or more / null in between | no row / row with latest and delta / nulls skipped | N/A |
| Measurement order | several fields | waist, chest, hips, arms, thighs | N/A |
| Weight summary | no weights / one / starting weight set | current null / current = baseline unless starting set / baseline = starting | N/A |
| Screen | any payload | identical numbers, chart, rows, photos, copy and colours as before | unchanged |

</frozen-after-approval>

## Code Map

- `apps/mobile/src/app/progress/index.tsx` (651 lines) -- loses the six moved definitions and the three summary expressions, imports them; the colour mapping from role to status token is one small constant in the screen. The rest of the file (data flow, JSX, styles) is the same text.
- `apps/mobile/src/lib/progressView.ts` -- new, pure: `MEASUREMENT_FIELDS`, `CHART_HEIGHT`, `CHART_PADDING`, `ChartPoint`, `MeasurementRow`, `DeltaRole`, `formatChartDate`, `buildWeightChartGeometry`, `buildMeasurementRows`, `resolveDeltaColor`, `summarizeWeight`.
- `apps/mobile/src/lib/progressView.test.ts` -- new, written first, every matrix row.
- `apps/mobile/src/lib/progressFormat.ts` -- unchanged (`formatDelta`, `formatMeasurement`).
- `apps/mobile/src/lib/epic36Screens.source.test.ts` -- `lib/progressView.ts` joins `EPIC_36_FILES` and a "Progress view logic (Story 36.4)" block pins purity, the moved text, the screen import and the data-flow lines.
- `apps/mobile/src/lib/localeFormat.source.test.ts` -- the one raw date call is now counted under `lib/progressView.ts` (retarget the key, same total of nine).
- Read only: `lib/engagementGate.test.ts`, `lib/decimalInput.source.test.ts`, `lib/homeStreakLine.test.ts` (they read `app/progress/index.tsx` and must pass unchanged).
- `eslint/hex-allowlist.json` -- unchanged.

## Tasks & Acceptance

**Execution:**
- [x] `lib/progressView.ts` and `lib/progressView.test.ts` -- test first, every matrix row, green before the screen moves
- [x] `app/progress/index.tsx` imports the module; remove the inline definitions; map the role to the same status token
- [x] `lib/epic36Screens.source.test.ts` (extend), `lib/localeFormat.source.test.ts` (retarget the one ceiling key); stage first, then show one new pin fail against the old screen and one rule fail against a regression
- [x] `docs/decisions.md` (dated entry, newest first, no line citations), `deferred-work.md` (device check to 38.1, weakest phone to 38.6, what 36.5 inherits), `sprint-status.yaml` (`36-4` to `review`, one `last_updated` line), the story notes, one local commit with "36-4" in the subject

**Acceptance Criteria:**
- Given the helpers listed in Story 36.4, when they move, then they live in `lib/progressView.ts` as pure functions with the same bodies, `resolveDeltaColor` returns `success` or `neutral`, and the screen imports them.
- Given the delta rule, chart geometry and measurement rows, when `progressView.test.ts` runs, then every row of the matrix passes and no input returns a danger role.
- Given `engagementGate.test.ts`, `decimalInput.source.test.ts` and `homeStreakLine.test.ts`, when run unchanged, then they pass.
- Given the screen file, when diffed against HEAD, then only the moved definitions, the new imports and the role mapping differ; the data-flow lines are the same text and pinned; the services and the three logic libs are byte-identical.
- Given `pnpm --filter @gymos/mobile test`, `pnpm run typecheck`, `pnpm run check:i18n`, mobile lint (warnings not above 73), `scripts/ci-local.sh --only static` and `--only unit` and the sprint-status validator, then they pass with at least 3743 tests plus the new ones (static may fail only on the known load-sensitive `scripts/landing-gate` timing tests; rerun once and say so).

## Implementation Notes

Built in the right order this time: the spec and the sprint-status line were committed (`f80c69e0`) before any code. Then the pure module and its test first (26 tests green before the screen moved), the screen, the source pins. Real sizes: `app/progress/index.tsx` 651 to 560 lines, new `lib/progressView.ts` (114) and `lib/progressView.test.ts`. Mobile suite 3743 to 3780 tests (126 files); typecheck, `check:i18n` (707 keys, parity, no new key) and lint (73 warnings, baseline 73, no new one on the touched files) pass.

Judgment calls: (1) `summarizeWeight` is an addition to the epic's list of helpers: the same three expressions as in the screen, moved so the delta that feeds the rule is tested too; (2) the screen keeps a tiny `DELTA_STATUS` map from role to the two status tokens, so the visible colours are exactly the old ones; (3) `formatDelta` was already extracted by Story 33.2 and stays in `lib/progressFormat.ts`.

Test edits beyond new tests: one retarget in `lib/localeFormat.source.test.ts` (the ceiling entry for the one raw `toLocaleDateString` call moves from `app/progress/index.tsx` to `lib/progressView.ts`, same count, same total, nothing weakened). `engagementGate.test.ts`, `decimalInput.source.test.ts` and `homeStreakLine.test.ts` are untouched and pass. New pins shown failing once (edits staged first): the old screen from HEAD fails two of the new `epic36Screens.source.test.ts` pins, and a flipped delta comparison fails two `progressView.test.ts` tests and the rule pin.

No `src/dev` or `__DEV__` file was touched, so no DEV bundle request was needed. Device check to Story 38.1, weakest phone to 38.6, what 36.5 inherits (`deferred-work.md`).

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile test` -- expected: all pass, at least 3743 tests plus the new ones
- `pnpm run typecheck`, `pnpm run check:i18n`, `pnpm --filter @gymos/mobile lint` -- expected: pass, warnings not above 73
- `bash scripts/ci-local.sh --only static` then `--only unit` -- expected: PASS per stage (no edits while it runs)
- `uv run .claude/skills/bmad-sprint-planning/scripts/sprint_plan.py validate --status-file _bmad-output/implementation-artifacts/sprint-status.yaml` -- expected: valid

**Manual checks (owner, Story 38.1):**
- Progress opens in English and French with the same numbers, chart, tooltip, measurements, delta colour (green toward the goal, grey otherwise, never red) and photos as before this story; a member with the `lose_weight` goal and a falling weight, one with `build_muscle` and a rising weight, and one with no goal; an account with one weight entry shows the chart-empty line.
