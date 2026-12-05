---
title: '36-3 Log entry sheet (sheet-log-entry: MA-15 Log, MA-12 Log progress entry, MA-27 in Epic 37)'
type: 'feature'
created: '2026-12-02'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '732846d7'
context:
  - '{project-root}/_bmad-output/planning-artifacts/epics-mobile-revamp.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-36-context.md'
  - '{project-root}/apps/mobile/AGENTS.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** `components/LogEntrySheet.tsx` (328 lines) is a hand-rolled `Modal` page sheet drawn with `ThemedText`, `ThemedView`, raw `TextInput`s, a bare `Pressable` for Close (no 44 pt hit area), two text-only photo buttons, one red hex literal (`#F87171`, a hex-allowlist entry) and one shared `error` string for three different things. It lists the six numeric fields in one flat column with no section, shows a failed save and a bad value in the same red line, has no helper under a disabled Save, no toast, and Save scrolls away with the form and is covered by the keyboard. The Epic 32 closure review carried three shared-component gaps into this story: a `BottomSheet` that holds a field is not covered by the keyboard, a toast raised while a sheet is open is not seen, and `BackControl` has no disabled look for the save in flight.

**Approach:** Story 36.3 of `epics-mobile-revamp.md` (with the Epic 36 intro and DoD-S1 to DoD-S6) is the source of truth for every acceptance criterion; `EXPERIENCE.md` "Log entry sheet" and `DESIGN.md` `sheet-log-entry` are the design source. The sheet keeps its three props and every line of its save logic and is rebuilt over the shared `BottomSheet` (Story 32.11) with the shared `Input`, `Button`, `Banner`, `SectionHeader` and `PermissionNotice`. Three additive props on `BottomSheet` (`fullHeight`, `avoidKeyboard`, `footer`), a disabled look on `BackControl`, a `flush` prop on `SectionHeader` and the one shared `ToastHost` mounted at the root close the closure items. Pure rules go to `lib/logEntryForm.ts` and `lib/ui/sheetSpec.ts` with tests.

## Boundaries & Constraints

**Always:** `services/progress.ts`, `lib/photo-upload.ts`, `lib/offline-sync-context.tsx` and `lib/decimalInput.ts` are not edited (pinned byte-identical to HEAD in `epic36Screens.source.test.ts`). The sheet keeps `visible`, `onClose`, `onSaved` and is route-agnostic; it gains one optional prop `returnFocusRef`. Kept as the same text and pinned: `clientEntryId` stable across retries and regenerated in one place only (`reset()`, after a successful save and on Close), `logProgressEntry(fields, clientEntryId)` online, `queueOfflineProgressEntry(fields, clientEntryId)` offline, the "at least one value, note or photo" rule (`hasAnyField`), `decimalForSchema` for every numeric field, the note trimmed to `null` when blank, the photo picked through `openPhotoPicker` and `pickPhoto`, Close ignored while saving and discarding what was typed. No date field, no new field, no back-dating. Tokens only (no hex, no `rgba`), start and end only, copy through locale keys with `en` and `fr` parity, no `ThemedText`, `ThemedView`, `MaterialIcons` or `Modal` in the rewritten files. Hex allowlist only shrinks. No test is added that claims to render the sheet (the suite has no renderer): proof is pure functions and source reading. Weakest phone: no per-frame JavaScript, no list.

**Shared files (additive only, none changes a caller that does not pass the new prop):** `components/ui/BottomSheet.tsx` gains `fullHeight` (asks for 90% of the window and may shrink, `sheetSize`), `avoidKeyboard` (`KeyboardAvoidingView`, `sheetKeyboardBehavior`: padding on iOS, height on Android) and `footer` (pinned under the scrolling body, carrying the bottom inset so it is added once); `lib/ui/sheetSpec.ts` gains `sheetSize`, `sheetKeyboardBehavior` and `SHEET_EXIT_MS`; `components/ui/BackControl.tsx` draws its glyph in `text-tertiary` when `disabled`; `components/ui/SectionHeader.tsx` gains `flush` (no horizontal padding, for a host that already insets by `screen-margin`: lesson "host and child must not both add the same inset").

**Layout and behaviour:**
- Title "Log progress" in the sheet's header (`heading`, role `header`, focus moves to it on open, from `BottomSheet`), Close `x` at the end edge (`BackControl` 44/48 pt), the grabber with its dismiss action; the background is hidden from assistive tech while it is open; focus returns to the opener when `returnFocusRef` is passed.
- Fields in order, each a shared `Input` with its label above and the unit inside the label: Weight (kg) full width; `SectionHeader` "Measurements" (`progress.screen.measurementsTitle`, `flush`); Waist, Chest, Hips, Arms, Thighs (cm) in two columns with a 12 gap when the window is wider than 360 pt and the font scale is at most 130% (`measurementColumns`), otherwise one column; Note (multiline, three lines, placeholder "How are you feeling?"); Photo. Every numeric field uses the decimal keypad (one `keyboardType="decimal-pad"` in the file; the Story 33.2 count of three fields stays three).
- Photo (`LogEntryPhotoField`, props only): label "Photo"; no photo: a compact secondary "Add photo" opening the existing picker; with a photo: a 72 pt thumbnail (`sm` radius, one accessible name "Photo added") with "Change photo" and "Remove photo" as compact tertiary buttons beside it, under it above 130% font scale (`photoActionsStack`). Permission denied is the shared `PermissionNotice` with "Open settings"; too large and upload failed keep their existing keys as one inline line with a `warning-circle` and words.
- Save and Cancel: "Save entry" (primary `Button`) is pinned in the sheet footer above the keyboard; disabled with the persistent helper "Add at least one value or a photo" under it (also its accessibility hint) while nothing is typed; while saving it shows its spinner with its width locked, Close, the scrim, the swipe, the grabber and Cancel are inert (`closeDisabled`). Cancel is a tertiary button at the end of the form and, like Close, discards the typed values.
- Errors: values the entry schema refuses (`invalidEntryFields`, which asks the same `logProgressEntrySchema` and the same `decimalForSchema` the service uses) are caught before anything is sent: each refused field shows "Check the values you entered and try again." as the `Input` danger error (icon plus words, linked as its hint), the message is announced, focus moves to the first refused field, and an edit clears the error under that field only. A failed save (online `success: false`, a thrown error) shows "Couldn't save your entry. Check your connection and try again." as a warning `Banner` in the footer above Save with every typed value kept; the offline queue refusing the entry (which the pre-check should make unreachable) shows the invalid-values line in the same banner.
- Online and offline: online success resets, calls `onSaved()` (the host closes and refetches as today) and in the same tick raises the toast "Entry saved" through `useToast()`; offline success calls `onSaved()` and raises no toast (the host's pending-sync banner is the confirmation, NFR-033).

**Closure items (Epic 32 review, `closes_in: Story 36.3`):** (1) keyboard: `BottomSheet` takes `avoidKeyboard` and `fullHeight`, `footer`; the Log entry sheet uses all three; pure `sheetSize` and `sheetKeyboardBehavior` are tested; the on-device result is a Story 38.1 check. (2) toast while a sheet is open: the sheet is a `Modal` above the toast layer, so the rule is written down and tested (`SHEET_EXIT_MS` against `toastDurationMs`): a sheet that confirms closes itself and raises the toast in the same tick, which outlives its exit; a failure the member must read while the sheet stays open is a `Banner` inside the sheet; the one shared `ToastHost` (Story 32.10, until now mounted only on the design check page) is mounted once in `app/_layout.tsx` so `useToast().show` works on every route. (3) `BackControl` disabled look: `text-tertiary` glyph and `accessibilityState.disabled`.

**Hosts:** Profile (`profile.tsx`, `ProfileTrainingRows`) and onboarding Body profile keep their calls unchanged. Progress (`app/progress/index.tsx`) passes `returnFocusRef` for its header "Log" control (its other opener, the empty-state `Button`, has no ref support; Profile's `ListRow` has none either: recorded in `deferred-work.md`, closed by the stories that rebuild those openers).

**Keys:** new in `en.json` and `fr.json` with parity: `progress.logEntry.saved` ("Entry saved", `[ASSUMPTION: copy]`), `progress.logEntry.saveHelper`, `progress.logEntry.photoLabel`, `progress.logEntry.photoAdded`. Existing keys reused unchanged: the title, the six labels, the note label and placeholder, Add, Change and Remove photo, Save, both error lines, the three photo error lines, `progress.screen.measurementsTitle`, `common.cancel`, `checkin.openSettings` (inside `PermissionNotice`). French is flagged for a native read.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Columns | width 361, 390, 412 at scale 1 to 1.3 | two columns | N/A |
| Columns, narrow | width 290, 320, 360 | one column | N/A |
| Columns, large font | scale 1.31, 2, any width | one column | N/A |
| Nothing typed | all empty, no photo | Save disabled, helper shown and read as its hint | N/A |
| Valid | weight "72.5", waist "80,5" | no refused field, the service is called | N/A |
| Refused values | "abc", "0", weight 501, waist 301, arms 151, "1.234,5", "-5" | each such field shows the danger error, first one focused, nothing sent | announced |
| Note | 1001 characters (trimmed) / exactly 1000 | refused / accepted | N/A |
| Note only blank | "   " | not a typed field, Save stays disabled | N/A |
| Online save fails | `success: false` or a throw | warning banner above Save, values kept, the same `clientEntryId` on retry | N/A |
| Online save succeeds | `success: true` | reset, `onSaved()`, then toast "Entry saved" | N/A |
| Offline save | `isConnected` false, queued | reset, `onSaved()`, no toast | queue refusal shows the banner |
| Saving | in flight | Save spinner, Close, scrim, swipe, grabber and Cancel inert; Android back ignored | N/A |
| Close or Cancel idle | typed values | values discarded, `onClose()` | N/A |
| Photo | none / set | "Add photo" / thumbnail with Change and Remove | N/A |
| Photo permission denied | picker returns `permission_denied` | `PermissionNotice` with Open settings | other errors one inline line |
| Photo actions at 200% | scale > 1.3 | the two actions under the thumbnail | N/A |
| Picker failure | `permission_denied`, `too_large`, `read_failed`, other | the three problems, anything else is upload failed | N/A |
| Sheet height | window 800 | full-height asks 720 and may shrink; content-height keeps `maxHeight` 720 and never shrinks | N/A |
| Keyboard behaviour | ios / android | padding / height | N/A |
| Toast against exit | any message | toast stays at least 5 s, the sheet's exit takes 180 ms | N/A |
| Existing behaviour | the three props, the two services, the picker, the id rule | unchanged | unchanged |

</frozen-after-approval>

## Code Map

- `apps/mobile/src/components/LogEntrySheet.tsx` (328 lines) -- rebuilt over `BottomSheet`; the save logic as the same text.
- `apps/mobile/src/components/LogEntryPhotoField.tsx` -- new, props only.
- `apps/mobile/src/lib/logEntryForm.ts` -- new, pure (`measurementColumns`, `invalidEntryFields`, field order, `photoErrorOf`, `photoActionsStack`, the photo error keys); `logEntryForm.test.ts` written first.
- `apps/mobile/src/lib/ui/sheetSpec.ts` (+ `sheetSpec.test.ts`) -- `sheetSize`, `sheetKeyboardBehavior`, `SHEET_EXIT_MS`.
- Shared files, additive: `components/ui/BottomSheet.tsx`, `components/ui/BackControl.tsx`, `components/ui/SectionHeader.tsx`.
- `apps/mobile/src/app/_layout.tsx` -- mounts the one `ToastHost` around the navigator.
- `apps/mobile/src/app/progress/index.tsx` -- `returnFocusRef` for the header Log control (two lines); `app/(tabs)/profile.tsx` and `app/onboarding/body-profile.tsx` unchanged.
- `apps/mobile/src/locales/en.json`, `fr.json`; `apps/mobile/eslint/hex-allowlist.json` (the `LogEntrySheet.tsx` entry goes: 16 to 15).
- Tests retargeted, never weakened: `lib/epic36Screens.source.test.ts` (the frozen list less `LogEntrySheet.tsx`, plus the four files the sheet calls; its logic is now pinned as text), `lib/ui/structure.source.test.ts` (the old "keeps the existing Modal sheet" pin becomes "is a BottomSheet", the `BackControl` glyph pin gains the disabled form), `lib/ui/feedback.source.test.ts` and `lib/ui/actionsFields.source.test.ts` (adopter lists). New: the "Log entry sheet (Story 36.3)" block in `epic36Screens.source.test.ts`, `lib/logEntryForm.test.ts`, the sheet rules in `sheetSpec.test.ts`, the `BottomSheet` additive-prop pins in `structure.source.test.ts`.

## Tasks & Acceptance

**Execution:**
- [x] `lib/logEntryForm.ts` and `lib/ui/sheetSpec.ts` additions with tests -- FIRST, every matrix row; green before the UI moves
- [x] shared additive changes (`BottomSheet`, `BackControl`, `SectionHeader`) with their pins
- [x] `components/LogEntryPhotoField.tsx`, `components/LogEntrySheet.tsx`, `app/_layout.tsx`, `app/progress/index.tsx`, `locales/*.json`, `eslint/hex-allowlist.json`
- [x] retarget the source tests listed, extend `epic36Screens.source.test.ts`; stage first, then show one new test fail against the old sheet and one pure rule fail against a regression
- [x] `docs/decisions.md` (dated entry, newest first, no line citations), `deferred-work.md` (the three closure items marked CLOSED, device checks to 38.1, weakest phone to 38.6, the two opener refs, the French read), `sprint-status.yaml` (`36-3` to `review`, one `last_updated` line), the story notes, one local commit with "36-3" in the subject
- [x] DEV bundle requested from Metro after the last edit (`BottomSheet.tsx` holds a `__DEV__` block)

**Acceptance Criteria:**
- Given the sheet opens from Progress or Profile, when it renders, then it is the shared full-height `BottomSheet` with the title as its header, Close at the end edge and the fields in the specified order with visible labels, the measurements in two columns only above 360 pt and up to 130% font scale.
- Given nothing is typed, when the member looks at Save, then it is disabled with the persistent helper under it; given a value or a photo, then it is enabled and pinned above the keyboard.
- Given a value the schema refuses, when Save is pressed, then nothing is sent, each refused field shows the danger error, focus goes to the first and the message is announced; given a failed save, then a warning banner shows and every typed value and the same `clientEntryId` are kept.
- Given a successful online save, then the sheet closes, the host refetches and the toast "Entry saved" is raised after `onSaved()`; offline, the entry is queued, the sheet closes and no toast is raised.
- Given the logic files (`services/progress.ts`, `lib/photo-upload.ts`, `lib/offline-sync-context.tsx`, `lib/decimalInput.ts`), when diffed against HEAD, then they are identical, and the save logic of the sheet is pinned as text.
- Given the rewritten files, when scanned, then none holds a hex or `rgba`, a physical side, `ThemedText`, `ThemedView`, `MaterialIcons`, `Modal` or a literal sentence.
- Given `pnpm --filter @gymos/mobile test`, `pnpm run typecheck`, `pnpm run check:i18n`, mobile lint (warnings not above 73), `scripts/ci-local.sh --only static` and `--only unit` and the sprint-status validator, then they pass with at least 3705 tests (static may fail only on the known load-sensitive `scripts/landing-gate` timing tests; rerun once and say so).

## Implementation Notes

Built in one pass: the pure rules first (`lib/logEntryForm.ts`, `sheetSpec.ts` additions), then the three shared additive changes, the photo field, the sheet, the root `ToastHost` and the locale keys, then the tests. Honest ordering note: the code was written before this spec was committed, and the spec was then written and committed as the frozen intent with the code left uncommitted; the implementation commit follows it. Real sizes, before to after: `components/LogEntrySheet.tsx` 328 to 290 lines, plus the new `LogEntryPhotoField.tsx` (76) and `lib/logEntryForm.ts` (91). Mobile suite 3705 to 3743 tests, 124 to 126 files; typecheck, `check:i18n` (707 keys, parity) and lint (73 warnings, baseline 73) pass.

Deviations and judgment calls (none needs the owner before the device pass; all four in `deferred-work.md`): (1) Cancel is at the end of the scrolling form, not in the pinned footer, so the keyboard does not leave a small phone with a sliver of form; (2) the same invalid-values line shows under every refused field; (3) the sheet raises "Entry saved" itself, so every host (Profile, Progress, the Epic 37 onboarding host) gets it; (4) focus return is wired only for Progress's header Log control, because the empty-state `Button` and Profile's `ListRow` cannot take a ref (recorded for 36.5 and a Profile opener story). `SectionHeader` gained `flush` because the sheet already insets by `screen-margin` (the Epic 35 lesson "host and child must not both add the same inset"). The toast confirmation is raised after `onSaved()` in the same tick; the `ToastHost` had only been mounted on the design check page, so it is now mounted once in `app/_layout.tsx`.

Retargeted pins, none weakened: `epic36Screens.source.test.ts` (the frozen list lost `LogEntrySheet.tsx`, whose logic is now pinned as text, and gained the four files it calls), `ui/structure.source.test.ts` (the Modal pin became "is a BottomSheet"; the `BackControl` glyph pin gained the disabled form), `ui/feedback.source.test.ts` and `ui/actionsFields.source.test.ts` (adopter lists). New tests shown failing once against the old behaviour: the old `LogEntrySheet.tsx` from HEAD fails nine assertions of `epic36Screens.source.test.ts`, and a `sheetSize` regression (`flexShrink` 0 for the full-height sheet) fails the sheet-rule test; edits were staged first.

`BottomSheet.tsx` holds a `__DEV__` block and was edited, so the DEV bundle was requested from Metro after the last code edit: HTTP 200, 18.99 MB. No `src/dev` file was touched. Device checks to Story 38.1 and the weakest-phone question to 38.6 (`deferred-work.md`), French for a native read.

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile test` -- expected: all pass, at least 3705 tests
- `pnpm run typecheck`, `pnpm run check:i18n`, `pnpm --filter @gymos/mobile lint` -- expected: pass, warnings not above 73
- `bash scripts/ci-local.sh --only static` then `--only unit` -- expected: PASS per stage (no edits while it runs)
- `uv run .claude/skills/bmad-sprint-planning/scripts/sprint_plan.py validate --status-file _bmad-output/implementation-artifacts/sprint-status.yaml` -- expected: valid

**Manual checks (owner, Story 38.1):**
- Open the sheet from Profile ("Log progress entry") and from Progress ("Log"); save online (the toast, the host refetch); save in airplane mode (the sheet closes, the pending-sync banner on Progress); try Save with nothing typed (disabled, helper); a bad value (the field error, focus on the first); deny and allow photo permission ("Open settings"); with the keyboard open on iOS and Android, Save stays above it and the focused field is visible; the measurements in two columns at 390 pt and one at 320 pt and at 200% font scale; both themes; English and French; the toast is visible on Progress and on Profile after the sheet closes; focus returns to the Log control on Progress with a screen reader.
