---
title: '33-1 Number, date and money formatting for English and French'
type: 'feature'
created: '2026-11-28'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '613ffc18f2f35d3cd5a5f2d36e99bfbd0c85f1b3'
context:
  - '{project-root}/_bmad-output/planning-artifacts/epics-mobile-revamp.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-33-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Dates, times and numbers are formatted by raw `toLocale*String` and `Intl.*` calls spread over 17 files, with a fresh formatter built on every call, and no shared money formatter exists. The English and French date patterns of the UX spine have no code, so the screen stories of Epics 34 to 37 would each invent their own.

**Approach:** Story 33.1 of `epics-mobile-revamp.md` is the source of truth for the acceptance criteria. Add `lib/localeFormat.ts` (cached formatters, `formatWithLocale`, the seven patterns, `formatFcfa` and `formatAmountDigits`), convert the six call sites the story names, route `lib/spoken.ts` through it, and pin the rest with a source test and a per-file ceiling table.

## Boundaries & Constraints

**Always:** Presentation only: a converted site prints exactly what it printed before (tested against the legacy calls). One `Intl` formatter per (locale, options) pair, cached in a small bounded module-level map, never built per call. New keys in `en.json` and `fr.json`; no new hex; layout untouched. `lib/weeklyRing.source.test.ts` keeps passing.

**Never:** Convert the thirteen calls left to later stories; touch `lib/sessionState.ts`; change which date or time zone a screen shows; add the decimal formatter (Story 33.2); start another story; push.

</frozen-after-approval>

## Spec Approval

Owner pre-approved the fast path (no taste questions, owner not available). Treated as approved at planning time. The per-story review subagent (step-04) is skipped under the revamp's lighter working cadence; the proof is the story's own tests, the mobile suite, typecheck, `check:i18n`, mobile lint, `ci-local.sh --only static` and `--only unit`.

## Code Map

- `apps/mobile/src/lib/localeFormat.ts` -- new: `intlLocale`, formatter cache (`createFormatterCache`), `formatWithLocale`, `formatNumberWithLocale`, `formatLongDate`, `formatShortDate`, `formatWeekdayShortDate`, `formatMonthYear`, `formatTime`, `formatRelativeDay`, `formatCountdown`, `formatAmountDigits`, `formatFcfa`.
- `apps/mobile/src/lib/weeklyGoalSheet.ts` -- `intlLocale` moves out and is re-exported; its own `part()` call stays (Story 35.8).
- `apps/mobile/src/lib/clockTime.ts`, `components/RewardsCard.tsx`, `app/workout-plan.tsx`, `app/(tabs)/checkin.tsx`, `app/notifications.tsx` -- the six converted calls.
- `apps/mobile/src/lib/spoken.ts` -- private `groupAmountDigits` removed; `formatAmountDigits` used; the kilogram `Intl.NumberFormat` goes through `formatNumberWithLocale` (not in the story text, see Implementation Notes).
- `apps/mobile/src/locales/en.json`, `fr.json` -- `common.dateToday`, `common.dateYesterday`.
- Tests (new): `lib/localeFormat.test.ts`, `lib/localeFormat.source.test.ts`. Unchanged and passing: `weeklyGoalSheet`, `calendarGrid`, `clockTime`, `weeklyRing.source`, `spoken`.
- Not changed: `lib/sessionState.ts`, `lib/calendarGrid.ts`, the thirteen left calls, every screen's layout.

## Tasks & Acceptance

**Execution:**
- [x] Recount the raw calls and confirm the `weeklyRing.source.test.ts` pin -- AC 1
- [x] `lib/localeFormat.ts` with the cache, `formatWithLocale` and `intlLocale` moved out of `weeklyGoalSheet.ts` -- AC 2
- [x] The seven patterns, date-only versus instant rule -- AC 3
- [x] New keys `common.dateToday` and `common.dateYesterday` in both catalogues -- AC 3, DoD-S4
- [x] Monday-first proof and the first-day-of-week source scan -- AC 4
- [x] Convert the six call sites; ceiling table of the thirteen left -- AC 5
- [x] `formatFcfa`, `formatAmountDigits`, `spoken.ts` uses it -- AC 6
- [x] `localeFormat.test.ts` (legacy parity, patterns, FCFA, cache construction count) and `localeFormat.source.test.ts` -- Proof
- [x] `docs/decisions.md` entry, sprint-status -- AC 6
- [x] Proof commands

**Acceptance Criteria:**
- Given the legacy `toLocale*` calls at the converted sites, when `formatWithLocale` runs with the same tag and options, then the text is identical for `en` and `fr`.
- Given two calls with the same locale and options, when they run, then one `Intl.DateTimeFormat` is constructed.
- Given a raw date or number call outside `localeFormat.ts`, `sessionState.ts` and the ceiling table, when the source test runs, then it fails.

## Implementation Notes

**Counts.** Recount on 2026-11-28 (comments excluded): 22 raw calls in 17 files; the story's 20 in 16 files plus the two `Intl.NumberFormat` calls of `lib/spoken.ts` (added by 32.8). Six converted in five files, thirteen left in ten files (ceiling table), one untouched (`sessionState.ts`), two in `spoken.ts` now routed through the module. Line numbers had drifted by one to three (listed in `docs/decisions.md`). `weeklyRing.source.test.ts` pin confirmed: `calendarGrid.ts` has exactly one `timeZone:` (comments stripped) and the test is unchanged and passing.

**Deviations from the story text.**
- `spoken.ts` kilograms: the story says "the amount helper only", but a source test that forbids raw number calls would fail on `spoken.ts`'s kilogram `Intl.NumberFormat` from day one. It goes through the new cached `formatNumberWithLocale` (same `en-US`/`fr-FR` tag and options, so the 32.8 spoken tests pass unchanged). Story 33.2 replaces it with `formatDecimal`.
- `formatLongDate` removes the comma Node 22 prints after the English weekday so it matches the spine ("Monday 12 October 2026"); recorded in the decisions entry.
- `formatWithLocale` accepts a `Date`, a number or a string and keeps the legacy "Invalid Date" text for a non-date; the patterns return an empty string.
- Added `formatNumberWithLocale`, `createFormatterCache`, `formatterCacheSizes` and `formatWeekdayShortDate`; the story's "weekday and short date" function was unnamed.
- The thirteen-call ceiling test also checks every table entry is tight (count equals the ceiling), so a converted call forces the table to shrink.

**Proof.** `pnpm --filter @gymos/mobile test`: 87 files, 2163 tests passed (localeFormat.test.ts 41, localeFormat.source.test.ts 8; weeklyGoalSheet, calendarGrid, clockTime, weeklyRing.source and spoken unchanged and green). `tsc --noEmit` in apps/mobile clean (one error in my own source test found and fixed: `relative` missing from the `node:path` types). `pnpm run check:i18n` passes (mobile 629 keys). Mobile lint: 0 errors; no warning on touched files except the pre-existing `react-hooks/set-state-in-effect` in `notifications.tsx`. Per-story review (step-04) skipped by the owner's lighter cadence. `pnpm run typecheck` through turbo ran 4m42s with the host load around 30 and reported only the one error since fixed.

**ci-local.** `--only unit`: PASS (240 s; mobile 87 files and 2163 tests, dashboard 2769, super-admin 814, landing 350, types 94, page-templates 178). `--only static`: FAIL (531 s), environmental flake only. Everything before `test:guardrails` passed (typecheck 6/6, lint of the five apps with 0 errors, `check:i18n`, `check:migrations`, `check:credentials-id`, `check:reserved-labels`, `check:host-neutral-env`, `check:landing-no-supabase`, `check:client-boundary`, `check:attendance-readers`). `test:guardrails` ran 239 passing and 8 failing, and the 8 are exactly the landing-gate removal CLI timing tests under the known host load (load average about 32): "CLI: a gym that drops while it polls is timed from --since" and seven "CLI known bad: a server that keeps the removed gym in ..." (www /llms.txt, www sitemap, gym-host /sitemap.xml, city listing row, city listing count, country page count, gym page), each reporting `removal-timing: FAIL`. The two checks that follow it were run by hand and pass: `scripts/require-db-backup.test.sh` (all passed) and `scripts/ci-local.selftest.sh` (all passed). Nothing in this diff touches `scripts/`.

**Not verified.** No device: that Hermes prints what Node prints for each pattern, that the French grouping space renders as a space and not a box on the lowest supported Android, and the owner's look at the Rewards card, the check-in time, a notification time and a workout-plan date in English then French, dark and light.

**New French strings (for a native read).** `common.dateToday` "Aujourd'hui", `common.dateYesterday` "Hier" (English "Today", "Yesterday"). Not used by any screen yet; the relative-day pattern reads them.

## Spec Change Log

Empty.

## Review Triage Log

Skipped by owner cadence (no per-story review).

## Closure review (2026-11-30)

Reviewed with the whole of Epic 33 (four independent reviewers over the combined diff of 33.1, 33.2 and 33.3, the full local CI green for 31739a7d). No acceptance criterion violated. Fixed in the epic review (docs/decisions.md, 2026-11-30): the date cache limit is 64 (it was 24, which the app's own patterns and call sites can exceed after a language switch), with a test that a second pass of every pattern builds no formatter; the cache key skips undefined and serialises object options; `formatDecimal` decides the sign itself (a gain's "+", no sign on zero, no "-0") so it does not depend on Hermes honouring `signDisplay`, and clamps `fractionDigits`; the Progress measurement formatters live in `lib/progressFormat.ts` with tests for both languages. Device checks (French keyboard, the minus sign, the date patterns on the weakest Android) are carried into Story 38.1.
