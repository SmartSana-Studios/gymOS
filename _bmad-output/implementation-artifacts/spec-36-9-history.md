---
title: '36-9 History (MA-11 "Divided list with summary line")'
type: 'feature'
created: '2026-12-02'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '99bedfe0'
context:
  - '{project-root}/_bmad-output/planning-artifacts/epics-mobile-revamp.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-36-context.md'
  - '{project-root}/apps/mobile/AGENTS.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** `app/(tabs)/history/index.tsx` (629 lines, MA-11) is still in the old look. It draws its title and "View Plan" link with `ThemedText` and a bare `Pressable`, has no Back control, no summary line and no month headers; each row is a hand-built `Pressable`/`View` with `StyleSheet` borders and flex weights (`flex: 1.2`, `flex: 1`, `flex: 0.8`, `textAlign: 'right'`, a physical side); the payment amount is the raw `` `${item.amount} ${item.currency}` `` concatenation and the plan and method line is a `{planLabel} · {methodLabel}` JSX join with a literal separator; the status is a hand-drawn bordered pill with a hex-free but local `badgeColors` look; dates are raw `toLocaleString` and `toLocaleDateString` calls (two of the five that remain in the app); the error line is the hex literal `#F87171` and the load errors are a bordered card with a link; the first load is a bare `ActivityIndicator`; the empty states are a lone grey sentence; there is no visible Refresh equivalent for pull to refresh. A failed refresh of the Check-ins list replaces the whole list with the error card (the Payments list already keeps its rows).

**Approach:** Story 36.9 of `epics-mobile-revamp.md` (with the Epic 36 intro and DoD-S1 to DoD-S6) is the source of truth; `EXPERIENCE.md` MA-11 and `DESIGN.md` (archetype "Divided list with summary line", "History (MA-11)" row note) are the design source. The data flow (the queries, the keyset cursors, `PAGE_SIZE` 20, the per-segment state, the lazy first load of Payments, the `busy` mutual exclusion, `loadPaymentsPage` and `services/payments.ts`) is kept as the same text; the screen is redrawn on the shared Epic 32 components (`BackControl`, `Text`, `Button`, `SegmentedControl` used as is, `SectionHeader`, `ListRow`, `StatusChip`, `EmptyState`, `ErrorFace`, `Skeleton`, `RefreshRow`, `Banner`). Pure rules go to the new `lib/historyView.ts` (with tests): the summary sentences, the month grouping, the row view models, the payment chip, the spoken row label and the error body. Amounts go through the existing `formatFcfa`; no second formatter.

## Boundaries & Constraints

**Always:** presentation only (NFR-030), with the small additions the story's own acceptance criteria require and no more. Frozen and pinned byte-identical to HEAD: `services/payments.ts` (so `loadPaymentsPage`), `constants/payment-status.ts`, `lib/localeFormat.ts`, `lib/sessionState.ts`, `components/ui/SegmentedControl.tsx` (the story says "used as is and not edited"). Kept as the same text in the screen: the two cursor queries (`attendance_events` select, order, `.or(...)` keyset), `loadPaymentsPage(id, after, PAGE_SIZE)`, `PAGE_SIZE = 20`, the member and gym resolution in `loadInitial` (`members` row `deactivated_at is null` newest first, `gyms.name`), the lazy-load effect for Payments, the `busy` and `paymentsBusy` guards of `handleEndReached`, `handlePageRetry` and their payments twins, the dedupe by id on append, the default tab `checkins`, and the segmented control's option ORDER (Payments, Check-ins, as today: the story says it "keeps its default and order"; the spine lists Check-ins first, recorded as a judgment call). No new query, no count call, no new route, service or dependency. Free sessions never appear in Payments: the Payments list is built from `payments` rows only (a free session has no payment row), pinned by a source test that the screen and `lib/historyView.ts` read no sessions. Suspended keeps the generic error until the gate moves the member.

The additions that are not pure restyle, each tiny and listed: (1) a `BackControl kind="back"` at the start of the title row (EXPERIENCE MA-11 "Sections: Back"; `router.canGoBack() ? router.back() : router.replace('/profile')`, the Progress screens' rule); (2) `retrying` state on the two error-face retries so the face stays up with its spinner (`screenStateOf`); (3) `setLoadError(false)` and `setPaymentsLoadError(false)` at the start of the two refresh handlers, so a failed refresh that keeps the rows can clear when the next one works (before, a failed Check-ins refresh replaced the list with the error card until "Try again"; now loaded pages stay, as the story says, and a warning `Banner` says the refresh failed); (4) an `updatedAt` per segment set to `Date.now()` after a page replace or append succeeds (one added line in each of the two page loaders), for the Refresh row; (5) the Payments error state is also shown when the member could not be resolved (`memberId` null with the first load failed), so the Payments segment never waits forever on a member that did not resolve; its retry then reloads the member (`loadInitial`).

**Layout (top to bottom):**
- Title row (outside the list, never inside a skeleton): `BackControl kind="back"` at the start and the title "History" in `headline`, `accessibilityRole="header"`, wrapping in full (`history.title`, unchanged).
- Summary line (outside the list): one `body` `text-secondary` sentence under the title, shown only when the active segment has one (below); at the end edge of the same wrapping row, "View Plan" as a compact `button-tertiary` (`history.viewPlan`, `router.push('/plan')`, as today). The row wraps (`flexWrap`), so the button drops to its own line at large font scale instead of squeezing the sentence. With no summary the button still sits at the end edge.
- Segmented control (`SegmentedControl` as is, on the screen margin; its own stacking into radio rows above 130% font scale is the shared component's). Never inside the skeleton or the list.
- A warning `Banner` (`history.refreshFailed`, "Couldn't refresh. Showing what loaded before.") under the control when the active segment's `screenStateOf(...).refreshFailed` is true.
- One list per segment, a `SectionList` (as Classes) mounted with `key` = the segment so the two lists never share an instance: month sections (`SectionHeader`, role header, title `formatMonthYear`, "October 2026" / "octobre 2026", capitals in English through the shared header), plain divided rows (`ListRow`, no card), `RefreshControl` and, at the end of the content, the shared `RefreshRow` (`updatedAt` of that segment). Bottom padding `insets.bottom + BottomTabInset + spacing 3` as today (the native tab bar is under the screen).
- Payment row: line one `body-strong` title = `formatFcfa(amount, language)` at the start and a `StatusChip` at the end (always); line two `body-small` `text-secondary` = the date and time then "plan · method" in one message (`history.payments.meta`: "{{when}} · {{plan}} · {{method}}", `when` is `history.dateTime` "{{date}} at {{time}}" through `formatShortDate` and `formatTime`; plan is `history.payments.registrationFee`, `history.payments.sessionLabel` or the plan name or `history.payments.planUnavailable`, as today; method is the `PAYMENT_METHOD_LABEL_KEY` word or the raw string). The row is a button to `/history/payment/[id]` (`router.push`, unchanged), one accessible element with an explicit spoken label (one catalogue message `history.payments.rowLabel` "{{amount}}, {{status}}, {{meta}}", so the chip word is announced inside the pressable). Above 130% font scale the chip drops under the text at the start edge (`stackTrailing`, `historyRowStacks` in `lib/largeFontLayout.ts`).
- Check-in row: line one the title "Checked in" (`history.checkins.checkedIn`, `body-strong`) and, when the check-in was closed, the existing duration (`history.checkins.durationFormat`, `durationParts` moved as the same text into `lib/historyView.ts`) as the row's trailing value; line two `body-small` = `history.checkins.meta` "{{when}} · {{gym}}" (the date and time and the gym name; just the date and time when the gym name is not known). No chip: the list reads `attendance_events`, which holds only synced check-ins, so no row is ever pending sync (recorded; the chip rule exists in the spine for a pending row the screen does not have). Not pressable (no detail), as today; one accessible element.
- Payment chip (`paymentChip`, pure, the existing rules moved unchanged): a flagged SESSION payment reads `payments.status.failed` and a flagged SUBSCRIPTION or fee payment `payments.status.flagged`, both with `PAYMENT_STATUS_COLORS.flagged` (danger); pending, processing and verified keep their `paymentStatusLabelKey` word and `PAYMENT_STATUS_COLORS` role; an unknown status string shows as itself with the `neutral` role (never styled as pending).

**Summary line (pure, from the rows already loaded, no query):**
- Check-ins: the count of loaded check-ins whose `checkedInAt` falls in the current calendar month on this phone: "12 check-ins this month" (`history.summary.checkins_one` / `_other`, plural by `count`). An empty list gives NO summary (null), never "0 check-ins". If more pages exist (`hasMore`) and the oldest loaded row is still in the current month, the count is a lower bound and the sentence says so: "20+ check-ins this month" (`history.summary.checkinsAtLeast`), so the line is never a wrong number.
- Payments: "Last payment 25,000 FCFA on 12 Oct" (`history.summary.lastPayment`, amount through `formatFcfa`, date through `formatShortDate`) for the most recent loaded payment with status `verified` (a pending, processing or flagged payment is not a last payment); none verified in the loaded rows gives no summary.

**States (`screenStateOf` per segment; the title row, summary row and control are never inside any of them):** first load a `SkeletonGroup` of rows shaped like a month header and four rows; a failed first load is the `ErrorFace` (title `history.checkins.errorLoadTitle` / `history.payments.errorLoadTitle`; body `history.errorLoadOffline` "You're offline. Reconnect and try again." when `useOfflineSync().isConnected` is false, else `history.errorLoadBody` "Check your connection and try again."; "Try again" keeps the face up with its spinner); an empty segment is an `EmptyState` with its own sentence (`history.payments.empty`, `history.checkins.empty`, new glyph and title keys `history.payments.emptyTitle`, `history.checkins.emptyTitle`), the Check-ins one keeping its "Check In" action (`history.checkins.checkInButton`, `router.push('/checkin')`); a failed next page keeps the rows and shows the inline retry row at the end (the existing `errorLoadFailed` sentence, a `status-danger-text` line, and a compact tertiary "Try again"); loading the next page shows a small spinner row; offline keeps loaded pages (no offline banner is added: nothing here is disabled offline). Pagination, pull to refresh, the Refresh row, the page retry and the first-load retry each call the same loaders as before.

**Keys:** new, `en` and `fr` parity: `history.dateTime`, `history.refreshFailed`, `history.errorLoadBody`, `history.errorLoadOffline`, `history.summary.checkins` (`_one`, `_other`), `history.summary.checkinsAtLeast`, `history.summary.lastPayment`, `history.checkins.checkedIn`, `history.checkins.meta`, `history.checkins.errorLoadTitle`, `history.checkins.emptyTitle`, `history.payments.meta`, `history.payments.rowLabel`, `history.payments.errorLoadTitle`, `history.payments.emptyTitle`. Removed (no reader left, English and French): `history.payments.loading`. Reused: `history.title`, `history.viewPlan`, `history.tabPayments`, `history.tabCheckins`, the existing `empty`, `errorLoadFailed`, `checkInButton`, `durationFormat`, `registrationFee`, `sessionLabel`, `planUnavailable`, `common.tryAgain`, `common.loading`, `payments.status.*`, `payments.methods.*`. English copy is `[ASSUMPTION: copy]`; French flagged for a native read. No copy is concatenated and there is no ": " between a label and a value.

**Rules for the files:** tokens only (no hex, no `rgba`), start and end only (the physical sides, the `textAlign: 'right'` and the flex weights go with the old styles), no `ThemedText`, `ThemedView`, `Card` or `MaterialIcons`, no raw date call (the `CEILINGS` table of `localeFormat.source.test.ts` loses the History entry: five to three, retarget, noted), no emoji. `eslint/hex-allowlist.json` only shrinks: `src/app/(tabs)/history/index.tsx` goes (9 to 8). Rows are memoised components with stable handlers and primitive props (weakest phone); the view models are built once per rows change.

**Source-reading proof (the AC of the story):** `epic36Screens.source.test.ts` gains a "History (Story 36.9)" block: the pieces under `components/history/` are exactly the listed files and are prop-only; the screen holds no old building block, hex literal, physical side, raw date call, amount-and-currency join or `: ` label join; the shared components are used and `SegmentedControl` is imported unchanged with the same option order and default; the loaders (both cursor queries, `loadPaymentsPage(id, after, PAGE_SIZE)`, `PAGE_SIZE = 20`, the member and gym resolution, the dedupe) are the same text plus the one added `updatedAt` line; `formatFcfa` is the money formatter; the chip reads `payments.status.failed` for a flagged session; no controls (title row, summary row, segmented control) inside a `SkeletonGroup`; services and constants byte-identical; the hex-allowlist pin tightens to 8; the new keys exist in both languages with the same placeholders and the removed one is gone. Each new pin is shown failing against the old screen.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Check-ins, this month | 12 rows in the current month, no more pages | "12 check-ins this month"; rows under a "{Month} {Year}" header | N/A |
| Check-ins, one | 1 row this month | "1 check-in this month" | N/A |
| Check-ins, crossing a month | rows on 31 Oct and 1 Nov | two sections, newest month first, each with its own header | N/A |
| Check-ins, lower bound | 20 rows all this month, `hasMore` | "20+ check-ins this month" | N/A |
| Check-ins, none this month | rows exist, all last month | "0 check-ins this month" | N/A |
| Check-ins, empty | zero rows | no summary line; `EmptyState` with the sentence and the "Check In" action | N/A |
| Check-in closed / still open | `checkedOutAt` set / null | value "1h 20m" at the end / no value | N/A |
| Payments, verified last | newest verified 25,000 on 12 Oct | "Last payment 25,000 FCFA on 12 Oct" (French "25 000 FCFA", no-break space) | N/A |
| Payments, none verified | only pending or flagged loaded | no summary line | N/A |
| Payment, failed session | `isSession`, `flagged` | danger chip "Failed" | N/A |
| Payment, flagged subscription | not session, `flagged` | danger chip "Flagged" | N/A |
| Payment, unknown status | `status` not in the four | raw text, neutral chip | N/A |
| Payment, registration fee | `isRegistrationFee` | meta "... · Registration fee · {method}" | N/A |
| Payment, no plan name | subscription payment, `planName` null | "Plan unavailable" | N/A |
| Payment, unknown method | method not in the five | the raw string | N/A |
| Payments, empty | zero rows | `EmptyState` with `history.payments.empty` | N/A |
| Free session | a session with no payment | never a Payments row (no payment row exists) | N/A |
| First load | loading | title row, summary row, control, then the skeleton | N/A |
| First load fails online / offline | `loadError`, no rows | `ErrorFace`, generic body / offline sentence; "Try again" spins | announced |
| Refresh fails with rows | `loadError`, rows kept | rows stay, warning Banner | announced |
| Next page fails | `pageError` | rows stay, inline retry row at the end | announced |
| Next page loads | `loadingMore` | spinner row at the end | N/A |
| Payments, member not resolved | `memberId` null, first load failed | Payments shows the `ErrorFace`; Try again reloads the member | announced |
| Large font | scale above 1.3 | chip under the text at the start edge; control stacks into radio rows; summary row wraps | N/A |
| Screen reader | a payment row | one element "25,000 FCFA, Verified, 12 Oct at 2:30 PM · Monthly · MTN MoMo", a button; headers for the title and each month | N/A |
| Time patterns | English / French | 12-hour "2:30 PM" / 24-hour "14:30" | N/A |

</frozen-after-approval>

## Code Map

- `apps/mobile/src/app/(tabs)/history/index.tsx` (629 lines) -- keeps the loaders, handlers and state as the same text (plus the additions listed); loses the old JSX, the `StyleSheet`, `formatCheckInTimestamp`, `formatPaymentDate`, `durationParts` (moved to the pure file), the imports of `ThemedText`, `ThemedView`, `badgeColors` and the hex literal; composes `components/history/*`.
- `apps/mobile/src/lib/historyView.ts` and `historyView.test.ts` -- new, pure: `durationParts`, `monthKey`, `groupByMonth`, `checkInsSummary`, `paymentsSummary`, `paymentChip`, `buildCheckInItems`, `buildPaymentItems`, `paymentRowLabel`, `historyErrorBody`.
- `apps/mobile/src/lib/largeFontLayout.ts` and its test -- `historyRowStacks(fontScale)` (additive).
- `apps/mobile/src/components/history/` -- new, props only: `HistoryHeader.tsx` (title row and summary row), `HistoryList.tsx` (the `SectionList` with its states, footer and Refresh row), `HistoryCheckInRow.tsx`, `HistoryPaymentRow.tsx`, `HistorySkeleton.tsx`, `historyStyles.ts`.
- `apps/mobile/src/lib/epic36Screens.source.test.ts` -- the piece lists and the file list grow; the new block; the hex-allowlist pin tightens to 8.
- `apps/mobile/src/lib/localeFormat.source.test.ts` -- the `CEILINGS` table drops the History entry (total five to three, retarget, noted) and a pin that the screen and the pure file hold no raw call.
- `apps/mobile/src/lib/ui/structure.source.test.ts`, `feedback.source.test.ts`, `actionsFields.source.test.ts` -- adopter lists gain the screen and pieces where they list adopters (additive).
- `apps/mobile/eslint/hex-allowlist.json` -- remove the History entry.
- `apps/mobile/src/locales/en.json`, `fr.json` -- the keys above.
- `docs/decisions.md`, `_bmad-output/implementation-artifacts/deferred-work.md`, `sprint-status.yaml`.
- Read only (must pass unchanged): `services/payments.test.ts` and `services/payments.receiptActor.test.ts`, `lib/sessionState.test.ts`, `lib/localeFormat.test.ts`, `lib/ui/segmentedSpec` tests.

## Tasks & Acceptance

**Execution:**
- [x] `lib/historyView.ts`, tests first (every matrix rule, English and French, month boundary built from local date parts so the test is timezone-safe); `historyRowStacks` and its test
- [x] locale keys, the pieces, the screen rewritten on them
- [x] source tests (extend, retarget the localeFormat table, tighten the allowlist pin); stage first, then show one new pin and one rule fail against the old behaviour
- [x] `docs/decisions.md`, `deferred-work.md` (device check to 38.1 with the `epic19-qa` states, weakest phone to 38.6, French read, judgment calls), `sprint-status.yaml` (`36-9` to `review`), spec closure, one local commit with "36-9" in the subject

**Acceptance Criteria:**
- Given History opens, then the title is a `headline` header with one `body` summary line under it ("12 check-ins this month" / "Last payment 25,000 FCFA on 12 Oct", plural messages, `formatFcfa` and the Story 33.1 date patterns), above plain divided rows under month headers; the segmented control keeps its default (Check-ins) and order; "View Plan" is a `button-tertiary` to `/plan`.
- Given a row, then line one has the title at the start in `body-strong` (payments: the amount; check-ins: "Checked in" with the existing duration) and a `StatusChip` at the end (payments always), and line two in `body-small` has the date and time then "plan · method"; a payment not approved or flagged shows a danger chip ("Failed" for a session payment, "Flagged" for a subscription payment) through `constants/payment-status.ts`; a payment opens `/history/payment/[id]`; a check-in has no detail; no billing words.
- Given the data behaviour, then the summary values come from the loaded rows and the existing queries, pagination stays at 20 with its cursors and per-segment state, pull to refresh and the page-error retry work and the Refresh row is the visible equivalent.
- Given the states, then a skeleton of rows per segment, an empty sentence per segment (the Check-ins one with its "Check In" action), the `ErrorFace` with "Try again" on a failed first load, the inline retry row for a failed next page, loaded pages staying offline.
- Given DoD-S1 to DoD-S6, then no `#F87171`, no `textAlign: right`, no raw date call, 12-hour English and 24-hour French times, essential text at least 14 sp, the chip word announced, the control stacking above 130%, no render test claimed.
- Given `pnpm --filter @gymos/mobile test`, `pnpm run typecheck`, `pnpm run check:i18n`, mobile lint (warnings not above 73), `scripts/ci-local.sh --only static` and `--only unit` and the sprint-status validator, then they pass with at least 4050 tests plus the new ones (static may fail only on the known load-sensitive `scripts/landing-gate` timing tests; rerun once and say so).

## Implementation Notes

Built in the right order: the spec and the sprint-status line were committed (`98beca1c`) before any code. Then the pure `lib/historyView.ts` with its tests (19 tests) and `historyRowStacks`, the locale keys, the six prop-only pieces under `components/history/` (`HistoryHeader`, `HistoryList`, `HistoryCheckInRow`, `HistoryPaymentRow`, `HistorySkeleton`, `historyStyles`), the screen, then the source pins. Real sizes: `app/(tabs)/history/index.tsx` 629 to 443 lines (the loaders and handlers are kept as the same text, the old JSX, the `StyleSheet`, both date helpers and `durationParts` are gone; `durationParts` moved into the pure file as the same arithmetic). The added lines in the screen are exactly the ones the spec lists: `retryingTab` state and `retryFromFace`, `setLoadError(false)` and `setPaymentsLoadError(false)` at the start of the two refresh handlers, one `setUpdatedAt(Date.now())` and one `setPaymentsUpdatedAt(Date.now())` in the page loaders, `paymentsMemberFailed`, and the Back handler. Mobile suite 4050 to 4108 tests (131 files); typecheck, `check:i18n` (746 keys, parity) and lint (72 warnings, baseline 73, no new one) pass.

Judgment calls (all in `deferred-work.md` for the owner): the segmented control keeps its existing order (the story says it "keeps its default and order"; the spine lists Check-ins first); a Back control was added; check-in rows have no chip (the list holds only synced check-ins); the Payments summary names the latest verified payment; the Check-ins count says "20+" when it is a lower bound; a failed Check-ins refresh keeps the rows and shows a banner; the Payments segment shows the error face when the member did not resolve; the payment's `currency` field is no longer printed; `history.payments.loading` was removed; the acceptance criteria's line two ("date and time, then plan · method") was followed over the DESIGN row note. One stripper trap avoided: no code comment holds a slash-star sequence. One test-authoring trap met and fixed: a literal no-break space written into a test string by an editor tool, replaced by \u escapes (and a scan that no literal one remains).

Test edits beyond new tests (retargets, none weakened): `localeFormat.source.test.ts` (the `CEILINGS` table drops the History entry and its total goes from five to three; a new test pins the screen and the view hold no raw call), `lib/ui/feedback.source.test.ts` (the two adopter lists gain the screen, the list and the two pieces that adopt shared components, additive); `lib/largeFontLayout.test.ts` gains `historyRowStacks`. `payments.test.ts`, `payments.receiptActor.test.ts`, `sessionState*.test.ts` and `localeFormat.test.ts` pass unchanged. New pins shown failing once (edits staged first): the old screen from HEAD fails 7 of the new History pins (and two Profile scans, the hex-literal ratchet and two `CEILINGS` pins, which now list the screen), and a `paymentChip` that no longer reads a flagged session as "Failed" fails two unit tests and one source pin.

No `src/dev` or `__DEV__` file was touched, so no DEV bundle request was needed. Device check to Story 38.1, weakest phone to 38.6, the other follow-ups in `deferred-work.md`.

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile test` -- expected: all pass, at least 4050 tests plus the new ones
- `pnpm run typecheck`, `pnpm run check:i18n`, `pnpm --filter @gymos/mobile lint` -- expected: pass, warnings not above 73
- `bash scripts/ci-local.sh --only static` then `--only unit` -- expected: PASS per stage (no edits while it runs)
- `uv run .claude/skills/bmad-sprint-planning/scripts/sprint_plan.py validate --status-file _bmad-output/implementation-artifacts/sprint-status.yaml` -- expected: valid
