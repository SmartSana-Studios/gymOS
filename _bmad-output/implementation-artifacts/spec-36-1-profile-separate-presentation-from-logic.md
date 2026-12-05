---
title: '36-1 Profile: separate presentation from logic'
type: 'refactor'
created: '2026-12-02'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '1fcaa58bfdd7c587cf741dc6d8a2fa8a527e0ab6'
context:
  - '{project-root}/_bmad-output/planning-artifacts/epics-mobile-revamp.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-36-context.md'
  - '{project-root}/apps/mobile/AGENTS.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** `apps/mobile/src/app/(tabs)/profile.tsx` is 1076 lines (the plan said 1073): about 30 state slices, the focus-time engagement and leaderboard reads, the profile load, the edit-in-place save, the language, notification and Anonymous toggles, the log-out sequence and all the JSX in one file, so the Profile redesign (36.2) cannot change how Profile looks without touching how it works.

**Approach:** Story 36.1 of `epics-mobile-revamp.md` (with the Epic 36 intro and DoD-S6) is the source of truth for every acceptance criterion. Move the logic, as the same text, into `hooks/use-profile.ts`; move the one pure expression group (the edit dirty check and the photo being shown) into `lib/profileEdit.ts` with tests; move the JSX into prop-only components under `components/profile/`. Nothing may look or act differently: same rows, same order, same strings, same old styling (36.2 restyles).

## Boundaries & Constraints

**Always:** The logic moves as the same text with no change of behaviour; the "must not break" list of EXPERIENCE MA-12 is named in the notes and pinned by source tests that read the hook: `handleLanguageChange` (optimistic, rollback on error, `void noteLanguageSynced(userId, code);` after a landed write, the `code === i18n.language || langPending || !userId` guard); the log-out sequence `clearCachedProgressPayload(); void clearShown(); void clearBadgesCache(); void clearShieldNotices();` then `clearCachedWorkoutPlan()` then `supabase.auth.signOut()` behind the destructive `Alert.alert` confirm; the edit save (trim, the 100-character limit, `profileSetupSchema.safeParse`, the `.select('id')` row-count check on the `users` update); `handleToggleAnonymous` with `anonymousPendingRef`, `decideToggle` opening the notice, the offline refusal and `setLeaderboardVisibility`, never `updateMemberPreferences`; the focus effect that reads the engagement row from the device copy first, then `getMyEngagement`, then one `getMyLeaderboardSettings` only when `profileSettingsPlan` says `read`; the three notification switches with `checked = !optedOut`, each its own pending flag and rollback; the streak reminder toast timer with `TOAST_MS`; the mount guard `mountedRef`; the reuse of `LogEntrySheet` and of `/onboarding/body-profile` with `params: { from: 'profile' }`. Every route the screen pushes stays: `/history`, `/goal`, `/calendar`, `/badges`, `/leaderboard`, `/progress`, `/onboarding/body-profile`. The row order, the gates and the text keys stay: the Training card is not gated (goal row first), My visits, Badges and the Anonymous row sit behind `engagementEnabled`, `engagementEnabled && renderAnonymousRow()` precedes the always-shown Progress row, the notifications section needs `memberId`, the first-open notice is a `Modal visible={noticeOpen}` with `presentationStyle="fullScreen"` over `LeaderboardNotice inset={false}`. `useRouter`, `useSafeAreaInsets` and `useGymAccentColor` stay in the screen file, which holds composition only (at most 200 lines); navigation reaches the pieces as callback props. The pieces keep the old `ThemedText`, `Card`, `ListItem`, `IconChip`, `Button` and the old style values, which move into one shared `components/profile/profileStyles.ts`; the three hex literals (`#F87171`, `#1F2937`, `#F9FAFB`) move with them, so `eslint/hex-allowlist.json` swaps `src/app/(tabs)/profile.tsx` for `src/components/profile/profileStyles.ts` (the count does not grow, no other file gets a literal). No new catalogue key, no new dependency. `AppearanceControl` is rendered exactly once, with `withDivider`, after the language row inside the first card. No `deferred-work.md` entry names 36.1 (`closes_in`); follow-ups carry out in the notes.

**Never:** Change a style, key, token, icon, route or layout; edit the body of any moved function; edit `services/*` or `lib/leaderboardView.ts`, `lib/streakReminder.ts`, `lib/weeklyGoalSheet.ts`, `lib/badgesView.ts` (read only); edit the expected value of an existing test or drop or loosen an assertion (a retarget changes only the file or the way an assertion reads); put a data hook, `useFocusEffect`, `useRouter`, `supabase` or a service import in a `components/profile/*` file; touch `LogEntrySheet.tsx` (36.3); add a dependency; push; start another story.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Untouched edit | `editName` equals `displayName`, no new photo | `isDirty` false, `canSave` false | N/A |
| Name changed | `editName` differs after trim from `displayName` | `isDirty` true; `canSave` true unless submitting or the trimmed name is empty | N/A |
| Whitespace only change | `editName` is `displayName` plus trailing spaces | `isDirty` false (the compare is on the trimmed name) | N/A |
| Photo picked | `editPhotoUri` set, name unchanged | `isDirty` true, `canSave` true | N/A |
| Name cleared | `editName` blank, photo picked | `isDirty` true, `canSave` false (name required) | N/A |
| No stored name | `displayName` null | read as `''` for the compare | N/A |
| Saving | `editSubmitting` true | `canSave` false | N/A |
| Photo shown while editing | `editing` true | `editPhotoUri ?? photoUrl` | N/A |
| Photo shown otherwise | `editing` false, `editPhotoUri` set | `photoUrl` (a picked photo is never shown outside edit) | N/A |
| Existing behaviour | every handler, effect, gate and route of the old screen | unchanged | unchanged |

</frozen-after-approval>

## Code Map

- `apps/mobile/src/app/(tabs)/profile.tsx` (1076 lines) -- the source: `isPlanNameRow` (46 to 61), state slices (80 to 148), focus effect (150 to 196), `loadProfile` (198 to 310), edit handlers (312 to 396), `handleLanguageChange` (403 to 421), the three notification toggles (428 to 476), `handleToggleAnonymous` (478 to 501), `renderAnonymousRow` (503 to 530), `handleRetryNotifications` and `handleLogOut` (532 to 564), derived values (566 to 582), JSX (584 to 893), styles (895 on) (corrected at build time).
- `hooks/use-profile.ts` -- new `useProfile()`: owns `useTranslation`, `useSession`, `useOfflineSync`, `useFocusToast`, `useLeaderboardNotice`, `useBadgeRows`, `useFocusEffect`, `supabase`, the services and `Alert`; returns state, derived view values (`streakReminderRow`, `anonymousRow` from `buildAnonymousRowView`, `noticeView` from `buildNoticeView`, goal and badges row labels and values, the toast text `saveErrorToast ?? toast`) and handlers. `isPlanNameRow` moves with `loadProfile`. Function bodies are copied, not rewritten.
- `lib/profileEdit.ts` and `.test.ts` -- new pure `profileEditView({ editing, editName, editPhotoUri, displayName, photoUrl, submitting })` returning `{ displayPhotoUri, isDirty, canSave }`: the three old expressions verbatim (`editing ? (editPhotoUri ?? photoUrl) : photoUrl`; `editName.trim() !== (displayName ?? '') || editPhotoUri !== null`; `isDirty && editName.trim().length > 0 && !editSubmitting`). One test per matrix row.
- `components/profile/` -- new, props only (a data-free `useTheme` and `useTranslation` are allowed): `ProfileIdentity` (loading spinner, load error card with Try again, avatar button, name, "gym · plan" line), `ProfileEditSection` (name input, phone lines, error, Save), `ProfileAccountRows` (edit toggle row, the edit section, History row), `ProfilePreferences` (language row with the two-option toggle, then `<AppearanceControl withDivider />`; takes `accent` as a prop), `ProfileTrainingRows` (heading, goal, My visits, Badges, the inner `renderAnonymousRow()`, Progress), `ProfileBodyRows` (Body profile, Log a progress entry), `ProfileNotifications` (section, inline retry or the three switch rows), `ProfileLogOutRow`, `ProfileToast`, `ProfileNoticeModal` (`Modal` over `LeaderboardNotice`), `profileStyles.ts`. Types of the views come from `lib/leaderboardView.ts` and `lib/streakReminder.ts`.
- `app/(tabs)/profile.tsx` -- rewritten to composition: the first card is `ProfileAccountRows` then `ProfilePreferences`; `LogEntrySheet` stays here (it owns a service); at most 200 lines.
- Retarget, never weaken: `lib/weeklyRing.source.test.ts` (toast hook, calendar-function scan, My visits row, Anonymous handler slice, notice modal, settings plan, shared pure functions, Profile row order, key scan, sign-out sequence, plus the no-sentence and no-date scans gain the new files), `lib/engagementGate.test.ts` (`FLAG_READER_ALLOWLIST` gains the two files that now hold `engagementEnabled`), `lib/badgesView.test.ts`, `lib/homeStreakLine.test.ts`, `lib/themePreference.test.ts`, `lib/languageSync.test.ts`, `lib/epic35Screens.source.test.ts` (the `inset={false}` pin), `lib/ui/feedback.source.test.ts` (unchanged unless it fails), `eslint/hex-allowlist.json`, the date-call ceilings in `lib/localeFormat.source.test.ts` if they name Profile, the `eslint.config.js` comment that names profile's load effect. Each change is listed in the notes.
- `lib/epic36Screens.source.test.ts` (new, mirrors `epic35Screens.source.test.ts`) -- `EPIC_36_FILES` (the files exist, so a rename fails), the prop-only scan of `components/profile/*` (no `@/services/`, `@/lib/supabase`, `expo-router`, no data hook or `useFocusEffect`, no `fetch`, `supabase` or `Alert`) with a positive control, the screen at most 200 lines with no service, `supabase` or `Alert`, the hook owning the must-not-break text above, no literal sentence in the new files, no `MaterialIcons`, the frozen files clean by `git diff --quiet`. Shown to fail once by importing a service into a component.
- Tests that must pass before and after, unchanged: the whole suite (baseline 119 files, 3504 tests), `lib/leaderboardView.test.ts`, `lib/streakReminder.test.ts`, `services/*` tests.

## Tasks & Acceptance

**Execution:**
- [x] `lib/profileEdit.ts`, `profileEdit.test.ts` -- FIRST, every matrix row; green before anything else moves
- [x] `hooks/use-profile.ts` -- move the state, effects and handlers as the same text; return the view values
- [x] `components/profile/*`, `app/(tabs)/profile.tsx` -- split the JSX, composition only, at most 200 lines; `eslint/hex-allowlist.json` swap
- [x] retarget the source tests listed in the Code Map (suite green with the same or more tests), write `lib/epic36Screens.source.test.ts`, show it fail once
- [x] `docs/decisions.md` (dated entry, newest first, no fragile line citations), `deferred-work.md` (device checks to Story 38.1 and 38.6, follow-ups), `sprint-status.yaml` (`36-1` to `review`, one `last_updated` line), the story notes with the real file sizes before and after, one local commit with "36-1" in the subject

**Acceptance Criteria:**
- Given the Profile screen in every state (loading, load error, no active plan, editing, notifications load error, dark engagement area, engagement on with the notice unseen), when it renders, then it shows the same rows in the same order with the same strings and styling as before.
- Given the "must not break" list, when the hook is read, then each item is present as the same text and pinned by a source test that fails without it.
- Given the new `components/profile/*` files, when scanned, then none imports a service, `supabase`, `expo-router`, a data hook or `useFocusEffect`, and none holds a hex literal beyond `profileStyles.ts`'s three.
- Given `pnpm --filter @gymos/mobile test`, `pnpm run typecheck`, `pnpm run check:i18n`, mobile lint (warnings not above 73), `scripts/ci-local.sh --only static` and `--only unit`, then they pass with at least 3504 tests (static may fail only on the known load-sensitive `scripts/landing-gate` timing tests; rerun once and say so).

## Implementation Notes

Built directly from the spec in one pass (extraction first: `lib/profileEdit.ts` and its tests green before the hook moved). Real sizes, before to after: `app/(tabs)/profile.tsx` 1076 to 133 lines; new `hooks/use-profile.ts` 602, `lib/profileEdit.ts` 27, `components/profile/*` 11 files (largest `ProfileTrainingRows` 163, `ProfileNotifications` 123, `profileStyles` 117). The hook body was diffed against the old file: identical except the router, insets, theme and accent lines (they stay in the screen or the pieces), `renderAnonymousRow` (now the Training piece, fed `anonymousRow` and `noticeView` built in the hook with the same pure builders) and the three edit expressions (now `profileEditView`); the `StyleSheet` was diffed identical. Deviations from the spec text: a `PROFILE_PIECES` directory-listing test was added so a new piece cannot skip the scans; the hook returns inline closures (`closeNotice`, `chooseNotice`, `openLogEntry`), deferred to 38.6 with the memoisation question.

Retargeted pins, none weakened, no expected value changed (assertions were re-pointed to the file that now holds the code, with the callback form of each route): `weeklyRing.source.test.ts` (toast hook now `hooks/use-profile.ts` plus a new check that the screen and pieces call neither it nor `consumePendingToast`; calendar-function scan gains all Profile files; My visits row now in `ProfileTrainingRows` with `onOpenCalendar` and the screen's `router.push('/calendar')`; Anonymous handler slice in the hook, ending at `handleRetryNotifications`; notice scan list gains all Profile files; modal pin on `ProfileNoticeModal` with `visible` and `onClose` plus the screen's `closeNotice` wiring; settings-plan and pure-function pins in the hook; Profile row order in the Training piece; key scan and sentence and date scans gain all Profile files and `lib/profileEdit.ts`; sign-out sequence in the hook), `engagementGate.test.ts` (flag-reader allowlist gains `ProfileTrainingRows.tsx`; the no-gate check also covers the hook and that piece), `badgesView.test.ts` and `homeStreakLine.test.ts` (row order and gates in the Training piece), `themePreference.test.ts` (the control once, after the language row, in `ProfilePreferences`), `languageSync.test.ts` (note after a landed write, in the hook), `epic35Screens.source.test.ts` (the `inset={false}` pin reads `ProfileNoticeModal`). Edits beyond retargeting: only new tests (`profileEdit.test.ts` 9, `epic36Screens.source.test.ts` 74) and the added assertions named above. `eslint/hex-allowlist.json` swapped `profile.tsx` for `profileStyles.ts` (17 entries before and after; the three literals moved, none added); the `set-state-in-effect` comment in `eslint.config.js` names the hook. No `src/dev` or `__DEV__` file was touched, so no DEV bundle request was needed. Device checks to Story 38.1 and the weakest-phone question to 38.6 (`deferred-work.md`).

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile test` -- expected: all pass, at least 3504 tests, with `profileEdit.test.ts` and `epic36Screens.source.test.ts` new
- `pnpm run typecheck`, `pnpm run check:i18n`, `pnpm --filter @gymos/mobile lint` -- expected: pass, warnings not above 73
- `bash scripts/ci-local.sh --only static` then `--only unit` -- expected: PASS per stage (no edits while it runs)
- `uv run .claude/skills/bmad-sprint-planning/scripts/sprint_plan.py validate --status-file _bmad-output/implementation-artifacts/sprint-status.yaml` -- expected: valid

**Manual checks (owner, Story 38.1):**
- Profile in the current dark theme, English and French: edit in place (Save disabled until a change; cancel), History, the language toggle (reverts offline), Appearance, weekly goal, My visits, Badges, the Anonymous switch (and the first-open notice from it, back closes it, nothing is marked), See the leaderboard, Progress, Body profile, Log a progress entry, the three notification switches, Log out with its confirm alert. Nothing should look different from before.
