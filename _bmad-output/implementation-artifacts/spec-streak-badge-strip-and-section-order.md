---
title: 'Streak tab: a badge strip card, and the badges and calendar come first'
type: 'feature'
created: '2026-12-15'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '15d5ba5f78dd62af6db50058febab5c8150c0bf5'
context:
  - '{project-root}/_bmad-output/planning-artifacts/ux-designs/ux-gym_os-2026-11-28/DESIGN.md'
  - '{project-root}/_bmad-output/planning-artifacts/ux-designs/ux-gym_os-2026-11-28/EXPERIENCE.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The owner (phone QA, 2026-12-15): the badges section on the Streak tab is "down there, just odd, meanwhile it is something important", and the calendar must be "equally seen amongst the first things". Today the tab ends streak block, one-line leaderboard row, calendar, then the badges as a plain list row ("5 of 5 badges") above Refresh.

**Approach:** Replace the plain row with a card (`BadgeStrip`): the count sentence and a caret, under it the five badges as round medals (earned a solid accent circle with its glyph, to earn a 1 pt border circle). Order: streak block, badge strip, calendar, leaderboard row, Refresh. Owner chose "badge strip card above calendar"; the leaderboard row moving below the calendar is the builder's call.

## Boundaries & Constraints

**Always:** The strip is one button (label = the existing count label) that opens /badges; medals are decoration hidden from assistive technology; shape accompanies colour; logical start/end only; both themes, any gym accent, English and French, RTL; five medals fit from 290 wide.

**Never:** Change the Badges screen, the Profile row, Home, any word in the locale files, the services, or the calendar. No HTML mock. No push, no EAS build.

## Acceptance

Given the Streak tab with the engagement gate on, the sections run streak block, badge strip, calendar, leaderboard row, Refresh. Given badges unknown, only the strip's first line shows. Given 2 of 5 earned, two medals are accent circles and three outlined circles, in shelf order. Tapping the strip opens /badges.

</frozen-after-approval>

## Code Map

- `apps/mobile/src/lib/badgesView.ts` -- `badgeStripGlyphs`, `stripMedalSize` (pure).
- `apps/mobile/src/components/BadgeStrip.tsx` -- the card.
- `apps/mobile/src/app/(tabs)/streak/index.tsx` -- order and wiring.

## Tasks & Acceptance

- [x] Pure helpers and tests (shelf order, unknown rows, medal size at 290/320/360/430).
- [x] `BadgeStrip` and the Streak tab wiring; order and strip pins retargeted deliberately (`epic35Screens.source.test.ts`, `weeklyRing.source.test.ts`, `homeStreakLine.test.ts`).
- [x] DESIGN.md (`badge-strip`), EXPERIENCE.md (MA-24 sections), docs/decisions.md.
- [x] Web render of the Streak tab (order, margins, 390 and 320, light): strip card x=20 to 370 like the cards above, five medals evenly spaced and symmetric at 390 (44 pt) and 320 (41 pt).
- [x] Review and triage.

## Implementation Notes

Built 2026-12-15. The strip's medals are its own circles (not `BadgeGlyph`, which is a fixed 48 pt rounded square), sized by `stripMedalSize` from the window width minus the screen margins and the card inset. `badgesRowTitle` and the label are unchanged, so every word is as before.

## Spec Change Log

## Review Triage Log

Review 2026-12-15: Edge Case Hunter (8), Verification Gap (1 + 2 other).

| Finding | Verdict | Route | Evidence |
|---|---|---|---|
| Strip's earned/locked style and size wiring only source-pinned; fit test hard-coded 20 and 16 (VG, EC) | low | patch | `STRIP_MARGIN`, `STRIP_CARD_INSET`, `stripContentWidth` now shared by the component and the test; no render harness exists in the repo, so the earned/locked ternary stays source-pinned (deferred) |
| Escaped backticks in the component comment (VG) | low | patch | fixed |
| Window under 272 pt: 32 floor beats the fit (EC) | false | reject | no phone is that narrow; 290 is the smallest the app supports |
| Non-finite width (EC) | false | reject | `useWindowDimensions` never returns NaN |
| Empty rows array draws five locked medals (EC) | false | reject | `[]` is "no badge earned yet" and the title says "Your first badge is one visit away"; unknown is `null` |
| Wide tablet: gaps grow (EC) | low | reject | phone app; no tablet layout is supported |
| Caret does not mirror in right-to-left (EC) | low | defer | the plain list row had the same caret; no caret in the app mirrors; recorded in deferred-work |
| Earned medal has no border, so its inner box differs by 2 pt (EC) | false | reject | both are the same outer size; fill versus outline is the intended cue |
| Spec claim "RTL" (EC) | low | reject | row direction and spacing flip on their own; only the caret is the deferred item |
