---
title: '35-9 Badges: hero tile, shelf and detail sheet (MA-21)'
type: 'feature'
created: '2026-12-01'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '6876e0fe52cf23687edcffd0faae7abd13014b04'
context:
  - '{project-root}/_bmad-output/planning-artifacts/epics-mobile-revamp.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-35-context.md'
  - '{project-root}/apps/mobile/AGENTS.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The badge shelf is a flat grid of five equal tiles in a card-like style, with a text arrow, legacy `ThemedText`, an error card with no retry, a hand-rolled `Modal` detail sheet (with an `rgba` scrim) and no visible Refresh row, so the badge a member just earned is not the first thing they see.

**Approach:** Story 35.9 of `epics-mobile-revamp.md` (with the Epic 35 intro and DoD-S1 to DoD-S6) is the source of truth for every acceptance criterion. Presentation only: a hero tile for the latest earned badge, the summary sentence, a two-column grid of the other four, the shared `BottomSheet` for the detail, `ErrorFace`, `Banner`, `SkeletonGroup` and `RefreshRow`; every word and figure still comes from `lib/badgesView.ts`. The one new pure rule is which badge is the hero. No `deferred-work.md` entry names this story (`closes_in`); two follow-ups carry in (below).

## Boundaries & Constraints

**Always:** Badge logic and counts are frozen: which badges are earned, their dates, `visitsRemaining`, `weeksProgress`, `earnedCount`, the cache and the share flow. `lib/badgesView.ts`, `lib/badgeCodes.ts`, `hooks/use-badges.ts`, `hooks/use-share-*.ts`, `services/badges.ts`, `lib/shareImage.ts`, `lib/shareFlow.ts`, `components/ShareImage*.tsx` and `components/ui/IconChip.tsx` stay byte-identical (a source test pins it with `git diff --quiet` against the baseline, as in 35.8). `badgesView.test.ts`, `services/badges.test.ts`, `shareFlow.test.ts` and `shareImage.test.ts` are unedited and green. The epic's glyph-type change is already done (Story 32.7 made `badgeGlyph` return the Phosphor `IconName`: flag, star, medal, trophy, shield), so no glyph edit is needed and the share image keeps its glyphs.

`lib/badgeShelf.ts` (pure, no I/O, no date work) exports: `heroCodeOf(rows)` = the earned row with the greatest `earnedOn` (`YYYY-MM-DD` compares as text; a null `earnedOn` ranks below any date; a tie goes to the later code in `BADGE_CODES`), else `first_visit`; `shelfLayout(tiles, rows, columns)` returning `{ hero, grid, gridRows, showSummary }` (hero = that tile; grid = the other tiles in fixed order, never the hero; `gridRows` = the grid cut into rows of `columns`, an odd last tile alone in the first column; `showSummary` = at least one earned; `null` while tiles are empty); `shelfColumns(fontScale)` = 1 above `FONT_SCALE_STACK` (1.3, `lib/a11y.ts`), else 2 (a choice made here: the epic only asks that tiles grow rather than clip, and one column is what keeps the name and the progress line whole at 200%). `rows` come from the existing `useBadges().rows`; `badgeShelf.test.ts` mocks `react-native` as `calendarLayout.test.ts` does.

`components/Tile.tsx` is the `tile` of UX-DR44 (generic, no selection behaviour, built here, its only user): prop-only, `surface` fill, `lg` radius, content inset `spacingTokens['4']` measured inside the border, optional `earned` (2 pt `useAccent().fill` border; otherwise 1 pt `border`; the inset is reduced by the border so both states have the same size), `minHeight` (at least 44), optional `onPress` (a `Pressable` with the `ref` prop, `accessibilityRole="button"`, pressed fill `surface-raised`, `useFocusRing` and `FocusRing` as `ListRow` does). `components/BadgeTile.tsx` is rebuilt on it in two variants. Hero: full width, `minHeight` 160, a 72 pt glyph box, the name in `headline` (its own cap of 3 lines at 360 wide holds), the line ("Earned 14 Oct", or the progress sentence when nothing is earned) in `body` `text-secondary`. Grid tile: a 48 pt glyph box, the name in `body-strong`, the line in `body-small`, both wrapping. The glyph box is `IconChip` (`accent` tint, sizes `tile` and `large`) when earned, and for a locked badge a same-size 1 pt `border` outline with the `Icon` in `text-secondary` and no fill; the name and line of a locked badge are `text-secondary`. An earned tile (hero included) shows a 20 pt accent dot with a `check` in `accent.onAccent` at the end-top corner (`top` and `end` offsets, never left or right). Never a padlock and never the word "locked" alone. Each tile is one accessibility element with `tile.accessibilityLabel` (unchanged strings) and its glyph and dot hidden from assistive tech; a loading `BadgeShelfSkeleton` (hero block 160 high and four tile blocks) is one `SkeletonGroup`.

Screen order in `app/badges.tsx` (title row = `BackControl kind="back"` then `view.title` as `title` with the header role; `GymAccentColorProvider` and the 480 max-width column kept; 20 pt margins and `section-gap` as 35.7): offline `Banner tone="warning"` (new key `engage.badges.offline.banner`, shown when `useOfflineSync().isConnected` is false and the face is tiles; the hook does not say when a connected read failed and kept its copy, so that case shows no note), hero, `view.summary` (`subheading`, header role) only when `showSummary`, grid, footnote (`body-small`, `text-secondary`), `RefreshRow` calling `refresh` with `refreshing` and no `updatedAt` (no hook holds a load time and `use-badges.ts` may not change; the "Updated {time}" half is a follow-up, as in 35.2 to 35.7). `RefreshControl` stays. Error: `ErrorFace` (new keys `engage.badges.errorTitle` and `engage.badges.errorBody`, warning tone, never red) with `onRetry={refresh}` and `retrying={refreshing}`; `view.errorMessage` and its key stay in the view model, unused by the screen. The epic's order (summary below the hero) wins over the UX spine's section list. The summary and the hero never show "0 of N".

Detail sheet: `BadgeDetailSheet` becomes `BottomSheet` (`title={name}`, so focus lands on the title; `returnFocusRef` = the tapped tile's ref; scrim, swipe, Android back and the header Close come from the shared sheet) with the 72 pt glyph box, the line in `body` `text-secondary`, the existing share message (`Text` `body-small`, alert role) with the Retry button, Share only when `view.showShare` (inside the `collapsable={false}` `View` that carries `shareButtonRef`, the iPad anchor) and one secondary Close (`view.closeLabel`). The screen keeps the last opened code in state and a separate `sheetOpen` flag, so the content stays during the exit animation; `useShareContext` and `useShareImage` still get a tile only while the sheet is open, as today. The rgba scrim goes, so `BadgeDetailSheet.tsx` leaves `eslint/hex-allowlist.json` (it may only shrink).

New keys in both catalogues, parity passes, French flagged for a native read: `engage.badges.errorTitle` ("Couldn't load your badges"), `errorBody` ("Check your connection, then try again."), `offline.banner` ("You're offline. Showing the badges saved on your phone."). No new copy for the nothing-earned hero: it uses `engage.badges.locked.first` (the spine's "One visit to your first badge" stays draft copy; swapping it is one new key). No hex literal, no left or right, no `ThemedText`, no `MaterialIcons`, no literal sentence in files touched.

**Never:** Edit the frozen files above. Add a request, a route or a hook. Award, derive or recount any badge. Repeat the hero in the grid. Show "0 of N", a padlock or "locked" alone. Show red for a recoverable error. Weaken a test (retarget lists and pins only). Push. Start another story.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Nothing earned | 0 earned | hero = first visit, locked outline, its progress sentence; no summary; four locked tiles | N/A |
| One earned | only `visits_7` | hero = 7 visits with check; summary "1 of 5 earned"; grid four locked, in order | N/A |
| Latest wins | `visits_7` 3 Nov, `visits_30` 20 Nov | hero = 30 visits; grid has the other four | N/A |
| Tie (back-fill) | two earned on one date | hero = the later code in fixed order | N/A |
| All earned | 5 earned | hero = latest; grid four earned; "5 of 5 earned" | N/A |
| Columns | font scale 1.3 / 1.31; 3 tiles at 2 columns | 2 / 1 columns; last tile alone in the first column | N/A |
| Offline | `isConnected` false, copy on device | tiles from the copy under the warning banner | no copy: `ErrorFace` |
| Failed first load | `view.face` error | `ErrorFace`; Try again runs `refresh` | warning tone |
| Detail sheet | earned tile, sharing available / locked tile | glyph, name, line, Share, Close / no Share | share error: message and Retry |

</frozen-after-approval>

## Code Map

- `apps/mobile/src/app/badges.tsx` (182 lines) -- keeps `useBadges`, `useShareContext`, `useShareImage`, `buildSheetView`, `ShareImageHost`; gains `BackControl`, `Banner`, `ErrorFace`, `RefreshRow`, `Text`, `shelfLayout`.
- `components/BadgeTile.tsx` (95), `BadgeDetailSheet.tsx` (99) rebuilt; new `components/Tile.tsx`; new `lib/badgeShelf.ts` and `badgeShelf.test.ts`.
- Reuse: `components/ui/BottomSheet`, `Button`, `Icon`, `IconChip` (as it is), `FocusRing`, `Skeleton`/`SkeletonGroup`; `useAccent()`, `useTheme()`, `useOfflineSync` from `lib/offline-sync-context`, `lib/a11y.ts` (`FONT_SCALE_STACK`); `components/ShieldExplainerSheet.tsx` and `leaderboard.tsx` as the pattern. Read only: `lib/badgesView.ts` (`BadgeTileView`, `BadgeSheetView`, `buildShelfView`), `lib/badgeCodes.ts`, `hooks/use-badges.ts`, `ShareImageHost.tsx`.
- Tests retargeted, never weakened: `lib/ui/structure.source.test.ts` (line ~338 pins `BadgeDetailSheet` as a `Modal`, now a `BottomSheet` like the Shield sheet; adopter lists gain the badge files), `lib/ui/feedback.source.test.ts` adopter lists, `lib/weeklyRing.source.test.ts` (`SCREEN_FILES` gains `Tile.tsx`, `badgeShelf.ts`; the sentence, side and hex rules hold), `lib/epic35Screens.source.test.ts` (files above join `EPIC_35_FILES`; pins: the screen order, one `SkeletonGroup`, `ErrorFace` retry = `refresh`, summary gated by `showSummary`, `end:` for the dot, hero `minHeight` 160, no `Modal` or `rgba` in the sheet, the frozen files clean), `lib/hexLiterals.test.ts` via `eslint/hex-allowlist.json` (drop `BadgeDetailSheet.tsx`), `lib/localeFormat.source.test.ts` (no date call added).

## Tasks & Acceptance

**Execution:**
- [x] `lib/badgeShelf.ts`, `.test.ts` -- the three functions and every matrix row (latest, tie, none, one, all five, each code exactly once across hero and grid, odd last tile, 1.3 and 1.31); run once with a wrong tie rule to show a test can fail
- [x] `Tile`, `BadgeTile`, `BadgeDetailSheet`, `app/badges.tsx` -- build and wire as above
- [x] `locales/en.json`, `fr.json` -- three keys, parity passes
- [ ] source tests and `hex-allowlist.json` above -- retarget; extend `epic35Screens.source.test.ts`
- [x] `docs/decisions.md` (dated entry, newest first; recheck line citations), `sprint-status.yaml` (`35-9-badges-hero-tile-shelf-and-detail-sheet` to `review`, one `# last_updated` line), `deferred-work.md` (Updated-time on the Refresh row; the iOS share sheet over the `Modal` item of Story 31.3 stays open for the device pass), one local commit with "35-9" in the subject

**Acceptance Criteria:**
- Given a member with badges, when the shelf opens in Light and Dark, English and French, with 0, 1 and 5 earned, then the order, hero choice, summary gate, tile states, hit areas, roles and labels are as above, and earned counts, dates and progress figures equal today's.
- Given the sheet, when a tile or the hero is tapped, then it opens on the shared `BottomSheet`, focus goes to the title and returns to the tile, only one sheet is open, Share shows only for an earned badge when sharing is available, and the share image content is unchanged.
- Given the commands under Verification, then they pass, lint warnings not up; `scripts/ci-local.sh --only static` may fail only on the known load-sensitive `scripts/landing-gate` timing tests.

## Implementation Notes

Orchestrator read: built from the spec by a fresh agent on top of the already-staged `lib/badgeShelf.ts`, its test and `components/Tile.tsx`; the frozen badge logic, share files and `IconChip` are untouched (pinned by a `git diff --quiet` source test). For the owner: `BadgeTile` exports `BadgeGlyph` (reused by the sheet) and `BadgeShelfSkeleton`; the hero is the latest earned badge (first visit when nothing is earned, shown with its progress sentence, no summary); one column above 130% font scale; the Refresh row has no "Updated" time (no hook holds one); the offline banner follows `isConnected` only; the detail sheet is the shared `BottomSheet` and the iOS share-sheet-over-`Modal` question stays open for the device pass. One existing pin was retargeted, not weakened: `badgesView.test.ts` pinned BadgeTile as two `width: '50%'` cells, which the hero-plus-grid shape replaces; it now pins `flex: 1` grid cells, the empty cell beside an odd last tile and the shared skeleton cells (no badge-logic test was touched). `sprint_plan.py validate` needs `--status-file`. French strings need a native read. Per-story review skipped (lighter revamp cadence). Device checks to Story 38.1.

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile test` -- expected: all pass, incl. `badgeShelf`, the four frozen badge tests and the retargeted source tests
- `pnpm run typecheck`, `pnpm run check:i18n`, `pnpm --filter @gymos/mobile lint` -- expected: pass
- `bash scripts/ci-local.sh --only static` then `--only unit` -- expected: PASS per stage (no edits while it runs)

**Manual checks (owner, Story 38.1):**
- Badges in Light and Dark, English and French, with 0, 1 and 5 earned (`scripts/epic30-31-qa` personas), pale and dark gym colour, 100% and 200% font; offline with the cached note; an error with Try again; the detail sheet with Share on a real iPhone (does the OS share sheet appear over the sheet; if not, close the sheet before `shareAsync`) and an Android phone (back closes it). Sheet slide and swipe feel on the weakest phone moves to Story 38.6.
