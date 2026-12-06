---
title: 'Ladder card bodies for Classes, Plan details, Payment receipt, History and Notifications'
type: 'feature'
created: '2026-12-06'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '5efde4460d1fb5f591c0823a36542949c5e28b99'
context:
  - '{project-root}/_bmad-output/implementation-artifacts/ladder-screen-audit-2026-12-06.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Five screens (Classes, Plan details, Payment receipt, History, Notifications) are bare rows split by hairlines, so they look plainer than Home, Streak and Profile and open on nothing memorable. The owner called the Streak screen good because its first view is catchy and easy to recall.

**Approach:** Each screen opens with a top element in the Streak manner, and its grouped content moves into the surface card the Profile menu uses. Services, data and behaviour do not change.

## Boundaries & Constraints

**Always:**
- Decided by the owner (2026-12-06): photo hero on Plan details, History and Classes; a plain surface hero card with a big numeral on Payment receipt and Notifications (no photo); Classes rows are one card per day with divided rows inside, a compact pill-shaped Book or Cancel at the row end (references: ClassPass, Ladder, Future Pro on Mobbin, in Design Notes).
- Photos: only the seven already in `assets/photos-preview/`, through `PHOTOS`. Plan uses `rack`, History `dumbbell` (both people-free), Classes `back`. No new image, no new test data.
- Heroes. Plan: status as the photo's tag, plan name as title, the existing price line as subtitle. History: check-ins this month as the numeral and the existing last-payment line as subtitle; the View plan link stays as a tertiary text action under the hero. Classes: your next booked class (name, time) or, with no booking, the selected day's header and its class count. Receipt: gym logo and name, the amount as the display numeral with its unit, the status chip. Notifications: the unread count as the numeral with the existing summary line.
- Grouped content sits in the Profile menu's card (`Card`, flat, radius 16, no outer padding, clipped) on the 20 margin: Plan details rows, Receipt rows, one card per month on History, one per day on Notifications and on Classes. Hairlines run inside the card, from the content edge to the card's right edge, never to the screen edge. The Notifications unread dot sits inside the card's padding, inside the 20 margin.
- Compact pill (Classes): Book is an accent-filled pill, Cancel an outlined pill in the destructive colour; uppercase label, 36 high visually, a 48 touch target, spoken label contains the visible words. Booked, Full, Cancelled and "Cancellation closed" stay as they are.
- Every handler, optimistic update, toast, loading, empty, error and offline state, pagination, mark-as-read, route, accessibility label and focus return stays. English and French; if a hero needs a new string (for example a class count) add it in both and run `pnpm check:i18n`; otherwise reuse keys. No hex literals; tokens only. Tests of logic or accessibility are rewritten, never dropped.
- Margins 20 on every screen; screenshot each touched screen on the web build at 390x844 and 360x640, English and French, dark and light, loading, empty and error states included where they exist.

**Never:**
- No change to services, schemas, migrations or screen logic; no change to the server's notification text.
- No change to Home, Streak or Profile layout beyond a shared-component change, which is rechecked by screenshot.
- Not in this batch: Workout plan, Progress, Entries, Leaderboard, Badges, Weekly goal, Celebration, gates, Check In.
- No HTML mock or preview of any design. No push, no PR, no commit to master; commit on this branch only on the owner's word. Do not edit `apps/mobile/.env.development.local` or stop Metro on 8083.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Classes, booking exists | Next booked class tomorrow 18:00 | Hero names it and its time; Book shows Booked chip on that row | N/A |
| Classes, no booking | Day with 0 sessions | Hero shows the day header and a zero or empty line; the existing empty state shows below | Existing empty state |
| Classes, large text 200% | Row with long name | Row grows; pill stays 48 hit area; no clipping | N/A |
| History, no payments | Payments tab empty | Hero still shows check-ins this month; existing empty state in the list | Existing empty state |
| Receipt, pending or flagged | Status not verified | Same hero with the status chip and its word | Existing |
| Notifications, none | No rows | Hero shows 0 or "all caught up" and the existing empty state | Existing empty state |
| Plan, no subscription | No active plan | Existing error face; no hero | Existing error face |
| Offline | No network | Existing banner above the hero; cached data drawn in the same cards | Existing |

</frozen-after-approval>

## Code Map

- `app/(tabs)/classes/index.tsx` (84), `components/ClassesAvailableList.tsx` (301), `ClassesBookingsList.tsx` (189), `ClassesDayHeader.tsx`, `DayStrip.tsx`, `classesStyles.ts`, `hooks/use-classes.ts`, `lib/classBookings.ts` -- Classes body and data (`BookableClassSession`, `MyClassBooking`); index file must stay at most 200 lines.
- `app/plan.tsx` (254), `components/plan/PlanSummary.tsx`, `components/DetailRowList.tsx` (shared with onboarding plan: do not change its behaviour), `lib/planDetailsView.ts` -- Plan body.
- `app/history/payment/[id].tsx`, `components/receipt/ReceiptSummary.tsx`, `lib/paymentReceiptView.ts` -- Receipt body.
- `app/history/index.tsx`, `components/history/HistoryList.tsx`, `HistoryHeader.tsx`, `HistoryPaymentRow.tsx`, `HistoryCheckInRow.tsx`, `lib/historyView.ts` (`checkInsThisMonth`, `paymentsSummary`) -- History body.
- `app/notifications.tsx`, `components/notifications/NotificationsList.tsx`, `NotificationRow.tsx`, `NotificationsHeader.tsx`, `lib/notificationsView.ts` (`unreadCount`) -- Notifications body.
- `components/ladder/PhotoCard.tsx` (props photo, height, tag, title, subtitle, lead, children, onPress), `ladder/photos.ts` (`PHOTOS`), `ladder/PillButton.tsx` (full width; add a compact variant additively), `components/StreakHero.tsx` (hero example with `CountUpNumeral`), `components/home/HomeUpcomingClasses.tsx` -- reuse.
- `components/ui/Card.tsx` and `components/profile/ProfileMenu.tsx` (card on the margin, row divider after the content edge, focus ring `inside`), `components/ui/ListRow.tsx` (insets itself by the screen margin; inside a card use an additive prop or a small card-row component, not a second inset) -- the card pattern.
- Tests that pin these bodies and must be rewritten to the new structure: `lib/epic36Screens.source.test.ts` (exact file lists for `components/plan|notifications|receipt|history`, one `ScrollView`, no `<Card`, row structure), `epic35Screens.source.test.ts` and `classesScreen.source.test.ts` (Book secondary compact, Cancel destructive compact, 200-line index), `epic37Screens.source.test.ts` (onboarding plan keeps `DetailRowList` without a card), `ui/structure.source.test.ts`, `ui/feedback.source.test.ts`, `accent.source.test.ts`, `localeFormat.source.test.ts`, `cardLook.test.ts` (reads `Card.tsx`), `completeness.test.ts`.

## Tasks & Acceptance

**Execution:**
- [x] `components/ladder/PillButton.tsx` -- additive compact variant (36 visual, 48 hit area, pill radius, filled or outlined destructive) -- Book and Cancel need it; full-width callers unchanged
- [x] `components/ui/ListRow.tsx` or a new card-row component -- a row that lives inside a card with the card's own padding and an inner hairline -- avoids the double inset
- [x] Classes list, bookings list and index -- hero, one card per day, compact pill Book and Cancel -- the owner's decision
- [x] Plan, Receipt, History, Notifications screens and their component folders -- hero then cards as decided
- [x] `lib/*View.ts` and `locales/{en,fr}.json` -- only the view fields a hero needs, and strings only if unavoidable
- [x] Tests -- rewrite the pins above and add tests for any new view logic and for the compact pill's spoken label
- [x] `DESIGN.md`, `EXPERIENCE.md` only where wrong afterwards; `docs/decisions.md` (newest first); `deferred-work.md`; `sprint-status.yaml` last_updated line

**Acceptance Criteria:**
- Given each of the five screens, when opened, then its first element is the decided hero and the grouped content below is in cards on the 20 margin with no hairline reaching the screen edge.
- Given Classes, when a member books or cancels, then the optimistic update, toast and error behaviour are unchanged, and Book and Cancel are compact pills with a 48 touch target.
- Given Notifications, when a row is unread, then its dot is inside the card padding and tapping still marks it read.
- Given French and 200% text, when each screen is drawn, then nothing is clipped or overlaps.
- Given the finished work, when the mobile tests run, then none fails, before and after a commit; typecheck, lint, `pnpm check:i18n` pass; the Android dev bundle builds from Metro 8083; Home, Streak and Profile are screenshotted again and unchanged.

## Implementation Notes

## Spec Change Log

## Review Triage Log

Pass 1 (2026-12-06). B = blind hunter, E = edge case hunter, V = verification gap.

| # | Finding | Verdict | Route | Evidence |
|---|---|---|---|---|
| E1, E12 | Classes `ListRow`s are not `inCard`: 20 inset and opaque ground inside the card | high | patch | `grep inCard` finds nothing in either Classes file; screenshots show Classes text at x=41, History at x=37. |
| E2 | Pressed state of an expandable row on a card is invisible | medium | patch | `bodyPressed` is `spec.pressedBackground` (surface) with no `inCard` branch, `ListRow.tsx:163`. |
| B1, E3, E14 | Compact pill has fixed `height: 36`, clips at large text; decisions entry says "by construction" | medium | patch | `styles.compact` sets `height`, not `minHeight`. |
| B2, E4 | Compact pill shrinks to `minWidth` while loading, the row jumps | medium | patch | Loading branch replaces the label with the spinner; DESIGN says width locked. |
| B8 | `CARD_INSET = 16` duplicates a token | low | patch | `spacingTokens['4']` is 16; one-line fix. |
| V1 | Which booking and which day's count feed the Classes hero is source-pinned only | medium | patch | The pure tests supply the predicate and the count; the glue is in the components. |
| E5, V (viewability) | Whole-day items against `itemVisiblePercentThreshold: 50` stop the day strip following a tall day | medium | patch | `sectionAtTop` takes the lowest viewable index, so a threshold of 1 is safe. |
| B10 | New DESIGN table row malformed; EXPERIENCE MA-11, MA-16, MA-25, MA-13 lines stale | low | patch | Reviewer's lines read as stated; documents only. |
| B3, E10 | Plan hero drops the status colour cue | low | defer | The word is still shown on the photo (not colour alone); the owner decided "status as the photo's tag". Recorded in `deferred-work.md`. |
| B4, E8, V (history subtitle) | History hero depends on check-ins; last-payment subtitle empty on the default tab; skeleton has no View Plan | low | defer | Payments load lazily on the first Payments visit (`history/index.tsx:220`), a screen-logic rule the spec forbids changing. Recorded. |
| B5 | History hero count-up replays on segment switch | low | defer | List remounts per segment; cosmetic. Recorded. |
| E6, V (jump) | `nextBooked` has no "not started" filter | false | none | Both services list upcoming rows only (`services/classes.ts` "Lists ... upcoming"). |
| B7, E7 | Whole-day or month item is not virtualised; key is the first row's id | low | defer | A day or month holds a handful of rows; key only matters if rows reorder. Recorded. |
| V (jump retry) | `onScrollToIndexFailed` estimate rougher with uneven cards | low | defer | Rare path, three retries; owner's phone check. Recorded. |
| B9 | Hero heights repeated as literals in skeletons | low | false | Skeleton matches its hero on purpose; one constant each per file, no divergence found. |
| B9b | Fixed hero height overflows with long names | false | none | `PhotoCard` documents `height` as a minimum; the card grows. |
| B11 | Notifications empty state repeats the hero ("0 / all caught up") | low | false | Matrix row "Notifications, none" in the frozen spec asks for exactly this. |
| E9 | `destructive` ignored on the full-width pill | low | false | The prop is documented "Compact only"; no caller passes it with `full`. |
| E11 | Plan accessibility label joins with a fixed ", " | low | false | The same pattern builds the other hero labels; no RTL language is shipped. |
| B12, V2 | Source-text test pins, no renderer; spoken label checked only by absence | low | false | The repo has no render harness; source pins are its convention for every screen. Behaviour is covered where logic exists (hero rules, patched helper). |
| B12b | Spec left in-review, ci-local not green | low | patch | Bookkeeping: this log; the full ci-local is rerun on my side after the patches. |

## Design Notes

References looked at on Mobbin (2026-12-06): ClassPass (day heading, time and duration on the left, name and coach, action at the end) https://mobbin.com/screens/92ed613f-effa-4c81-9db2-283d6a4e9437; Ladder (dark rounded cards per workout, day label in the gutter) https://mobbin.com/screens/9b260c67-2a4a-40a3-b78b-6e12aa1af807; Future Pro and Google Health (rounded cards with the action inside the row) https://mobbin.com/screens/02505ebf-b373-4f73-8a3a-d10d9ca3f409. Picked: day heading, one card per day, divided rows, pill action at the row end. Rejected: a photo card per class (about four times longer to scroll on a busy day).

Heroes use the photo card where the content is about the member's training (plan, history, classes) and a plain numeral card where it is money or alerts, so those stay sober.

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile test` -- expected: 0 failures, also after a simulated commit
- `pnpm --filter @gymos/mobile typecheck` and `lint` -- expected: clean, 0 errors
- `pnpm check:i18n` -- expected: pass
- Android dev bundle request to Metro 8083 -- expected: HTTP 200
- `E2E_LANDING_PORT=3240 bash scripts/ci-local.sh` after tearing the QA seed down -- expected: GREEN

**Manual checks (if no CLI):**
- Web screenshots as in Boundaries; method in the audit and `memory/project_expo_go_phone_qa_2026_12_04.md`. Reseed the QA data only as needed and restore it. Phone is the owner's.
