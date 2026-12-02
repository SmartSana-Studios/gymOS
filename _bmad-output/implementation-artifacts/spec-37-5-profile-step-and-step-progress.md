---
title: '37-5 Profile step and step progress (MA-05, presentation only)'
type: 'feature'
created: '2026-12-02'
status: 'in-progress'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: 'f59f78c3'
context:
  - '{project-root}/_bmad-output/planning-artifacts/epics-mobile-revamp.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-37-context.md'
  - '{project-root}/apps/mobile/AGENTS.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** the profile step (`app/onboarding/profile.tsx`, 212 lines) is an old-style `ThemedView` and `ThemedText` page: a bare "←" text for the back control, a per-screen "Step 1 of 4" `small` line above a bar (`components/ui/ProgressSteps.tsx`, 48 lines, which reads the gym accent hook that an onboarding screen must not use and fills with `border` for the empty part), a `subtitle` title, an 80-point photo circle that holds the words "Add photo (optional)" as text inside it (and no avatar for the typed name), a raw `TextInput` with no visible-label link, no accessible name, a hard-coded 16 point size and no autofill hint, an error line in a hard-coded `#F87171` (the file is on the hex allowlist) that is red for a too large photo and for a failed save alike, is not announced on iOS, has no inline name error on blur, and a permission-denied sentence with no way to the settings. Continue is a plain button under the form with no keyboard avoidance and no scroll (at 200% font scale it falls off the screen, and the keyboard covers it). The four screens that show the step each own a copy of the sentence (`onboarding.{profile,goal,experience,plan}.stepIndicator`, each with the total hard-coded as "4"), read by a screen reader as loose text beside a bar it cannot see. Two Epic 32 closure items name this story: `FormFrame` has no `keyboardVerticalOffset` and may double-adjust, and an `Input` error that appears on blur is silent on iOS, where live regions do not exist.

**Approach:** Story 37.5 of `epics-mobile-revamp.md` (with the Epic 37 intro and rules, DoD-S1 to DoD-S6, EXPERIENCE MA-05, "Validation timing", "Keyboard" and the `step-progress` row, DESIGN "Step progress" and "Avatar", and the Single-question step archetype) is the source of truth. Two pieces.

1. **`step-progress`** (UX-DR54), in the same file `components/ui/ProgressSteps.tsx` so `plan.tsx`, `goal.tsx` and `experience.tsx` keep importing it, over a new pure `lib/stepProgress.ts`: four segments 4 high with a gap of 4 and pill caps, `accent-fill` up to step n and `border-strong` after, filling from the start edge (a plain `row`, so right-to-left flips it), with the one label "Step n of 4" above the bar at `body-small` in `text-secondary`, from ONE ICU key `onboarding.stepIndicator` ("Step {{step}} of {{total}}", `step` and `total` placeholders; French "Étape {{step}} sur {{total}}"). The component is one accessible element with the `progressbar` role, `accessibilityValue` min 1, max the total, now the step, and the label as its text; the four segments and the label text are hidden from assistive technology so nothing is read twice; it is not interactive. It reads the platform accent through `useAccent` (never `useGymAccentColor`). The four per-screen keys are removed from both catalogues; because the label now belongs to the component, `goal.tsx`, `experience.tsx` and `plan.tsx` each lose their one `stepIndicator` text line and nothing else (their restyle is 37.6 and 37.7).

2. **MA-05 Profile**, the Single-question step (control-dominant) in the shared `FormFrame` with Continue pinned as its action, inside a `SafeAreaView` that takes the top and the sides (the frame applies the bottom inset once, with a `ScrollView` that keeps taps while the keyboard is up): the shared `BackControl kind="back"` at the start of a header row (`router.back()`, as today); in the scrolling body the step progress ("Step 1 of 4"), the title "Set up your profile" at `headline` (header role), the dominant element, the shared `Avatar` at size 96 (the photo once picked, the first letter of the typed name, else the `user` silhouette in `text-secondary`; the avatar adds nothing to the shared component), centred, tappable as before (the circle opens the picker, hidden from assistive technology because the button beside it is the named control), with "Add photo" as a shared tertiary `Button` under it ("Change photo" and "Remove" once a photo is set; the old "Add photo (optional)" text inside the circle is gone, `addPhoto` becomes "Add photo", `changePhoto` is new), a permission-denied notice above the name field (the shared `PermissionNotice`: its sentence and "Open settings", an addition `[ASSUMPTION]`, neutral and not warning-toned, announced through `LiveAlert`), the shared `Input` for the name (the visible label "Full name" above it, `autoCapitalize="words"`, `autoComplete="name"` and `textContentType="name"` as `[ASSUMPTION]` hints with no logic change), the inline error slot, and Continue pinned (spinner inside with its width unchanged while submitting). Validation follows the one rule through the shared `lib/fieldValidation.ts` (`changeField`, `blurField`, `submitForm`): Continue is disabled only while the trimmed name is empty (and while submitting, as today); a trimmed name over 100 characters shows "Name must be 100 characters or fewer" under the field in the danger tone with the icon and words when the field loses focus after an edit and on a Continue tap, which does not submit, moves focus to the field and announces the error again if it was already showing; a photo too large, an upload that failed and a failed save are warning-toned lines through `LiveAlert` (never red); the write order is untouched. The `#F87171` literal goes and `profile.tsx` leaves the hex allowlist.

3. **The two Epic 32 closure items.** (a) `FormFrame` gains an optional `keyboardVerticalOffset`: absent, the frame is exactly today's (offset 0, the scroll view adjusts its own insets on iOS); given, it is passed to the `KeyboardAvoidingView` and the scroll view's `automaticallyAdjustKeyboardInsets` is switched off, so a screen that declares the offset (one that sits under a navigation header) is adjusted once, never by both. The rule is two pure functions in `lib/ui/formFrameSpec.ts` with tests. (b) `Input` announces its error where live regions do not exist: an additive optional `announceError` (default true) makes the component call `announce()` once when an error appears or its words change, on iOS only (Android keeps its polite live region; one of the two for a given message, the `LiveAlert` rule), through a pure `fieldErrorAnnouncement(platform, enabled, error)` in `lib/ui/inputSpec.ts`; the Log entry sheet, which announces its own submit-time summary, passes `announceError={false}` so its behaviour is the same as today. Profile's edit-in-place name field (36.2) gains the iOS announcement for free.

## Boundaries & Constraints

**Always (frozen logic, NFR-030):** these are the same text after this story, each pinned by a source test (comments aside): `const TOTAL_STEPS = 4;` and `const CURRENT_STEP = 1;`; the picker flow `openPhotoPicker(handlePickPhoto, t)` and the unchanged `lib/photo-upload.ts` (the iOS ActionSheet versus Android Alert split, the 5 MB cap), `pickPhoto(source)` with its three error branches and the `canceled` branch, `setPhotoUri(result.uri)` on success; `handleContinue` keeps its order: the name trimmed and the 100-character check first, `setSubmitting(true)`, `supabase.auth.getSession()`, the no-user failure, `uploadPhoto(userId, photoUri)` only when a photo was picked and its failure, `profileSetupSchema.safeParse({ displayName: trimmedName, photoUrl })` and its failure, then `supabase.from('users').update({ display_name: parsed.data.displayName, photo_url: parsed.data.photoUrl ?? null }).eq('id', userId)` and its failure, then `router.replace('/onboarding/goal')`, a catch that shows the save failure, and `finally` sets `submitting` false; the write goes to `users` and never to `members`. `canContinue` stays `name.trim().length > 0 && !submitting`. `lib/photo-upload.ts`, `app/onboarding/_layout.tsx`, `lib/onboarding-context.tsx`, `lib/supabase.ts`, `hooks/use-session.tsx`, `lib/i18n.ts`, `otp.tsx`, `lockout.tsx` and `phone.tsx` are read, not edited (byte-identical to HEAD). `goal.tsx`, `experience.tsx` and `plan.tsx` change by exactly the removal of their per-screen step line (their logic and everything else are untouched; pinned as a diff of only that line).

**Screen rules:** the platform accent only (no gym accent hook or provider). Tokens only: no hex literal, no physical left or right, no `ThemedText`, `ThemedView`, `Card`, `IconChip` or MaterialIcons, no literal sentence, copy through locale keys with en and fr parity (French is a first draft for a native read). The scroll view is the frame's (`keyboardShouldPersistTaps="handled"`), the bottom inset is applied once (by the frame's pinned area), the photo buttons sit in a wrapping, centred row so they wrap at 200%, a name that is long scrolls inside the single-line field and never clips the avatar or the buttons. Errors speak through `LiveAlert` or `Input`'s own announcement, never a raw `accessibilityLiveRegion` in the screen. Every input has an accessible name (the `Input` label); a disabled Continue is never opacity alone (the shared button). Hit areas: the back control 44 or 48, the avatar circle 96, the tertiary buttons at least 44 high, Continue at least 48.

**Step progress:** `stepProgress(step, total)` clamps the step to 1 through the total, a total below 1 to 1, and rounds fractions down; it returns the segments (`filled` true up to the step) and the accessibility value `{ min: 1, max: total, now: step }`. The component draws exactly `total` segments (four on every screen that uses it), memoised, with no animated value and no per-frame work. It is not shown on MA-01 to MA-04, MA-27 or the gates (a source test pins that only the four screens `profile`, `goal`, `experience` and `plan` import it).

**Never:** change what the profile screen calls, in what order or with what arguments; add a field; make the photo required; write to `members`; touch the photo picker's platform split; mount `GymAccentColorProvider`; edit a service, `supabase/`, `package.json` or the lockfile; add a dependency; restyle `goal.tsx`, `experience.tsx` or `plan.tsx` beyond dropping the step line (37.6 and 37.7); change `FormFrame` for the existing adopters (Renew, Pay for session, Phone and Code keep today's offset-free frame, pinned); build the Arabic layout beyond start and end properties; edit the expected value of an existing test or drop or loosen an assertion (a pin whose subject this story deliberately changes is retargeted to a stricter or equal pin, each listed in the notes); push; start another story; close the epic.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| First paint | arrive from MA-03 (new account) | back control, "Step 1 of 4" over a bar with one filled segment, headline "Set up your profile", the 96-pt silhouette, "Add photo", the name field "Full name" empty, Continue disabled | N/A |
| Type a name | "Amara" | the silhouette becomes the letter "A"; Continue enabled | N/A |
| Name of blanks only | "   " | Continue stays disabled; the avatar stays the silhouette | N/A |
| Pick a photo | picker returns a uri | the photo fills the circle; the button reads "Change photo" and "Remove" appears | N/A |
| Remove | tap Remove | back to the letter or silhouette; "Add photo" | N/A |
| Photo too large | over 5 MB | warning line "Photo must be smaller than 5MB" (announced), no photo set | pick again |
| Upload fails | `uploadPhoto` returns null on Continue | warning line "Photo upload failed. Try again."; stay | retry |
| Permission denied | picker returns permission_denied | neutral notice above the name field with the sentence and "Open settings" (announced); settings opens the app's settings | grant, then pick again |
| Name over 100 | 101 characters after trim | on blur after an edit, and on Continue: danger line "Name must be 100 characters or fewer" under the field with `warning-circle`, announced (iOS through `announce`, Android live region); Continue tap does not submit and focuses the field | an edit that makes it valid clears it |
| Continue with the error already showing | tap | not submitted, focus on the field, the same words announced again | as above |
| Submit | valid name | spinner in Continue, width unchanged; users updated; `router.replace('/onboarding/goal')` | N/A |
| Save fails | getSession gives no user, schema fails, update errors or throws | warning line "Something went wrong. Check your connection and try again." (announced); Continue enabled again | retry |
| Keyboard up | focus the field | the body scrolls; Continue stays above the keyboard; taps on Continue work with the keyboard up | N/A |
| 200% font scale | font scale 2 | title wraps, the label and buttons wrap, the avatar stays 96, the form scrolls, nothing clipped | N/A |
| Right-to-left | any | the bar fills from the start edge; the step label is one message | N/A |
| Screen reader | VoiceOver or TalkBack | back, one progress element "Step 1 of 4" (value 1 of 4), the title as a header, the photo button, the notice if any, the named name field with its error as its hint, Continue; the avatar circle and the four segments are hidden | N/A |
| Step bar elsewhere | MA-06 to MA-08 | the same component with its own step, the one key, no extra line from the screen | N/A |
| `FormFrame` without an offset | Renew, Pay for session, Phone, Code | exactly as before: offset 0, the scroll view adjusts its insets on iOS | N/A |
| `FormFrame` with an offset | a screen under a navigation header | the offset goes to the avoiding view and the scroll view does not also adjust | N/A |
| Field error appears on iOS | `Input` error text set | `announce` once; Android: the live region only; Log entry sheet: unchanged (its own summary) | N/A |

</frozen-after-approval>

## Code Map

- `apps/mobile/src/lib/stepProgress.ts` and `stepProgress.test.ts` (new, pure) -- `stepProgress(step, total)`, `STEP_PROGRESS_SEGMENT_HEIGHT` 4, `STEP_PROGRESS_SEGMENT_GAP` 4.
- `apps/mobile/src/components/ui/ProgressSteps.tsx` -- rewritten as `step-progress` (same export and props).
- `apps/mobile/src/lib/onboardingProfile.ts` and `onboardingProfile.test.ts` (new, pure) -- `NAME_MAX_LENGTH`, `profileNameRules(message)` for `lib/fieldValidation.ts`, `ProfileErrorKind`, `PROFILE_ERROR_KEYS`, `profileErrorTone`, `photoActionKeys(hasPhoto)`.
- `apps/mobile/src/app/onboarding/profile.tsx` -- redrawn; the frozen logic is the same text.
- `apps/mobile/src/app/onboarding/{goal,experience,plan}.tsx` -- the one per-screen step line removed.
- `apps/mobile/src/components/ui/FormFrame.tsx` and `lib/ui/formFrameSpec.ts` (+ test) -- the optional `keyboardVerticalOffset` and its two pure rules.
- `apps/mobile/src/components/ui/Input.tsx`, `lib/ui/inputSpec.ts` (+ test), `components/LogEntrySheet.tsx` -- `announceError`, `fieldErrorAnnouncement`, the sheet opts out.
- `apps/mobile/eslint/hex-allowlist.json` -- `src/app/onboarding/profile.tsx` leaves (the list only shrinks).
- `apps/mobile/src/locales/en.json`, `fr.json` -- `onboarding.stepIndicator` (new, `step` and `total`), the four per-screen keys removed, `onboarding.profile.addPhoto` reworded, `changePhoto` new.
- `apps/mobile/src/lib/epic37Screens.source.test.ts` -- `EPIC_37_FILES` gains `profile.tsx`, `ProgressSteps.tsx`, `lib/stepProgress.ts`, `lib/onboardingProfile.ts`; a `Profile step and step progress (Story 37.5)` block.
- `apps/mobile/src/lib/ui/actionsFields.source.test.ts` -- the `FormFrame` and `Input` adopter lists gain `app/onboarding/profile.tsx`; the frame's `KeyboardAvoidingView` pin is retargeted (its subject, the offset, is deliberately added).
- `docs/decisions.md`, `_bmad-output/implementation-artifacts/deferred-work.md` (both Epic 32 closure items closed here; follow-ups; the device walk to 38.1, weakest phone to 38.6), `sprint-status.yaml`.
- Read only, must pass unchanged: `lib/ui/formFrameSpec.test.ts` (existing cases), `lib/ui/inputSpec.test.ts`, `lib/epic32Review.source.test.ts`, the MA-01 to MA-04 pins of `epic37Screens.source.test.ts`, `lib/hexLiterals.test.ts`, `lib/photoUpload*` tests.

## Tasks & Acceptance

**Execution:**
- [ ] baseline: the mobile suite is green before any edit (count recorded)
- [ ] pure first: `lib/stepProgress.ts`, `lib/onboardingProfile.ts`, the two spec functions of the frame and the input, and their tests
- [ ] locale keys in en and fr (French flagged for a native read); `ProgressSteps.tsx` rewritten; the three other screens drop their step line; `FormFrame` and `Input` additive; `LogEntrySheet` opts out; `profile.tsx` redrawn with the frozen logic as the same text; the hex allowlist entry removed
- [ ] tests: the `Profile step and step progress (Story 37.5)` block in `lib/epic37Screens.source.test.ts`, the retargeted pins; stage first, then show a new pin fail against the old screen and one against a mutation (a changed `update` payload, a write to `members`, a raw `accessibilityLiveRegion`, the step line back in `goal.tsx`)
- [ ] diff the frozen logic of `profile.tsx` against HEAD (the same text apart from the error and name-field calls named above)
- [ ] `docs/decisions.md` (dated, newest first, no line citations), `deferred-work.md` (close the two Epic 32 entries naming 37.5; follow-ups; device walk to 38.1, weakest phone to 38.6), `sprint-status.yaml` (`37-5` to `review`, one `last_updated` line, the epic stays in-progress), the story notes, one local commit with "37-5" in the subject

**Acceptance Criteria:**
- Given the step-progress component, then it draws four segments 4 high with a gap of 4 and pill caps, `accent-fill` up to the step and `border-strong` after, from the start edge, with the one label above at `body-small` in `text-secondary`, from the single key `onboarding.stepIndicator` with `step` and `total`; the four per-screen keys are gone from both catalogues; it is one `progressbar` element with value 1 to the total and the label as its text, the segments are hidden, it is not interactive, and only the four step screens import it.
- Given MA-05, then the dominant element is the 96-pt avatar with the name field under it, under a `headline` title with the shared back control and the step progress; the avatar shows the silhouette while no name is typed, the first letter once typed and the photo once picked; "Add photo", then "Change photo" and "Remove", are tertiary buttons under it; the old text inside the circle is gone.
- Given the validation, then Continue is disabled only while the trimmed name is empty and while submitting; a name over 100 shows its danger error with icon and words on blur after an edit and on Continue, with focus moved and the error announced; too large, upload failed and save failed are warning-toned and announced; a denied permission shows its sentence above the name field with "Open settings"; submitting is a spinner inside Continue with its width unchanged.
- Given the frozen behaviour, then the write goes to `users` (`display_name`, `photo_url`) and never to `members`, the picker's platform split and the 5 MB cap are untouched, and the order (upload, schema check, update, replace to `/onboarding/goal`) is the same text; `lib/photo-upload.ts`, the layout, the context, `supabase.ts` and the other onboarding screens' logic are byte-identical to HEAD.
- Given the Epic 32 closure items, then `FormFrame` takes an optional `keyboardVerticalOffset` (absent: today's frame; given: passed on and the scroll view's own adjustment off) and `Input` announces a new error on iOS once (Android keeps its live region; the Log entry sheet opts out), both through tested pure rules.
- Given DoD-S1 to DoD-S6, then `profile.tsx` has no hex literal and leaves the hex allowlist, nothing physical (start and end only), no `ThemedText`, key parity, the bottom inset applied once, the scroll view keeping taps while the keyboard is up, 200% wrapping without clipping, the platform accent only, and the device checks (a new member added from the dashboard through MA-05 in light and dark, English and French; the photo picker on iOS and Android; the permission-denied line and its settings link; a long name; VoiceOver and TalkBack reading the progress element and the name error; the keyboard over Continue at 200%) are recorded in `deferred-work.md`.
- Given `pnpm --filter @gymos/mobile test`, `pnpm run typecheck`, `pnpm run check:i18n`, mobile lint (warnings not above 73), `scripts/ci-local.sh --only static` and `--only unit` and the sprint-status validator, then they pass (static may fail only on the known load-sensitive `scripts/landing-gate` timing tests; rerun once and say so).

## Implementation Notes

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile test` -- expected: all pass, the baseline count plus the new tests
- `pnpm run typecheck`, `pnpm run check:i18n`, `pnpm --filter @gymos/mobile lint` -- expected: pass, warnings not above 73
- `bash scripts/ci-local.sh --only static` then `--only unit` -- expected: PASS per stage (no edits while it runs)
- `uv run .claude/skills/bmad-sprint-planning/scripts/sprint_plan.py validate --status-file _bmad-output/implementation-artifacts/sprint-status.yaml` -- expected: valid

**Manual checks (owner, Story 38.1):** a new member added from the dashboard (EXPERIENCE Flow 23 "Fresh onboarding") through MA-05 in light and dark, English and French; the photo picker on iOS and Android; the permission-denied line and its "Open settings" link; a 100-plus character name (the error on blur and on Continue, spoken on both platforms); VoiceOver and TalkBack reading the "Step 1 of 4" progress element once (and whether iOS adds a percentage after the label); Continue above the keyboard at 200% font scale on both platforms (and whether the frame needs a `keyboardVerticalOffset` anywhere); weakest phone (38.6).
