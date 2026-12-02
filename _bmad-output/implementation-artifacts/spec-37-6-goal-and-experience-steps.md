---
title: '37-6 Goal and experience steps (MA-06, MA-07, presentation only)'
type: 'feature'
created: '2026-12-02'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '7897d582'
context:
  - '{project-root}/_bmad-output/planning-artifacts/epics-mobile-revamp.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-37-context.md'
  - '{project-root}/apps/mobile/AGENTS.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** the goal step (`app/onboarding/goal.tsx`, 121 lines) and the experience step (`app/onboarding/experience.tsx`, 119 lines) are old-style `ThemedView` and `ThemedText` pages: a bare "←" text for the back control, a `subtitle` title, four (or three) full-width bordered cards whose selection is a 2-point border in the GYM accent hook (`useGymAccentColor`, which an onboarding screen must not use) plus a "✓" text, so the choice has no glyph, no radio role (each card is a plain `button` with a `selected` state, no group, no "1 of 4"), no accessible name beyond its words, and a border that changes width on selection (a layout shift). Continue is a plain button under the list, with no scroll and no pinned area: at 200% font scale the list pushes it off the screen. The experience step repeats the goal step's helper sentence and gives the three levels no description. The back control is not the shared one and the screen title is not a header that takes focus. The two lists live inside the two screen files; nothing pins their values and order against the shared schemas.

**Approach:** Story 37.6 of `epics-mobile-revamp.md` (with the Epic 37 intro and rules, DoD-S1 to DoD-S6, EXPERIENCE MA-06 and MA-07, DESIGN "Option row" (grid and ladder variants) and "Step progress", the Single-question step archetype and the Epic 36 review lessons) is the source of truth. Four pieces.

1. **`option-row` grid and ladder variants** (UX-DR53, UX-DR112, UX-DR113), additive in the same `components/ui/OptionRow.tsx` over the same pure `lib/ui/optionRowSpec.ts`: a new optional `variant` prop, `'row'` by default, so the language rows of MA-01 are exactly as they were (their pins stay). **Grid:** a tile at least 112 high, radius `lg`, the label at `subheading` below a 48-pt glyph (`Icon` size `xl`), a 1-point `border-strong` outline on a transparent ground; selected is the `accent-muted` wash with a 2-point `accent-fill` border, the glyph in the Fill weight and a 24-pt `check` in `text-primary` at the end-top corner; the border is 1 or 2 points but the tile's inner padding gives back the difference, so selecting never moves the label or changes the tile's size. **Ladder:** a rung of at least 64 high with a node column 40 wide at the start side (a 2-point `border-strong` line through its middle, from the middle of the first rung to the middle of the last, bleeding across the 2-point underline slot between rungs), the `barbell` glyph in a quiet-ground node (so the line stops 4 points short of it), then the label at `subheading` and, under it, the description at `body-small` in `text-secondary`, then the end-edge `check`; selected is the check and the 2-point `accent-fill` underline in place of the divider, exactly as the row variant (same slot, so no shift). Both are `radio` with the `checked` state; a tap selects and the caller never deselects; both are memoised with a stable `onSelect(value)`. `Icon` gains one additive optional `points` (a size in points that wins over `size`) because the ladder's glyphs are 24, 32 and 40 and 40 is not one of the five named sizes (registry, sizes and the existing callers untouched).

2. **`lib/onboardingOptions.ts`** (new, pure): the goal list (`lose_weight` `scales`, `build_muscle` `barbell`, `improve_fitness` `chart-line`, `general_wellness` `star`, in that order, each with its label key) and the experience list (`beginner`, `intermediate`, `advanced`, each with its label key, its description key, the glyph `barbell` and its rung size 24, 32, 40), defined once; `goalFromValue` and `experienceFromValue` (a value to the typed value or null, so the screens cast nothing); `goalGridColumns(fontScale)` (2, and 1 above `FONT_SCALE_STACK` 1.3 so a half-width tile never squeezes a French label at 200%); `ladderLine(index, count)` for the line's extent.

3. **MA-06 Goal**, the Single-question step in the shared `FormFrame` with Continue pinned as its action, inside a `SafeAreaView` that takes the top and the sides (the frame applies the bottom inset once), exactly the shape of `profile.tsx` (37.5): the shared `BackControl kind="back"` at the start of a header row (`router.back()`), in the scrolling body the step progress ("Step 2 of 4"), the title "What's your goal?" at `headline` as a `header` that takes the screen reader focus after the navigation settles (`focusElement`, as the weekly goal sheet does), the helper "Your coach will use this to personalise your sessions." at `body` in `text-secondary`, and the dominant element: a `radiogroup` labelled by the question holding the four grid tiles in ONE wrapping parent (two per line, `space-between`, a row gap; above 130% font scale a tile takes the whole width, by style only, so no tile remounts), each tile spoken as "Lose weight, 1 of 4" with the selected state. Continue is disabled until a goal is set and pushes `/onboarding/experience`.

4. **MA-07 Experience**, the same shape with the title "What's your experience level?", its own helper "This helps your coach pick the right starting load", the step progress "Step 3 of 4", the ladder of three rungs in a `radiogroup` (each spoken as "Beginner, New to training, or coming back after a long break, 1 of 3": a labelled `Pressable` hides its children from a screen reader, so the description is in the label), Continue disabled until a level is chosen and pushing `/onboarding/plan`; back returns to MA-06 with the choice kept (it lives in the unchanged onboarding context).

Copy: the goal labels become sentence case as the epic writes them ("Lose weight", "Build muscle", "Improve fitness", "General wellness"; French unchanged in words); `onboarding.experience.subtitle` is reworded to the epic's own helper; new keys `onboarding.experience.descriptionBeginner`, `descriptionIntermediate`, `descriptionAdvanced`, `onboarding.optionLabel` ("{{name}}, {{position}} of {{count}}") and `onboarding.optionLabelDescribed` ("{{name}}, {{description}}, {{position}} of {{count}}"), en and fr (French is a first draft for a native read).

## Boundaries & Constraints

**Always (frozen logic, NFR-030):** these are the same text after this story, each pinned by a source test (comments aside): in `goal.tsx` `const TOTAL_STEPS = 4;`, `const CURRENT_STEP = 2;`, `const { goal, setGoal } = useOnboardingProgress();`, `router.push('/onboarding/experience');` (a `push`, never a `replace`, so back returns to the previous step), Continue `disabled={goal === null}`; in `experience.tsx` `const CURRENT_STEP = 3;`, `const { experienceLevel, setExperienceLevel } = useOnboardingProgress();`, `router.push('/onboarding/plan');`, `disabled={experienceLevel === null}`. The selection calls `setGoal(value)` or `setExperienceLevel(value)` with one of the exact values, once per tap, never `null` (no deselect); nothing is written to Supabase or storage (neither file imports `supabase`, a service or a hook other than the theme and the onboarding context). The values and their order are the epic's and are accepted by `memberGoalSchema` and `experienceLevelSchema` from `@gymos/types`. `app/onboarding/_layout.tsx` (the sequencing guard), `lib/onboarding-context.tsx`, `profile.tsx`, `plan.tsx`, `language.tsx`, `phone.tsx`, `otp.tsx`, `lockout.tsx`, `lib/supabase.ts`, `lib/i18n.ts`, `FormFrame.tsx`, `ProgressSteps.tsx` and `LiveAlert` are read, not edited (byte-identical to HEAD, pinned by `git diff --quiet`). `plan.tsx` (37.7) is untouched even though it imports the step indicator.

**Screen rules:** the platform accent only (`useAccent` inside the shared part, never `useGymAccentColor` or the provider). Tokens only: no hex literal, no physical left or right, no `ThemedText`, `ThemedView`, `Card`, `IconChip` or MaterialIcons, no literal sentence, copy through locale keys with en and fr parity. The scroll view is the frame's (`keyboardShouldPersistTaps="handled"`), the bottom inset is applied once (by the frame's pinned area; the safe area takes top, left and right). Selection is never colour alone: the `check` repeats it (UX-DR154) and the glyph changes weight in the grid. A disabled Continue is never opacity alone (the shared button). Hit areas: tiles 112 high and at least half the column wide, rungs at least 64 high and the full width, the back control 44 or 48, Continue at least 48. At 200% font scale the labels and descriptions wrap, tiles and rungs grow, the screen scrolls and Continue stays reachable (pinned). There is no empty, loading or error state (the two steps cannot fail and are not reachable while suspended). RTL: only `start` and `end` (the ladder line, the node, the check's corner, the grid fill order); nothing right-to-left is built or tested beyond that.

**Weakest phone:** `OptionRow` is memoised and each screen passes one stable `onSelect`; no animated value, no per-frame work, no `onLayout`; the tile and rung looks are built once per selected state, theme and accent in `useMemo` over the pure spec; the grid and the ladder each render in one stable parent so a selection or a font-scale change restyles and never remounts.

**Never:** change what either screen calls, in what order or with what arguments; add a field, a service call or a write; make the step skippable or add a default selection; reorder or rename a value; touch the sequencing guard or the context; mount `GymAccentColorProvider`; edit `supabase/`, `package.json` or the lockfile; add a dependency; change the row variant's look or its pins; rebuild `Icon` (the one `points` prop is additive); build the Arabic layout; edit the expected value of an existing test or drop or loosen an assertion (a pin whose subject this story deliberately changes is retargeted to a stricter or equal pin, each listed in the notes); push; start another story; close the epic.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| First paint, goal | arrive from MA-05 (nothing chosen) | back control, "Step 2 of 4" over two filled segments, headline "What's your goal?", the helper, four outlined tiles in two columns, Continue disabled | N/A |
| Tap a goal | tap "Build muscle" | `setGoal('build_muscle')`; the tile gets the wash, the 2-point accent border, the Fill glyph and the check at its end-top corner; no tile moves or changes size; Continue enabled | N/A |
| Tap another | tap "Lose weight" | the first tile returns to outlined, the new one is selected; one tile is selected at a time | N/A |
| Tap the selected tile | tap it again | stays selected (no deselect) | N/A |
| Continue, goal | goal set | `router.push('/onboarding/experience')` | N/A |
| First paint, experience | arrive from MA-06 | back, "Step 3 of 4", headline "What's your experience level?", the helper "This helps your coach pick the right starting load", three rungs with the barbell growing 24, 32, 40 on a vertical line at the start side and their descriptions, Continue disabled | N/A |
| Tap a rung | tap "Intermediate" | `setExperienceLevel('intermediate')`; the check at the end edge and the 2-point accent underline in place of the divider; nothing moves | N/A |
| Back from experience | tap back | `router.back()` to MA-06 with the goal still selected (context) | N/A |
| Back to experience with a choice | return to MA-07 | the rung stays selected and Continue enabled | N/A |
| Continue, experience | level set | `router.push('/onboarding/plan')` | N/A |
| 200% font scale | font scale 2 | the title wraps, each tile takes the full width (one column) and grows, long French labels wrap, rungs grow with wrapping descriptions, the screen scrolls, Continue stays pinned and reachable | N/A |
| Font scale 1.3 | exactly the stack threshold | still two columns (not above) | N/A |
| Right-to-left | any | the grid fills from the start edge, the check sits at the end-top corner, the ladder line and node sit at the start side, the description is start-aligned | N/A |
| Screen reader | VoiceOver or TalkBack | back, one progress element "Step 2 of 4", the title as a header that receives focus, a radio group named by the question, each tile a radio "Lose weight, 1 of 4" with its state; a rung reads its description too | N/A |
| Reduce Motion, dark, light | any | nothing animates; both themes read from tokens | N/A |
| A tap with the keyboard | n/a | there is no input on either screen | N/A |

</frozen-after-approval>

## Code Map

- `apps/mobile/src/lib/onboardingOptions.ts` and `onboardingOptions.test.ts` (new, pure) -- `GOAL_OPTIONS`, `EXPERIENCE_OPTIONS`, `goalFromValue`, `experienceFromValue`, `goalGridColumns`, `ladderLine`.
- `apps/mobile/src/lib/ui/optionRowSpec.ts` and `optionRowSpec.test.ts` -- additive: `optionGridSpec`, `optionLadderSpec` and their constants (the row functions are untouched).
- `apps/mobile/src/components/ui/OptionRow.tsx` -- additive `variant`, `glyph`, `description`, `glyphPoints`, `line`, `fullWidth` props; the row variant is the same text.
- `apps/mobile/src/components/ui/Icon.tsx` -- additive optional `points`.
- `apps/mobile/src/app/onboarding/goal.tsx` and `experience.tsx` -- redrawn; the frozen logic is the same text.
- `apps/mobile/src/locales/en.json`, `fr.json` -- the goal labels in sentence case, the experience helper, the three descriptions, the two option-label keys.
- `apps/mobile/src/lib/epic37Screens.source.test.ts` -- `EPIC_37_FILES` gains `goal.tsx`, `experience.tsx`, `lib/onboardingOptions.ts`; a `Goal and experience steps (Story 37.6)` block; the 37.5 pin that read the old goal and experience selection lines is retargeted.
- `apps/mobile/src/lib/ui/actionsFields.source.test.ts`, `structure.source.test.ts` (adopter lists: `FormFrame`, `BackControl`) -- the two screens join their lists; `apps/mobile/eslint/hex-allowlist.json` is not touched (neither file is on it; it only shrinks).
- `docs/decisions.md`, `_bmad-output/implementation-artifacts/deferred-work.md` (no entry names 37.6; follow-ups, the device walk to 38.1 and the weakest phone to 38.6), `sprint-status.yaml`.
- Read only, must pass unchanged: `lib/ui/optionRowSpec.test.ts` (existing cases), the MA-01 option-row pins of `epic37Screens.source.test.ts`, `components/ui/Icon.source.test.ts`, `constants/icons.test.ts`, the 37.5 block apart from the one retargeted pin, `lib/hexLiterals.test.ts`.

## Tasks & Acceptance

**Execution:**
- [x] baseline: the mobile suite is green before any edit (count recorded)
- [x] pure first: `lib/onboardingOptions.ts`, the grid and ladder rules in `optionRowSpec.ts`, and their tests (values and order, schema acceptance, unique glyphs per list, every key in en and fr, columns at 1.3 and above, the line extents, the spoken label)
- [x] locale keys in en and fr (French flagged for a native read); `Icon` `points`; `OptionRow` variants; `goal.tsx` and `experience.tsx` redrawn with the frozen logic as the same text
- [x] tests: the `Goal and experience steps (Story 37.6)` block in `lib/epic37Screens.source.test.ts`, the retargeted pin, the adopter lists; stage first, then show a new pin fail against the old screen and against mutations (a `router.replace`, a `supabase` import, a deselect to `null`, a changed value order, the gym accent hook back, a border width that changes with selection, a second parent for the tiles)
- [x] diff the frozen logic of both screens against HEAD
- [x] `docs/decisions.md` (dated, newest first, no line citations), `deferred-work.md` (follow-ups; device walk to 38.1, weakest phone to 38.6), `sprint-status.yaml` (`37-6` to `review`, one `last_updated` line, the epic stays in-progress), the story notes, one local commit with "37-6" in the subject

**Acceptance Criteria:**
- Given MA-06, then the dominant element is a two-column wrapping grid of four tiles in the fixed order Lose weight (`lose_weight`, `scales`), Build muscle (`build_muscle`, `barbell`), Improve fitness (`improve_fitness`, `chart-line`), General wellness (`general_wellness`, `star`), each at least 112 high with a 48-pt glyph above its label, a `border-strong` outline and the `lg` radius; the selected tile has the `accent-muted` wash, a 2-point `accent-fill` border, the Fill glyph and a `check` at its end-top corner; a tap selects and never deselects, with no layout shift; a long label wraps inside its tile; above 130% font scale each tile takes the full width.
- Given MA-07, then the dominant element is a ladder of three rungs (`beginner`, `intermediate`, `advanced`, in that order) on a 2-point `border-strong` line at the start side with the barbell growing 24, 32, 40, each with its label and one-line description; the selected rung shows the end-edge `check` and the 2-point `accent-fill` underline in place of the divider; a tap selects and never deselects; the screen has its own helper.
- Given the two groups, then each is a `radiogroup` named by the question, each option a `radio` with the `checked` state and a spoken "name, position of count" (a rung also says its description), the titles are headers that take focus after navigation, the step progress reads "Step 2 of 4" and "Step 3 of 4", and Continue is pinned, disabled until a value is set, and pushes `/onboarding/experience` and `/onboarding/plan`.
- Given the option lists, then they are defined once in `lib/onboardingOptions.ts` and a test pins the goal values and order, the experience values and order, that every value is accepted by `memberGoalSchema` and `experienceLevelSchema`, that glyph names are unique per list, and that every label and description key exists in `en.json` and `fr.json` with the same placeholders.
- Given the frozen behaviour, then both screens still call `router.push` (never `replace`), write nothing to Supabase, call the context setters with the exact values, and the guard, the context, `profile.tsx`, `plan.tsx` and the other onboarding screens are byte-identical to HEAD; MA-01's option rows look and read as before.
- Given DoD-S1 to DoD-S6, then neither file holds a hex literal, a physical side, a `ThemedText`, a literal sentence or the gym accent hook; key parity; the bottom inset applied once; 200% wrapping without clipping; and the device checks (the grid and the ladder in light and dark, English and French with the French labels and descriptions wrapping; the `[ASSUMPTION]` glyphs and descriptions; VoiceOver and TalkBack reading the groups and the focused title) are recorded in `deferred-work.md`.
- Given `pnpm --filter @gymos/mobile test`, `pnpm run typecheck`, `pnpm run check:i18n`, mobile lint (warnings not above 73), `scripts/ci-local.sh --only static` and `--only unit` and the sprint-status validator, then they pass (static may fail only on the known load-sensitive `scripts/landing-gate` timing tests; rerun once and say so).

## Implementation Notes

Built in the right order: the spec and the sprint-status line were committed (`b1ba7c38`) before any code. Baseline before any edit: 4604 tests in 145 files, green. After: 4656 tests in 146 files (52 new: `lib/onboardingOptions.test.ts` 13, the grid and ladder cases of `lib/ui/optionRowSpec.test.ts`, the `Goal and experience steps (Story 37.6)` block and the scans of the three files added to `EPIC_37_FILES`). Typecheck, `check:i18n` (797 keys, parity) and lint (72 warnings, baseline 73, none in a touched file; one unused import caught and removed) pass. New files: `lib/onboardingOptions.ts` and its test; rewritten: `app/onboarding/goal.tsx` and `experience.tsx`; additive: `OptionRow.tsx` (three inner variants and one dispatcher; the row variant is the same text), `optionRowSpec.ts`, `Icon.tsx` (`points`), the two locale files.

Judgment calls: see the decisions entry and the three `deferred-work.md` entries of 37.6 (one-column goal grid above 130% font scale; the `Icon` `points` prop for the 40-pt rung; 8 pt of ladder padding inside the form frame; French first draft; sentence-case goal labels; neither file was on the hex allowlist; the spoken label stays in the screens through two locale keys rather than a pure function, because it needs `t`). Test edits beyond new tests (retargets, each equal or stricter): the 37.5 pin that read `onPress={() => setGoal(option.value)}` and `onPress={() => setExperienceLevel(option.value)}` now reads the same setter behind the null check of the new stable handler (`if (next !== null) setGoal(next);`); the `FormFrame` adopter list of `actionsFields.source.test.ts` and the `BackControl` adopter list of `structure.source.test.ts` gain `goal.tsx` and `experience.tsx`. New pins shown failing (edits staged first): the old goal screen from HEAD fails six of the new and moved pins; a `router.replace`, a `supabase` import, a deselect, a changed value order, the gym accent hook, a grid border that moves its content and a second parent for the tiles each fail their own; all restored.

Not proved here: nothing is rendered in a test, so the layout of the grid and the ladder (the line joining the nodes, the 4-pt stop short of each glyph, no gap between rungs, the end-top check, the 112-pt tiles, the one-column switch), the focus on the title, how VoiceOver and TalkBack speak the group and the positions, and the pressed look are device checks (Story 38.1), the weakest phone is 38.6, both in `deferred-work.md`. No `src/dev` or `__DEV__` file was touched (`DesignCheck.tsx` draws `Icon` with named sizes, which the additive `points` prop does not touch, and typecheck covers it), so no DEV bundle request was needed.

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile test` -- expected: all pass, the baseline count plus the new tests
- `pnpm run typecheck`, `pnpm run check:i18n`, `pnpm --filter @gymos/mobile lint` -- expected: pass, warnings not above 73
- `bash scripts/ci-local.sh --only static` then `--only unit` -- expected: PASS per stage (no edits while it runs)
- `uv run .claude/skills/bmad-sprint-planning/scripts/sprint_plan.py validate --status-file _bmad-output/implementation-artifacts/sprint-status.yaml` -- expected: valid

**Manual checks (owner, Story 38.1):** a new member through MA-06 and MA-07 in light and dark, English and French: the grid tiles and their glyphs (the `[ASSUMPTION]` choice), the selected tile, the ladder and its three descriptions (the `[ASSUMPTION]` copy), the French labels and descriptions wrapping; 200% font scale (one column, Continue reachable); VoiceOver and TalkBack reading the title (focused after navigation), the group, "1 of 4" and a rung's description; weakest phone (38.6).
