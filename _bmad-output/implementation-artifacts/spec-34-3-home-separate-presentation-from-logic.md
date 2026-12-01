---
title: '34-3 Home: separate presentation from logic'
type: 'refactor'
created: '2026-12-01'
status: 'in-progress'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/_bmad-output/planning-artifacts/epics-mobile-revamp.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-34-context.md'
  - '{project-root}/apps/mobile/AGENTS.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** `apps/mobile/src/app/(tabs)/index.tsx` is 986 lines: about 330 lines of loading, the state rules and all the JSX in one file, so the Home redesign (34.4 to 34.6) cannot change how Home looks without touching how it loads and decides.

**Approach:** Story 34.3 of `epics-mobile-revamp.md` is the source of truth for every acceptance criterion. Move the loading into `hooks/use-home-data.ts`, the pure rules into `lib/homeView.ts`, and the JSX into prop-only components under `components/home/`. Nothing may look or act differently.

## Boundaries & Constraints

**Always:** Behaviour is frozen: `loadHome` with its `requestIdRef` and `isCurrent()` guard, `hasLoadedOnceRef` and `markLoadedOnce` (including `markScreenReady('home')`), the first-load-only `loading` flag, `setLoadError(true)` on a failed subscription read even after the first load, the detached best-effort reads, `handleRefresh`, and the `useFocusEffect` refetch move unchanged. The subscription read still has no `.eq('status', 'active')`; no query, filter, order, limit or error branch is added, removed or reordered. `useHomeEngagement(`, `useHomeCelebration(`, `loadEngagementForHome(` and `loadCelebrationForHome(` appear only in `use-home-data.ts`, once each (the two `load…` calls inside `loadHome`), and `homeReadyForCelebration` still receives `{ loading, loadError, subscriptionStatus }`. `lib/homeView.ts` exports `parseDateOnly`, `formatDateOnly`, `formatCheckInTimestamp`, `daysUntil` (with its `Math.round` DST rule), `resolveBadgeStatus`, `deriveHomeActions`, `eligibleDayCount`, `mergeRecentActivity`, `RECENT_ACTIVITY_LIMIT` (3) and `UPCOMING_CLASSES_LIMIT` (2), with today's exact rules (see epic text). The inline `new Date(...).toLocaleDateString` of the sessions line moves into a `homeView.ts` helper that prints what it printed. Components under `components/home/` (`HomeHeader`, `HomeOfflineBanner`, `HomeDenialNotice`, `HomeStatusCard`, `HomeOccupancyPill`, `HomeQuickActions`, `HomeWorkoutSection`, `HomeUpcomingClasses`, `HomeRecentActivity`, `HomeLoadError`, `HomeToast`) take props only: no `supabase`, `services/*`, `useOfflineSync`, `useFocusEffect`, `new Date`, `toLocale*`, no status or date rule; `useTranslation` and `useTheme` are allowed. `STATUS_ICON_CHIP`, `OCCUPANCY_COLORS`, the inline colours and every style move with their component unchanged (34.4 and 34.6 remove them). `index.tsx` keeps `useFocusToast()` and `useEngagementGate()`, builds the streak line with `buildHomeStreakLine`, composes the components, under about 250 lines; `HomeStreakLine` and `RewardsCard` are reused as they are. Same visuals, same strings, same accessibility roles.

**Never:** Change any query, service, schema, catalogue key or visual. Edit `RewardsCard`, `HomeStreakLine`, `lib/sessionState.ts` or `services/*`. Weaken or delete an assertion of `lib/weeklyRing.source.test.ts`. Raise a ceiling in `lib/localeFormat.source.test.ts`. Push. Start another story.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Action flags | each of the five badge statuses, Tara connected or not | `showRenewCta` for `expiring_soon`, `grace_period`, `expired`; `showCheckInAction` for all but `expired`; `showSessionPay` only for a charged member with Tara connected, `session_required`, and a sessions line with no cover and no usable session | N/A |
| Badge status | no active plan, else the row's status, else `no_plan` | as today | N/A |
| Day count | expiry across a DST change | `Math.round` gives a whole number of days | N/A |
| Eligible days | `expiring_soon` or `grace_period` with 0 or fewer days left; other statuses | `null` | N/A |
| Recent activity | check-ins plus payments, one an unconfirmed session payment | newest first, capped at 3, the unconfirmed one excluded (`isHomeActivityPayment`) | N/A |

</frozen-after-approval>

## Code Map

- `apps/mobile/src/app/(tabs)/index.tsx` -- source of everything: pure rules at lines 52 to 98, `loadHome` (about 216 to 446), `handleRefresh` (448), `useFocusEffect` (462), derived values (478 to 530), JSX (540 to 830), `StyleSheet` (831 on).
- `apps/mobile/src/hooks/use-home-data.ts` -- new `useHomeData()`: returns the state, `loadHome`, `handleRefresh`, `refreshing`, and the engagement view, row and gate-free values `index.tsx` needs (`engagementView`, `engagementRow`).
- `apps/mobile/src/lib/homeView.ts` and `.test.ts` -- new. Existing helpers to reuse, not copy: `lib/sessionState.ts` (`resolveRefusal`, `resolveSessionsLine`, `isChargedMember`, `isHomeActivityPayment`, `collapseDenials`), `lib/homeStreakLine.ts`.
- `apps/mobile/src/components/home/*.tsx` -- the eleven components; `Card`, `ListItem`, `IconChip`, `Button` from `components/ui`.
- `apps/mobile/src/lib/weeklyRing.source.test.ts` -- the only edits: append the new `components/home/*.tsx` files and `hooks/use-home-data.ts` to `SCREEN_FILES` (not `lib/homeView.ts`, it legitimately builds dates), and retarget the two assertions on `useHomeEngagement(` and `loadEngagementForHome(` to `hooks/use-home-data.ts`. `index.tsx` still contains `useFocusToast()` and never `consumePendingToast`, `getMyVisitDays`, `openEngagement` or `getMyEngagement`; it is also exempt from the date-arithmetic scan today and stops needing the exemption only if it no longer builds dates.
- `apps/mobile/src/lib/localeFormat.source.test.ts` -- the `app/(tabs)/index.tsx` ceiling is 3 raw calls ("34.3 moves two of them into `lib/homeView.ts`"): after the move `index.tsx` holds the remainder and `lib/homeView.ts` gets its own entry; the total never goes up, and a ceiling that drops to 0 is removed.
- Tests that must pass before and after, unchanged: `lib/sessionState.test.ts`, `lib/sessionState.cover.test.ts`, `lib/homeStreakLine.test.ts`, `lib/celebrationView.test.ts`, `lib/weeklyRing.test.ts`, `lib/weeklyRing.source.test.ts` (edits above), `lib/rewards.test.ts`, `lib/classBookings.test.ts`, `lib/pendingToast.test.ts`, `lib/engagementGate.test.ts`, `services/loyalty.test.ts`, `services/loyaltySeen.test.ts`, `services/payments.test.ts`, `services/checkin.test.ts`.

## Tasks & Acceptance

**Execution:**
- [ ] `lib/homeView.ts`, `lib/homeView.test.ts` -- FIRST move the inline pure functions verbatim (no edit of their bodies) and write the characterisation test against them: every status times Tara connected or not, `daysUntil` across a DST change, `eligibleDayCount` null at 0 and below, `mergeRecentActivity` ordering, cap and exclusion; run the suite green before touching anything else
- [ ] `hooks/use-home-data.ts` -- move the state and loading as above
- [ ] `components/home/*.tsx` -- split the JSX; move styles with their component
- [ ] `app/(tabs)/index.tsx` -- composition only
- [ ] `lib/weeklyRing.source.test.ts`, `lib/localeFormat.source.test.ts` -- the edits above and no others
- [ ] `lib/homeView.source.test.ts` or the existing source test -- a scan that the new component files import none of `supabase`, `services/`, `useOfflineSync`, `useFocusEffect` and contain no `new Date` or `toLocale` (gates reach their consumers: it enumerates `components/home/*.tsx`, so a twelfth component is covered); show it fails when a component imports `supabase`
- [ ] Story notes: file sizes before and after, and the number of components
- [ ] `docs/decisions.md` (dated entry, newest first; recheck line citations), `sprint-status.yaml` (`34-3` to `review`, one `last_updated` line), one local commit with "34-3" in the subject

**Acceptance Criteria:**
- Given Home for an Active, Expiring, Grace, Expired, No-plan and Guest member, when it renders, then it looks and behaves as before (device check by the owner in Story 38.1: pull to refresh, refetch on tab return, the bell, the offline banner after an airplane-mode check-in, the celebration about 600 ms after Home paints).
- Given `pnpm run typecheck`, `pnpm --filter @gymos/mobile test`, `pnpm run check:i18n`, mobile lint and `scripts/ci-local.sh --only static` and `--only unit`, then they pass, lint warnings unchanged.

## Implementation Notes

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile test` -- expected: all pass, with the 14 parity files above unchanged and `homeView.test.ts` new
- `pnpm run typecheck`, `pnpm run check:i18n`, `pnpm --filter @gymos/mobile lint` -- expected: pass, warnings unchanged
- `bash scripts/ci-local.sh --only static` then `--only unit` -- expected: PASS per stage

**Manual checks (owner, moved to Story 38.1):**
- Home in the current dark theme for each member state (QA kits `scripts/epic19-qa/state.mjs expired|none|paid|used`, Epic 30 and 31 personas for streak) looks the same as before.
