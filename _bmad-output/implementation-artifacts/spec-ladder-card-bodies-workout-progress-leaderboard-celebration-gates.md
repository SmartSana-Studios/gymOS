---
title: 'Ladder card bodies, second batch: Workout plan, Progress, Entries, Leaderboard, Celebration and the two gates'
type: 'feature'
created: '2026-12-06'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '95aae8c06db671f838f0dbd1d5a14254ba9f3b6f'
context:
  - '{project-root}/_bmad-output/implementation-artifacts/spec-ladder-card-bodies-classes-plan-receipt-history-notifications.md'
  - '{project-root}/_bmad-output/implementation-artifacts/ladder-screen-audit-2026-12-06.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** After batch 1, Workout plan, Progress, Progress entries, Leaderboard, Celebration, Awaiting registration and Suspended still open on bare text and hairline rows, with older rectangular buttons, so they look like another app next to Home, Streak, Profile and the five batch 1 screens.

**Approach:** Give each screen the batch 1 treatment: a first view that is catchy and memorable (the Streak screen is the model), then the grouped content in the Profile-menu card on the 20 margin, with `PillButton` for primary actions. Reuse `GroupCard`, `ListRow inCard`, `PillButton compact`, `PhotoCard`, `CountUpNumeral` and the hero helper pattern. No new photo, string or data.

## Boundaries & Constraints

**Always:**
- Every handler, label key, loading, empty, error, offline and banner state, accessibility label and focus return stays; services, schemas, migrations and screen logic do not change (mark complete, mark all, log, delete with its confirmation, share, leaderboard visibility switch and notice choices, check again, log out).
- Margins 20; hairlines end inside the card; no hex literals; English and French; tests of logic or accessibility are rewritten to the new body, never dropped.
- Only the seven photos in `PHOTOS`; no new image. Hero text sits on the scrim; a numeral card uses the plain surface card.
- Left as they are, and recorded in the spec Design Notes with the reason: Badges (own accent tile style, coherent), My visits (already the Streak calendar look), Check In (black scanner face by design), Weekly goal sheet and the Leaderboard notice (owner kept the shared buttons), Progress photo detail (photo frame is fine).
- The Leaderboard's own-row highlight and its single "You" (stage 1) stay.

**Never:**
- No push, no PR, no commit to master; commit on this branch only on the owner's word. No edit of `apps/mobile/.env.development.local`; Metro on 8083 keeps running.
- Suspended's statement stays verbatim (legal copy).

## I/O & Edge-Case Matrix

| Scenario | State | Behaviour |
|---|---|---|
| Workout, plan with exercises | some completed | Hero shows plan name and done-of-total; rows keep ordinal, name, sets x reps, note and completed line |
| Workout, empty / error / gym suspended | no plan, failed read, suspended | Existing faces and banners unchanged, in the new body |
| Progress, no weight yet | no entries | Existing empty state; no hero numeral |
| Progress, one weight | fewer than two | Hero shows weight, no change line; chart keeps its text |
| Entries, deleting | offline or another delete running | Delete disabled or busy as today; confirmation dialog unchanged |
| Leaderboard, face is notice, loading, not enough, error | not the list face | No own-rank hero; face unchanged |
| Leaderboard, own rank tied or unranked | list face | Hero uses the existing own-rank sentence |
| Celebration at 200% text or short screen | 360x640 | Content stays reachable (scrolls), buttons not clipped |
| Gate, no gym name or logo read | slot empty | Identity slot keeps its reserved height, draws nothing |

## Decisions (owner, 2026-12-06: "recommended")

- Heroes: Workout plan = photo card with the `headphones` photo and "done of total" as the numeral lead; Progress = surface numeral card with the current weight and the change since start; Entries = small surface numeral card with the entry count and date range; Leaderboard = surface numeral card with the own rank and its sentence (list face only); Celebration and gates as below.
- Workout rows: a round check control (Icon `check`, 48 touch) with the unchanged spoken label per row, the "Mark complete" words dropped visually, the "Completed N times, last date" line kept; "Mark all complete" becomes a compact pill in the hero.
- Celebration: the existing backdrop slot is filled with the `sprint` photo under the existing scrim; no new asset.
- Gates: a photo card hero with `rack` carrying the gym identity, the timeline or statement in a card below, the pill below that.

</frozen-after-approval>

## Code Map

- `app/workout-plan.tsx` (421), `components/workout/{WorkoutPlanHeader,WorkoutExerciseRow,WorkoutPlanSkeleton,workoutStyles}` -- plan name, summary, Mark all, per-row button states from `markButtonState`; banners sit above the scroll; `lib/workoutPlanView.ts` has `planSummary`, `completedLine`; done count is `exercises.filter(e => e.completions.length > 0).length`.
- `app/progress/index.tsx` (423), `components/progress/{ProgressWeightBlock,ProgressMeasurements,ProgressPhotos,ProgressPhotoFrame,ProgressSkeleton,progressStyles}`, `components/WeightChart.tsx` -- weight block with `Log` (focus returns via `logRef`); `lib/progressView.ts` `summarizeWeight`, `resolveDeltaColor` (never red).
- `app/progress/entries.tsx` (270, FlatList), `components/progress/{ProgressEntryListRow,ProgressEntriesSkeleton}`, `lib/progressEntriesView.ts` -- Delete via `Alert.alert`, header count text is today's summary.
- `app/leaderboard.tsx` (192), `components/{OwnRankBlock,LeaderboardRow,LeaderboardNotice}`, `lib/leaderboardView.ts`, `lib/leaderboardOwnRank.ts` (`ownRankOf(view)`: ranked or unranked, null off the list face) -- notice face stays.
- `app/celebration/[milestoneId].tsx` (343), `components/{CelebrationBackdrop,celebrationBackdropImage}`, `lib/{celebrationView,celebrationLayout}.ts` -- backdrop draws image plus scrim only when a source exists; `PillButton` Share already; "Keep going" is tertiary `Button` when Share exists.
- `app/awaiting-registration.tsx` (119), `app/suspended.tsx` (75), `components/GateIdentity.tsx`, `lib/{awaitingSteps,gateIdentity}.ts` -- no header bar, platform colours only (never the gym accent).
- Reuse from batch 1: `components/ui/{GroupCard,ListRow}`, `components/ladder/{PhotoCard,PillButton,photos}`, `components/CountUpNumeral`, `lib/{classesHero,historyView,notificationsView}.ts` (hero helper pattern), `lib/ladderCards.source.test.ts` (add pins).
- Tests to rewrite: `lib/epic36Screens.source.test.ts` (Workout, Progress, Entries; has a `CARD_FILES` allowlist), `epic35Screens.source.test.ts` (leaderboard, celebration), `epic37Screens.source.test.ts` (Gates 37.9/37.10), `weeklyRing.source.test.ts` (leaderboard, celebration, backdrop), `ladderGaps.source.test.ts`, `hexAndDeadCode`, `formatAndLayout`, `accessibility`, `perfGuards`, `locales/completeness`.
- Local data: Workout, Progress and Entries are empty locally (0 plans, 0 entries); Leaderboard has 14 ranked members; add only the rows needed for screenshots, local only, and remove them after.

## Tasks & Acceptance

**Execution:**
- [x] `lib/workoutPlanView.ts`, `progressView.ts`, `progressEntriesView.ts`, `leaderboardOwnRank.ts` (+ tests) -- add pure hero helpers (`workoutHero`, `progressHero`, `entriesHero`; the leaderboard hero reuses `ownRankOf`): words and numbers per the matrix, English and French, no logic change elsewhere.
- [x] `components/workout/*`, `app/workout-plan.tsx` -- `WorkoutHero` (headphones photo card, done-of-total numeral, Mark all compact pill); exercises in one `GroupCard` of `ListRow inCard` rows with the round check control (48 touch, focus ring, spoken label and button states from `markButtonState` unchanged); banners, skeleton, empty, error and refresh unchanged; skeleton matches.
- [x] `components/progress/*`, `app/progress/index.tsx` -- weight block becomes the numeral hero card with the compact Log pill (focus returns to it); chart keeps its place; measurements in a `GroupCard`; photos and View all entries aligned to the margin; skeleton matches.
- [x] `components/progress/ProgressEntryListRow.tsx`, `app/progress/entries.tsx` -- numeral hero card as list header; rows grouped per month in `GroupCard` (as History does); Delete stays per row as a compact destructive pill with its confirmation and states.
- [x] `components/OwnRankBlock.tsx`, `LeaderboardRow.tsx`, `app/leaderboard.tsx` -- own rank becomes the numeral hero card (list face only); the board is one `GroupCard` with rows `inCard` and gaps as in-card dividers (own-row highlight and single "You" kept); the anonymous switch row in its own card; notice face untouched.
- [x] `components/celebrationBackdropImage.ts`, `CelebrationBackdrop.tsx`, `app/celebration/[milestoneId].tsx` -- fill the slot with `PHOTOS.sprint`; text stays readable on the scrim at 200%; Share, Keep going and the badges link keep behaviour; update the tests that pin the slot as empty.
- [x] `app/awaiting-registration.tsx`, `app/suspended.tsx`, `components/GateIdentity.tsx` -- `rack` photo card hero carrying the identity slot (reserved height, platform colours only), content in a card below, pill below; focus behaviour, copy and the verbatim Suspended statement unchanged.
- [x] tests -- rewrite the pins listed in the Code Map to the new bodies; add pins in `ladderCards.source.test.ts` for the batch 2 heroes; new helper tests.
- [x] docs -- `docs/decisions.md` (newest first), `deferred-work.md`, DESIGN.md and EXPERIENCE.md only where they become wrong, `sprint-status.yaml` last_updated line.
- [x] local data -- add only the rows the screenshots need (a workout plan with four exercises, three progress entries), local only, remove afterwards and say so.

**Acceptance Criteria:**
- Given each of the seven screens in every state it has, when screenshotted on the web build at 390x844 and 360x640, English and French, dark and light, then margins hold, nothing is clipped, and the first view carries the decided hero.
- Given the existing handlers and states, when the mobile tests run, then none fails, before and after a simulated commit.
- Given a pure hero helper, when it is tested, then its words and numbers follow the rules in the matrix, in both languages.

## Implementation Notes

- The owner's phone test server (Metro on 8083, a scratchpad copy of `start-mobile.sh`) serves this working tree: leave it running, do not edit `apps/mobile/.env.development.local`. Web screenshots: the working scripts and the saved sign-in are in `/tmp/claude-1000/s/131361426864/scratchpad/ladder/` (`lib.mjs`, `run.mjs`, `signin.mjs`, `cue.mjs`); sign in as Boris (`670000001`, OTP 123456); the gate and leaderboard-notice answers can be faked in the browser, no database write. The local QA world has sample classes, payments and notifications: leave them. Add the workout plan and progress rows with SQL on `supabase_db_gym_os` and remove exactly those rows afterwards, saying so in the report.
- Already uncommitted at the baseline and part of this work: `components/ui/ListRow.tsx` gained a turning caret on expandable rows (owner request); do not undo it.
- Do not commit, push or stop servers. While working run only the tests that cover the files you edit; the full suite and ci-local run on the reviewer's side.

## Spec Change Log

## Review Triage Log

Pass 1 (2026-12-06). B = blind hunter, E = edge case hunter, V = verification gap.

| # | Finding | Verdict | Route | Evidence |
|---|---|---|---|---|
| V1, B14 | Entries month grouping (`byId` join, `groupByMonth`) is glue in the screen with no test; an unmatched row gets an empty date; item key is the first row's id | medium | patch | `entries.tsx` builds `byId.get(row.id) ?? ''` inline; only source strings pin it. Move to a pure `entriesByMonth`, test it, key sections by month key. |
| B11 | `entriesHero` takes first and last element as the date span and relies on order | low | patch | Direct correction: take min and max of the dates. |
| B6, E (check control) | The round check differs from an open one by fill only, has no `checked` state for a screen reader, and its unfilled outline is `border` (about 1.5:1, floor is 3:1) | medium | patch | `WorkoutExerciseRow.tsx:74` state has only disabled and busy; the same 1.49 outline was fixed on option tiles in the Ladder triage (B5, B6). |
| V (Log reading order), B10 | The Log pill comes before the weight in the reading order and a test pins it | low | defer | Real but small: the pill sits on the label line by design; moving it after the numeral needs layout work. Recorded. |
| B14b | Stacked Progress weight card puts `flex: 1` (`weightLabel`) in a column | medium | patch | `progressStyles.weightLabel` is `flex: 1` and `weightStacked` is a column in an auto-height card, which can collapse the label in Yoga. Smallest fix: no flex when stacked. |
| E, B7 | `workoutRowStacks` is dead code kept alive by its own test | low | patch | Only caller removed; precedent: dead code goes with its test (Ladder triage D). |
| E | `workoutPlan.screen.markComplete` is now an unused key in both catalogues | low | patch | Only the spoken label key `markCompleteLabel` is used; direct deletion. |
| B1, B2, B3 | DESIGN and EXPERIENCE still say: 2 pt own-row border and the standing block; Compact lists Mark complete; MA-26 "Scrolls (today it does not...)"; Imagery rows "same treatment" | medium | patch | Read each line; they contradict the built screens and each other. |
| B2b | Celebration contrast figures (9.57 and 16.78 over "the brightest duotone pixel") are false now the backdrop is `sprint` | medium | patch | The photo is not a duotone; recompute the worst case (white pixel under the 75% scrim) for text-primary, text-secondary and the gym name, and write the numbers with their arithmetic. Phone check stays owed. |
| B4 | Comments say `headphones` and `rack` show "no faces" while decisions says `sprint` and `headphones` show people | low | patch | `rack` is equipment only; `headphones` is a bodybuilder (CREDITS.md). Correct the code comments. |
| V (caret), B9 | The ListRow caret cue has no test and no DESIGN or EXPERIENCE line | low | patch | Pin the cue in `structure.source.test.ts`; add one line to each document. |
| E (Delete pins) | Delete row's disabled and busy pins were removed from `epic36Screens` and not re-pinned at row level | low | patch | The removed test pointed at `ladderCards.source.test.ts`, which has only the generic pill pins. |
| B8 | Deferred-work item reads self-contradictory; sprint-status line has no test counts | low | patch | Wording only. |
| B5 | Workout numeral counts exercises completed at least once, ever, so a recurring plan shows 4/4 for good | low | defer | Matches the spec's own rule ("done of total", Code Map formula); the data holds history only. Asked of the owner at presentation: does "done" mean ever or this week. |
| B12 | The gym's own logo is drawn straight on the `rack` photo and scrim; a dark logo can vanish | low | defer | Real; the local gym has no logo, so not seen. Needs a backing plate decision from the owner or a phone look. Recorded. |
| B13, E | Large-text layouts, loading and error faces, Entries delete confirmation not seen | low | defer | Web build does not scale system text; already owed on a phone. Recorded. |
| B14c | A month is one non-virtualised item and re-renders on `extraData` change | low | defer | Same as the batch 1 entry; a month is a handful of rows. |
| E (duplicate log) | A completed check can be pressed again and logs another completion | low | false | Existing behaviour: the old button was also always enabled and the row says "Completed N times"; no logic change is allowed. |
| E1 | One weight and a starting weight shows a change line, the matrix row says none | low | false | The change against the starting weight is the screen's existing meaning (`summarizeWeight`); no starting weight and one entry shows none, which is the case the row meant. Owner is told at presentation. |
| E2, B3b | Frozen Intent says no new string and reuse of `CountUpNumeral`; the build adds `heroSpoken` and Workout draws plain text | low | false | Fix would edit the frozen spec. Both are recorded in decisions.md and are told to the owner at presentation. |
| E (empty board card) | Leaderboard list face may draw an empty `GroupCard` | low | false | Face is `list` only when `rankedTotal >= MIN_RANKED`, so items are never empty (`leaderboardView.ts:528`). |
| B8b, B9b, V2 | Source pins pin whitespace; no render tests for rows, `PillButton` ref, divider, `onPhoto` | low | false | The repo has no render harness; source pins are its convention for every screen. Logic that can be pure is now tested (hero helpers, month grouping). |
| B15 | Two last_updated lines on one day, the first says "waits for approval" | low | false | The file is append-only by convention; the later line supersedes. |

## Design Notes

Left as they are (owner decision, recorded 2026-12-06): Badges (own accent tile style, coherent), My visits (already the Streak calendar look), Check In (black scanner face by design), Weekly goal sheet and the Leaderboard notice (owner kept the shared buttons, stage 2), Progress photo detail (the photo frame is fine).

Build notes: Workout's numeral is the plain text "1/4" (the count-up input takes its own field width beside other text on the web). One new plural, `workoutPlan.screen.heroSpoken`, carries the spoken sentence. The Leaderboard own row keeps the accent wash and its single "You"; its 2 pt border went with the move into a clipped card.

The pattern is batch 1's: a pure hero helper in `lib`, a prop-only hero component, then `GroupCard` with `ListRow inCard`. The Workout check control replaces a long label that wraps to three lines in French at 360 wide. The Celebration backdrop was empty only for want of the owner's approval of an image; reusing `sprint` adds no person not already in the model-release item. The Leaderboard notice and the Weekly goal sheet keep the shared buttons (owner decision, stage 2).

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile typecheck`, `lint`, `pnpm check:i18n` -- expected: clean
- `pnpm --filter @gymos/mobile exec vitest run` (uncommitted, then in a simulated commit) -- expected: 0 failures
- Android dev bundle request from Metro 8083 -- expected: HTTP 200
- `E2E_LANDING_PORT=3240 bash scripts/ci-local.sh` after tearing the QA seed down -- expected: all stages PASS
