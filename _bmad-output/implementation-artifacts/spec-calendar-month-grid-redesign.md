---
title: 'Month grid calendar redesign: circles and bands, no boxes'
type: 'feature'
created: '2026-12-15'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '96f34122973889effd901d2073c944a0c99dcd97'
context:
  - '{project-root}/_bmad-output/planning-artifacts/ux-designs/ux-gym_os-2026-11-28/DESIGN.md'
  - '{project-root}/_bmad-output/planning-artifacts/ux-designs/ux-gym_os-2026-11-28/EXPERIENCE.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The owner (phone QA, 2026-12-15) finds the month grid "bizarre". Every day is a 40 pt outlined rounded square with tiny corner glyphs (check, clock, star, shield), a dashed, a pulsing and a solid outline, and a ring 3 pt outside the tapped day: forty boxes shouting at once.

**Approach:** Redraw the grid of the Calendar screen (MA-18) and the Streak tab as calm circles, from Mobbin references: [Liven](https://mobbin.com/screens/aa65235f-6b03-491f-bfda-8329766fb3a8) and [Future Pro](https://mobbin.com/screens/e8973bdb-59de-4269-8edf-167892981eaa) (plain numerals, a solid circle only on a workout day, nothing outlined), [Duolingo](https://mobbin.com/screens/801382ea-9bcc-4fd6-b461-a14b36161486) (consecutive days join as one rounded band), [Pliability](https://mobbin.com/screens/71a51c06-3b92-44ca-906a-b6645b9f1002) (the selected day soft, detail list below), [Centr](https://mobbin.com/screens/12af1edf-23b6-4421-971f-642aa09da194) (a small mark under the numeral). The design is text only (owner rule: no mock-ups).

## Boundaries & Constraints

**Always:** Every state keeps a shape cue as well as colour. Keep every accessibility label, role and state, the 44 pt (48 Android) hit area, Monday-first weeks, the visit-day list above 130% text, the skeleton, the legend, both themes, the gym accent, English and French, logical start and end only (RTL free), the finite at-risk pulse with Reduce Motion respected, no opacity dim of a future day. A cell holds the numeral and at most one mark.

**Never:** Change `lib/calendarView.ts` states or words, the Classes day strip (`DayStrip.tsx`), the share image, any service or database. No HTML mock or preview. No push, no EAS build.

## I/O & Edge-Case Matrix

| Scenario | State | Look |
|---|---|---|
| Ordinary or future day | no visit | plain numeral (`text-secondary`, future `text-tertiary`), no border, no fill |
| Visit day, alone in its row | lit | solid `accent-fill` circle, `on-accent` numeral, no check |
| Two or more visit days side by side in one row | lit run | one band: start end rounded, joins flat, finish end rounded; a run never crosses a row |
| Today | ring | 2 pt `text-primary` circle edge (warning and pulsing when at risk, dashed `border-strong` when a visit waits to sync) |
| Tapped day | selected | not lit: `surface-raised` circle behind the numeral; lit: 2 pt `on-accent` ring 3 pt inside the circle |
| Milestone day | lit + milestone | `star` 10 pt under the numeral |
| Shield Sunday | shield | `shield` 10 pt under the numeral, `text-secondary` |
| At-risk today | clock | the hours text (`caption`, warning text) under the numeral |
| Cell under 32 pt | narrow | numeral and shape only, no mark (as today) |

</frozen-after-approval>

## Code Map

- `apps/mobile/src/components/CalendarDayCell.tsx` -- redraw: circle, no border, one mark under the numeral; delete the corner glyph code.
- `apps/mobile/src/components/CalendarGrid.tsx` -- pass each cell its run position and the column width; row gap 6.
- `apps/mobile/src/lib/calendarLayout.ts` -- add `ROW_GAP`, `calendarColumnWidth`, `runPositions`, `markBox`; drop `cornerMarkBoxes` and `MARK_SIZE.check`.
- `apps/mobile/src/components/CalendarPanel.tsx` -- legend swatches become circles; pass `columnWidth` to the grid.
- `apps/mobile/src/lib/calendarLayout.test.ts`, `epic35Screens.source.test.ts` -- retarget pins; DESIGN.md and EXPERIENCE.md text; `docs/decisions.md`.

## Tasks & Acceptance

**Execution:**
- [ ] `lib/calendarLayout.ts` -- pure `runPositions(cells)` ('single' | 'start' | 'middle' | 'end' | null per cell, from lit non-future neighbours in the row), `calendarColumnWidth`, `markBox` -- the band and the mark are arithmetic, tested.
- [ ] `components/CalendarDayCell.tsx`, `CalendarGrid.tsx`, `CalendarPanel.tsx` -- draw per the matrix.
- [ ] tests -- retarget the pins; new tests shown able to fail (run positions, marks one per cell, no border on an ordinary cell).
- [ ] DESIGN.md, EXPERIENCE.md, decisions.md, sprint-status line -- text only.

**Acceptance Criteria:**
- Given a row with lit days Tuesday to Thursday, when the grid draws, then those three share one band and Monday and Friday do not touch it.
- Given a month with no visit, then no cell has a border or a fill.
- Given the full mobile suite, typecheck, lint, i18n and ci-local static and unit, then all pass; the grid was not seen on a device (owner check).

## Implementation Notes

Built directly, 2026-12-15, baseline `96f34122`. New in `lib/calendarLayout.ts`: `ROW_GAP` (6), `calendarColumnWidth`, `runPositions`, `bandBox`, `MARK_GLYPH`, `HOURS_LINE`, `MARKS_MIN_CELL` (36), `marksVisible`; removed `cornerMarkBoxes`, `cornerMarksVisible`, `CornerMark*`, `MARK_SIZE`. `CalendarDayCell` is a circle with a band behind it, one mark under the numeral; `CalendarGrid` passes `run` and `columnWidth`; `CalendarPanel` computes the column width and draws circle legend swatches. `lib/calendarView.ts` untouched (it still sets `glyph: 'check'`, which is no longer drawn). Pins retargeted on purpose: `epic35Screens.source.test.ts` (grid, cell, marks), `weeklyRing.source.test.ts` (star and Shield marks), `calendarLayout.test.ts` (corner-box tests replaced by run, band and mark tests). Shown able to fail: a `borderWidth` put back on the cell failed the cell pin; `runPositions` returning 'middle' for the last day of a run failed 3 tests. Rendered on web by a helper (Metro on a free port, Playwright, local Member A with a run of 3, a run of 2, a single day): dark 390 and 320 wide, light 390, today lit and unlit, a tapped lit and unlit day, on /calendar and the Streak tab; screenshots in `/tmp/claude-1000/cal-shots/` (session scratch, not kept). Not seen on a device.

## Spec Change Log

- 2026-12-15 (review): the matrix row "Cell under 32 pt: no mark (as today)" is built as 36 pt, and the mark is also dropped when numeral plus mark, at the phone's text scale (capped 1.3), are taller than the cell. Triggering finding: hours overflow at 130% text. KEEP: one mark at most under the numeral, hours then star then shield; the words stay in the label, the detail row and the hint line.

- 2026-12-15: the matrix row "Tapped day: not lit: `surface-raised` circle" is built as a `border`-coloured circle. The web render showed `surface-raised` is white (#FFFFFF) on the light background (#FAFAF7), so the tapped day vanished; `border` (#DEDFE3 light, #2E3035 dark) is visible in both. KEEP: a soft filled circle, no ring outside the cell.

## Review Triage Log

Review 2026-12-15: Blind Hunter (14), Edge Case Hunter (13), Verification Gap (2 + 4 other). Verdicts, grouped by root cause:

| Finding | Verdict | Route | Evidence |
|---|---|---|---|
| Hours (caption 16) plus numeral (20) overflow a 36-40 pt cell at font scale up to 1.3; test hard-coded the 20 (BH, EC, VG) | medium | patch | stack is (20+16) x scale = 46.8 at 1.3 in a 40 cell; `marksVisible(size, fontScale)` now derives both lines from the typography tokens and the cell reads `fontScale`; tests at 1, 1.1, 1.2, 1.3, 2 |
| Cell's selected fill, inner ring and mark precedence only source-pinned (VG, BH) | medium | patch | moved into pure `selectedLook` and `markKind` with unit tests; mutation (swapped lit/unlit) failed the test; band mapping pins added for `start: band.startInset`, `end: band.endInset`, the logical radii |
| DESIGN.md `segmented-control.selected-background` changed to `border` (BH, EC, VG) | medium | patch | my own over-broad replace; reverted to `surface-raised`, code and `segmentedSpec.test.ts` use it |
| Dead `CORNER_MARKS_MIN_CELL` and dead `styles.selectedColumn` (EC, BH) | low | patch | both deleted; grep shows no user |
| Escaped backticks in the cell docstring (BH) | low | patch | fixed |
| Shield glyph in `text-secondary` on a lit Shield Sunday (EC) | low | patch | tint is `on-accent` when the day is lit |
| DESIGN.md "about 36 at 290" (VG) | low | patch | 34 |
| Spec change log missing the 32 to 36 mark threshold (BH, EC) | low | patch | logged below |
| Narrow cells (32-35 pt, 290-310 wide) lose the clock and star cues (BH, EC) | medium | defer, recorded | same call as the owner-approved Epic 32 deferral; the words are in the label, the detail row and the hint line; recorded as a declared exception in DESIGN.md |
| Milestone Sunday in a Shield-saved week shows the star only (BH, EC, VG) | low | patch | order stated in DESIGN.md; label still carries both |
| Column width computed, not measured (BH, EC) | false | reject | both callers pass 16 (full screen) or 20 (Streak); `calendarCellSize` uses the same inset, and the web render shows the bands flush |
| `bandBox` when column < cell, window under about 200 pt (EC) | false | reject | gutter is clamped at 0; no phone is that narrow |
| Lit and faded together would be invisible (BH) | false | reject | `faded` is set from `future`, and a future day is never lit (`calendarView.ts:317`, count at 329 excludes it) |
| `calendarView` still emits `glyph: 'check'`/'clock' that nothing draws (BH, EC, VG) | low | defer | file is outside this change by the spec; recorded in deferred-work |
| Legend does not show band, selected or hours (BH) | low | reject | the legend lists states, not shapes; the band is the visit swatch repeated |
| `runPositions` per render, local `CellLike` type, token names "outline", prose in the `mark-size` token (BH) | low | reject | negligible; seven cells per week, no divergence named |
| Sprint-status "committed" before commit; screenshots not kept (BH) | low | reject | commit follows this review; screenshots are session scratch by decision (no mocks kept) |
| Mini variant and share image not audited (BH) | false | reject | the celebration mini cell and share image draw their own views (`grep CalendarDayCell` finds only the grid) |
| Acceptance "no cell has a border or fill" is false for a tapped day (EC) | false | reject | the criterion is stated for a month with no visit and no tapped day |

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile test`, `exec tsc --noEmit`, `lint`, `pnpm run check:i18n`, `bash scripts/ci-local.sh --only static` and `--only unit` -- expected: pass.
