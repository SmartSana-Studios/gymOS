---
title: '35-6 Streak tab: leaderboard standing, calendar block, badges row and section order (MA-24 lower half)'
type: 'feature'
created: '2026-12-01'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '2a50cab32b41413a3c9fb79f7bd2c6e2ea6a352a'
context:
  - '{project-root}/_bmad-output/planning-artifacts/epics-mobile-revamp.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-35-context.md'
  - '{project-root}/apps/mobile/AGENTS.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Under the new hero, the Streak tab still draws the leaderboard standing as a bordered card with an icon chip and a header above it, the Badges row as a second flat card with a chip, the legacy `ThemedText` in both, 24 pt side padding that the shared `ListRow` cannot sit inside, and no Refresh row, so the lower half reads as a stack of identical cards.

**Approach:** Story 35.6 of `epics-mobile-revamp.md` (with the Epic 35 intro and DoD-S1 to DoD-S6) is the source of truth for every acceptance criterion. Presentation only: the standing becomes a divided `ListRow` with the rank as a `stat-numeral`, the badges a divided `ListRow` with two new sentences, the calendar block the shared `CalendarPanel` without its hero, the sections get the order and `section-gap` spacing of UX-DR123, and the shared `RefreshRow` closes the screen. One pure field is added (`rankNumeral`) and one pure function (`badgesRowTitle`), each with parity tests.

## Boundaries & Constraints

**Always:** Order under the hero block (`WeeklyRingSection`, which already holds the Shield row, notice banner and comeback card): standing row, calendar block, badges row, `RefreshRow`; each only when its data exists (the standing returns null for `kind: 'hidden'`, all of them sit behind `gate === 'on'`); the three sections start `spacingTokens['section-gap']` (32) below the previous one, title to hero stays 16; the comeback card stays the only card. No `SectionHeader` is drawn: the rows say what they are and the calendar has its `MonthBar` heading, so the existing header-role elements (title, month heading, `ErrorFace` title) are the headers; a source test pins that no `Card` import remains in the screen. Margins: the scroll container loses its 24 pt `Spacing.four` side padding; the title, the off line, the ring section and the Refresh row sit in a wrapper with `screen-margin` (20, same as `ListRow`'s own inset) start and end, the two rows are full width (they bring their own 20). `calendarCellSize(windowWidth, inset = CALENDAR_INSET)` gains a second optional parameter (default and every existing test unchanged); `CalendarPanel` gains optional `inset?: number` (default `showHero ? CALENDAR_INSET : 0`, so Calendar's screen is unchanged) that insets every block, bar and cell size by it; the Streak tab passes `screen-margin`, giving a 33 pt cell at 290 (the device check reads it). `hideAtRiskHint`, the swipe, `showHero` off and all of 35.3's cell, hint, legend and detail rules stay. Standing row: `ListRow` gains additive optional `leadingNumeral?: string` (rendered `stat-numeral`, `flexShrink: 0`, start of the row; `leading` and every existing row unchanged). `HomeCardView` (card kind) gains `rankNumeral: string | null` = `String(standing.rank)` only on the rank sentence (the `isRank` branch), else null; `headline`, `isRank`, `line`, `updated`, `accessibilityLabel` and the error text stay as they are. `LeaderboardHomeCard` keeps its file and name: card kind is `ListRow` (`leadingNumeral` = `rankNumeral`, title `headline`, meta `line`, detail `updated`, caret, `onPress`, role `button`, `accessibilityLabel` = `view.accessibilityLabel`, so title, rank, behind line and updated time are read once; the numeral is not read twice); unranked and "Not enough members yet" show their sentence with no numeral and the same tap; skeleton is one 56 pt `Skeleton` block row in a `SkeletonGroup` (one "Loading" element); error is `ErrorFace` (title `view.title`, body `view.text`, retry `onRetry`; "Couldn't load. Tap to retry." beside a Try again button is an owner wording call, recorded in `deferred-work.md` for 38.1, no existing test value edited); a cached standing shows "Updated {time}" through the existing `view.updated`; only the member's own standing, never another's name (NFR-027). Badges row (in the screen, a `ListRow`, caret, `onPress` to `/badges`): `badgesRowTitle(rows, t)` in `lib/badgesView.ts` returns `engage.streak.badgesRow.some` ("{{n}} of {{total}} badges", `earnedCount` and `rows.length`) when one or more is earned, `engage.streak.badgesRow.none` ("Your first badge is one visit away") when none, and `engage.profile.badges.row` ("Badges") while rows are null (the hook is silent, cannot tell loading from none, so no skeleton or error face: the row stays and `/badges` owns those states; recorded). The label stays today's `${t('engage.profile.badges.row')}, ${profileBadgesValue(badgeRows, t)}` lines in the screen unedited ("Badges, 2 of 5"). New keys in `en.json` and `fr.json`, `check:i18n` parity passes, French flagged for a native read (suggested: "{{n}} badges sur {{total}}", "Votre premier badge est à une visite"). Refresh: one `refreshing` state feeds `RefreshControl` and `<RefreshRow onRefresh={() => void handleRefresh()} refreshing={refreshing} />` with no `updatedAt` (no hook holds a load time and none may change; the "Updated {time}" half is a follow-up, as in 35.2 to 35.4); the row carries the "Refresh" accessibility action; `handleRefresh` stays the exact `Promise.all([loadRing(), calendar.refresh()])` plus `setBadgesReload`, so one pull still reloads the engagement read with the standing, the calendar and the badge count. A failing or offline section changes only itself. Files touched leave no `ThemedText`, `IconChip`, `Card` (screen and `LeaderboardHomeCard`), hex literal, `left` or `right`, or literal sentence; `eslint/hex-allowlist.json` may only shrink (neither file is listed today, verify).

**Never:** Edit `use-home-leaderboard.ts`, `use-home-engagement.ts`, `use-badges.ts`, `use-calendar.ts`, `lib/engagementGate.ts`, a service or a query, or add a request or route. Show another member's name or rank. Change which rank, total, visit-day count or badge count shows, the gate, the loaders, `loadSeq` or the focus reload. Edit expected values in `leaderboardView.test.ts`, `badgesView.test.ts`, `weeklyRing.source.test.ts`, `calendarLayout.test.ts` (the new second argument adds cases, none removed). Pass `showHero` from the Streak tab. Push. Start another story.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Ranked | rank 9 of 43, 2 behind | numeral "9", title "Rank 9 of 43 this month", meta behind line, caret; `rankNumeral` "9" | N/A |
| Unranked / too few | not ranked, or fewer than 3 ranked | existing sentence, no numeral (`rankNumeral` null), still opens `/leaderboard` | N/A |
| Device copy | offline, cached standing | numeral and rank plus "Updated 9:05" | N/A |
| Standing loading / failed / dark | skeleton / error / hidden | skeleton row / `ErrorFace` with retry / nothing, no gap | retry = existing `retryLeaderboard` |
| Badges | 0 earned / 2 of 5 / rows null | "Your first badge is one visit away" / "2 of 5 badges" / "Badges" | label stays "Badges, 2 of 5" or "Badges" |
| Cell size | width 290, inset 20 / default | 33 / 34 | floor 24 |
| Large type | 200% font | rows wrap, numeral caps at 130%, nothing clipped | N/A |
| Pull to refresh | pull, Refresh button, a11y action | the same four reloads each | N/A |

</frozen-after-approval>

## Code Map

- `apps/mobile/src/app/(tabs)/streak/index.tsx` -- the screen: drop `Card`, `IconChip`, `ThemedText`, `Pressable`, `Spacing` padding; add `ListRow`, `RefreshRow`, margin wrapper, `section-gap`, `inset` on the panel; hooks, `loadRing`, `handleRefresh`, `ringShowsHint`, toast, off line untouched.
- `components/LeaderboardHomeCard.tsx` (rewrite on `ListRow`, `ErrorFace`, `Skeleton`; props `view`, `onPress`, `onRetry` unchanged); `lib/leaderboardView.ts` (`rankNumeral`), `lib/badgesView.ts` (`badgesRowTitle`, beside `profileBadgesValue`).
- `components/ui/ListRow.tsx` (additive `leadingNumeral`), `components/CalendarPanel.tsx` (`inset`), `lib/calendarLayout.ts` (`calendarCellSize` second argument).
- Reuse, not edited: `components/ui/ErrorFace`, `Skeleton`, `SkeletonGroup`, `RefreshRow`, `Text`, `Icon`; `constants/tokens` (`spacingTokens`), `CalendarGrid`, `MonthBar`, `AtRiskHint`, `WeeklyRingSection`. Read only: `hooks/use-home-leaderboard.ts` (`HomeLoad`), `hooks/use-badges.ts` (`useBadgeRows`).
- Tests retargeted, never weakened: `lib/homeStreakLine.test.ts` ("the Streak screen" block: the flat `Card` pin becomes a `ListRow` pin; the other pins hold as written), `lib/weeklyRing.source.test.ts` (the section-order pin at ~564 still holds), `lib/epic35Screens.source.test.ts` (`LeaderboardHomeCard.tsx` joins `EPIC_35_FILES`; the `showHero` pin and the panel prop-string pin gain `inset`; new Streak pins), `lib/ui/structure.source.test.ts` (ListRow pin for `leadingNumeral`), `lib/ui/feedback.source.test.ts` (adopters gain `LeaderboardHomeCard.tsx`, `RefreshRow` use), `lib/calendarLayout.test.ts` (new cases only), `leaderboardView.test.ts` and `badgesView.test.ts` (new cases only), `eslint/hex-allowlist.json`.

## Tasks & Acceptance

**Execution:**
- [ ] `lib/leaderboardView.test.ts`, `lib/badgesView.test.ts`, `lib/calendarLayout.test.ts` -- write the new cases FIRST (both languages): `rankNumeral` equals `String(rank)` and sits inside `headline` for the same standing, null for unranked, fewer than 3, skeleton-free kinds; `badgesRowTitle` for 0, 2 of 5, null, and the label unchanged; cell size 33 at 290 with inset 20 and 34 by default; one run with the wrong rank field to see a test fail
- [ ] `leaderboardView.ts`, `badgesView.ts`, `calendarLayout.ts`, `ListRow.tsx`, `CalendarPanel.tsx` -- the small additions above
- [ ] `LeaderboardHomeCard.tsx`, `app/(tabs)/streak/index.tsx` -- rebuild and wire; `locales/en.json`, `fr.json` -- the two keys
- [ ] source tests above -- retarget and extend: order (`WeeklyRingSection` < `LeaderboardHomeCard` < `CalendarPanel` < badges `ListRow` < `RefreshRow`), no `Card`, `ThemedText`, `IconChip` in the screen or the standing file, `<RefreshRow` without `updatedAt`, `<CalendarPanel` without `showHero`; run once with `ThemedText` restored to see a pin fail, then restore
- [ ] `docs/decisions.md` (dated entry, newest first; recheck line citations), `deferred-work.md` (the Updated-time half, the error wording, the 24 to 20 margin), `sprint-status.yaml` (`35-6-streak-tab-leaderboard-standing-calendar-block-badges-row-an` to `review`, one `# last_updated` line), one local commit with "35-6" in the subject

**Acceptance Criteria:**
- Given the tab with the gate on, when it shows, then the sections appear in the order above, in Light, Dark, English and French, with 20 pt margins, 32 pt gaps, role `header` on every header, hit areas of 44 (48 Android) and no horizontal clipping at 200% font.
- Given the same data, then the rank and total, the visit-day count and the badge count equal today's, `leaderboardView.test.ts`, `badgesView.test.ts` and `weeklyRing.source.test.ts` pass with expected values unedited, and no other member's name appears.
- Given the commands under Verification, then they pass, lint warnings not up; `scripts/ci-local.sh --only static` may fail only on the known load-sensitive `scripts/landing-gate` timing tests.

## Implementation Notes

Orchestrator read: report checked against git (commit 25c6adf5); spec written by one subagent and built by a fresh one. For the owner: the Streak scroll container lost its 24 pt side padding (hero edge 24 -> 20, rows full width, 33 pt calendar cells at 290 wide); the standing row is a ListRow with a rank numeral (rankNumeral on HomeCardView), skeleton and ErrorFace states; the badges row keeps the Badges, 2 of 5 label and shows plain Badges while rows are null (the hook cannot tell loading from none); no Updated-time on the Refresh row (no hook holds a load time); the standing error wording stays Couldn't load. Tap to retry. with a Try again button (owner wording call). Small shared additions: ListRow leadingNumeral, calendarCellSize inset argument, CalendarPanel inset prop, badgesRowTitle. French badge sentences need a native read. Per-story review skipped (lighter revamp cadence). Device checks to Story 38.1.

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile test` -- expected: all pass, incl. the new parity cases and the retargeted source tests
- `pnpm run typecheck`, `pnpm run check:i18n`, `pnpm --filter @gymos/mobile lint` -- expected: pass
- `bash scripts/ci-local.sh --only static` then `--only unit` -- expected: PASS per stage (no edits while it runs)

**Manual checks (owner, Story 38.1):**
- Streak in Light and Dark, English and French, ranked and unranked, 0 and 2 badges, offline with a cached standing, pale and dark gym colour, 200% font, 360 and 290 wide (33 pt cells, the 20 versus 24 margin on the hero); one pull, the Refresh button and the screen reader's Refresh action each reload all sections.
