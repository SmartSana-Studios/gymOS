---
title: '35-1 Classes: separate presentation from logic'
type: 'refactor'
created: '2026-12-01'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '167d1559a27dd1e414691237c39ceb80cdf73081'
context:
  - '{project-root}/_bmad-output/planning-artifacts/epics-mobile-revamp.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-35-context.md'
  - '{project-root}/apps/mobile/AGENTS.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** `apps/mobile/src/app/(tabs)/classes/index.tsx` is 581 lines: two sub-tab state slices, two request-id guards, the lazy first load, refresh, retry, book, cancel, a toast timer and all the JSX in one file, so the Classes redesign (35.2) cannot change how it looks without touching how it loads, books and cancels.

**Approach:** Story 35.1 of `epics-mobile-revamp.md` is the source of truth for every acceptance criterion. Move the logic into `hooks/use-classes.ts`, the booking-row rule and its type into `lib/classBookings.ts`, and the JSX into two prop-only list components. Nothing may look or act differently.

## Boundaries & Constraints

**Always:** The logic moves as the same text with no change of behaviour: the inactive sub-tab loads only on first activation; each sub-tab's `requestIdRef` guard discards an older response; the `tab` route param is re-synced during render (the `prevTabParam` pattern), not in an effect; a failed refresh with rows on screen raises the `classes.available.refreshError` or `classes.bookings.refreshError` toast and a failed first load with no rows shows the error state; Book is ignored while offline or while another booking is busy; the book result mapping is success, `already_booked` (sets the local `optimisticBooked` flag, never a fake booking id), `full` (raises `raceLost`), `gym_suspended` (raises `common.gymSuspended`), `ineligible`, and any other result (raises `bookError`); Cancel goes through the same destructive `Alert.alert` confirm, refetches on `cutoff_passed`, and raises the neutral suspended toast on `gym_suspended`; the 3000 ms toast timer and its cleanup stay. `bookRowState` and the `AvailableRow` type move to `lib/classBookings.ts` next to `bookingRowState` (exported, with their doc comment about `myBookingId` and `optimisticBooked`); `formatSessionTimestamp` moves there too so no presentation file holds a `toLocale*` call, and the date-call ceiling table in `lib/localeFormat.source.test.ts` moves its one entry from `app/(tabs)/classes/index.tsx` to `lib/classBookings.ts` (the total never goes up). `ClassesAvailableList` and `ClassesBookingsList` receive rows, flags and callbacks as props; they hold no data fetching and no booking rule and import nothing from `@/services/*`, `@/lib/supabase` or `expo-router` (types come through `lib/classBookings.ts`). `index.tsx` keeps the header, the existing segmented control, the offline banner, the toast and composition, at most 200 lines. No style value, string key, token or layout changes: same rows, same texts, same controls; no `MaterialIcons` or hex literal is added or removed (the existing ones move with their component). Pull to refresh, the `?tab=bookings` deep link from Home, the empty and error states of both sub-tabs and the toast behave as before.

**Never:** Change a style, key, token or layout (35.2 restyles); edit `services/classes.ts` or `services/classes.test.ts`; edit any expected value of an existing test; add a dependency; push; start another story.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Booked via real booking | `myBookingId` set | `booked` | N/A |
| Booked via the local flag | `optimisticBooked` true, `myBookingId` null | `booked` | N/A |
| Full | `bookedCount` at or above `capacity`, not booked | `full` | N/A |
| Open | `bookedCount` below `capacity`, not booked | `book` | N/A |
| Existing rules | `bookingRowState`, `upcomingClassesForHome` cases | unchanged | N/A |

</frozen-after-approval>

## Code Map

- `apps/mobile/src/app/(tabs)/classes/index.tsx` -- the source: helpers (lines 31 to 46), state slices (65 to 104), toast (106 to 116), `loadAvailable` and `loadBookings` (118 to 145), first-load effects (146 to 159), refresh and retry handlers (160 to 187), `toggleExpanded` and `handleBook` (188 to 240), cancel (241 to 273), `renderBookAction` (274 to 304), JSX (306 to 480), styles (482 on).
- `apps/mobile/src/hooks/use-classes.ts` -- new `useClasses()`: reads `useLocalSearchParams`, `useOfflineSync`, `useTranslation` and the `Alert`; returns the state, rows and handlers the screen needs.
- `apps/mobile/src/lib/classBookings.ts` and `.test.ts` -- gain `bookRowState`, `AvailableRow`, `formatSessionTimestamp`; the existing tests keep their expected values and gain the four cases of the matrix.
- `apps/mobile/src/components/ClassesAvailableList.tsx`, `ClassesBookingsList.tsx` -- new, props only; `Card`, `Badge`, `IconChip`, `ThemedText` as today; the book and cancel pills and the busy spinners keep their exact styles.
- `apps/mobile/src/lib/classesScreen.source.test.ts` (new) -- scans the two components: no `@/services/`, `@/lib/supabase` or `expo-router` import, no `fetch`/`supabase` call, no `Alert`; positive control in the style of `lib/weeklyRing.source.test.ts`; enumerates the files by name so it fails if one is renamed; shown to fail when a component imports `@/services/classes`.
- Source tests that read `classes/index.tsx` by name (search `lib/*.test.ts`, e.g. `epic32Review.source.test.ts`, `hex-allowlist.json`, `localeFormat.source.test.ts`) -- retarget to the file that now holds the code, never weaken; `eslint/hex-allowlist.json` entries move with the hex colours (net never up).
- Tests that must pass before and after, unchanged: `lib/classBookings.test.ts` (existing cases), `services/classes.test.ts`, and the full mobile suite.

## Tasks & Acceptance

**Execution:**
- [ ] `lib/classBookings.ts`, `classBookings.test.ts` -- FIRST move `bookRowState`, `AvailableRow` and `formatSessionTimestamp` verbatim and add the four cases; green before anything else moves
- [ ] `hooks/use-classes.ts` -- move the state and logic as the same text
- [ ] `components/ClassesAvailableList.tsx`, `ClassesBookingsList.tsx`, `app/(tabs)/classes/index.tsx` -- split the JSX, composition only, at most 200 lines
- [ ] `lib/classesScreen.source.test.ts`; retarget the other source tests and the date-call ceiling; story notes: file sizes before and after
- [ ] `docs/decisions.md` (dated entry, newest first; recheck line citations), `sprint-status.yaml` (`35-1` to `review`, `epic-35` to `in-progress`, one `last_updated` line), one local commit with "35-1" in the subject

**Acceptance Criteria:**
- Given the Classes screen, when it renders in every state of both sub-tabs, then it looks and behaves exactly as before (device check by the owner in Story 38.1: pull to refresh, the `?tab=bookings` deep link from Home, empty and error states, the toast, book, cancel and the offline case).
- Given `pnpm run typecheck`, `pnpm --filter @gymos/mobile test`, `pnpm run check:i18n`, mobile lint and `scripts/ci-local.sh --only static` and `--only unit`, then they pass, lint warnings not up (static may fail only on the known load-sensitive `scripts/landing-gate` timing tests; say so if it does).

## Implementation Notes

Orchestrator read: report checked against git (commit 897751d9); built by a fresh subagent; the old inline logic diffed against use-classes.ts shows only the imports, the hook wrapper and the returned names. Deviation from the spec text: all styles moved to one shared components/classesStyles.ts (not one per component) so the hex allowlist stays at one entry; 35.2 deletes its colours. A BookingRow alias was added so the components take types from lib/classBookings. ci-local static fails only on the known load-sensitive scripts/landing-gate timing tests; unit passes. Per-story review skipped (lighter revamp cadence). Device checks move to Story 38.1.

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile test` -- expected: all pass, with `classBookings.test.ts` extended and `classesScreen.source.test.ts` new
- `pnpm run typecheck`, `pnpm run check:i18n`, `pnpm --filter @gymos/mobile lint` -- expected: pass
- `bash scripts/ci-local.sh --only static` then `--only unit` -- expected: PASS per stage

**Manual checks (owner, Story 38.1):**
- Classes in the current dark theme: book a class, cancel a booking (confirm), open it from Home's Upcoming classes (lands on My Bookings), refresh each sub-tab, airplane mode (offline banner, Book disabled), an empty and an error state, the toast.
