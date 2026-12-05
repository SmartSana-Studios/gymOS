---
title: '36-7 Workout plan with a scroll container (MA-26 "Divided list with summary line")'
type: 'feature'
created: '2026-12-02'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: 'ff5975f7'
context:
  - '{project-root}/_bmad-output/planning-artifacts/epics-mobile-revamp.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-36-context.md'
  - '{project-root}/apps/mobile/AGENTS.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** `app/workout-plan.tsx` (405 lines) is still in the old look and, worse, cannot scroll: the whole screen is one `SafeAreaView` of unbounded children, so a plan with many exercises is cut off at the bottom and the Mark buttons below the fold cannot be reached (UX-DR208, the one accepted logic-adjacent change on this screen). It also uses a text arrow for Back (no 44 pt target), `ThemedText`, `ThemedView` and a bordered `Card` per exercise, two hex literals (`#F87171` for errors, `#10B981` for the completed line, both in the hex allowlist), a hard-coded `"{orderIndex}. "` ordinal, a raw `formatWithLocale` month-day pattern for the last completion date, a spinner for the first load, a bordered `Card` for the failed load, the empty state and the suspended sentence, a plain bordered box for the cached-data line, a full-size "Mark complete" `Button` on every row (a stack of accent fills), no summary of how many exercises there are, "Mark all complete" sitting beside a long plan name, no skeleton, no pull to refresh.

**Approach:** Story 36.7 of `epics-mobile-revamp.md` (with the Epic 36 intro and DoD-S1 to DoD-S6) is the source of truth; `EXPERIENCE.md` MA-26 and `DESIGN.md` (archetype "Divided list with summary line", the Workout row spec) are the design source. The screen keeps its load flow, the cache-first offline path, `logWorkoutCompletion`, `queueOfflineWorkoutCompletion` with `client_completion_id`, the optimistic completion, "Mark all" stopping on the first suspension refusal, one action at a time and the refetch on focus as the same text, and is redrawn on the shared Epic 32 components: `BackControl`, `Text`, `Banner`, `ErrorFace`, `EmptyState`, `Skeleton`, `Button`, `RefreshRow`. The content between the title row and the bottom inset goes inside a `ScrollView` with a `RefreshControl` (the one logic-adjacent change, plus the pull to refresh `[ASSUMPTION]`, which calls the existing `loadScreen`). Small pure rules go to a new `lib/workoutPlanView.ts` and to `lib/largeFontLayout.ts`, with tests.

## Boundaries & Constraints

**Always:** presentation only (NFR-030) apart from the scroll container and the pull to refresh. `services/workoutPlan.ts`, `services/progress.ts`, `lib/offline-sync-context.tsx`, `lib/sqlite.ts` stay byte-identical to HEAD (pinned). The screen keeps as the same text: `useOfflineSync` for `isConnected` and `queueOfflineWorkoutCompletion`, the `requestIdRef` with `isCurrent()`, the whole `loadScreen` order (session, `getCurrentMember`, the suspended branch through `isCurrentGymSuspended`, offline then `getCachedWorkoutPlan`, online `loadWorkoutPlan`, `gymSuspended` from the result, cache fallback, catch, finally), `useFocusEffect` refetch, `applyOptimisticCompletion`, `markExerciseComplete` (the guard `!screenData || markingExerciseId || markingAll`, `Crypto.randomUUID()` as `clientCompletionId`, `isConnected ? logWorkoutCompletion(...) : queueOfflineWorkoutCompletion(...)`, the `gym_suspended` branch, `setMarkError`), `markAllComplete` (the guard, one `Crypto.randomUUID()` per exercise, each exercise independently try/caught, `break` on the first `gym_suspended`, `anyFailed`), the suspended handling (`common.gymSuspended`, neutral, never "check your connection"). The new lines this story adds to the load flow are only `setHasLoadedOnce(true)` on the success and cache branches (so a refresh never blanks the rows) and the `refreshing` state around the existing `loadScreen`. No engagement or streak code, no `BottomTabInset`. No new route, no new dependency, no new service. Tokens only (no hex, no `rgba`), start and end only, copy through locale keys with `en` and `fr` parity (French flagged for a native read), no `ThemedText`, `ThemedView`, `Card` or `MaterialIcons`, no emoji, no copy concatenated (values go in as parameters). `eslint/hex-allowlist.json` only shrinks: `src/app/workout-plan.tsx` goes (12 to 11). The completion date goes through `formatShortDate` (Story 33.1), the ordinal through the pure `formatOrdinal` (locale formatter), so the screen holds no `formatWithLocale` and no raw date call; `localeFormat.source.test.ts` "the converted calls" list is retargeted for it. No test claims to render a screen (the suite has no renderer). Suspended keeps the neutral wording: a `Banner` with the neutral tone and `common.gymSuspended`, hiding the plan as today.

**MA-26 layout (top to bottom):**
- Title row (outside the scroll, never inside a skeleton): `BackControl` (back, 44/48 pt, `router.back()` as today) at the start and the screen title "Workout plan" in `heading`, `accessibilityRole="header"`. The plan name below is the dominant element, so the row's title is one step smaller than `headline`.
- Fixed banners under the title row (outside the scroll, so a failure raised by a tap far down the list is visible): the shared warning `Banner` for the cached-data line while `usingCachedData`; the shared warning `Banner` for `errorMarkFailed` while `markError` (a failed save, announced once). Neither shows during the loading face or with the suspended or error face.
- One `ScrollView` (bottom padding `insets.bottom + 7`, `RefreshControl`) holds the rest. Content face: the plan name in `headline` (header role, wraps in full), one `body` `text-secondary` summary line ("6 exercises", `workoutPlan.screen.summary_one` and `_other`, the count as a parameter; "No exercises in this plan yet" for zero, `noExercises`, never a 0 numeral), then "Mark all complete" as a `Button` `variant="tertiary"` on its own line at the start edge under the summary (loading while `markingAll`, disabled while one exercise is marking; absent for a plan with no exercise), then the divided rows, then the `RefreshRow` as the last block (UX-DR163).
- Row (`WorkoutExerciseRow`, memoised, props only, plain divided row, 56 pt minimum, content inset by `screen-margin` at the start, the divider is a `border` hairline that starts at the content edge, none on the last row): the ordinal at the start in `heading` from `formatOrdinal`, then the text column: the exercise name in `body-strong` (wraps, never ellipsised), sets and reps in `body-small` (`workoutPlan.screen.setsReps`), the coach note in `body-small` `text-secondary` ellipsised at two lines (`truncate="two-lines"`, `noteLine`), "Completed N times, last {date}" in `body-small` `status-success-text` (`completedCount`, shown with at least one completion; a check is the cue, so the line is never colour alone: it carries its words); then at the end "Mark complete" as `Button` `size="compact"` `variant="secondary"` (the default outline) with the per-button spinner (`loading` for this row only) and `disabled` while marking all or another row is marking (the same two conditions as today). The button wrapper takes at most 45% of the row width and shrinks, so its label wraps and grows rather than squeezing the name.
- Above 130% font scale (`workoutRowStacks`) the button drops under the ordinal and the text column at the start edge, so the name keeps the row width.
- Screen reader: the ordinal and the text column are ONE accessible element read as the joined sentence (`exerciseSpokenLabel`: ordinal and name, sets and reps, the note, the completion line, each present part, in that order), and the button is the separate element after it, labelled "Mark {{name}} complete" (`markCompleteLabel`: the label replaces the children, so the exercise name is in it). The row container itself is not accessible, so the button stays reachable.
- States (`screenStateOf`, the four faces; `gymSuspended` is decided before it): first load is a `SkeletonGroup` shaped like the plan name, the summary line, the Mark all line and five rows (the title row and the banners are never inside it); later loads keep what is shown (a refocus or a refresh never blanks the rows); a failed load with nothing to show is the `ErrorFace` ("Couldn't load your plan", the existing sentence minus its first sentence as the body, "Try again" which keeps the face up with its spinner while it retries); no plan is the `EmptyState` (the 48 pt `barbell` glyph, title "Your plan will appear here", the existing sentence `workoutPlan.screen.emptyState`, no action); suspended is the neutral `Banner` with `common.gymSuspended` inside the scroll (pull to refresh still works) and no plan content.
- Pull to refresh (`RefreshControl`) and the visible Refresh row both call the existing `loadScreen` through one `handleRefresh` (sets `refreshing`, awaits `loadScreen()`, clears it). `updatedAt` is stamped when a fresh (online, not cached) load succeeds.

**Keys:** new, with `en` and `fr` parity: `workoutPlan.screen.summary_one`, `summary_other`, `noExercises`, `emptyTitle`, `errorLoadTitle`, `markCompleteLabel` ("Mark {{name}} complete"). Reworded in place (same key, no other reader): `workoutPlan.screen.errorLoadFailed` loses its first sentence ("Check your connection and try again."). `workoutPlan.screen.title` is reworded "Workout Plan" to "Workout plan" (sentence case, matching the other titles; no other reader). `common.refresh`, `common.tryAgain`, `common.loading`, `common.gymSuspended`, `common.back`, `engage.updatedAt` reused. The ordinal separator is not a key: it is the pure `ORDINAL_SEPARATOR` table of `lib/workoutPlanView.ts` (a period in English and French today, one row per language so a later language changes one line, never a hard-coded `". "` in the screen).

**Pure rules (tests, written first):** in `lib/workoutPlanView.ts` (pure; its one import is `intlLocale` and `formatNumberWithLocale` from `@/lib/localeFormat` and a type import): `formatOrdinal(orderIndex, language)` (digits through `formatNumberWithLocale` with `useGrouping: false` and the language's `ORDINAL_SEPARATOR`, so 1, 2, 12 give "1.", "2.", "12." in English and French; a non-finite value is the empty string); `planSummary(count, t)` (`t('workoutPlan.screen.summary', { count })`, or `t('workoutPlan.screen.noExercises')` for zero), tested with the real catalogues for 0, 1, 2 and 12 in English and French; `exerciseSpokenLabel(parts)` (the present parts of ordinal and name, sets and reps, note, completion line, joined in that order by one separator; empty parts dropped); `markButtonState({ markingAll, markingExerciseId, rowId })` (`loading` for the row that is marking, `disabled` while marking all or while another row marks, else `enabled`: the same two conditions the old `Button` props had); `completedLine(exercise, language, t)` (null with no completion, else the `completedCount` text with the count and `formatShortDate(completions[0], language)`). In `lib/largeFontLayout.ts`: `workoutRowStacks(fontScale)` (above `FONT_SCALE_STACK`, not at it).

**Source-reading proof (UX-DR208, the AC of the story):** `epic36Screens.source.test.ts` gains a "Workout plan (Story 36.7)" block that asserts the exercise rows (`<WorkoutExerciseRow`) are rendered inside the `<ScrollView` (the rows' index is after the ScrollView opens and before it closes, the title row's `<BackControl` before it), that `loadScreen`, `logWorkoutCompletion`, `queueOfflineWorkoutCompletion` (both calls, in `markExerciseComplete` and in `markAllComplete`) and the suspended `break` are still called from the same places, and that the `RefreshControl` calls `handleRefresh`, which calls `loadScreen`. It is shown failing against the old screen.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| First load | loading, nothing shown | back and title row, skeleton of plan name, summary, Mark all line and rows | N/A |
| Refocus or refresh | loading with a plan shown | rows stay, no skeleton; pull shows the system spinner | N/A |
| Load fails, nothing cached | `loadError` | `ErrorFace`, "Try again" shows its spinner | announced |
| Plan of 12 | 12 exercises | "12 exercises", Mark all, 12 rows, the whole list reachable by scrolling, Mark buttons included | N/A |
| One exercise | 1 | "1 exercise" (the `_one` form; French likewise) | N/A |
| Plan with no exercise | `exercises = []` | plan name, "No exercises in this plan yet", no Mark all | N/A |
| No plan | `screenData === null`, no error | `EmptyState` with glyph, title, the existing sentence | N/A |
| Cached | offline or fetch failed with a cache | the warning `Banner` "Showing your last synced data. Reconnect to refresh." and the cached plan | N/A |
| Suspended | `gymSuspended` | neutral `Banner` `common.gymSuspended`, no plan, never "check your connection" | N/A |
| Mark one, online | tap | that button spins, others disabled, completion logged, the row shows the new "Completed N times, last {date}" | failure: warning banner `errorMarkFailed` |
| Mark one, offline | tap | queued with `client_completion_id`, same optimistic result | failure: banner |
| Mark all | tap | button spins, one write per exercise, each row updates, stops on the first suspension refusal and shows the neutral banner | any failure: banner `errorMarkFailed` |
| Mark during suspension | `gym_suspended` result | neutral banner, plan hidden as today | N/A |
| Long exercise name | name wraps | name in full, never ellipsised; button wraps and grows | N/A |
| Long coach note | note | two lines then an ellipsis | N/A |
| Large font | scale above 1.3 | Mark complete drops under the ordinal and text, at the start | N/A |
| Screen reader | a row | the ordinal, name, sets and reps, note and completions read as one element, then "Mark {name} complete" | N/A |

</frozen-after-approval>

## Code Map

- `apps/mobile/src/app/workout-plan.tsx` (405 lines) -- loses the old JSX, the `StyleSheet`, `formatCompletedDate` and both hex literals; keeps the load flow, the completion flows and the guards as the same text; composes the pieces inside a `ScrollView`; adds `hasLoadedOnce`, `refreshing`, `retrying` and `updatedAt` state, and `useCallback` around `applyOptimisticCompletion` and `markExerciseComplete` (bodies unchanged) so the memoised rows get one stable handler.
- `apps/mobile/src/components/workout/` -- new, props only: `WorkoutPlanHeader.tsx` (plan name, summary, Mark all), `WorkoutExerciseRow.tsx` (memoised row), `WorkoutPlanSkeleton.tsx`, `workoutStyles.ts` (token-only shared styles).
- `apps/mobile/src/lib/workoutPlanView.ts` and `workoutPlanView.test.ts` -- new, pure.
- `apps/mobile/src/lib/largeFontLayout.ts` and `largeFontLayout.test.ts` -- `workoutRowStacks`.
- `apps/mobile/src/lib/epic36Screens.source.test.ts` -- the piece list and the file list grow; a "Workout plan (Story 36.7)" block; the hex-allowlist pin tightens to 11.
- `apps/mobile/src/lib/localeFormat.source.test.ts` -- the "converted calls" list drops `app/workout-plan.tsx` (it no longer holds `formatWithLocale`; its no-raw-call assertion stays for the screen in the new block) and the minimum of converted calls follows (retarget, noted).
- `apps/mobile/src/lib/ui/feedback.source.test.ts`, `structure.source.test.ts`, `actionsFields.source.test.ts` -- adopter lists gain the screen and its pieces where they list adopters (additive).
- `apps/mobile/eslint/hex-allowlist.json` -- remove `src/app/workout-plan.tsx`.
- `apps/mobile/src/locales/en.json`, `fr.json` -- the keys above.
- `docs/decisions.md`, `_bmad-output/implementation-artifacts/deferred-work.md`, `sprint-status.yaml`.
- Read only (must pass unchanged): `lib/engagementGate.test.ts`, `lib/weeklyRing.source.test.ts` (the route registration pin), `lib/homeView.test.ts`.

## Tasks & Acceptance

**Execution:**
- [x] `lib/workoutPlanView.ts` and the `lib/largeFontLayout.ts` addition, tests first (every matrix rule; ordinal and summary in English and French for 1, 2, 12)
- [x] locale keys, the pieces, the screen rewritten on them inside a `ScrollView` with pull to refresh
- [x] source tests (extend, retarget the localeFormat list, tighten the allowlist pin), hex-allowlist; stage first, then show one new pin and one rule fail against the old behaviour
- [x] `docs/decisions.md`, `deferred-work.md` (device check to 38.1 with a plan of at least 12 exercises at 200% font scale, weakest phone to 38.6, French read, judgment calls, the "1 sets" plural), `sprint-status.yaml` (`36-7` to `review`), spec closure, one local commit with "36-7" in the subject

**Acceptance Criteria:**
- Given a plan loads, then the plan name is a `headline` header with one `body` summary line ("6 exercises", plural) above plain numbered divided rows, and "Mark all complete" is a tertiary button on its own line under the summary at the start edge; each row has the ordinal in `heading` from the formatter (no hard-coded ". " in the screen), the name in `body-strong` (wraps), sets and reps in `body-small`, the note in `body-small` `text-secondary` at two lines, "Completed N times, last {date}" in `body-small` `status-success-text`, and "Mark complete" as a compact outline button at the end.
- Given the content is taller than the viewport, then the exercise rows are inside a `ScrollView` below the title row, so every exercise and every Mark button can be reached by scrolling, and pull to refresh and the Refresh row call the existing `loadScreen`; the load flow, `requestIdRef`, the cache-first offline path, `logWorkoutCompletion`, `queueOfflineWorkoutCompletion` with `client_completion_id`, the optimistic completion, "Mark all" stopping on the first suspension refusal, one action at a time and the refetch on focus are unchanged text (pinned).
- Given the states, then a skeleton of rows, the `ErrorFace` with a retry that keeps the face up, the `EmptyState` with the glyph and the existing sentence, the cached `Banner`, the neutral suspended `Banner` (never "check your connection"), a spinner inside the pressed button only; offline completions still queue with the same optimistic result.
- Given DoD-S1 to DoD-S6, then `#F87171` and `#10B981` are gone, the dates use `formatShortDate`, the ordinals use the formatter, each row's text is one element for a screen reader followed by the button labelled with the exercise name, hit areas are 44 (48 Android), 200% font scale wraps names and stacks the button, titles are headers, no render test is claimed, `engagementGate.test.ts` assertions pass unchanged.
- Given `pnpm --filter @gymos/mobile test`, `pnpm run typecheck`, `pnpm run check:i18n`, mobile lint (warnings not above 73), `scripts/ci-local.sh --only static` and `--only unit` and the sprint-status validator, then they pass with at least 3907 tests plus the new ones (static may fail only on the known load-sensitive `scripts/landing-gate` timing tests; rerun once and say so).

## Implementation Notes

Built in the right order: the spec and the sprint-status line were committed (`1ef47669`) before any code. Then the pure rules and their tests first (`lib/workoutPlanView.ts`: `formatOrdinal` with the `ORDINAL_SEPARATOR` table, `planSummary`, `completedLine`, `exerciseSpokenLabel`, `markButtonState`; `workoutRowStacks`; 27 tests green, ordinal and summary for 1, 2 and 12 in English and French, plus 0), the locale keys, the four props-only files in `components/workout/` (`WorkoutExerciseRow`, `WorkoutPlanHeader`, `WorkoutPlanSkeleton`, `workoutStyles`), the screen rewritten on them inside one `ScrollView` with a `RefreshControl`, then the source pins. Real sizes: `app/workout-plan.tsx` 405 to 426 lines (the old JSX and `StyleSheet` gone, the load and completion flows kept as the same text, plus the state, the handlers and the face logic); no hex, no `StyleSheet`, no `Card`. Mobile suite 3907 to 3959 tests (128 files); typecheck, `check:i18n` (729 keys, parity) and lint (73 warnings, baseline 73, no new one) pass.

The logic-adjacent lines added to the load flow are only `setHasLoadedOnce(true)` on the three cache branches and the fresh success (never on a failed load, so a failed first load stays the error face) and `setUpdatedAt(Date.now())` on a fresh success; `applyOptimisticCompletion` and `markExerciseComplete` are wrapped in `useCallback` (bodies unchanged, re-indented) so the memoised rows get one stable handler (`handleMarkRow`); `markAllComplete` is untouched.

Judgment calls (all in `deferred-work.md` for the owner): the title row is `heading` so the plan name stays the dominant `headline`; the suspended face is the neutral `Banner`; the cached and failed-save banners sit outside the scroll so a failure from a tap far down is seen; the empty state's title over the existing sentence with no action; a plan with no exercise says so and has no Mark all; the completion line carries the year (and the full French month) through `formatShortDate`; no row spins during Mark all; the button's spoken label carries the exercise name; the rows are `.map`ped, not virtualised. `setsReps` has no plural forms ("1 sets"), seen and recorded, not fixed.

Test edits beyond new tests (retargets, none weakened): `localeFormat.source.test.ts` (the "converted calls" list drops `app/workout-plan.tsx`, which moved to `formatShortDate`, and its minimum goes from six to five with it; a new test pins that the screen and `lib/workoutPlanView.ts` hold no raw call and that the view uses `formatShortDate`), `lib/ui/feedback.source.test.ts` (the adopter lists gain the screen and the skeleton), `lib/ui/structure.source.test.ts` (the `BackControl` adopter list gains the screen), `epic36Screens.source.test.ts` (the piece list and the file list grow). `engagementGate.test.ts`, `weeklyRing.source.test.ts`, `homeView.test.ts` and `lib/hexLiterals.test.ts` pass unchanged. New pins shown failing once (edits staged first): the old screen from HEAD fails 12 of the new `epic36Screens.source.test.ts` pins (the ScrollView, the refresh handler, the faces, the accessible row, the formatters), and a `markButtonState` that leaves other rows enabled while one marks fails one test.

No `src/dev` or `__DEV__` file was touched (no shared component was edited), so no DEV bundle request was needed. Device check to Story 38.1, weakest phone to 38.6, the other follow-ups in `deferred-work.md`.

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile test` -- expected: all pass, at least 3907 tests plus the new ones
- `pnpm run typecheck`, `pnpm run check:i18n`, `pnpm --filter @gymos/mobile lint` -- expected: pass, warnings not above 73
- `bash scripts/ci-local.sh --only static` then `--only unit` -- expected: PASS per stage (no edits while it runs)
- `uv run .claude/skills/bmad-sprint-planning/scripts/sprint_plan.py validate --status-file _bmad-output/implementation-artifacts/sprint-status.yaml` -- expected: valid
- DEV bundle from Metro if any `src/dev` or `__DEV__` file is touched (none expected: no shared component is edited).

**Manual checks (owner, Story 38.1):** a plan assigned by a coach from the dashboard (no kit seeds one), at least 12 exercises on a small phone at 200% font scale: scroll to the last row and mark it; mark one, mark all; airplane mode, mark one, reconnect; the suspended gym case; the cached banner; pull to refresh and the Refresh row; both themes; English and French; a screen reader reads each row as one sentence then "Mark {name} complete".
