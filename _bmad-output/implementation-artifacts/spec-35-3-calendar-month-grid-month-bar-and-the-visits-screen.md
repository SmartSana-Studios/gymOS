---
title: '35-3 Calendar: month grid, month bar and the visits screen (MA-18)'
type: 'feature'
created: '2026-12-01'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '40b07347c8dbc9e2dbd24a1732ab7c23c171b7d2'
context:
  - '{project-root}/_bmad-output/planning-artifacts/epics-mobile-revamp.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-35-context.md'
  - '{project-root}/apps/mobile/AGENTS.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The calendar draws its month in a bordered card under a small summary sentence, with a text arrow, 44 pt cells that cannot shrink, an opacity-dimmed disabled caret, cell states drawn from legacy colours and no designed list for large type, so the number of visit days is not the first thing a member reads.

**Approach:** Story 35.3 of `epics-mobile-revamp.md` (with the Epic 35 intro and DoD-S1 to DoD-S6) is the source of truth for every acceptance criterion. Presentation only: the visit-day count as a `hero-numeral`, a `MonthBar`, a plain grid of redrawn day cells, the shared `BackControl`, `ListRow` detail, skeleton and `ErrorFace` states and a `RefreshRow`; every state still comes from `lib/calendarView.ts`. One `deferred-work.md` entry closes here (corner glyphs in the narrowest cell, from the Epic 32 closure review).

## Boundaries & Constraints

**Always:** `lib/calendarLayout.ts` (pure, no I/O, no date work) exports: `calendarCellSize(windowWidth)` = `min(40, floor((w - 2*16 - 6*3) / 7))`, floor 24 (40 at 360, 38 at 320, 34 at 290; the spine's 36 at 290 is not met, the owner checks 290 on a device); `calendarShowsList(fontScale)` = scale above `FONT_SCALE_STACK` (1.3, from `lib/a11y.ts`); `visitDayList(weeks)` (one `{date, label, milestone}` per lit non-future day cell of the same `weeks` the grid draws, `label` = the cell's `accessibilityLabel`, i.e. full date plus state sentence, so the count equals the numeral); `swipeToShift(dx)` (dx at or below -50 gives +1, at or above 50 gives -1, else 0); `cornerMarksVisible(cellSize)` (false below 32, closing the deferred item) and `cornerMarkBoxes(cellSize)`. Choices made here: the list threshold is the epic's 130%, not `fontScaleBand().list` (1.95, UX-DR155); this conflicts with `a11y.ts` and is recorded in the decisions entry with the one constant to change, `a11y.ts` and its test untouched. Cells: fixed visual size from `calendarCellSize` centred in seven equal flex columns (the weekday header uses the same columns), a 44 pt (48 Android) hit through `hitSlopFor(size, size, Platform.OS)` (neighbours overlap by a point or two: the stated exception to the 8 pt gap rule), rows 3 pt apart, the screen margin 16 start and end, no card. States by shape: empty `border` outline; lit `accent.fill` with `accent.onAccent` numeral and the check at the end-top corner; today 2 pt `text-primary` outline; at risk 2 pt `status-warning-fill` outline with a 12 pt `clock` at start-top, the hours in `caption`, the existing `useAtRiskPulse` (its pins stay); milestone lit plus a 14 pt `star` in `on-accent` at start-top; Shield a 12 pt `shield` in `text-secondary` on a `surface` fill at end-bottom (the hairline under a saved week stays); pending 2 pt dashed `border-strong`; future `text-tertiary`, no outline, not tappable (the opacity dim goes); the tapped day keeps a 2 pt `text-primary` ring 3 pt outside the cell. Numeral `body-small-strong`, `maxFontSizeMultiplier` 1.3. Below 32 every corner mark and the hours text are hidden (fill, outline and dash still tell the state; the cell label and the detail row carry the words); a test pins that no two mark boxes overlap at 32 and above; numeral clearance at 290 wide is a device check. Above 130% the grid is replaced by `ListRow`s from `visitDayList` under the month bar (the weekday header and the grid are not drawn; the legend and detail row stay). `CalendarPanel` keeps its props and gains optional `showHero` (default false): only `app/calendar.tsx` passes it, so the Streak tab (35.6 owns its block) keeps the small summary sentence, now `Text` `body-small`, and its other props, the `hideAtRiskHint` gate and the swipe stay. Hero: `view.summary` split as today; the numeral is `Text variant="hero-numeral"`, its label `summary.after` trimmed (no new key), start-aligned on `background`, hidden from assistive tech (the month heading keeps `heading.accessibilityLabel`); an empty month shows `summary.text` in `body` and no numeral; error and offlineNone show none; loading shows one `Skeleton` block in the same `SkeletonGroup` as the 35 cell blocks (one shared pulse). Order: title row (`BackControl kind="back"` then `view.title` as `title` with header role), hero, `MonthBar`, `Banner tone="warning"` with `view.banner`, grid or list, `AtRiskHint` (logic untouched; only its text becomes `Text` `body-small`), legend (`body-small`, `text-secondary`, start-aligned, wraps), detail `ListRow` (title `view.detail`, no divider, static), `RefreshRow` calling `refresh` with no `updatedAt` (the hook holds no load time and may not change; the "Updated {time}" half is a follow-up, as in 35.2). `MonthBar` is prop-only: carets `caret-left` and `caret-right` 24 pt, 44 (48 Android) hit, a disabled caret `text-tertiary` with `accessibilityState` disabled and no opacity, month and year in `subheading` with the header role and `accessibilityLabel`. Errors: `ErrorFace` (new `engage.calendar.errorTitle` and `engage.calendar.offline.noneTitle`, body `view.message`, retry `refresh`); the warning tone, never red. New keys in both catalogues, parity passes, French flagged for a native read. The one `lib/calendarGrid.ts` edit: its `part()` formats through `formatWithLocale(date, intlLocale(language), { ...options, timeZone: 'UTC' })` instead of a raw `Intl.DateTimeFormat`, so the ceiling for it drops (ceilings only go down; total 10 to 9) and the one `timeZone:` pin keeps holding; no arithmetic and no exported output changes, `calendarGrid.test.ts` unedited. No hex literal, no left or right, no `ThemedText`, no `MaterialIcons`, no literal sentence in files touched.

**Never:** Edit `lib/calendarView.ts`, `hooks/use-calendar.ts` (no new state) or `services/visitDays.ts`. Add a request, a visit time (the "Visited at 8:14 AM" line is not built: no visit time exists in `services/visitDays.ts`; record as follow-up) or a route. Change which days are lit, any count, milestone, Shield, pending or at-risk rule, or the no-visit-time rule. Show red for a recoverable error. Weaken a test. Push. Start another story.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Month with visits | 9 visit days | numeral 9 and "visit days in November" under it, grid below | N/A |
| Empty month | 0 days | existing empty-month sentence, no numeral, never "0" | N/A |
| Cell size | width 360 / 320 / 290 / 150 | 40 / 38 / 34 / 24 | floor 24 |
| Font scale | 1.3 / 1.31 / 2.0 | grid / list / list; list length equals lit cells | N/A |
| Swipe | dx -50, 49, 50, -49 | +1, 0, -1, 0; off while a screen reader runs | N/A |
| Month bounds | first visit month / current month | previous caret disabled / next caret disabled (tertiary, no dim) | N/A |
| Cells | milestone 7, at risk, Shield Sunday, queued, future | each state distinct by shape; at risk pulses at most 3 cycles, still under Reduce Motion | N/A |
| Narrow cell | size 31 / 32 | corner marks hidden / shown | N/A |
| Faces | loading / error / offlineNone / cached | cell skeleton / ErrorFace / ErrorFace / banner | retry = `refresh` |

</frozen-after-approval>

## Code Map

- `apps/mobile/src/app/calendar.tsx` (83 lines) -- keeps `GymAccentColorProvider`, `useCalendar`, `RefreshControl`; gains `BackControl`, `RefreshRow`, `showHero`, `useWindowDimensions`; drops the text arrow and legacy `Spacing` styles.
- `components/CalendarPanel.tsx` (shared with `app/(tabs)/streak/index.tsx`, whose call is unchanged), `CalendarGrid.tsx`, `CalendarDayCell.tsx` (drops `CELL_SIZE`), `AtRiskHint.tsx` (shared with `WeeklyRingCard`); new `components/MonthBar.tsx`, new `lib/calendarLayout.ts` and `.test.ts`.
- Reuse: `components/ui/BackControl`, `Text`, `ListRow`, `Banner`, `ErrorFace`, `Skeleton` and `SkeletonGroup`, `RefreshRow`, `Icon`; `useAccent()`, `useTheme()`, `hooks/use-at-risk-pulse.ts` (`useAtRiskPulse`), `lib/a11y.ts` (`hitSlopFor`, `FONT_SCALE_STACK`), `lib/screenState.ts` is not needed (`view.face` decides). Read only: `lib/calendarView.ts` (`DayCellView`, `WeekView`, `CalendarView`), `hooks/use-calendar.ts`, `services/visitDays.ts`.
- Tests retargeted, never weakened: `lib/weeklyRing.source.test.ts` (star, shield, hairline and legend pins at lines ~759, ~897; `MonthBar.tsx` and `calendarLayout.ts` join `SCREEN_FILES`; the `timeZone:` pin stays true), `lib/homeStreakLine.test.ts` (the full-screen `<CalendarPanel ...>` string gains `showHero`; the `hideAtRiskHint` pins stay), `lib/localeFormat.source.test.ts` (drop the `lib/calendarGrid.ts` entry, total 10 to 9), `lib/epic35Screens.source.test.ts` (add the new and touched files to `EPIC_35_FILES`, plus calendar structure pins), `eslint/hex-allowlist.json` (may only shrink; none of these files is listed today, verify), `calendarView.test.ts`, `calendarGrid.test.ts`, `services/visitDays.test.ts` green and unedited.

## Tasks & Acceptance

**Execution:**
- [x] `lib/calendarLayout.ts`, `.test.ts` -- the five functions and every matrix row (list length equals lit cells, the 50 pt boundary both ways, 31 and 32, 1.3 and 1.31); one run against a wrong threshold to show a test can fail
- [x] `lib/calendarGrid.ts` -- `part()` through `formatWithLocale` only
- [x] `CalendarDayCell`, `CalendarGrid`, `MonthBar`, `CalendarPanel`, `AtRiskHint`, `app/calendar.tsx` -- build and wire
- [x] `locales/en.json`, `fr.json` -- the two title keys, parity passes
- [x] source tests above -- retarget; extend `epic35Screens.source.test.ts`
- [x] `docs/decisions.md` (dated entry, newest first; recheck line citations), `sprint-status.yaml` (`35-3-calendar-month-grid-month-bar-and-the-visits-screen` to `review`, one `# last_updated` line), one local commit with "35-3" in the subject

**Acceptance Criteria:**
- Given a month with visits, when Calendar opens, then the hero, month bar, banner, grid, hint, legend, detail row and Refresh row show in that order in Light, Dark, English and French; hit areas, roles and the month heading label hold; the visit-day count, lit days, today, at-risk hours, milestones (7, 30, 100), Shield weeks and pending days equal today's.
- Given the closed deferral, when the cell is narrower than 32 pt, then no corner mark or hours text is drawn and none overlaps another at 32 and above.
- Given the commands under Verification, then they pass, lint warnings not up; `scripts/ci-local.sh --only static` may fail only on the known load-sensitive `scripts/landing-gate` timing tests.

## Implementation Notes

Orchestrator read: report checked against git (commit 7e8cdc9d); spec written by one subagent and built by a fresh one. For the owner: the large-type list threshold is 130% (the epic text) while lib/a11y.ts documents FONT_SCALE_LIST 1.95 for the calendar (UX-DR155): one comparison in calendarShowsList and its test change if the owner prefers 1.95 (named in decisions.md and deferred-work.md); calendarGrid.ts part() now goes through formatWithLocale (the 33.1 ceiling table assigned that call to this story; total 10 -> 9); CalendarPanel gained showHero (default off, only calendar.tsx passes it) so the Streak tab keeps its summary line for 35.6; Updated-time on the Refresh row and a Visited-at line are not built (the hook and the service hold neither); corner glyphs of 12 and 14 pt are the 16 pt glyph scaled in a box; two source tests the spec did not name (feedback and structure) needed the calendar files added. The deferred corner-glyph item is closed. French strings need a native read. Per-story review skipped (lighter revamp cadence). Device checks to Story 38.1, pulse smoothness to 38.6.

- The panel computes the cell size and the font scale itself (`useWindowDimensions` in `CalendarPanel`), so `app/calendar.tsx` does not need it; the panel's props are unchanged. On the full screen the panel insets each block 16 itself (`showHero`); on the Streak tab it takes the inset of its parent (its 24 pt padding still fits: the cell formula leaves 2.5 pt of slack per column).
- The Icon registry's smallest size is 16 pt, so the 12 and 14 pt corner glyphs are that glyph scaled inside a box of the mark's size (`CornerGlyph`); `Icon` is unchanged.
- `calendarLayout.test.ts` mocks `react-native` and AsyncStorage (it imports `lib/a11y.ts` for `FONT_SCALE_STACK` and the real `buildCalendarView`).
- The hours text sits at the start-bottom, from the start edge to the Shield's edge, so it never overlaps the Shield box; the clock and the star share the start-top and never share a cell.
- `structure.source.test.ts` ("no screen imports BackControl") and `feedback.source.test.ts` (adopters list) gained the calendar files; no rule weakened.
- Follow-ups recorded in `deferred-work.md`: the Refresh row's "Updated {time}", the "Visited at" line, and the 130% versus 1.95 list-threshold conflict.

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile test` -- expected: all pass, incl. `calendarLayout`, `calendarView`, `calendarGrid`, `services/visitDays` and the retargeted source tests
- `pnpm run typecheck`, `pnpm run check:i18n`, `pnpm --filter @gymos/mobile lint` -- expected: pass
- `bash scripts/ci-local.sh --only static` then `--only unit` -- expected: PASS per stage (no edits while it runs)

**Manual checks (owner, Story 38.1):**
- Calendar in Light and Dark, English and French, 100% and 200% font, 360 and 290 wide, pale and dark gym colour, with a milestone day, an at-risk day, a Shield week and a queued visit (`scripts/epic30-31-qa` personas); numeral clearance beside the corner marks at 290; the 36 versus 34 cell at 290; the list fallback above 130%. Pulse smoothness on the weakest phone moves to Story 38.6.
