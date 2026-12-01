---
title: '35-2 Classes: day strip, divided rows, bookings and states (MA-16)'
type: 'feature'
created: '2026-12-01'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '0d1240597a3b909fcaa3392a350ca353e4dc54c6'
context:
  - '{project-root}/_bmad-output/planning-artifacts/epics-mobile-revamp.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-35-context.md'
  - '{project-root}/apps/mobile/AGENTS.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Classes is a flat list of identical cards with a spinner, hex-coloured error, offline and toast boxes and 28 pt Book and Cancel pills, so a member cannot jump to a day and the states are not designed.

**Approach:** Story 35.2 of `epics-mobile-revamp.md` (with the Epic 35 intro and DoD-S1 to DoD-S6) is the source of truth for every acceptance criterion. Presentation only: group the rows under day headers with a week strip, rebuild rows, states and the toast on the shared Epic 32 components, keep every query, result mapping and `use-classes.ts` behaviour. `deferred-work.md` has no entry closing in 35.2 (checked).

## Boundaries & Constraints

**Always:** `lib/classDayStrip.ts` (pure, no I/O, all Classes date work lives here) holds: `dayKeyOf(instant)` (phone-local `YYYY-MM-DD`), `groupByDay(rows)` (server row order kept, every row in exactly one group), `weekOf(dayKey)` (Monday to Sunday), `stripCells(week, groupKeys, todayKey, selectedKey)`, `jumpTarget(cellKey, groups)` (that day's group, else the next group with sessions, else null), `sectionAtTop(indexes)`, `dayHeaderParts(dayKey, todayKey)` (today, tomorrow or neither); `now` is passed in. Tests use fixed instants built from local components, incl. a month and a year boundary. Choices made here: the list is a `SectionList` (headers not sticky) in each list component, `scrollToLocation` with `itemIndex: 0` and an `onScrollToIndexFailed` retry, `onViewableItemsChanged` (stable callback) feeds `sectionAtTop`; the strip lives inside `ClassesAvailableList` under the offline `Banner`, hidden when there are no rows, with the selected day held as local UI state. Header text: `classes.dayHeader` "{{day}}, {{date}}" with Today or Tomorrow (`common.dateToday`, new `common.dateTomorrow`) and `formatShortDate`; any other day is `formatWeekdayShortDate`. New `formatWeekdayShort` in `lib/localeFormat.ts` (through `pattern()`, no raw call, test added) names the cell; the cell label is `formatLongDate` plus selected and today words. Row time is `formatTime`; `formatSessionTimestamp` (its one raw `toLocale` call) is deleted. `classBookings.ts` gains `spotsLeft` (`max(0, capacity - bookedCount)`) with cases appended; existing cases and `bookRowState`, `bookingRowState` untouched. New keys, both catalogues: `common.dateTomorrow`, `classes.dayHeader`, `classes.available.spotsLeft_one/_other` (count 0 shows "0 spots left"), `classes.strip.*` (label and state words), `classes.available.errorTitle`, `classes.available.emptyTitle`, `classes.bookings.errorTitle`, `classes.bookings.emptyTitle`; `classes.bookings.browseAvailable` reworded "Browse available"; no concatenated copy; French flagged for a native read. Strip: seven flex cells, hit width is the strip width over seven (46 at 360; 41 at 320, the one stated exception to 44), 48 high, 36 pill, `maxFontSizeMultiplier` 1.3 so cells never grow, start and end properties only. States through `screenStateOf` in each list component: skeleton (`ClassesSkeleton`, one `SkeletonGroup`, header and row blocks, seven strip blocks on Available), `ErrorFace` (retry = existing handler), content with the existing toast on a failed refresh, `EmptyState` (Available: `image` slot fed by `components/classesEmptyImage.ts` exporting `null`, glyph `calendar-blank` fallback, no action; My bookings: glyph plus action "Browse available"). Offline: `Banner tone="warning"` with the existing `classes.offlineBanner` sentence is the one reason line; disabled Book and Cancel carry it as `accessibilityHint`. Rows: `ListRow` min 72, `leading` time in `heading`, `truncateTitle` name, meta "coach · spots left"; Book is `Button` secondary compact (no filled Book anywhere: the accent is the selected pill only, UX-DR180), Booked success `StatusChip` (`check-circle`), Full neutral chip, Cancel destructive compact, "Cancellation closed" `body-small` text, Cancelled neutral chip; busy = `loading` on the Button (width locked). `ListRow` gets four additive optional props, the one exception to "reuse, not build" because it cannot hold a start time, a detail line or a text-only toggle beside a trailing control: `leading`, `detail`, `minHeight`, `bodyPress` ({onPress, expanded, label}; the text column becomes its own `button` with expanded state, `trailing` stays a separate element); existing call sites unchanged. Description shows as `detail` (two-line truncate). Titles: `Text variant="headline"` with header role; `SegmentedControl` reused as is (verify role `tab`, "1 of 2" and stacking above 130%; if absent record a follow-up). The list ends with `RefreshRow` (no `updatedAt`: the hook holds no timestamp) calling the existing refresh handler; pull to refresh stays. The toast is `components/ClassesToast.tsx` over the shared `Toast` (as `HomeToast`), so `classes/index.tsx` still does not import `ui/Toast`. All new files are prop-only (no `@/services/*`, `supabase`, `expo-router`, `Alert`). No hex literal, no left or right, no `MaterialIcons`, no literal sentence in files touched.

**Never:** Change `use-classes.ts`, `services/classes.ts`, any query, route, result mapping, row order or eligibility rule. Add a request. Show red for a recoverable error. Ship an image file. Add any filled Book. Weaken a test. Push. Start another story.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Grouping | rows on 3 days across 2 weeks | 3 headers, rows in server order, each row once | N/A |
| Jump | cell with no sessions / none after | next day with sessions / nothing happens | N/A |
| Scroll sync | top section changes week | strip shows that week, selected pill moves | N/A |
| Row state | open / full / booked | Book / Full chip / Booked chip; "0 spots left" when full | N/A |
| Booking | cancellable / closed / cancelled class | Cancel / "Cancellation closed" / Cancelled chip | N/A |
| Offline | Book and Cancel pressed | disabled, banner, rows stay | no request |
| Load | first load / failed, no rows / failed with rows | skeleton / error face / existing toast | N/A |
| Empty | Available / My bookings | image slot or glyph, one sentence / glyph plus "Browse available" | N/A |

</frozen-after-approval>

## Code Map

- `apps/mobile/src/app/(tabs)/classes/index.tsx` (88 lines) -- title, segmented control, Banner, the two lists, `ClassesToast`; stays at most 200 lines.
- `components/ClassesAvailableList.tsx`, `ClassesBookingsList.tsx`, `classesStyles.ts` -- rebuilt on `ListRow`, `SectionHeader`, `Button`, `StatusChip`, `ErrorFace`, `EmptyState`, `RefreshRow`; `classesStyles.ts` loses every colour and left or right, and unused styles go.
- New: `components/DayStrip.tsx`, `ClassesSkeleton.tsx`, `ClassesToast.tsx`, `classesEmptyImage.ts`; `lib/classDayStrip.ts` and `.test.ts`; `lib/epic35Screens.source.test.ts` (no literal sentence, no physical left or right, no `MaterialIcons`, no hex literal over the Epic 35 files; later stories extend it).
- Reuse: `components/ui/ListRow.tsx` (additive props), `SectionHeader`, `Banner`, `Skeleton`, `RefreshRow`, `Text`, `lib/screenState.ts`, `lib/a11y.ts` (`TOUCH_MIN`), `lib/localeFormat.ts` (`formatTime`, `formatShortDate`, `formatWeekdayShortDate`, `formatLongDate`). `hooks/use-classes.ts`, `services/classes.ts`, `lib/classBookings.ts` rules: read only.
- Tests retargeted, never weakened: `lib/classesScreen.source.test.ts` (new prop-only files join `COMPONENTS`), `lib/weeklyRing.source.test.ts` (Classes presentational files join `SCREEN_FILES` for the sentence and date scans; `classDayStrip.ts` does not), `lib/ui/feedback.source.test.ts` (adopter list and the screen-state adopter list gain the new files; the "no ui/Toast in classes/index.tsx" pin stays), `lib/ui/structure.source.test.ts` and `structureSpec.test.ts` (ListRow props), `lib/localeFormat.source.test.ts` (drop the `lib/classBookings.ts` ceiling, total 11 to 10; ceilings only go down), `lib/localeFormat.test.ts`, `eslint/hex-allowlist.json` (remove `src/components/classesStyles.ts`; may only shrink), `classBookings.test.ts` and `services/classes.test.ts` stay green.

## Tasks & Acceptance

**Execution:**
- [ ] `lib/classDayStrip.ts`, `.test.ts`, `localeFormat.ts` (`formatWeekdayShort`) and its test, `classBookings.ts` (`spotsLeft`, delete `formatSessionTimestamp`) -- pure functions first, every matrix row and the grouping invariant, one run against a deliberately wrong grouping to show the test can fail
- [ ] `ui/ListRow.tsx` -- the four additive props with structure tests
- [ ] `DayStrip`, `ClassesSkeleton`, `ClassesToast`, `classesEmptyImage`, both lists, `classesStyles.ts`, `classes/index.tsx` -- build and wire
- [ ] `locales/en.json`, `fr.json` -- keys above, parity passes
- [ ] source tests and allowlist above -- retarget; add `epic35Screens.source.test.ts`
- [ ] `docs/decisions.md` (dated entry, newest first; recheck line citations), `sprint-status.yaml` (`35-2-classes-day-strip-divided-rows-bookings-and-states` to `review`, one `# last_updated` line), one local commit with "35-2" in the subject

**Acceptance Criteria:**
- Given any Classes state, when it shows, then the anatomy, hit areas, roles (day headers `header`, strip cells `button` with full date and selected and today state, expand control with expanded state) and states of Story 35.2 hold in Light, Dark, English and French.
- Given the same data, when Classes loads, then rows, order, booking results, "spots left" and Full are exactly as before, a guest books free, and the neutral `common.gymSuspended` toast on `gym_suspended` is still in the hook (checked, kept).
- Given the commands under Verification, then they pass, lint warnings not up; `scripts/ci-local.sh --only static` may fail only on the known load-sensitive `scripts/landing-gate` timing tests.

## Implementation Notes

Orchestrator read: report checked against git (commit 61ea7741); spec written by one subagent and built by a fresh one. For the owner: ListRow gained four optional props (leading, detail, minHeight, bodyPress) because it could not hold a start time or a text-only expand control; the strip jump is not animated and retries scrollToLocation up to 3 times; the empty state can show for one frame on first open because the hook has no hasLoadedOnce; strip cells have a hit width of strip width over seven (46 at 360 dp) so the 44-wide and 8-apart rules cannot both hold at 360; start times are not width-aligned across rows; tapping the last short day cannot scroll it to the top. formatSessionTimestamp deleted (date-call ceiling 11 -> 10). French strings need a native read. ci-local static fails only on load-sensitive landing-gate timing tests; unit passes. Per-story review skipped (lighter revamp cadence). Device checks to Story 38.1, scroll smoothness and jump accuracy to 38.6.

- `lib/classDayStrip.ts` also exports `addDays` and `todayKeyOf`. `todayKeyOf` holds the one clock read (a default argument): `react-hooks/purity` rejects `Date.now()` in a component, and the Classes files may not build dates.
- The jump is not animated (`animated: false`): an animated scroll makes the viewability callback move the selected day and the strip week through every section on the way. `onScrollToIndexFailed` moves to `averageItemLength * index` and retries up to three times.
- The lists cannot tell "not started" from "loaded, empty" (the hook returns no `hasLoadedOnce` and may not change), so `screenStateOf` gets `hasLoadedOnce: false`; a retry from the error face passes `retrying` so the face keeps its spinner. The empty state can therefore show for the first frame of a first open (old behaviour: the empty sentence did the same).
- `ListRow.bodyPress` is only passed for a class with a description (an expand control with nothing to expand would lie); its `label` is `classes.available.rowLabel` (name, time, meta) because the text column no longer reads as the row.
- Chips go in a plain `View` in the row's `trailing`: `StatusChip` pins itself to `alignSelf: flex-start`, which would put it at the top of a 72 pt row.
- The drawn strip cell is taller than 48 (weekday line over the 36 pt pill); 48 is its minimum and its hit height.
- Copy: because the error face and empty state have a title, the existing `errorLoadFailed` and `empty` bodies were reworded (en and fr) and the error bodies no longer say "check your connection". French is a first draft for a native read.
- The safe-area `edges={['top', 'left', 'right']}` stays: they are device inset names, so `epic35Screens.source.test.ts` ignores the `edges` list for the physical-side scan.
- `SegmentedControl` reused as is (role `tab`, "1 of 2", stacks above 130% are in its own tests; not re-verified on a device).

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile test` -- expected: all pass, incl. `classDayStrip`, `classBookings`, `services/classes`, the retargeted source tests
- `pnpm run typecheck`, `pnpm run check:i18n`, `pnpm --filter @gymos/mobile lint` -- expected: pass
- `bash scripts/ci-local.sh --only static` then `--only unit` -- expected: PASS per stage (no edits while it runs)

**Manual checks (owner, Story 38.1):**
- Classes in Light and Dark, English and French, with sessions across two weeks, none, offline and a full class; strip jump and scroll sync; empty states; 200% font; 320 and 360 wide; pale and dark gym colour. Scroll smoothness and jump accuracy on the weakest phone move to Story 38.6.
