---
title: '36-12 Notifications with a scroll container and type icons (MA-25, presentation plus the scroll container)'
type: 'feature'
created: '2026-12-02'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: 'e5455fc1'
context:
  - '{project-root}/_bmad-output/planning-artifacts/epics-mobile-revamp.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-36-context.md'
  - '{project-root}/apps/mobile/AGENTS.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Notifications (MA-25, `app/notifications.tsx`, 252 lines) is the second screen of the epic that cannot scroll: the rows are mapped into a `View` inside a flat `Card`, so a history longer than the screen is cut off and the rows past the viewport are unreachable (the 50-row cap is never reachable). It also draws the old way: `ThemedText` and `ThemedView`, a Material-style `IconChip` per row tinted `primary` for the quiet-gym, class and streak types, a red `#F87171` load error line, a bare `ActivityIndicator`, a title in `subtitle` with the close arrow before it, one flat list with no day grouping, no summary of what is unread, an empty line with no second sentence, and a mark-as-read that fails silently (the row quietly flips back). The unread state is a heavier title only, with no dot, and the timestamp is a long date plus time on every row.

**Approach:** Story 36.12 of `epics-mobile-revamp.md` (with the Epic 36 intro, DoD-S1 to DoD-S6, EXPERIENCE MA-25 and "Divided list with summary line", and DESIGN `notification-icon`, the Notification row anatomy and `bell-badge`) is the source of truth. This is the second of the epic's two accepted logic changes (UX-DR209): the rows sit inside a scroll container so every row up to the 50-row cap is reachable. Nothing else about behaviour changes. Redraw as: title row (the title at `headline` at the start, the shared `BackControl` close (`x`) at the end calling `router.back()`), one `body` summary line ("3 unread" or "You're all caught up", a plural catalogue message), then the rows grouped under `section-header` day headers (the Story 33.1 relative-day pattern: Today, Yesterday, then the short date) inside a scroll container. A row is from the start edge: an 8-pt unread dot gutter (empty for read rows), the new 36-pt `NotificationIcon`, then the text column (title `body-strong` in `text-primary` when unread, `body` in `text-secondary` when read; a two-line `body-small` body; the time at the end edge in `body-small`); the whole row is the tap target with a 56-pt minimum, one accessible element reading unread state, type, title, body and time. The type to icon and tint map is a pure `lib/notificationsView.ts` (all eight codes and an unknown code falling back to a neutral bell). The states become a skeleton of rows (first load), the shared `ErrorFace` with Try again (failed first load, with an offline variant of the sentence), the shared `EmptyState` with a bell glyph (the existing `notifications.empty` sentence extended with the second sentence in English and French) and a one-line note when 50 rows are shown. A failed mark-as-read keeps the optimistic revert and adds a toast through the shared `useToast`.

## Boundaries & Constraints

**Always:** the data flow and the mark-as-read stay the same text in `app/notifications.tsx`: the `load` function (`supabase.auth.getSession`, no user id gives the load error, `getCurrentMember(userId)` and none gives the load error, `getNotificationHistory(current.memberId)` and `null` gives the load error, `setHistory(result)`, a thrown error gives the load error, `setLoading(false)` in `finally`); `handleRowPress`: a read row returns at once, the optimistic `readAt` flip through `setHistory`, `await markNotificationRead(item.id)`, and on `false` the rollback to `readAt: null`; a tap marks read only and navigates nowhere (no deep link, follow-up). `services/notificationHistory.ts` (its 50-row default limit, the row-count guard in `markNotificationRead`, `getUnreadNotificationCount` used by the Home bell badge) and `services/progress.ts` stay byte-identical to HEAD (pinned by `git diff --quiet`); the Home screen and the Home bell badge refresh on Home focus are not touched. No file under `supabase/`, no dependency change, no new service function, no query change, no read of a new column, no push-permission read, no push deep link. The scroll container is the only logic-adjacent change: the rows render inside a `ScrollView` (the list is capped at 50 rows by the service, so no virtualised list is needed), pinned by a source test.

**Screen rules:** the dominant element is the title at `headline` with one `body` summary line under it, above plain divided rows (the archetype "Divided list with summary line", UX-DR130). The summary counts the unread rows among the rows loaded; it is "{{count}} unread" (English and French plural forms) or "You're all caught up"; an empty list has no summary line (the empty state speaks), and neither a skeleton nor an error face has one. Day headers are `SectionHeader`s over the rows' local calendar day (Today, Yesterday, then the short date through `formatRelativeDay`); a row whose date cannot be read joins the group before it. The row time is the time of day through `formatTime` (the date is the header), never a raw `toLocale*` call, and `formatNotificationTimestamp` and the `formatWithLocale` import leave the screen. The unread state is carried by the dot plus the heavier title plus the word "unread" in the spoken label, never colour alone. The type icon is a 36-pt circle in the status tint of its role with a 20-pt glyph in that role's text colour, never the accent, hidden from assistive tech; the map: N-01 `clock` warning, N-02 `warning` warning, N-03 `warning-circle` danger, N-04 `wallet` success, N-05 `wallet` danger, N-06 `barbell` neutral, N-07 `calendar-blank` neutral, N-08 `bell-ringing` neutral, anything else `bell` neutral. The server title and body are shown as stored (no rewriting, no translation); the body is clamped to two lines and the full text stays in the row's spoken label; above 130% font scale the body is not clamped and the time drops under the text column (rows with leading and trailing parts stack, nothing is squeezed). The row's spoken label is one catalogue message per state (unread and read) built from the type name (`notifications.type.*`, eight names), title, body and the day-and-time. A failed mark-as-read keeps the revert and shows one error toast ("Couldn't mark that as read. Check your connection and try again.") through `useToast`; no Banner, no alert, no second path. The 50-row note ("Showing your latest 50 notifications.", the number from the pure constant that mirrors the service default) is one `body-small` `text-secondary` line after the last row, shown when exactly the cap is loaded.

**Design system rules (DoD-S1 to DoD-S6):** no hex literal (the `#F87171` is gone and `src/app/notifications.tsx` leaves `eslint/hex-allowlist.json`; the list only shrinks), no physical left or right (start and end only), tokens only, copy through locale keys with `en.json` and `fr.json` parity (French flagged for a native read), no `ThemedText`, `ThemedView`, `Card`, `IconChip` or MaterialIcons in a rewritten file; the `NotificationRow` and the other pieces are prop-only (no supabase, service, router, offline-context or data hook; `useTheme` and `lib/a11y` allowed) and take translated text as props; hit areas of the row are 56 pt minimum and Close is the shared 44 (48 on Android) control; the notification time is at least 14 sp (`body-small`); the skeleton replaces only the content under the title row (the title, the summary line and Close are never inside it); the safe area is added once (top, left and right by the screen's `SafeAreaView`, the bottom inset by the list's content padding); the row is a memoised component taking primitives only with one stable press handler, the sections are memoised, and nothing is built per render beyond the sections (weakest phone). `lib/localeFormat.ts` is not edited and no raw `toLocale*` call is added. `components/ui/*` shared components are reused unchanged (no prop change is expected; if one is needed it is additive).

**Never:** change the body of `load` or the optimistic flip and rollback of `handleRowPress` beyond the added toast line and the memoisation wrapper; edit a service, the Home screen or `use-profile`; add a refresh, a mark-all-read, a delete, a deep link or a navigation on tap; change the 50-row limit; add a field to a notification or read one the service does not return; edit the expected value of an existing test or drop or loosen an assertion (a pin whose subject this story deliberately changes is retargeted to a stricter or equal pin, each listed in the notes); push; start another story; close the epic.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| First load | `loading`, nothing loaded | title row and Close; below it one `SkeletonGroup` of day header and rows; no summary line | unchanged flags |
| Load error, first load | `loadError`, nothing loaded | `ErrorFace` (warning tone) with the title, a sentence, and Try again that reloads and keeps the face up while it retries; the sentence is the offline one when the phone is offline | same `loadError` flag and `load()` |
| No notifications | loaded, `history` empty | `EmptyState` with a bell glyph: "No notifications yet." and "Class reminders and payment updates appear here."; no summary, no cap note | N/A |
| Unread rows | 3 of 12 unread | summary "3 unread"; unread rows show the dot, a `body-strong` `text-primary` title; read rows no dot, a `body` `text-secondary` title | N/A |
| All read | none unread | summary "You're all caught up" | N/A |
| Day groups | rows today, yesterday, older | headers "Today", "Yesterday", "12 Oct" (and the year when not this year); rows newest first as the service returns them | an unreadable date joins the group before it |
| Tap an unread row | press | the row flips to read at once (dot gone, title weight light), `markNotificationRead` runs, no navigation | on `false`: the row returns to unread and one error toast shows |
| Tap a read row | press | nothing happens (no write, no toast) | N/A |
| 50 rows | exactly 50 loaded | all 50 reachable by scrolling; the one-line cap note after the last row | N/A |
| Long history | more rows than the viewport | the list scrolls; the bottom inset is respected | N/A |
| Unknown type | a code outside N-01 to N-08 | neutral `bell` icon, the spoken label's type name falls back to "Notification" | no crash |
| Large font | font scale above 1.3 | time under the text column, body not clamped, dot gutter and icon keep their width | N/A |
| Offline | offline on first load | error face with the offline sentence; once loaded, rows stay | N/A |
| Suspended | gym suspended | caught by the gate; until then the generic error face (as today) | N/A |
| RTL | right-to-left | dot at the start edge, time at the end edge, Close at the end of the title row, all by start and end | N/A |
| Reduce Motion | on | skeleton static (the shared group's own rule); no other motion here | N/A |

</frozen-after-approval>

## Code Map

- `apps/mobile/src/app/notifications.tsx` -- keeps `load`, `useEffect`, `handleRowPress` (flip, write, rollback) as the same text, adds the toast on the rollback, the retry flag, the derived sections and summary, and composes `components/notifications`; `ThemedText`, `ThemedView`, `Card`, `IconChip`, `Pressable` rows, `ActivityIndicator`, `formatWithLocale` and the `#F87171` style go.
- `apps/mobile/src/lib/notificationsView.ts` and `notificationsView.test.ts` (new, pure) -- the type to icon and role map with the fallback, `NOTIFICATION_LIMIT`, `unreadCount`, `notificationsSummary(rows, t)`, `groupByDay(rows, language, t, now)`, `buildNotificationItems`, the spoken label, `notificationErrorBody(isConnected, t)`, `capNoteShown`.
- `apps/mobile/src/components/NotificationIcon.tsx` (new, prop-only) -- the 36-pt circle and the 20-pt glyph in the status tint of the type's role.
- `apps/mobile/src/components/notifications/` (new, prop-only) -- `NotificationRow` (memoised, primitives only, one stable `onOpen(id)`), `NotificationsHeader` (title row, Close at the end, the summary line), `NotificationsList` (the scroll container, the day headers, the states, the cap note), `NotificationsSkeleton`, `notificationsStyles.ts` (tokens only).
- `apps/mobile/src/lib/largeFontLayout.ts` and its test -- `notificationRowStacks(fontScale)`, above `FONT_SCALE_STACK` (1.3).
- `apps/mobile/src/locales/en.json`, `fr.json` -- `notifications.summary.*` (unread plural, all caught up), `notifications.empty` extended, `notifications.emptyTitle`, `notifications.errorLoadTitle`, `errorLoadBody`/`errorLoadOffline` wording, `notifications.errorMarkReadFailed`, `notifications.capNote`, `notifications.type.*` (eight names and the fallback), `notifications.row.*` (spoken label unread and read, when).
- `apps/mobile/src/lib/epic36Screens.source.test.ts` -- the new files join `EPIC_36_FILES`; a `Notifications (Story 36.12)` block pins the scroll container, the unchanged flow and the new rules; `apps/mobile/src/lib/localeFormat.source.test.ts` -- the converted-call list loses the screen (retargeted, with a stricter pin that the screen and the pure file hold no raw call); `apps/mobile/eslint/hex-allowlist.json` -- one entry out.
- Read only, byte-identical to HEAD (pinned): `services/notificationHistory.ts`, `services/progress.ts`; read only, must pass unchanged: `lib/accent.source.test.ts` (the screen holds no `GymAccentColorProvider`), `lib/homeView.source.test.ts`.

## Tasks & Acceptance

**Execution:**
- [x] baseline: the mobile suite is green before any edit (count recorded)
- [x] pure first: `lib/notificationsView.ts` and its test (all eight codes, the unknown fallback, summary, day groups, spoken label, cap), `notificationRowStacks` and its test
- [x] `components/NotificationIcon.tsx`, `components/notifications/*`; locale keys in en and fr (French flagged for a native read)
- [x] `app/notifications.tsx` rewritten around the same flow text, rows inside the scroll container, toast on a failed mark-as-read
- [x] tests: the `Notifications (Story 36.12)` block, the retargeted localeFormat pin; stage first, then show a new pin fail against the old screen and one against a mutation (rollback removed, rows moved out of the scroll container)
- [x] diff the data-flow section of the screen against HEAD (only imports, derived values, the toast line and JSX differ)
- [x] `docs/decisions.md` (dated, newest first, no line citations), `deferred-work.md` (follow-ups; device walk to 38.1, weakest phone to 38.6), `sprint-status.yaml` (`36-12` to `review`, one `last_updated` line, the epic stays in-progress), the story notes, one local commit with "36-12" in the subject

**Acceptance Criteria:**
- Given Notifications opens, then the title is at `headline` with one `body` summary line ("3 unread" or "You're all caught up", plural messages in both languages) above plain divided rows, Close (`x`, `BackControl`) is at the end edge of the title row calling `router.back()`, and day headers (Today, Yesterday, then the short date) group the rows.
- Given a history longer than the viewport, then the rows sit inside a `ScrollView` so all rows up to the 50-row cap are reachable, `getNotificationHistory(current.memberId)`, `getCurrentMember`, the optimistic mark-as-read with rollback through `markNotificationRead`, no navigation on tap and the Home bell badge refresh are unchanged, and a source-reading test asserts the rows are rendered inside a scroll container and that `handleRowPress` still calls `markNotificationRead` with the rollback.
- Given a row, then from the start edge it has an 8-pt unread dot gutter (empty for read rows), a 36-pt `NotificationIcon`, then the text column (title `body-strong` and `text-primary` unread, `body` and `text-secondary` read, a two-line `body-small` body, the time at the end edge in `body-small`), the whole row is the tap target with a 56-pt minimum, and it reads as one element with the word "unread" for an unread row.
- Given `notificationsView.ts`, then its test asserts the map for all eight codes (icon and role), the neutral bell for an unknown code, the summary, the day groups and the spoken label.
- Given a failed mark-as-read, then the row reverts to unread and one error toast shows through the shared `useToast`.
- Given the states, then the first load is a skeleton of rows, a failed first load is the `ErrorFace` with Try again (offline sentence when offline), an empty history is the `EmptyState` with a bell and the two-sentence copy, 50 rows show the one-line cap note, and loaded rows stay.
- Given DoD-S1 to DoD-S6, then no hex literal remains (the allowlist loses the screen), no physical side, key parity, the time is at least 14 sp, above 130% font scale the row stacks and nothing is squeezed, and the device and weakest-phone checks are recorded in `deferred-work.md`.
- Given `pnpm --filter @gymos/mobile test`, `pnpm run typecheck`, `pnpm run check:i18n`, mobile lint (warnings not above 73), `scripts/ci-local.sh --only static` and `--only unit` and the sprint-status validator, then they pass (static may fail only on the known load-sensitive `scripts/landing-gate` timing tests; rerun once and say so).

## Implementation Notes

Built in the right order: the spec and the sprint-status line were committed (`89215502`) before any code. Baseline before any edit: 4260 tests in 134 files, green. After: 4332 tests in 135 files (72 new, one new file `lib/notificationsView.test.ts`). Real sizes: `app/notifications.tsx` 252 to 156 lines; new `lib/notificationsView.ts` (165), `components/NotificationIcon.tsx` (33), `components/notifications/` (NotificationRow 76, NotificationsHeader 37, NotificationsList 91, NotificationsSkeleton 26, notificationsStyles 36), and `notificationRowStacks` in `lib/largeFontLayout.ts`. Typecheck, `check:i18n` (786 keys, parity) and lint (72 warnings, baseline 73, no error; the one warning on this screen, `set-state-in-effect` on the mount `void load()`, is the old screen's own) pass. The data flow section of the screen against HEAD differs only in imports, the added retry flag, the toast line, the `useCallback` wrapper of `handleRowPress`, the ref that lets one stable handler find a row, and the JSX.

Judgment calls: (1) `ScrollView`, not a `FlatList` (the service caps at 50); (2) the failed-mark toast uses a new notifications sentence instead of the profile's save-failed one, which says "your profile"; (3) the screen hosts its own `ToastHost` inside the modal, since a native modal covers the root host, so the shared `useToast` is what raises it; (4) the empty copy is split over the `EmptyState` title (`notifications.emptyTitle`, "No notifications yet.") and body (`notifications.empty`, the new second sentence); (5) the row time is the time of day only, the day being the header; (6) a read row is not announced as a button (it has no action) and the body is shown in full above 130% font scale; (7) the unread count is of the loaded rows; (8) N-02 now draws `warning` (it drew `clock`), as the spec's map says.

Test edits beyond new tests (retargets, each equal or stricter): `localeFormat.source.test.ts` (the converted-call list loses the notifications screen, ceiling five to four, plus a new stricter pin that the screen and the pure file hold no raw call and use `formatRelativeDay` and `formatTime`); the two adopter lists in `ui/feedback.source.test.ts` (the screen, the list and the skeleton; the screen-state adopters); `EPIC_36_FILES` gains the new files. `services/notificationHistory.ts` and `services/progress.ts` are untouched and pinned. New pins shown failing once (edits staged first): the old screen from HEAD fails 8 of the new pins; a removed rollback fails the `handleRowPress` pin; the rows moved out of the `ScrollView` fail the scroll-container pin; a changed map entry fails three map tests.

Not proved here: nothing is rendered in a test, so layout, the scroll, the dot and weights, the toast over the modal, contrast on a device, right-to-left and a screen reader's output are device checks (Story 38.1) and the weakest phone is 38.6, both in `deferred-work.md`.

Verification run: the mobile suite 4332 tests in 135 files pass; `bash scripts/ci-local.sh --only unit` PASS (344 s, mobile 4332, dashboard 2784, super-admin 827, types 94, page-templates 178); `--only static` failed twice, both times only on the load-sensitive `scripts/landing-gate` CLI removal-timing tests (7 to 8 `not ok` between numbers 228 and 235, none in anything this story touched; lint 0 errors and 72 mobile warnings, typecheck and `check:i18n` pass), the known host flake, rerun once as instructed. The sprint-status validator reports valid. No `src/dev` or `__DEV__` file was touched, so no DEV bundle request was needed.

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile test` -- expected: all pass, the baseline count plus the new tests
- `pnpm run typecheck`, `pnpm run check:i18n`, `pnpm --filter @gymos/mobile lint` -- expected: pass, warnings not above 73
- `bash scripts/ci-local.sh --only static` then `--only unit` -- expected: PASS per stage (no edits while it runs)
- `uv run .claude/skills/bmad-sprint-planning/scripts/sprint_plan.py validate --status-file _bmad-output/implementation-artifacts/sprint-status.yaml` -- expected: valid

**Manual checks (owner, Story 38.1):** Notifications on the Epic 19 kit with more rows than the screen (scroll to the last row), English and French, light and dark: unread and read rows, the dot and the weights, each of the eight type icons if a row of each exists, a failed mark-as-read (airplane mode then tap: the row returns and the toast shows), the empty state, the error face offline, the 50-row note; large font (time under the text, body in full); a server body longer than two lines (is an essential fact cut? the spoken label has it all); RTL.
