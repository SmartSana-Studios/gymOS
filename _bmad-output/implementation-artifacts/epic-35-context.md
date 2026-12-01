# Epic 35 Context: Classes, streak and engagement screens

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

A member opens Classes and sees the schedule grouped by day under a week strip, opens Streak and sees the weeks-in-a-row numeral large beside the weekly ring, and moves from there to the calendar, the leaderboard, the weekly goal sheet, the badge shelf and the milestone celebration. Each screen has its own structure and one dominant element instead of a stack of identical cards, in both themes and in English and French. Every number on these screens is the number the app shows today for the same data, and nothing about who can see whom on the leaderboard changes.

## Stories

- Story 35.1: Classes: separate presentation from logic
- Story 35.2: Classes: day strip, divided rows, bookings and states
- Story 35.3: Calendar: month grid, month bar and the visits screen
- Story 35.4: Streak tab: the streak numeral, the weekly ring and the goal row
- Story 35.5: Streak tab: Shield row and sheet, notice banner and comeback card
- Story 35.6: Streak tab: leaderboard standing, calendar block, badges row and section order
- Story 35.7: Leaderboard: own-rank block, rows and the first-open notice
- Story 35.8: Weekly goal: the goal sheet
- Story 35.9: Badges: hero tile, shelf and detail sheet
- Story 35.10: Milestone celebration screen
- Story 35.11: Share image: fixed dark composition

## Requirements & Constraints

- Presentation only: no logic change is delivered by this epic. New pure view-model fields and helpers only re-express numbers the app already reads, each with a parity test in its story. Leaderboard privacy and counts, and engagement counts, are frozen.
- Every shared piece (list row, section header, bottom sheet, back control, notice card, the "Updated {time}. Refresh" row, chips, banner, toast, error face, empty state, skeleton, focus ring, stat numeral, avatar) comes from Epic 32 and is only reused; the badge tile is specific to Story 35.9.
- Screen stories meet the six items of the Definition of Done for screen stories: dominant element and tokens only, every state designed, both themes with the gym accent checked on a pale and a dark colour, English and French with key parity and start and end layout properties, 200% font scale with 44 and 48 pt hit areas and reduced motion, parity and proof with a device check line.
- Extraction before restyle: a story with "separate presentation from logic" moves logic into a hook or pure module and presentation into prop-only components, proven by the existing tests passing before and after.
- Dates, times and amounts use `lib/localeFormat.ts` (Epic 33): Monday-first week, English and French patterns, `formatFcfa`.
- The mobile suite is node-only vitest with no component renderer: proof is pure-function and source-reading tests, typecheck, `check:i18n`, lint, and the owner's device check at the end of the revamp.

## Technical Decisions

- Logic hooks sit in `apps/mobile/src/hooks/`, pure rules in `apps/mobile/src/lib/` with tests, prop-only components in `apps/mobile/src/components/`; source-reading tests (in the style of `lib/weeklyRing.source.test.ts`) fail when a presentation file imports `@/services/*`, `@/lib/supabase` or `expo-router`.
- The Home epic's patterns apply: a pure view model (`lib/homeHero.ts`), a pure announcement plan, an exhaustive switch over action ids, `screenStateOf` for loading, error and empty faces.
- Story 35.4 reuses the `CountUpNumeral` of Story 34.4.

## Cross-Story Dependencies

- 35.2 builds on the files 35.1 creates; 35.4 to 35.6 build the Streak tab in order; 35.8 reuses `SheetHeader` inside the expo-router form sheet.
- Deferrals that name a later story in `deferred-work.md` (`closes_in`) are acceptance criteria of that story: 35.3 (calendar corner glyphs in the narrowest cell) and 35.4 are already named there.
- Device checks go to Story 38.1 and measurements to 38.6; one EAS build at the end of the revamp.
