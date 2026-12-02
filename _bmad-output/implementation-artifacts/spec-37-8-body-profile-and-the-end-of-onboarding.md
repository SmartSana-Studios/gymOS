---
title: '37-8 Body profile and the end of onboarding (MA-27, presentation only)'
type: 'feature'
created: '2026-12-02'
status: 'in-progress'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: 'addb48f2'
context:
  - '{project-root}/_bmad-output/planning-artifacts/epics-mobile-revamp.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-37-context.md'
  - '{project-root}/apps/mobile/AGENTS.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** the body-profile step (`app/onboarding/body-profile.tsx`, 277 lines) is an old-style `ThemedView` and `ThemedText` page: a `subtitle` title, two bare `TextInput`s with a `ThemedText` label above each (no focus ring, no per-field error, nothing named for a screen reader beyond the nearby text), a text-link "Log your first progress entry", one red `#F87171` error line (the same line for an invalid value and for a failed save, silent to a screen reader, never tied to a field), a Save button and a "Skip" link that is a bare `Pressable` with no minimum hit area, in a plain `SafeAreaView` with no scroll and no keyboard avoidance (the keyboard covers Save on a small phone). Opened from Profile it looks the same as in onboarding: no back control, the platform accent instead of the gym's, and a Skip that silently pops the screen. The end of onboarding is a bare `ActivityIndicator` on the theme background while the screen waits for the session to report the member onboarded (a spinner flash, a different ground in light and dark), and after eight seconds a red sentence and a text link. The file is on the hex allowlist.

**Approach:** Story 37.8 of `epics-mobile-revamp.md` (with the Epic 37 intro and rules, DoD-S1 to DoD-S6, EXPERIENCE MA-27, "Accent scope", "Validation timing" and "Launch resolve", DESIGN `launch-mark`, `input` and the Single-question step archetype, and the Epic 36 review lessons) is the source of truth. Five pieces.

1. **`lib/onboardingBodyProfile.ts`** (new, pure, tested): the two field names and their order, the field rule for the shared `lib/fieldValidation.ts` (a non-empty value is acceptable exactly when the unchanged `bodyProfileSchema` accepts what `decimalForSchema` reads from it: `"72,5"` and `"72.5"` alike, an empty field is fine, `"abc"`, `"0"`, `"301"` for the height and `"501"` for the weight are not), `invalidBodyFields` (which of the two fields the schema rejects, for the submit-time check) and the three faces of the screen (`form`, `wait`, `waitTimedOut`) from the two redirect flags. Nothing here reads React, a theme, a service or the network.

2. **MA-27 Body profile**, the Single-question step in the shared `FormFrame` with Save pinned, inside a `SafeAreaView` that takes the top and the sides (the frame applies the bottom inset once), the shape of `profile.tsx` (37.5): in the scrolling body the title "Your body profile" at `headline` as a `header` that takes the screen reader focus after the navigation settles, the helper sentence at `body` in `text-secondary`, the two stacked shared `Input` fields "Height (cm)" and "Starting weight (kg)" (`decimal-pad`, the label always visible and the field's accessible name, "next" on the first and "done" on the second, validated by the shared timing rule: on blur after an edit and on Save, never per keystroke), and the shared tertiary `Button` "Log your first progress entry" that opens the Log entry sheet (the sheet gets the button as its `returnFocusRef`, the additive prop of 36.3). In the pinned area, top to bottom: the failed-save line ("Couldn't save. Check your connection and try again.", warning-toned, glyph plus words, through `LiveAlert`, only while it shows), the shared primary `Button` "Save" (always enabled, the spinner inside with its width unchanged) and the shared tertiary `Button` "Skip" as the text link (44 pt, disabled while saving). An invalid value is the shared `Input` error under the field, "Enter a valid value." in the danger tone with a glyph and words, announced, and focus goes to the first invalid field (height first); a Save with an invalid field does not go to the network. There is no back control and no step progress in onboarding. Opened with `?from=profile` the screen is wrapped in `GymAccentColorProvider` (only then; onboarding keeps the platform accent) and shows the shared `BackControl kind="back"` at the start of a header row (`router.back()`); Save and Skip there still call `router.back()` and never refresh the session or show the wait.

3. **The branded wait** (new shared part `components/BrandedWait.tsx`, prop-only): while `redirecting` the whole screen is `background-dark` in both themes with the launch mark (the same `splash-icon.png` at `LAUNCH_MARK_WIDTH` by `LAUNCH_MARK_HEIGHT` of Story 34.2) centred and static, no spinner and no other element; the mark is decorative and the screen is one element named "Loading" for a screen reader. The status bar is set light while it shows. After the 8 000 ms timeout the sentence ("This is taking longer than expected. Check your connection and try again.", warning-toned, glyph plus words, in a `LiveAlert` so it is spoken) and the shared secondary "Try again" appear under the mark, which does not move; they are drawn inside a dark `ThemeScope` so the words and the button read on the dark ground in a light-theme app. "Try again" calls `goHome()` again, which re-arms the timer. `LaunchOverlay.tsx` is not edited.

4. **Copy.** No new key except the one accessible name of the wait is the existing `common.loading`; the title, helper, labels, "Log your first progress entry", Save, Skip, `errorInvalidInput`, `errorSaveFailed` and `errorRedirectTimedOut` keep their words (`progress.bodyProfile.*`), and the shared `common.tryAgain` is reused. En and fr parity (nothing new to translate).

5. **Closures.** The `#F87171` literal goes and `body-profile.tsx` leaves `eslint/hex-allowlist.json` (it becomes empty). No `deferred-work.md` entry names Story 37.8 (checked by search of `closes_in` and of "37.8", "MA-27" and "body profile"; the Epic 37 context lists none either), and no earlier story of the epic handed anything to this one. The profile-row device check of the epic (that `?from=profile` resolves while the member is fully onboarded) is recorded as a new `deferred-work.md` entry for Story 38.1.

## Boundaries & Constraints

**Always (frozen logic, NFR-030, UX-DR114):** these are the same text after this story, each pinned by a source test (comments aside): `const REDIRECT_TIMEOUT_MS = 8000;`, the timeout effect (`if (!redirecting || isOnboarded) return;`, the `setTimeout(() => setRedirectTimedOut(true), REDIRECT_TIMEOUT_MS)` and its `clearTimeout`, the dependency list `[redirecting, isOnboarded, redirectAttempt]`), `goHome` (the `from === 'profile'` branch with `router.back()` and a return, then `setRedirectTimedOut(false)`, `setRedirecting(true)`, `setRedirectAttempt((attempt) => attempt + 1)`, `await supabase.auth.refreshSession()` and the catch that sets `redirecting` back to false and shows the save-failed error), and in `handleSave` the `getSession` read with the missing-user branch, `getCurrentMember(userId)` with its missing branch (the multi-gym guard), the `bodyProfileSchema.safeParse({ heightCm: decimalForSchema(heightCm), startingWeightKg: decimalForSchema(startingWeightKg) })`, the `members` update of `height_cm` and `starting_weight_kg` by `.eq('id', current.memberId).select('id')` with the zero-row guard (`updateError || !data || data.length === 0`), then `await goHome()`, and the `try`, `catch` and `finally { setSaving(false) }`. The only edits inside `handleSave` and `goHome` are the lines that report an error: `setError(...)` of a sentence becomes the screen's own `failSave()` and the invalid branch reports the invalid fields (the same words), nothing else. The fields are `keyboardType="decimal-pad"` and read through `decimalForSchema` (Story 33.2's comma handling; `decimalInput.ts`, `bodyProfileSchema`, units, the saved columns and values are not touched). No `router.replace('/(tabs)')` and no imperative navigation across the guard boundary exists in the file: the only navigation call is `router.back()`. The Log entry sheet opens and closes as today (`onSaved` and `onClose` both close it). `app/onboarding/_layout.tsx` (the sequencing guard), `plan.tsx`, `profile.tsx`, `goal.tsx`, `experience.tsx`, `language.tsx`, `phone.tsx`, `otp.tsx`, `lockout.tsx`, `LogEntrySheet.tsx`, `lib/decimalInput.ts`, `lib/fieldValidation.ts`, `lib/launchOverlay.ts`, `components/LaunchOverlay.tsx`, `FormFrame.tsx`, `Input.tsx`, `Button.tsx`, `BackControl.tsx`, `LiveAlert.tsx`, `lib/supabase.ts`, `hooks/use-session.tsx`, `services/progress.ts`, `app/(tabs)/profile.tsx` and `components/profile/ProfileTrainingRows.tsx` are read, not edited (byte-identical to HEAD, pinned by `git diff --quiet`).

**Screen rules:** the platform accent in onboarding (never `useGymAccentColor` or the provider there), the gym accent through `GymAccentColorProvider` only when `from === 'profile'` and in no other file of the epic. Tokens only: no hex literal, no physical left or right, no `ThemedText`, `ThemedView`, `Card`, `IconChip`, `TextInput` of the screen's own or MaterialIcons, no literal sentence, copy through locale keys. The scroll view is the frame's with `keyboardShouldPersistTaps="handled"` (a tap on Save works with the keyboard up), the bottom inset is applied once (the frame's pinned area; the safe area takes top, left and right). Every input has its accessible name (the shared `Input` label); the disabled Skip is never opacity alone (the shared button); hit areas: Save at least 48, Skip, "Log your first progress entry" and the back control 44 or 48. The fields stack (one column) at every font scale, so there is nothing to squeeze above 130%, and a long title, helper or button label wraps. Errors are announced: a new invalid message through the field itself (iOS `announce`, Android live region) and once more through `announce` when the same words were already showing and Save is tapped again; the failed save and the timeout sentence through `LiveAlert`. There is no suspended face of its own (the root gate catches a suspended gym; the screen shows its generic save error until then) and no offline face (offline, Save shows the save-failed line and Skip waits on `refreshSession` as today). RTL: only `start` and `end`; the numeric fields are left to the platform's own direction handling and nothing right-to-left is built or tested.

**Weakest phone:** the wait is a static view with one image and no animation; the form keeps one `FormState` and updates it only on change, blur and Save (no per-keystroke work beyond the shared `changeField`); the rules are built once in `useMemo`; the wait component is prop-only and memoised; no `onLayout`, no per-frame work.

**Never:** change what the screen reads or writes, in what order or with what arguments; parse or validate differently (the schema, the comma handling and the units stay); call `refreshSession` in `?from=profile` mode or show the wait there; navigate with `router.replace('/(tabs)')` or `push` anywhere in the file; make a back control or a step progress appear in onboarding; edit the Log entry sheet, the launch overlay, the guard or the Profile row; mount the provider in onboarding; edit `supabase/`, `package.json` or the lockfile; add a dependency; build the Arabic layout; edit the expected value of an existing test or drop or loosen an assertion (a pin whose subject this story deliberately changes is retargeted to a stricter or equal pin, each listed in the notes); push; start another story; close the epic.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| First open, onboarding | arrive from MA-08 | no back, no step progress; the title takes focus; helper; Height and Starting weight empty; "Log your first progress entry"; Save enabled; Skip | N/A |
| Save with both empty | nothing typed | saves `null` and `null` (as today), then the wait | N/A |
| Save, valid | "172" and "68,5" | the spinner inside Save with its width kept; `getSession`, `getCurrentMember`, the update (172 and 68.5), then `goHome` (refresh) and the wait | N/A |
| Invalid value | "abc" or "0" or "301" in Height | on blur after the edit, and on Save: "Enter a valid value." in the danger tone under the field with a glyph; announced; Save does not go to the network; focus goes to the first invalid field | the error clears when an edit makes the value valid |
| Both invalid | both fields bad | both show the line; focus on Height; announced once | N/A |
| Save fails | update errors, zero rows, no member, no session, or an exception | the warning-toned line above Save, announced; the form stays as typed; tapping Save again is the retry | the second tap announces the words again |
| Skip, onboarding | tap Skip | the wait (`goHome`: refresh, then the shared `isOnboarded` flip swaps the group) | a `refreshSession` rejection returns to the form with the save-failed line |
| The wait | `redirecting` | full `background-dark`, the launch mark centred and static, no spinner, no text; one element "Loading" for a screen reader; light status bar | N/A |
| The wait times out | 8 s without the flip | the warning sentence (announced) and "Try again" under the mark; the mark does not move | Try again re-runs `goHome` and re-arms the timer |
| Skip or Save from Profile | `?from=profile` | `router.back()`; no refresh, no wait | N/A |
| Opened from Profile | `?from=profile` | gym accent on the button and focus ring; a back control at the start (`router.back()`) | N/A |
| Log entry sheet | tap "Log your first progress entry" | the sheet opens; saved or closed closes it; focus returns to the button | N/A |
| 200% font scale | font scale 2 | the title, helper and labels wrap, the screen scrolls, Save and Skip stay pinned and reachable | N/A |
| Keyboard up | focused field | Save and Skip stay reachable above the keyboard; a tap on Save works while it is up | N/A |
| Dark, light | any | the form reads from tokens; the wait is `background-dark` in both | N/A |

</frozen-after-approval>

## Code Map

- `apps/mobile/src/lib/onboardingBodyProfile.ts` and `onboardingBodyProfile.test.ts` (new, pure) -- the field names and order, the field rule, `invalidBodyFields`, the face of the screen.
- `apps/mobile/src/components/BrandedWait.tsx` (new, prop-only) -- the branded wait and its timed-out tail.
- `apps/mobile/src/app/onboarding/body-profile.tsx` -- redrawn; the frozen logic is the same text.
- `apps/mobile/src/lib/epic37Screens.source.test.ts` -- `EPIC_37_FILES` gains the two new files; a `Body profile (Story 37.8)` block that scans `body-profile.tsx` itself (it alone may hold the provider); the byte-identical list of the 37.7 block loses `body-profile.tsx` (retargeted, listed in the notes).
- `apps/mobile/src/lib/ui/actionsFields.source.test.ts`, `structure.source.test.ts`, `feedback.source.test.ts` (adopter lists of `FormFrame`, `Input`, `BackControl`, `LiveAlert`) -- the screen joins them; `apps/mobile/eslint/hex-allowlist.json` loses `body-profile.tsx`.
- `docs/decisions.md`, `_bmad-output/implementation-artifacts/deferred-work.md` (follow-ups; the device walk to 38.1, the weakest phone to 38.6), `sprint-status.yaml`.
- Read only, must pass unchanged: `lib/decimalInput.source.test.ts` (the screen keeps its `decimal-pad` fields, the `decimalForSchema` import and call and no bare `Number(`), `lib/hexLiterals.test.ts`, `lib/launchOverlay.test.ts`, the 36.3 pins of the Log entry sheet, the 36 pin on the Profile row, the 37.1 to 37.7 blocks apart from the retarget.

## Tasks & Acceptance

**Execution:**
- [ ] baseline: the mobile suite is green before any edit (count recorded)
- [ ] pure first: `lib/onboardingBodyProfile.ts` and its test (the rule over the unchanged schema: empty, "72.5", "72,5", "abc", "0", "301", "501", "1.234,5", the invalid fields in order, the three faces)
- [ ] `components/BrandedWait.tsx`; `body-profile.tsx` redrawn with `goHome` and `handleSave` as the same text apart from the error reporting
- [ ] tests: the `Body profile (Story 37.8)` block, the retarget, the adopter lists; stage first, then show a new pin fail against the old screen and against mutations (`router.replace('/(tabs)')`, a dropped `refreshSession`, the timeout effect without `redirectAttempt` or without `isOnboarded`, the provider in onboarding, a spinner in the wait, a hex literal, a dropped zero-row guard, `getCurrentMember` dropped, a back control in onboarding)
- [ ] diff the frozen logic of the screen against HEAD
- [ ] `docs/decisions.md` (dated, newest first, no line citations), `deferred-work.md` (follow-ups; device walk to 38.1, weakest phone to 38.6), `sprint-status.yaml` (`37-8` to `review`, one `last_updated` line, the epic stays in-progress), the story notes, one local commit with "37-8" in the subject

**Acceptance Criteria:**
- Given the screen in onboarding, then top to bottom: the title (a header that takes focus), the helper, Height (cm), Starting weight (kg), the tertiary "Log your first progress entry", and pinned Save, then Skip; no back control and no step progress; every field named by its label; the keyboard never hides Save.
- Given an invalid value, then the shared field error (danger tone, glyph and words) shows under it on blur after an edit and on Save, is announced, focus goes to the first invalid field, and Save does not reach the network; a failed save is the warning-toned line above Save, announced; Save is the spinner inside the button with its width kept.
- Given Save or Skip in onboarding, then `refreshSession` is called and the screen waits for the shared `isOnboarded` flip with no imperative navigation; the wait is the launch mark static on `background-dark` with no spinner in both themes; after 8 000 ms the warning sentence and the secondary "Try again" appear and "Try again" re-runs `goHome` and re-arms the timer; a `refreshSession` rejection returns to the form with the save-failed line; a source test pins the 8 000 ms constant, the `redirectAttempt` re-arm, the `isOnboarded` dependency of the timeout effect and that no `router.replace('/(tabs)')` exists in the file.
- Given `?from=profile`, then the screen is wrapped in `GymAccentColorProvider` only then, shows a back control at the start (`router.back()`), and Save and Skip call `router.back()` without a refresh or the wait; the Profile "Body profile" row is unchanged; the device check that it resolves while the member is fully onboarded is recorded in `deferred-work.md`.
- Given the frozen logic, then the write path (`getSession`, `getCurrentMember`, the `bodyProfileSchema` parse over `decimalForSchema`, the `members` update with its zero-row guard, `goHome`) is the same text, pinned.
- Given the shared screen checks, then the file holds no hex literal, physical side, `ThemedText` or literal sentence; it left the hex allowlist (now empty); key parity; the bottom inset applied once; and the device checks (a fresh member finishing by Skip and by Save in light and dark, English and French; the branded wait; airplane mode during the wait for the 8-second sentence and its Try again; Body profile from Profile with the gym accent and the back control; the Log entry sheet opened from here) are recorded in `deferred-work.md`.
- Given `pnpm --filter @gymos/mobile test`, `pnpm run typecheck`, `pnpm run check:i18n`, mobile lint (warnings not above 73), `scripts/ci-local.sh --only static` and `--only unit` and the sprint-status validator, then they pass (static may fail only on the known load-sensitive `scripts/landing-gate` timing tests; rerun once and say so).

## Implementation Notes

(written when the story is built)

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile test` -- expected: all pass, the baseline count plus the new tests
- `pnpm run typecheck`, `pnpm run check:i18n`, `pnpm --filter @gymos/mobile lint` -- expected: pass, warnings not above 73
- `bash scripts/ci-local.sh --only static` then `--only unit` -- expected: PASS per stage (no edits while it runs)
- `uv run .claude/skills/bmad-sprint-planning/scripts/sprint_plan.py validate --status-file _bmad-output/implementation-artifacts/sprint-status.yaml` -- expected: valid

**Manual checks (owner, Story 38.1):** a fresh member finishing onboarding by Skip and by Save, light and dark, English and French; the branded wait (no spinner, the mark static); airplane mode during the wait to see the 8-second sentence and its Try again; Body profile from Profile (gym accent, back control, Save and Skip pop back); the Log entry sheet opened from here; a comma decimal ("68,5") on a French keyboard; 200% font scale; weakest phone (38.6).
