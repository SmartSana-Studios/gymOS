---
title: '36-5 Progress redesign: weight line, measurements, photos (MA-15, archetype "Weight line")'
type: 'feature'
created: '2026-12-02'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '23b0070d'
context:
  - '{project-root}/_bmad-output/planning-artifacts/epics-mobile-revamp.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-36-context.md'
  - '{project-root}/apps/mobile/AGENTS.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** `app/progress/index.tsx` (560 lines) still draws the old Progress: a text arrow for Back, `ThemedText` and `ThemedView`, a spinner for the first load, a bordered "card" for the failed load, an offline banner in four hex colours (`#3A2A12`, `#5C4420`, `#FBBF24`) and a red hex error (`#F87171`), a hand-rolled "+ Log" pill, a 2-stroke chart with 10-radius dots (a 20 pt target against the 44 pt floor), no axis, no gridline, no label for assistive technology, and a tooltip in secondary text. Measurements are two texts in a row (no divider, no row structure), photos use the emoji "⚠️" and "🔒" and an unlabelled `Pressable`, the empty state is a centred sentence over a button, every refocus blanks the screen to a spinner, and there is no visible "Refresh" nor pull to refresh. The one raw date call (`formatChartDate`) is the last one in the Progress screen, and the screen's hex-allowlist entry has stood since Epic 32.

**Approach:** Story 36.5 of `epics-mobile-revamp.md` (with the Epic 36 intro and DoD-S1 to DoD-S6) is the source of truth for the acceptance criteria; `EXPERIENCE.md` MA-15 and `DESIGN.md` `weight-chart` (with "Weight chart") are the design source. The screen keeps its data flow, its calculations (`lib/progressView.ts`, Story 36.4), its three props to `LogEntrySheet` and every service call, and is redrawn on the shared Epic 32 components: `BackControl`, `Text`, `Button`, `Banner`, `ErrorFace`, `EmptyState`, `Skeleton`, `SectionHeader`, `ListRow`, `RefreshRow`. The new `WeightChart` (UX-DR77) is drawn with `react-native-svg` as before. Small pure additions go to `lib/progressView.ts` and `lib/largeFontLayout.ts` with tests.

## Boundaries & Constraints

**Always:** presentation only (NFR-030). `services/progress.ts`, `lib/photo-upload.ts`, `lib/offline-sync-context.tsx`, `lib/decimalInput.ts` and `lib/progressFormat.ts` stay byte-identical to HEAD (already pinned). The data flow stays the same text and stays pinned (36.4's list): `getCurrentMember`, the cache fallback, `loadProgressScreenData`, the `requestIdRef` guard, `useFocusEffect` refetch, the selected-point reset on a new payload, `getProgressPhotoSignedUrl` for the photos not yet resolved, the 1 h signed URL (in the frozen helper), `router.push('/progress/entries')`, `router.push({ pathname: '/progress/photo/[id]', params: { id, photoPath, sharedWithCoach } })` with the same params, the `GymAccentColorProvider`, the back handler text `router.canGoBack() ? router.back() : router.replace('/profile')`. No engagement or streak code, no `BottomTabInset` (`engagementGate.test.ts` assertions for `app/progress/*` pass unchanged). `LogEntrySheet` keeps its props. Delta colour: `status-success-text` only when the rule of 36.4 says `success`, `status-neutral-text` otherwise, never a danger role. Privacy unchanged: photos private by default, lock badge when not shared, signed URLs never persisted. Tokens only (no hex, no `rgba`), start and end only (no physical side), copy through locale keys with `en` and `fr` parity (French flagged for a native read), no `ThemedText`, `ThemedView` or `MaterialIcons`, no emoji, no chart library, no new dependency, no new route. `eslint/hex-allowlist.json` only shrinks: the `src/app/progress/index.tsx` entry goes (15 to 14). No test claims to render the screen (the suite has no renderer). `formatDelta` and `formatMeasurement` are called in the screen with `i18n.language` last (the Story 33.2 pin in `decimalInput.source.test.ts` passes unchanged: at least five calls stay in `app/progress/index.tsx`). No `toFixed` and no `toLocaleDateString` in the screen or the pieces.

**Layout (top to bottom, `Weight line` archetype, UX-DR137):**
- Title row: `BackControl` (back, 44/48 pt) at the start, the title "Progress" in `title`, `accessibilityRole="header"`. It stays outside every skeleton.
- Banners under the title row (`Banner`, warning tone, announced once): "Some entries haven't synced yet..." while `pendingProgressEntryCount > 0`; "Showing your last synced data..." while `usingCachedData`.
- Content: the weight block; the chart; the measurements; the photos; "View all entries"; the refresh row. One `ScrollView` with a pull to refresh (`RefreshControl`) and the visible "Refresh" row at its end (`RefreshRow`, UX-DR163), the same `loadScreen` for both.
  - Weight block: the label "Current weight" (`label`, `text-secondary`), the current weight directly above the chart at `{typography.hero-numeral}` (one line, shrinks to fit, 130% numeral cap, from `Text`), the "since start" delta in `body` and the status text colour (no delta: nothing; no weight: "No weight logged yet" in `body`), and "Log" as the one `button-primary` at the end edge, under the numeral above 130% font scale (`progressHeaderStacks`).
  - Chart (`components/WeightChart.tsx`, props only): full width, 160 high (`CHART_HEIGHT`), `react-native-svg`; three `border` gridlines (top and bottom of the padded box and the middle); one `accent-fill` line, stroke 2.5, round joins and caps; 8-pt dots (r 4; the selected one r 6 with a `background` ring); a gutter at the start edge with the highest and lowest weights (`caption`, `text-secondary`, the number only) and an axis row under the plot with the first and the last date (`caption`, `text-secondary`); a tooltip strip above the plot with the selected point as "date · N kg" in `inverse-surface` and `inverse-text`, `sm` radius, `body-small`, horizontally centred on the point and clamped inside the plot. The plot is one touch target: a tap picks the nearest point by its distance along the time axis (the 44 pt hit area is the whole 160 pt band, so no point is ever missed). The chart is one element for assistive tech, role `image`, with one sentence (first value, latest value, change); the gutter, the axis row and the dots are hidden from it (the entries list of 36.6 is the equivalent). Under two weights the chart is replaced by the existing `chartEmptyState` line. Time runs oldest at the start edge, newest at the end; mirroring it in right-to-left is the RTL epic's (deferred-work), `[ASSUMPTION]` in EXPERIENCE.
  - Measurements: `SectionHeader` "Measurements" and one divided `ListRow` per row of `buildMeasurementRows` (label as the title, the latest in cm as the value, the change as the `meta` line, never a status colour); the block is absent with no row.
  - Photos: `SectionHeader` "Photos"; none: "No photos yet." in `body-small`; some: a wrapping grid of 72 pt thumbnails, `sm` radius, gap 8, each one a button (the date and, when private, "not shared with your coach" in its accessibility label, so the label carries the lock state), a `lock-simple` badge at the end top corner when not shared, a `camera` placeholder while the signed URL resolves, a `warning-circle` when it failed (Phosphor, no emoji); a thumbnail is a memoised component, its handlers stable.
  - "View all entries": `button-tertiary`.
- States (`screenStateOf`): first load is a `SkeletonGroup` shaped like the weight block, the chart, three rows and the photos row (a refocus no longer blanks the screen: later loads keep what is shown); a failed load with nothing to show is the `ErrorFace` with "Try again" (the retry keeps the face up with its spinner); empty (no entry) is the `EmptyState` (the 48 pt `chart-line` glyph, because the Progress photos stock image is not licensed: the slot stays), a title, the existing sentence "Log your first entry to start tracking your progress." and "Log" as its one action. Pending-sync and cached banners show in every state that has content or empty. Suspended keeps today's generic error.
- Focus return (closes the 36.3 deferral for Progress): both openers of the Log entry sheet (the weight block's Log and the empty state's action) take the one `logButtonRef`; `Button` gains an additive `ref` prop and `EmptyState` an additive `actionRef`.
- Toast: the shared "Entry saved" toast keeps `BottomTabInset` padding; on Progress (no tab bar) it floats a tab-bar height above the bottom. Accepted and recorded (deferred-work, Story 38.3), not a host change here.

**Keys:** new in `en.json` and `fr.json` with parity: `progress.screen.emptyTitle`, `errorLoadTitle`, `chartLabel` (one sentence with `first`, `latest`, `change`), `chartPoint` ("{{date}} · {{weight}}"), `photoLabel`, `photoLabelPrivate`, `photoLabelFailed`, `photoLabelPrivateFailed`. Reworded in place (same key, no other reader): `logAction` ("+ Log" to "Log", "+ Enregistrer" to "Enregistrer": the button is a labelled button now, not a plus pill) and `sinceStart` ("({{delta}} since start)" to "{{delta}} since start", the parentheses go). Everything else reused unchanged. No copy is concatenated: values go in as parameters.

**Pure rules (tests):** `formatChartDate` is removed (the one raw date call goes; the date is `formatShortDate`, Story 33.1) and the `localeFormat.source.test.ts` ceiling total goes from nine to eight. In `lib/progressView.ts` (still pure: its one import stays a type import): `summarizeChart(entries)` (first, latest, change, lowest, highest, first and last time, over the entries with a weight; null under two), `nearestPointIndex(points, x)` (smallest distance along x, the earlier one on a tie, null with no points), `tooltipStart(pointX, tooltipWidth, plotWidth)` (centred on the point, clamped to `0` and `plotWidth - tooltipWidth`, never below 0), `photoThumbState(uri, failed)` (`ready`, `failed` or `loading`; a uri wins over a failure). In `lib/largeFontLayout.ts`: `progressHeaderStacks(fontScale)` (above `FONT_SCALE_STACK`, not at it).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| First load | loading, nothing shown yet | back and title row, skeleton shaped like the block | N/A |
| Reload on focus | loading with data shown | content stays, no skeleton, no spinner | N/A |
| Load fails, nothing cached | `loadError` | `ErrorFace`, "Try again" reloads and shows its spinner | announced |
| Load fails, cache exists | cached payload | content plus the cached banner | N/A |
| No entry | zero entries | `EmptyState` with glyph, title, sentence, "Log" | N/A |
| Entries, one weight | one weight entry | weight block, chart-empty line, rows if any | N/A |
| Entries, two or more weights | chart | line, dots, gutter, dates; a tap shows the tooltip of the nearest point | N/A |
| Goal rule | `lose_weight` falling, `build_muscle` rising | delta in `status-success-text` | N/A |
| Other | other goal, no goal, opposite direction, zero | delta in `status-neutral-text`, never red | N/A |
| Measurement | field with two or more values | `ListRow` with latest and change; none: block absent | N/A |
| Photo | shared / private / url pending / url failed | thumb / thumb plus lock / camera placeholder / warning glyph, labelled by date | N/A |
| Pending sync | `pendingProgressEntryCount > 0` | warning banner under the title row | N/A |
| Large font | scale above 1.3 | Log drops under the numeral | N/A |
| Log | Log or the empty-state action | sheet opens; focus returns to that control when it closes | N/A |

</frozen-after-approval>

## Code Map

- `apps/mobile/src/app/progress/index.tsx` (560 lines) -- loses the old JSX, the `StyleSheet` and every hex literal; keeps `loadScreen`, `useFocusEffect`, the point reset, the signed-URL effect and the sheet host as the same text; composes the pieces; adds `retrying`, `refreshing` and `updatedAt` state for the face, the pull and the row.
- `apps/mobile/src/components/WeightChart.tsx` -- new, props only.
- `apps/mobile/src/components/progress/` -- new, props only: `ProgressWeightBlock.tsx`, `ProgressMeasurements.tsx`, `ProgressPhotos.tsx` (with the memoised `ProgressPhotoThumb`), `ProgressSkeleton.tsx`, `progressStyles.ts`.
- `apps/mobile/src/lib/progressView.ts` and `progressView.test.ts` -- remove `formatChartDate`; add `summarizeChart`, `nearestPointIndex`, `tooltipStart`, `photoThumbState`; tests first.
- `apps/mobile/src/lib/largeFontLayout.ts` and `largeFontLayout.test.ts` -- `progressHeaderStacks`.
- `apps/mobile/src/components/ui/Button.tsx`, `EmptyState.tsx` -- one additive prop each (`ref`, `actionRef`).
- `apps/mobile/src/lib/epic36Screens.source.test.ts` -- the piece list joins `EPIC_36_FILES`; a "Progress redesign (Story 36.5)" block; retarget the three 36.4 pins that read the date call, the `DELTA_STATUS` line and `ref={logButtonRef}`; the hex-allowlist pin tightens to 14.
- `apps/mobile/src/lib/localeFormat.source.test.ts` -- remove the `lib/progressView.ts` ceiling entry, total eight.
- `apps/mobile/eslint/hex-allowlist.json` -- remove the Progress entry.
- `apps/mobile/src/locales/en.json`, `fr.json` -- the keys above.
- `docs/decisions.md`, `_bmad-output/implementation-artifacts/deferred-work.md`, `sprint-status.yaml`.
- Read only (must pass unchanged): `lib/engagementGate.test.ts`, `lib/decimalInput.source.test.ts`, `lib/homeStreakLine.test.ts`.

## Tasks & Acceptance

**Execution:**
- [x] `lib/progressView.ts` additions and `lib/largeFontLayout.ts` addition, tests first (every matrix rule)
- [x] `Button` `ref` and `EmptyState` `actionRef` (additive), locale keys
- [x] `WeightChart`, the `components/progress/*` pieces, the screen rewritten on them
- [x] source tests (extend, retarget three pins, tighten the allowlist pin), localeFormat ceiling, hex-allowlist; stage first, then show one new pin and one rule fail against the old behaviour
- [x] `docs/decisions.md`, `deferred-work.md` (device check to 38.1, weakest phone to 38.6, toast position, RTL mirror, stock image), `sprint-status.yaml` (`36-5` to `review`), spec closure, one local commit with "36-5" in the subject

**Acceptance Criteria:**
- Given the Weight line archetype, when Progress loads with entries, then the weight line is the dominant element with the current weight at `hero-numeral` directly above it, the delta, "Log" as the one primary button, then measurements as divided rows, the photos block under a section header and a tertiary "View all entries"; Back keeps the same fallback.
- Given the chart, when it renders, then it is `react-native-svg` with a 2.5 round-joined accent line, 8 pt dots picked by nearest point, `border` gridlines, `caption` axis labels, an `inverse-surface` tooltip reading "date · N kg" and one sentence label; under two weights it shows the chart-empty line.
- Given the delta, when it shows, then green only by the 36.4 rule, neutral otherwise, never red; decimal separator and dates by `localeFormat`; no `toFixed` or `toLocaleDateString` in the screen.
- Given photos, when the grid renders, then 72 pt `sm`-radius thumbs, a `lock-simple` badge at the end corner when private, Phosphor loading and failure states, each labelled by date and lock state; the signed-URL handling and the push params are unchanged.
- Given the states, when each occurs, then skeleton, `ErrorFace` with "Try again", `EmptyState` with the glyph variant, `Banner` for pending and cached, pull to refresh with the visible Refresh row.
- Given DoD-S1 to DoD-S6, the file holds none of `#F87171`, `#3A2A12`, `#5C4420`, `#FBBF24`; the numeral fits one line to the 130% cap; the title is a header; `progressView.test.ts`, `engagementGate.test.ts` and all other mobile tests pass, no render test is claimed.
- Given `pnpm --filter @gymos/mobile test`, `pnpm run typecheck`, `pnpm run check:i18n`, mobile lint (warnings not above 73), `scripts/ci-local.sh --only static` and `--only unit` and the sprint-status validator, then they pass with at least 3780 tests plus the new ones (static may fail only on the known load-sensitive `scripts/landing-gate` timing tests; rerun once and say so).

## Implementation Notes

Built in the right order: the spec and the sprint-status line were committed (`bceb30a8`) before any code. Then the pure rules and their tests first (`summarizeChart`, `nearestPointIndex`, `tooltipStart`, `photoThumbState`, `progressHeaderStacks`; 48 tests green), the additive `Button` `ref` and `EmptyState` `actionRef`, the locale keys, `WeightChart`, the four pieces and the style sheet, the screen, then the source pins. Real sizes: `app/progress/index.tsx` 560 to 423 lines (no `StyleSheet`, no hex), new `components/WeightChart.tsx` (about 120), `components/progress/*` (five files). Mobile suite 3780 to 3843 tests (126 files); typecheck, `check:i18n` (715 keys, parity) and lint (73 warnings, baseline 73, no new one) pass.

Judgment calls (all in `deferred-work.md` for the owner): (1) the axis is a gutter with the highest and lowest weight (number only) plus the first and last date under the plot; (2) the tooltip sits in a reserved 32 pt strip above the plot instead of over the line; (3) the chart takes `accent` as a prop (the screen reads `useGymAccentColor()`), so every piece stays props-only under the existing scan; (4) the measurement change is the row's `meta` line; (5) thumbnails are dated by their entry's logged date; (6) the empty state's Log is the `EmptyState` secondary action; (7) `summarizeChart` is an addition to the helpers (the chart's first value is the first chart point, not the member's starting weight that `summarizeWeight` uses); (8) the toast is left where it is on Progress (accepted).

Test edits beyond new tests (retargets, none weakened): `epic36Screens.source.test.ts` (the 36.4 pin on the raw date call now says there is none; the `DELTA_STATUS` pin reads the role and `colors.status[deltaRole].text` and checks `STATE_ROLE`; the focus-return pin reads `logRef` and `actionRef`; the hex-allowlist pin tightens to 14; `app/progress/index.tsx`, `WeightChart` and the pieces join `EPIC_36_FILES`), `lib/ui/feedback.source.test.ts` and `lib/ui/structure.source.test.ts` (Progress and its skeleton join the adopter lists), `lib/localeFormat.source.test.ts` (the `lib/progressView.ts` ceiling entry removed, total eight). `engagementGate.test.ts`, `decimalInput.source.test.ts` and `homeStreakLine.test.ts` are untouched and pass. New pins shown failing once (edits staged first): the old screen from HEAD fails 15 of the new and retargeted `epic36Screens.source.test.ts` pins, and a `<=` instead of `<` in `nearestPointIndex` fails the tie test.

No `src/dev` or `__DEV__` file was touched (`Button` and `EmptyState` have no `__DEV__` block), so no DEV bundle request was needed. Device check to Story 38.1, weakest phone to 38.6, the other follow-ups in `deferred-work.md`.

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile test` -- expected: all pass, at least 3780 tests plus the new ones
- `pnpm run typecheck`, `pnpm run check:i18n`, `pnpm --filter @gymos/mobile lint` -- expected: pass, warnings not above 73
- `bash scripts/ci-local.sh --only static` then `--only unit` -- expected: PASS per stage (no edits while it runs)
- `uv run .claude/skills/bmad-sprint-planning/scripts/sprint_plan.py validate --status-file _bmad-output/implementation-artifacts/sprint-status.yaml` -- expected: valid
- DEV bundle from Metro if any `src/dev` or `__DEV__` file is touched (`Button` and `EmptyState` are checked for a `__DEV__` block before the edit).

**Manual checks (owner, Story 38.1):** a member with weight entries, photos (shared and private) and a goal of lose weight and of build muscle (log them by hand on a persona from `scripts/epic30-31-qa`), plus a new member for the empty state, plus airplane mode with a queued entry; both themes; English and French; 200% font scale (the numeral on one line, Log under it, the rows legible); tap the chart near and far from a dot; a screen reader reads the chart sentence once and each photo by date and lock; pull to refresh and the Refresh row; focus returns to Log after the sheet closes, from the header button and from the empty state; the "Entry saved" toast sits a tab-bar height above the bottom (known, deferred).
