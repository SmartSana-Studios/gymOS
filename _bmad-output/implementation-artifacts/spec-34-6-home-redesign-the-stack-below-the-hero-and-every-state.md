---
title: '34-6 Home redesign: the stack below the hero and every state (MA-09)'
type: 'feature'
created: '2026-12-01'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '5f49938ec1a4b90343299092c31d8c3396a4f476'
context:
  - '{project-root}/_bmad-output/planning-artifacts/epics-mobile-revamp.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-34-context.md'
  - '{project-root}/apps/mobile/AGENTS.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Below the hero, Home is a mix of cards, hand-coloured pills, a hex-coloured toast and error box and a spinner, so the rest of the screen is slow to scan and its loading, error and offline states are not designed.

**Approach:** Story 34.6 of `epics-mobile-revamp.md` is the source of truth for every acceptance criterion, including the two carried Epic 32 closure items. Rebuild everything under the hero as plain divided rows on the shared Epic 32 components, add the skeleton, error face and inline Refresh row, and keep every query, order and error branch as it is.

## Boundaries & Constraints

**Always:** Order below the hero (each block absent when it has no data, separated by `SectionHeader` and a 32 `section-gap`): occupancy row, the streak-week line where 34.4 keeps it, guest sessions block, rewards block, My workout plan (one row), Upcoming classes (up to 2 rows, "See all" opens `/classes?tab=bookings`), Recent activity (up to 3 rows, or "No recent activity"). Plain rows or whitespace, never a card. `ListRow` replaces `Card` plus `ListItem` plus `IconChip` with unchanged targets: workout row `/workout-plan`; class rows the section's "See all" route (display only today, stay so); check-in rows `/history`; payment rows `/history/payment/{id}`. Keep `home.checkedIn`, `home.paymentRecorded`, `home.sessionPaymentRecorded`; reword `home.recentActivityEmpty` in both catalogues to "No recent activity" and "Aucune activité récente" (no exclamation mark; drop its `voiceRules.test.ts` allowlist entry); amounts via `formatFcfa`, times and dates via the `lib/localeFormat.ts` patterns. `OccupancyMeter` per UX-DR63 (`low` one segment, `medium` two, `busy` three, the word beside it; absent when the band is null; no accent, no traffic-light colour; segments hidden from assistive tech, the word is the label) with the existing `home.occupancy.low|medium|busy` words. `SessionChip` (36 min height pill, `body-small-strong`, always a word): paid `ticket` on `status-neutral-tint`/`status-neutral-text`, free `gift` with "Free" on `status-success-tint`/`status-success-text`, dormant on `surface` with `text-secondary`; lapse caption `home.sessions.lapseCaption` under the chips; hidden for expired and no-plan members; a free session never listed as a payment. `LoyaltyProgress`: "n / N" in `stat-numeral` and N segments (height 8, gap 4, up to 12, a continuous bar above 12) in the gym accent, one accessibility element with the existing `home.rewards.guestLabel` and `subscriberLabel`; freeDays line, free-session rows and footnote keep their text. In `RewardsCard` the effects (`readSeenGrants`, `recordSeenGrants`, the record-then-show headline latch, `buildRewardsView`) are not moved or edited, only its JSX, and its `#4ADE80` becomes a status token; `lib/rewards.test.ts`, `services/loyalty.test.ts`, `services/loyaltySeen.test.ts` pass unchanged. States through `screenStateOf` (`lib/screenState.ts`): first load shows `HomeSkeleton` shaped like the hero and the rows (one shared native-driver opacity value, static under Reduce Motion) instead of the spinner; later refetches stay silent; a failed trust-critical read shows `ErrorFace` (warning tone, `warning-circle`, `home.errorLoadFailed`, "Try again" calling `loadHome`) and keeps it after a first load as today; offline with nothing ever loaded adds "You're offline. Check-in still works." (new key, tab bar kept); best-effort reads (occupancy, rewards, classes, workout plan, unread count) stay silent on failure; a suspended gym follows the guard, and until it moves the member the generic error face shows with no billing words and no "check your connection". `RefreshRow` ends the scroll content ("Updated {time}. Refresh", `formatClockTime(lastUpdatedAt, language)`), `use-home-data.ts` sets `lastUpdatedAt` (in memory only) on each successful load, it calls the same `handleRefresh`, the scroll view exposes a "Refresh" accessibility action, `RefreshControl` still works, no request is added, and `hasLoadedOnce` and the request-id guard are unchanged. `HomeToast` draws the shared `Toast` presentation (its hand-rolled `#1F2937` box goes) at the same place and with the same 3 s lifetime from `useFocusToast`. Names ellipsise at two lines, rows are `button`. Closure items (closed or declined with a reason in `docs/decisions.md`): (1) `screenStateOf` signals a failed refresh after a first load, a reload of an empty list shows the skeleton or the empty state (not nothing), and the `ErrorFace` retry spinner is reachable; (2) `Skeleton` takes its accessibility label from the catalogue by default and a load that outlasts the three pulses has a stated state. No hex literal remains in the files touched, including `OCCUPANCY_COLORS`. Catalogue keys in English and French, parity passes. Kept as is: the welcome line under the hero (the spine's section list omits it; owner confirms on a device).

**Never:** Change a query, filter, order, limit or error branch, `lib/sessionState.ts` rules, services or `supabase/`. Move or edit the `RewardsCard` effects. Add a request for the Refresh row. Show red for a recoverable error. Push. Start another story.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Occupancy | `low`, `medium`, `busy`, null | 1, 2, 3 segments with the word; nothing for null | N/A |
| Block presence | no workout plan, no classes, no activity | workout row and classes absent; "No recent activity" | N/A |
| Sessions | paid, free, dormant, expired or no plan | chips as above; hidden for expired and no plan | N/A |
| Loyalty | 5 of 8; 14 of 20 | 8 segments; continuous bar above 12 | N/A |
| First load | loading, never loaded, no error | skeleton, no spinner | N/A |
| Trust-critical failure | subscription read fails, before and after a first load | error face, "Try again" calls `loadHome` | N/A |
| Offline, nothing loaded | `isConnected` false | error face plus "You're offline. Check-in still works." | N/A |
| Refresh row | after a successful load | "Updated {time}. Refresh"; one `handleRefresh` call, no extra request | N/A |

</frozen-after-approval>

## Code Map

- `apps/mobile/src/app/(tabs)/index.tsx` (composition, 173 lines) -- wires the new pieces; the spinner and `HomeLoadError` give way to `HomeSkeleton` and `ErrorFace` through `screenStateOf`.
- `apps/mobile/src/components/home/` -- `HomeOccupancyPill.tsx` becomes `HomeOccupancy.tsx`; `HomeWorkoutSection.tsx`, `HomeUpcomingClasses.tsx`, `HomeRecentActivity.tsx`, `HomeLoadError.tsx`, `HomeToast.tsx`, `HomeSessionsRow.tsx` (the plain row from 34.4, replaced by `SessionChip` and the caption) rebuilt; new `OccupancyMeter.tsx`, `SessionChip.tsx`, `LoyaltyProgress.tsx`, `HomeSkeleton.tsx`.
- `apps/mobile/src/components/RewardsCard.tsx` (JSX only), `StampSegments.tsx` (used by Story 31.1's comeback card too: do not break it).
- `apps/mobile/src/hooks/use-home-data.ts` -- add `lastUpdatedAt` only. `lib/clockTime.ts` (`formatClockTime`), `lib/localeFormat.ts` (`formatFcfa`, patterns), `lib/homeView.ts` (`buildStatusNote` is unused since 34.4: delete it and its test if still unused; `mergeRecentActivity`, `upcomingClassesForHome`).
- Reuse: `components/ui/ListRow.tsx`, `SectionHeader.tsx`, `RefreshRow.tsx`, `ErrorFace.tsx`, `EmptyState.tsx`, `Skeleton.tsx` (`SkeletonGroup`), `Banner.tsx`, `Toast.tsx` (exported `Toast`), `lib/screenState.ts`, `lib/ui/feedbackSpec.ts`, `useAccent()`.
- Source tests to keep honest, never weaken: `lib/weeklyRing.source.test.ts` (`SCREEN_FILES`), `lib/homeView.source.test.ts` (enumerates `components/home/*.tsx`), `lib/ui/feedback.source.test.ts` (adopter lists), `lib/voiceRules.test.ts`, `eslint/hex-allowlist.json` (drop freed files; net never up), `lib/localeFormat.source.test.ts` (ceilings only go down).
- Tests that must pass unchanged: `lib/rewards.test.ts`, `services/loyalty.test.ts`, `services/loyaltySeen.test.ts`, `lib/classBookings.test.ts`, `lib/pendingToast.test.ts`, `lib/sessionState*.test.ts`, `lib/homeView.test.ts` (minus the deleted helper), `lib/screenState` tests (extended for closure item 1).

## Tasks & Acceptance

**Execution:**
- [ ] `lib/screenState.ts` and tests, `components/ui/Skeleton.tsx` -- closure items 1 and 2 with tests; show a test fails when the rule is broken
- [ ] `lib/homeView.ts` (or a new pure module) and tests -- occupancy segments, section presence (workout row only when the plan name is not null, upcoming only when there are rows), last-updated time wording, loyalty segment rule (segments up to 12, bar above)
- [ ] `components/home/*` new and rebuilt, `RewardsCard.tsx` JSX, `app/(tabs)/index.tsx`, `use-home-data.ts` (`lastUpdatedAt`) -- build and wire; the Refresh accessibility action on the scroll view
- [ ] `locales/en.json`, `fr.json`, allowlists, source tests -- keys, parity, retargets
- [ ] `docs/decisions.md` (dated entry, newest first; recheck line citations), `sprint-status.yaml` (`34-6` to `review`, one `last_updated` line), one local commit with "34-6" in the subject

**Acceptance Criteria:**
- Given Home for a member with every block and one with none, when it renders, then the order, rows, empty wording and states are as above and nothing is a card.
- Given `pnpm run typecheck`, `pnpm --filter @gymos/mobile test`, `pnpm run check:i18n`, mobile lint and `scripts/ci-local.sh --only static` and `--only unit`, then they pass, lint warnings not up, and every test named above passes.

## Implementation Notes

Orchestrator read: report checked against git (clean tree, commit 40a374f2); built by a fresh subagent. For the owner: Home side padding moved from 24 to screen-margin 20; the two payment strings dropped {{currency}} because amounts go through formatFcfa (FCFA only; a gym paid in another currency would need a currency-aware formatter); the sessions block always shows a paid chip (old success and info tinting dropped, one look per the spec); the scroll view's Refresh accessibility action may not be offered by iOS VoiceOver on the scroll view itself (the Refresh row button carries the same action); refreshFailed is returned by screenStateOf but Home does not read it (every post-load failure on Home is trust-critical). French strings need a native read: errorLoadFailed, errorLoadBody, errorOffline, sessions.free, recentActivityEmpty, the payment strings. Per-story review skipped (lighter revamp cadence). Device checks and the time-to-content measurement move to Stories 38.1 and 38.6.

The device-only item "Home's time to content measured with the 32.1 script" moves to Story 38.6 (the owner's phone and the one EAS build).

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile test` -- expected: all pass
- `pnpm run typecheck`, `pnpm run check:i18n`, `pnpm --filter @gymos/mobile lint` -- expected: pass
- `bash scripts/ci-local.sh --only static` then `--only unit` -- expected: PASS per stage

**Manual checks (owner, Story 38.1):**
- Dark and Light, English and French: a member with every block and one with none; the loading skeleton on a throttled connection; airplane mode on cold start and after a loaded Home (banner after an offline check-in); pull to refresh and the inline Refresh row.

## Closure review (2026-12-01)

Reviewed with the whole of Epic 34 (six independent reviewers over the combined diff of 34.1 to 34.9: Blind Hunter and Edge Case Hunter on the logic and on the screens, a Verification Gap reviewer and an Acceptance Auditor). No acceptance criterion hard-failed. Fixed in the epic review (docs/decisions.md, 2026-12-01): the iOS camera layer stays reachable behind a result overlay, the announcement decision is a tested pure plan that does not lose a reader switched on mid-state and does not say "Scanning" during the flash, physical left and right keys in the Check In files, a race in the flag store refresh, the celebration screen off the deprecated focus path, an exhaustive hero action switch, empty-string guards, a stray catalogue key, https-only logo addresses, integer streak weeks, a throwing launch listener, and the hero top space for an unmeasured height. Deliberately left and carried into deferred-work.md and Story 38.1: the old gaps of the frozen Check In scan flow, the Home branding retry, hook glue that only has source pins, FCFA-only payment rows, and the launch overlay hide timing. The full local CI run on 2eea6ea9 was not green for reasons outside this epic (landing-gate timing, layout and e2e timeouts under a host load above 20, and one pgtap test in code this epic did not touch); a clean full run on a quiet machine is required before any merge. Device checks are carried into Story 38.1, the measurements into Story 38.6.
