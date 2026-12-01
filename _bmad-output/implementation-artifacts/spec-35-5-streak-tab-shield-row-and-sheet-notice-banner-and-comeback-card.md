---
title: '35-5 Streak tab: Shield row and sheet, notice banner and comeback card (MA-24 Shield, notice and comeback sections)'
type: 'feature'
created: '2026-12-01'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: 'a930f548ce918656581cbea146e530be5a1de398'
context:
  - '{project-root}/_bmad-output/planning-artifacts/epics-mobile-revamp.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-35-context.md'
  - '{project-root}/apps/mobile/AGENTS.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Under the Streak hero the Shield area is still the Epic 31 draft: an `IconChip` and `ThemedText` row, a bordered notice row with a hand-made close, a flat `Card` for the comeback with `ThemedText` and legacy colours, stamp segments on a legacy track, and an explainer that is a hand-rolled `Modal` with an `rgba` backdrop and no close control, focus move or grabber.

**Approach:** Story 35.5 of `epics-mobile-revamp.md` (with the Epic 35 intro and DoD-S1 to DoD-S6) is the source of truth for every acceptance criterion. Presentation only: the Shield chip and its row, the explainer on the shared `BottomSheet`, the notice on the shared `Banner`, the comeback on the shared `NoticeCard`, the segments on the Epic 32 tokens. The one view-model change re-expresses numbers the `Engagement` row already holds. One `deferred-work.md` entry closes here (the last `ThemedText` in `WeeklyRingCard.tsx`).

## Boundaries & Constraints

**Always:** `lib/shieldView.ts` (still no arithmetic, sort, date step or Shield figure derived on the device; the one `addDays` stays) gives `ShieldExplainerView` four new fields from the same `row`: `held` = `row.shieldsHeld`, `cap` = `row.shieldCap`, `holding` = the new `engage.shield.explainer.holding` ("You hold {{held}} of {{max}}.") and `nextLine` = the view's own next-Shield line (same value as `ShieldView.nextLine`, null when it is); `title`, `body` (still `shieldEveryWeeks` and `shieldCap`) and `gotIt` are unchanged. Choices made here: (1) File names stay (`ShieldChip`, `ShieldExplainerSheet`, `ShieldNoticeRow`, `ComebackCard`, `StampSegments`, `WeeklyRingCard`); the `ShieldArea` function stays in `WeeklyRingCard.tsx` with its call, order and the outer-button pins, and keeps its row, notice, comeback order after the hero button, as siblings of it. (2) Shield row: `ShieldChip` is a `Pressable` button pill (`minHeight` 36, `surface` fill, `border` outline, `radius` full via the token table, padding from tokens), a `shield` `Icon` (`sm`, `text-secondary`) then `chip.label` ("2 Shields", the view's own words) in `body-small-strong`, hit area 44 (48 Android) through `hitSlopFor`; it takes a `ref` (React 19 prop, `Ref<HostInstance>`) so the sheet can return focus. The row stays `flexDirection: 'row'`, `flexWrap: 'wrap'`, chip first at the start, `nextLine` beside it as `Text variant="body-small"` in `text-secondary` (`ThemedText` leaves `WeeklyRingCard.tsx`); the row is drawn when `chip || nextLine`, as today, never "0 Shields". No Shield, N or cap figure is hard-coded anywhere. (3) `ShieldExplainerSheet` keeps its props (`visible`, `view`, `onClose`) and gains `returnFocusRef`; it is `BottomSheet` with `title={view.title}` (the sheet header is the `header` role, the Close `x`, the "Drag handle" grabber with its dismiss action, scrim, swipe, Android back and focus-to-title all come from the shared component, not rebuilt), and inside, top to bottom: `Icon name="shield" size="lg" color="text-secondary"` (the title row is the shared header, so the 32 pt glyph sits first in the body, as `FrontDeskSheet` does), `view.holding` in `body-strong`, `view.body` in `body`, `view.nextLine` in `body` `text-secondary` when not null, then one `Button` primary `view.gotIt` calling `onClose`. It opens only from the chip, which exists only while a Shield is held, so it never shows "0"; `ShieldArea` still renders it only `chip &&`. The `Modal`, the `rgba` backdrop and the `SafeAreaView` go; the file leaves `eslint/hex-allowlist.json`. (4) Notice: `ShieldNoticeRow` is prop-only (`notice`, `onDismiss`) over `Banner tone="info" icon="shield" message={notice.text} onDismiss={() => onDismiss(notice.id)}` (its tertiary "Got it" is `common.gotIt`, its polite announcement the banner's own, so the row's own live region and close button go); at most one notice and its order stay `buildShieldView`'s. (5) Comeback: `NoticeCard` gains three additive optional props, defaults unchanged so its other callers and the design check page stay as they are: `children` (drawn inside the body column after the text), `accessibilityLabel` (when set the card is one `accessible` element with that label and its descendants hidden from assistive tech) and `body` becomes optional. `ComebackCard` (prop-only, `view`) is a `NoticeCard` with `title` = `restored ? restored.title : view.title`, `accessibilityLabel={view.accessibilityLabel}`, no `action` (no phase has a tertiary action today: the restored card is recorded when it shows), tone `info`, and in the card, in today's order: restored body, or best-streak line (the numeral a nested `Text` `body-strong`; no `StatNumeral`), goal line, the numeral and `StampSegments` row ("1 / 3" only when `view.numeral`, never "0 / 3"), restart line, all `body`/`body-small` `Text`. The old `Card`, `ThemedText` and `useGymAccentColor` go; the fill colour is `useAccent().fill`. (6) `StampSegments` keeps its props exactly; its unfilled track becomes `theme.colors.border`, the queued segment stays a dashed outline in the passed colour; Home's `LoyaltyProgress` therefore gets the same track (recorded in the decisions entry; `homeView.source.test.ts` stays green). (7) No new fetch, state or route, and no new face: these sections have no data of their own, so while the ring view is `skeleton` or `error` (35.4's faces) `ShieldArea` draws nothing, as today (`view.kind === 'card'`), and offline shows the cached row with its dashed segment; a Shield-row skeleton line would flash for members who hold none (recorded). Both a notice and the comeback card may show together, as today (counts and phases are parity). (8) No red, "Streak lost", "0 weeks" or loss wording; accent roles are the segment fill only. Layout uses start and end; no hex, `rgba`, `ThemedText`, `MaterialIcons`, `IconChip` or literal sentence in the five Shield files and `WeeklyRingCard.tsx` (the Badges row and `ThemedView` in `streak/index.tsx` stay for Story 35.6). (9) New key `engage.shield.explainer.holding` in `en.json` and `fr.json` ("Vous en détenez {{held}} sur {{max}}.", flagged for a native read), parity passes.

**Never:** Edit `services/shieldNotices.ts`, `hooks/use-home-engagement.ts` (the `dismissShieldNotice` path), `lib/weeklyRing.ts`, `lib/engagementGate.ts` or the engagement services; change which Shield, notice, phase or figure shows, the saved and earned rules, the device store, or the single settle per focus; hard-code 4 or 2; add a second sheet level; weaken a test; push; start Story 35.6.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| 0 Shields, run active | `shieldsHeld` 0, next in 2 | no chip, the next-Shield line alone, no sheet | N/A |
| 1 or 2 Shields | held 1, cap 2 / held 2 | pill "1 Shield" beside "N more weeks…" / at the cap the maximum line | N/A |
| Open the sheet | tap the chip | glyph, title (header), "You hold 1 of 2.", rule with the server's N and cap, next line, "Got it" | tap again while open is ignored (one level) |
| Close five ways | scrim, swipe, Android back, Close, "Got it" | all call `onClose`; focus returns to the chip | N/A |
| Notice | saved or earned, not dismissed | info banner with the existing text and "Got it" | dismiss records through `dismissShieldNotice` |
| Comeback phases | empty / progress / lapsed / restored | segments only / "1 / 3" and its label / restart line / one-time message; one spoken sentence | no "0 / 3" |
| Pale and dark gym colour | accent very pale or dark | segment fill from `useAccent().fill`; chip, banner and sheet use neutral roles | N/A |
| Faces | skeleton / error / offline cached | 35.4's faces own the section; cached card keeps its dashed segment | N/A |

</frozen-after-approval>

## Code Map

- `apps/mobile/src/components/WeeklyRingCard.tsx` -- `ShieldArea`: ref on the chip, `Text` for the line, `returnFocusRef`; `WeeklyRingSection`, its props and the outer button untouched.
- `components/ShieldChip.tsx`, `ShieldExplainerSheet.tsx`, `ShieldNoticeRow.tsx`, `ComebackCard.tsx`, `StampSegments.tsx` (shared with `components/home/LoyaltyProgress.tsx`; props frozen) -- rebuilt as above; `lib/shieldView.ts` and `shieldView.test.ts` -- the four explainer fields and their parity case.
- `components/ui/NoticeCard.tsx` -- additive `children`, `accessibilityLabel`, optional `body`.
- Reuse, not edited: `components/ui/BottomSheet`, `SheetHeader`, `Banner`, `Button`, `Icon`, `Text`; `useAccent()`, `useTheme()`, `lib/a11y.ts` (`hitSlopFor`), `lib/ui/feedbackSpec.ts` (`noticeCardSpec`), `FrontDeskSheet.tsx` as the pattern. Read only: `services/shieldNotices.ts` and its test, `app/(tabs)/streak/index.tsx` (`onDismissNotice={dismissShieldNotice}` pin stays).
- Tests retargeted, never weakened: `lib/weeklyRing.source.test.ts` (the Shield pins at ~825 to ~870: the explainer pin reads `BottomSheet`, `view.gotIt`, `view.body`, `onClose` in place of the Modal text; the chip pin reads `hitSlopFor` and `minHeight: 36` in place of `minHeight: 44`, and `<ShieldChip` with `ref`; the `ShieldNoticeRow text flex: 1` pin moves to `Banner`; `SHIELD_FILES` figure scans, the outer-button, `onPressCard` once and `<StampSegments` pins stay), `lib/ui/structure.source.test.ts` (the "existing Modal sheets" list drops `ShieldExplainerSheet.tsx`; a new pin says it is a `BottomSheet`), `lib/ui/feedback.source.test.ts` (adopters gain `ShieldNoticeRow.tsx`, `ComebackCard.tsx`; the NoticeCard pin of one `<Button` and `variant="tertiary"` stays; add pins for the new props), `lib/epic35Screens.source.test.ts` (the five Shield files join `EPIC_35_FILES`; pins: no `ThemedText` or `IconChip` in them or in `WeeklyRingCard.tsx`, the sheet uses `BottomSheet` with `returnFocusRef`, the notice uses `Banner` with `onDismiss`, the comeback uses `NoticeCard` and `accessibilityLabel`), `eslint/hex-allowlist.json` (remove `ShieldExplainerSheet.tsx`; may only shrink), `lib/shieldView.test.ts`, `services/shieldNotices.test.ts`, `weeklyRing.test.ts`, `homeView.source.test.ts` green and unedited in expected values.

## Tasks & Acceptance

**Execution:**
- [ ] `lib/shieldView.ts`, `shieldView.test.ts` -- the four fields; cases that `held` and `cap` equal the row (0, 1, 2, a cap of 3), `body` still carries the row's N and cap, `holding` has both numbers, `nextLine` equals `view.nextLine`; one run with `cap` swapped for `shieldEveryWeeks` shows a test can fail
- [ ] `ui/NoticeCard`, `StampSegments`, `ShieldChip`, `ShieldExplainerSheet`, `ShieldNoticeRow`, `ComebackCard`, `WeeklyRingCard` -- build and wire per Always
- [ ] `locales/en.json`, `fr.json` -- the one key, `pnpm run check:i18n`
- [ ] source tests and `hex-allowlist.json` above -- retarget and extend; pins shown failing once (restore `Modal` in the sheet, restore `ThemedText` in the card)
- [ ] `deferred-work.md` -- the `closes_in: Story 35.5` `ThemedText` entry marked CLOSED with the test named; follow-up recorded (Shield row has no skeleton of its own; the glyph sits in the sheet body, below the title row)
- [ ] `docs/decisions.md` (dated 2026-12-01 entry at the top; recheck line citations), `sprint-status.yaml` (`35-5-streak-tab-shield-row-and-sheet-notice-banner-and-comeback-c` to `review`, one `# last_updated` line), one local commit with "35-5" in the subject, nothing pushed

**Acceptance Criteria:**
- Given a member with 0, 1 and 2 Shields, a saved-week notice and a comeback window, when Streak opens, then the row, banner and card show below the hero in Light, Dark, English and French with Home's numbers, and tapping the chip never opens the calendar.
- Given the Shield sheet, when it closes by any of its five ways, then focus returns to the chip, the background is silent while it is open, and its title is a `header`.
- Given the comeback card, then a screen reader hears one sentence, no "0 / 3" is drawn, and Home's rewards block still renders its segments.
- Given 200% font scale and a pale or dark gym colour, then nothing clips and every target is 44 pt (48 Android).
- Given the commands under Verification, then they pass, lint warnings not up; `scripts/ci-local.sh --only static` may fail only on the known load-sensitive `scripts/landing-gate` timing tests.

## Implementation Notes

Orchestrator read: report checked against git (commit b4542439); spec written by one subagent and built by a fresh one. For the owner: the Shield sheet moved to the shared BottomSheet so its 32 pt glyph sits in the body below the shared title row; ShieldExplainerView gained held, cap, holding and nextLine (no arithmetic added) and one new key engage.shield.explainer.holding; NoticeCard gained three additive optional props; StampSegments' unfilled track is now the border token, which Home's LoyaltyProgress shares; no skeleton or error face was built for the Shield row (those sections have no data of their own). The ThemedText deferral from 35.4 is closed. French strings need a native read. Per-story review skipped (lighter revamp cadence). Device checks to Story 38.1.

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile test` -- expected: all pass, incl. `shieldView`, `shieldNotices`, `weeklyRing`, `homeStreakLine` and the retargeted source tests
- `pnpm run typecheck`, `pnpm run check:i18n`, `pnpm --filter @gymos/mobile lint` -- expected: pass
- `bash scripts/ci-local.sh --only static` then `--only unit` -- expected: PASS per stage (no edits while it runs; a few minutes per stage)

**Manual checks (owner, Story 38.1; measurements Story 38.6):**
- Streak in Light and Dark, English and French, 100% and 200% font, pale and dark gym colour, as a member with 0, 1 and 2 Shields, with a saved-week notice, in a comeback window (empty, 1 of 3, lapsed, restored) and offline (`scripts/epic30-31-qa` personas); the sheet opened and closed by scrim, swipe, Android back, Close and "Got it", with focus back on the chip; Home's rewards segments on the new track.
