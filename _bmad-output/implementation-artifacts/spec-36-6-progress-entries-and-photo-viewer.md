---
title: '36-6 Progress entries and photo viewer (MA-28 "Divided list with summary line", MA-29 "Photo viewer")'
type: 'feature'
created: '2026-12-02'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: 'efca7fcc'
context:
  - '{project-root}/_bmad-output/planning-artifacts/epics-mobile-revamp.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-36-context.md'
  - '{project-root}/apps/mobile/AGENTS.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** `app/progress/entries.tsx` (303 lines) and `app/progress/photo/[id].tsx` (200 lines) are the last two Progress screens still in the old look. Entries: a text arrow for Back (no 44 pt target), `ThemedText` and `ThemedView`, a spinner for the first load, a bordered "card" for the failed load, a bordered box for the offline line, a red hex (`#F87171`) for Delete, which is a small text with a 24 pt target, no summary of how many entries there are, no per-row spinner, no skeleton, a centred sentence for the empty list, and one raw `toLocaleDateString` (the last one in the Progress area, ceiling entry for 36.6). Delete is disabled visually only for its own row while it runs (another row looks live although its tap is ignored). Photo viewer: a text arrow for Back, the photo in a `flex: 1` box (it takes all the height and pushes the switch row to the bottom), an unthemed `Switch` under a hand-rolled row, a red hex error, no label that names the photo or its date.

**Approach:** Story 36.6 of `epics-mobile-revamp.md` (with the Epic 36 intro and DoD-S1 to DoD-S6) is the source of truth; `EXPERIENCE.md` MA-28 and MA-29 and `DESIGN.md` (archetypes "Divided list with summary line" and "Photo viewer", "Destructive text action", "Photo loading") are the design source. Both screens keep their data flow, their calculations, every service call and the destructive and sharing logic as the same text, and are redrawn on the shared Epic 32 components: `BackControl`, `Text`, `Banner`, `ErrorFace`, `EmptyState`, `Skeleton`, `ListRow`, `RefreshRow`, `SwitchRow`. Small pure rules go to a new `lib/progressEntriesView.ts` and to `lib/largeFontLayout.ts` with tests. The 36.5 hand-off "thumbnail dates" is honoured: the photo viewer names the photo by the same date the grid thumbnail uses (the entry's logged date).

## Boundaries & Constraints

**Always:** presentation only (NFR-030). `services/progress.ts`, `lib/photo-upload.ts`, `lib/offline-sync-context.tsx`, `lib/decimalInput.ts`, `lib/progressFormat.ts` stay byte-identical to HEAD (already pinned). Entries keeps as the same text: the `requestIdRef` and `isCurrent()` guard, `isMountedRef`, the load order (session, `getCurrentMember`, offline then `getCachedProgressPayload`, online `loadProgressScreenData`, cache fallback, catch), `deleteProgressEntry(entryId)` with its error alert and the local filter on success, the confirm alert (`deleteConfirmTitle`, `deleteConfirmBody`, destructive `deleteConfirmAction`, then Cancel), the guard `!isConnected || deletingId` that ignores a tap, newest-first order (`[...entries].reverse()`), the field names without values (`summarizeEntry`, moved as the same text into `lib/progressEntriesView.ts`) and the back handler `router.canGoBack() ? router.back() : router.replace('/progress')`. The viewer keeps as the same text: the route params `id`, `photoPath`, `sharedWithCoach` and `sharedWithCoach === '1'` (default private), `getProgressPhotoSignedUrl(photoPath)` with its `cancelled` guard and the no-`photoPath` guard, the render-time reset on a changed `photoPath`, the optimistic flip with revert and the pending guard in `handleToggleShared` (`setProgressPhotoSharing(id, !previous)`), the signed URL is never persisted, logged or stored beyond component state, the back handler (same fallback). Wording stays "delete", never "permanently". No engagement or streak code, no `BottomTabInset` (`engagementGate.test.ts` assertions for both files pass unchanged). No new route, no new dependency, no connectivity read added to the viewer (it does not call `useOfflineSync` today: the offline banner and disabled switch are not built, recorded in `deferred-work.md` as a follow-up `[verify in code first; absent, therefore not built]`). Tokens only (no hex, no `rgba`), start and end only, copy through locale keys with `en` and `fr` parity (French flagged for a native read), no `ThemedText`, `ThemedView` or `MaterialIcons`, no emoji. `eslint/hex-allowlist.json` only shrinks: `src/app/progress/entries.tsx` and `src/app/progress/photo/[id].tsx` go (14 to 12). The entry date goes through `formatShortDate` (Story 33.1), so the raw call in `entries.tsx` goes and `localeFormat.source.test.ts` drops its `app/progress/entries.tsx` ceiling (total eight to seven). No test claims to render a screen (the suite has no renderer). Suspended keeps today's generic error (a failed load, no neutral wording).

**Cross-screen route param (the one change to Story 36.5's text):** the grid passes one extra, optional route param `loggedAt` (the entry's logged date, ISO string) next to the three existing ones, so the viewer can carry a date label. The three existing params keep their name, type and meaning (`sharedWithCoach` still `'1'` or `'0'`). The viewer works without `loggedAt` (a restored route, a deep link): it then labels the photo without a date. `ProgressPhotos` passes it through `PhotoDisplay.loggedAt` and `onOpen`'s fourth argument; the 36.5 pins on the push text and on `onOpen` are retargeted, not weakened.

**MA-28 layout (top to bottom, "Divided list with summary line", UX-DR138):**
- Title row: `BackControl` (back, 44/48 pt) at the start, the title "All entries" in `headline`, `accessibilityRole="header"`; never inside a skeleton.
- Under it: the shared warning `Banner` "You're offline. Reconnect to delete entries." while `!isConnected` (announced once).
- Summary line in `body`, `text-secondary`: "14 entries, newest first" (`progress.entries.summary`, i18next plural `_one` and `_other`, the count as a parameter); with no entry it is absent (the empty state speaks).
- Rows (`ListRow`, non-pressable, divided, 56 pt minimum): the entry date at the start as the title (`formatShortDate`), the field names (no values) as the `meta` line, and at the end the Delete action: `trash` glyph plus "Delete" in `status-danger-text`, no container, 44 high (48 on Android through `hitSlopFor`), a `button` with the label "Delete entry from {{date}}" (the label replaces the children for a screen reader, so the date is in it). Above 130% font scale (`entryRowStacks`) Delete drops under the date and the field names at the start edge (`stackTrailing`), so the field names keep the row width. The row is one memoised component with primitive props and one stable delete handler (weakest phone); the list is a `FlatList` as before.
- Delete states (`deleteStateOf`): enabled; disabled (offline, or another delete running): label and glyph in `text-tertiary`, `accessibilityState.disabled`, taps ignored; deleting (this row): the glyph is replaced by a small spinner in `text-secondary`, the row is `busy` and not pressable.
- States (`screenStateOf`): first load is a `SkeletonGroup` of a summary line and five rows shaped like the rows (the title row and the banner stay outside it; later loads keep the rows, a refocus never blanks them); a failed load with nothing to show is the `ErrorFace` ("Couldn't load your entries", the existing sentence as the body, "Try again" which keeps the face up with its spinner while it retries); an empty list is the `EmptyState` (the 48 pt `chart-line` glyph, no stock image, a title, the existing sentence `progress.entries.empty`, no action); pull to refresh (`RefreshControl`, the same `loadEntries(true)`) and the visible "Refresh" row (`RefreshRow`, UX-DR163) as the list footer in the content and empty states.

**MA-29 layout ("Photo viewer", UX-DR139):**
- Title row: `BackControl` (same fallback) at the start, the title "Progress photo" in `title`, a header. It is above the photo, never over it.
- One `ScrollView` (so the switch row stays reachable at 200% font scale or in landscape): the photo box, then the switch row, then the error line.
- Photo box: the full content width, height `photoBoxHeight(windowHeight)` (60% of the window height, the "at most 60%" bound; the photo is `contain`ed inside it, letterboxed), background `surface`, `lg` radius, `overflow: hidden`, no zoom. Loading: one 24 pt `ActivityIndicator` in `text-secondary` centred in the box (the one accepted non-skeleton load; 24 pt on Android, the platform's small size on iOS, which is 20 pt, recorded). Image error or no signed URL: the existing `photoDetail.errorLoadFailed` sentence in `body-small`, `text-secondary`, centred in the same box. The `Image` has role `image` and the label "Progress photo, {{date}}" (the date by `formatShortDate`), or "Progress photo" when no `loggedAt` arrived. `photoViewerState` is the three-way rule the screen already had (`loading`, `ready`, `failed`).
- Share row: the shared `SwitchRow` (label "Share with coach" at the start, helper `progress.photoDetail.shareDescription`, switch at the end), disabled while the write is pending, 56 pt minimum, whole row the target. On failure the existing line `photoDetail.errorToggleFailed` under the row with a `warning-circle` glyph, `body-small` in `status-danger-text` (announced politely); the switch has already reverted.
- Progress refetches on focus (unchanged), so the lock badge on the grid follows the toggle.

**Keys:** new, with `en` and `fr` parity: `progress.entries.summary_one`, `summary_other`, `emptyTitle`, `errorLoadTitle`, `deleteLabel` ("Delete entry from {{date}}"); `progress.photoDetail.title`, `photoLabel` ("Progress photo, {{date}}"), `photoLabelUndated`. Reworded in place (same key, no other reader): `progress.entries.errorLoadFailed` loses its first sentence ("Check your connection and try again." under a title that already says what failed). `common.refresh`, `common.tryAgain`, `common.loading`, `engage.updatedAt` reused. No copy is concatenated: values go in as parameters.

**Pure rules (tests, written first):** in `lib/progressEntriesView.ts` (pure; its one import is a type import): `summarizeEntry(entry, t)` (same text as the screen's, same output), `entriesNewestFirst(entries)` (a reversed copy, the input untouched), `deleteStateOf({ isConnected, deletingId, rowId })` (`deleting` for the row that runs, `disabled` for every row while offline or while another delete runs, else `enabled`), `photoBoxHeight(windowHeight)` (`PHOTO_BOX_MAX_RATIO` 0.6 of the window, rounded, never negative), `photoViewerState(loading, signedUrl)` (`loading` while loading, `ready` with a url, else `failed`), `validLoggedAt(value)` (the string back when it parses to a date, else null). In `lib/largeFontLayout.ts`: `entryRowStacks(fontScale)` (above `FONT_SCALE_STACK`, not at it).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| First load | loading, nothing shown | back and title row, skeleton of summary and rows | N/A |
| Reload on focus or refresh | loading with rows shown | rows stay, no skeleton; pull shows the system spinner | N/A |
| Load fails, nothing cached | `loadError` | `ErrorFace`, "Try again" shows its spinner | announced |
| Entries | 14 entries | summary "14 entries, newest first", rows newest first | N/A |
| One entry | 1 entry | "1 entry, newest first" (the `_one` form; French likewise) | N/A |
| No entry | zero | `EmptyState` with glyph, title, sentence; no summary | N/A |
| Delete tap | online, nothing running | confirm alert; confirm: that row spins, soft delete, row leaves; Cancel: nothing | delete error: the existing alert |
| Delete while another runs | `deletingId` set | every row's Delete disabled, the running one shows its spinner | N/A |
| Offline | `!isConnected` | warning banner, every Delete disabled, list readable from cache | N/A |
| Large font | scale above 1.3 | Delete drops under the date and field names | N/A |
| Photo opens | shared / private | photo contained in the box, switch reflects `sharedWithCoach` | N/A |
| Photo loading | URL pending | 24 pt spinner centred in the box | N/A |
| Photo fails | no URL or image error | the failure sentence in the same box | N/A |
| Toggle | tap | switch flips at once and is disabled while the write runs | failure: revert, error line under the row |
| No `loggedAt` | restored route | photo labelled "Progress photo" with no date | N/A |

</frozen-after-approval>

## Code Map

- `apps/mobile/src/app/progress/entries.tsx` (303 lines) -- loses the old JSX, the `StyleSheet`, `formatEntryDate`, `summarizeEntry` and every hex literal; keeps the load flow, the delete flow and the guards as the same text; composes the pieces; adds `retrying`, `refreshing` and `updatedAt` state.
- `apps/mobile/src/app/progress/photo/[id].tsx` (200 lines) -- same: keeps the signed-URL effect, the reset-on-param-change, the toggle logic as the same text; composes `ProgressPhotoFrame`, `SwitchRow` and the error line.
- `apps/mobile/src/components/progress/` -- new, props only: `ProgressEntryListRow.tsx` (memoised row with the Delete action; not named `ProgressEntryRow`, which is the service's type), `ProgressEntriesSkeleton.tsx`, `ProgressPhotoFrame.tsx`; `progressStyles.ts` gains the shared styles; `ProgressPhotos.tsx` passes `loggedAt` (additive, 36.5 retarget).
- `apps/mobile/src/lib/progressEntriesView.ts` and `progressEntriesView.test.ts` -- new, pure.
- `apps/mobile/src/lib/largeFontLayout.ts` and `largeFontLayout.test.ts` -- `entryRowStacks`.
- `apps/mobile/src/app/progress/index.tsx` -- `photoDisplays` carries `loggedAt`, `openPhoto` passes it as the fourth param (the one text change in the Progress screen).
- `apps/mobile/src/lib/epic36Screens.source.test.ts` -- the piece list and the file list grow; a "Progress entries and photo viewer (Story 36.6)" block; retarget the 36.5 pins on the push text and the thumbnail `onOpen`; the hex-allowlist pin tightens to 12.
- `apps/mobile/src/lib/localeFormat.source.test.ts` -- remove the `app/progress/entries.tsx` ceiling, total seven.
- `apps/mobile/src/lib/ui/feedback.source.test.ts`, `structure.source.test.ts` -- adopter lists gain the two screens and the skeleton (additive).
- `apps/mobile/eslint/hex-allowlist.json` -- remove the two entries.
- `apps/mobile/src/locales/en.json`, `fr.json` -- the keys above.
- `docs/decisions.md`, `_bmad-output/implementation-artifacts/deferred-work.md`, `sprint-status.yaml`.
- Read only (must pass unchanged): `lib/engagementGate.test.ts`, `lib/decimalInput.source.test.ts`, `lib/accent.source.test.ts`, `lib/homeStreakLine.test.ts`.

## Tasks & Acceptance

**Execution:**
- [x] `lib/progressEntriesView.ts` and `lib/largeFontLayout.ts` addition, tests first (every matrix rule)
- [x] locale keys, `ProgressEntryRow`, `ProgressEntriesSkeleton`, `ProgressPhotoFrame`, the two screens rewritten on them, the `loggedAt` param through the grid
- [x] source tests (extend, retarget the 36.5 pins, tighten the allowlist pin), localeFormat ceiling, hex-allowlist; stage first, then show one new pin and one rule fail against the old behaviour
- [x] `docs/decisions.md`, `deferred-work.md` (device check to 38.1, weakest phone to 38.6, viewer offline banner follow-up, French read, judgment calls), `sprint-status.yaml` (`36-6` to `review`), spec closure, one local commit with "36-6" in the subject

**Acceptance Criteria:**
- Given MA-28 loads, then the title is a `headline` header with one `body` summary line ("14 entries, newest first", plural) above plain divided rows: date at the start, field names without values, "Delete" at the end as the destructive text action with the `trash` glyph (no container, 44 high); Back is 44 pt with the same fallback.
- Given delete, when the member taps Delete, then the same confirm alert opens, confirm runs the same soft delete and the row leaves, the wording stays "delete"; Delete is disabled offline or while another delete runs, the connectivity line is the shared `Banner`, and a spinner shows on the row that deletes; `deleteProgressEntry`, the request-id guard, the cache-first read, newest-first order and field names without values are unchanged text.
- Given the MA-28 states, then a skeleton of rows, the `ErrorFace` with a retry that keeps the face up, the `EmptyState` with the glyph variant and the existing sentence, pull to refresh plus the visible Refresh row; suspended stays the generic error.
- Given MA-29, then the photo is contained on `surface` in a box of the full content width and at most 60% of the window height, with the `BackControl` in the title row above it, never over it; under it the "Share with coach" `SwitchRow` with the existing helper, and the error line under the row on failure; loading is the framed 24 pt `text-secondary` spinner, an image error the existing `errorLoadFailed` line in the same box; the photo is labelled with its date.
- Given the behaviour that must not change, then the toggle write is immediate with a revert on failure, the switch is disabled while pending, sharing defaults to private, `sharedWithCoach` arrives by params with its current shape (plus the optional `loggedAt`), the signed URL is never persisted or logged, Progress refetches on focus; the viewer reads no connectivity (follow-up recorded).
- Given DoD-S1 to DoD-S6: no `#F87171` in either file, rows and the switch row are 56 pt minimum with 44 (48 Android) hit areas, 200% font scale wraps the field names and stacks Delete, titles are headers, `engagementGate.test.ts` assertions on both files pass unchanged, no render test is claimed.
- Given `pnpm --filter @gymos/mobile test`, `pnpm run typecheck`, `pnpm run check:i18n`, mobile lint (warnings not above 73), `scripts/ci-local.sh --only static` and `--only unit` and the sprint-status validator, then they pass with at least 3843 tests plus the new ones (static may fail only on the known load-sensitive `scripts/landing-gate` timing tests; rerun once and say so).

## Implementation Notes

Built in the right order: the spec and the sprint-status line were committed (`015dae22`) before any code. Then the pure rules and their tests first (`lib/progressEntriesView.ts`: `summarizeEntry` moved as the same text, `entriesNewestFirst`, `deleteStateOf`, `photoBoxHeight`, `photoViewerState`, `validLoggedAt`; `entryRowStacks`; 29 tests green), the locale keys, the three props-only pieces and the shared styles, the two screens, the `loggedAt` param through the grid, then the source pins. Real sizes: `app/progress/entries.tsx` 303 to about 270 lines (no `StyleSheet`, no hex), `app/progress/photo/[id].tsx` 200 to about 170, no hex, new `components/progress/ProgressEntryListRow.tsx`, `ProgressEntriesSkeleton.tsx`, `ProgressPhotoFrame.tsx`. Mobile suite 3843 to 3907 tests (127 files); typecheck, `check:i18n` (723 keys, parity) and lint (73 warnings, baseline 73, no new one) pass.

Judgment calls (all in `deferred-work.md` for the owner): the optional `loggedAt` route param for the date label (the one change to 36.5's text, pins retargeted); the photo box is exactly 60% of the window height; the iOS spinner is 20 pt; the viewer has a visible `title` header; the toggle failure is a danger-text line with a glyph; no action on the empty entries state; the component is `ProgressEntryListRow` because `ProgressEntryRow` is the service's type; `extraData` on the `FlatList` is a string of `deletingId`, connectivity and stacking so rows re-render when the delete state changes. The viewer's offline banner and disabled switch were not built (it reads no connectivity: recorded as the follow-up the story asks for).

Test edits beyond new tests (retargets, none weakened): `epic36Screens.source.test.ts` (the 36.5 push-text pin gains `loggedAt`; the piece list and the file list grow), `lib/ui/feedback.source.test.ts`, `structure.source.test.ts` and `actionsFields.source.test.ts` (adopter lists gain the two screens and the skeleton), `lib/localeFormat.source.test.ts` (the `app/progress/entries.tsx` ceiling removed, total seven). `engagementGate.test.ts`, `decimalInput.source.test.ts`, `accent.source.test.ts` and `homeStreakLine.test.ts` are untouched and pass. New pins shown failing once (edits staged first): the two old screens from HEAD fail 18 of the new and retargeted `epic36Screens.source.test.ts` pins, and a `deleteStateOf` that returns `enabled` for the deleting row fails two tests.

No `src/dev` or `__DEV__` file was touched (no shared component was edited), so no DEV bundle request was needed. Device check to Story 38.1, weakest phone to 38.6, the other follow-ups in `deferred-work.md`.

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile test` -- expected: all pass, at least 3843 tests plus the new ones
- `pnpm run typecheck`, `pnpm run check:i18n`, `pnpm --filter @gymos/mobile lint` -- expected: pass, warnings not above 73
- `bash scripts/ci-local.sh --only static` then `--only unit` -- expected: PASS per stage (no edits while it runs)
- `uv run .claude/skills/bmad-sprint-planning/scripts/sprint_plan.py validate --status-file _bmad-output/implementation-artifacts/sprint-status.yaml` -- expected: valid
- DEV bundle from Metro if any `src/dev` or `__DEV__` file is touched (none expected: no shared component is edited).

**Manual checks (owner, Story 38.1):** delete an entry with confirm and with Cancel; delete while offline (Delete disabled, banner); a row spinner while deleting; open a private photo and a shared photo from the grid; toggle sharing on and off and confirm the lock badge on Progress changes after Back; a photo that cannot load (the failure line); both themes; English and French; 200% font scale (field names wrap, Delete under them; the switch row reachable by scrolling); a screen reader reads each Delete with its date, the photo with its date, the switch as one control.
