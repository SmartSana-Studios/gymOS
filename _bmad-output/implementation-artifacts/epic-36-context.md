# Epic 36 Context: Profile, progress, plan, payments and notifications

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

A member opens Profile, Progress, the workout plan, the membership plan, History, a payment receipt, Renew, Pay for session and Notifications and finds each one built on its own structure in the new look, in light and dark and in English and French, with nothing lost: every action, number and state they had before is still there. Profile keeps the language selector it has today and gains the Appearance choice (Light, Dark, System, built in Story 32.5) in its redesigned Preferences group. Payments look right (a type-only amount block and a three-step timeline) while payment logic is untouched. Two screens that could not scroll now do (workout plan, notifications).

## Stories

- Story 36.1: Profile: separate presentation from logic
- Story 36.2: Profile redesign: identity, stat strip, grouped lists, Preferences
- Story 36.3: Log entry sheet
- Story 36.4: Progress: extract the pure view logic
- Story 36.5: Progress redesign: weight line, measurements, photos
- Story 36.6: Progress entries and photo viewer
- Story 36.7: Workout plan with a scroll container
- Story 36.8: Membership plan and payment receipt
- Story 36.9: History
- Story 36.10: Payments: separate presentation from the phase machine
- Story 36.11: Renew and Pay for session: amount block and timeline
- Story 36.12: Notifications with a scroll container and type icons

## Requirements & Constraints

- Presentation only (NFR-030): payment logic (phase machine, realtime plus 5 s poll, resume, double-submit guards, amount derivation, `resolveRefusal`), privacy (leaderboard, progress photos with signed URLs, default private) and counting are frozen. The only logic changes are two scroll containers: the workout plan (36.7, UX-DR208) and Notifications (36.12, UX-DR209).
- Screens and ids: MA-12 Profile, MA-15 Progress, MA-28 Progress entries, MA-29 Progress photo, the Log entry sheet (`sheet-log-entry`, hosted by MA-15 and MA-12 here and by MA-27 in Epic 37), MA-26 Workout plan, MA-13 Plan, MA-11 History, MA-14 Payment receipt, MA-30 Renew, MA-17 Pay for session, MA-25 Notifications. MA-23, MA-18, MA-19, MA-21, MA-24 belong to Epic 35 and MA-09, MA-10 to Epic 34; their Profile rows only link to them here.
- Every shared component (buttons, input, switch row, segmented control, focus ring, form frame, banner, toast, status chip, error face, empty state, permission notice, skeleton, notice card, refresh row, list row, section header, stat numeral, avatar, gym logo, back control, bottom sheet, sheet header) is Epic 32's and is only reused. Built first in this epic because they are specific to these screens: `timeline` (36.11, reused by 37.10), `weight-chart` (36.5), `notification-icon` (36.12), `sheet-log-entry` (36.3), the label-and-value `detail` variant of `ListRow` (36.8, reused by 37.7) and the 24 pt gym mark on the Profile avatar corner (36.2).
- Profile keeps the language selector as it is today and hosts the Appearance control (the theme store of Epic 32); this epic does not edit that logic.
- Screen stories meet the six items of the Definition of Done for screen stories (DoD-S1 to DoD-S6): dominant element and tokens only, every state designed, both themes with the gym accent checked on a pale and a dark colour, English and French with key parity and start and end layout properties, 200% font scale with 44 and 48 pt hit areas and reduced motion, parity and proof with a device check line.
- Extraction before restyle: a story with "separate presentation from logic" (36.1, 36.4, 36.10) moves logic into a hook or pure module and presentation into prop-only components, proven by the existing tests passing before and after. Tests that read screen source text (`lib/weeklyRing.source.test.ts` reads `app/(tabs)/profile.tsx`; `lib/engagementGate.test.ts` reads `app/progress/*`) are updated in the same commit by changing only where or how the assertion reads, never dropping or loosening a behavioural assertion, each change listed in the story notes.
- Dates, times and amounts use `lib/localeFormat.ts` (Epic 33): Monday-first week, English and French patterns, `formatFcfa`, the decimal separator by locale. New i18n keys go in `en.json` and `fr.json`; new copy is never concatenated.
- The mobile suite is node-only vitest with no component renderer: proof is pure-function and source-reading tests, typecheck, `check:i18n`, lint (no new error and no new warning on the touched files), and the owner's device check once at the end of the revamp.

## Technical Decisions

- Logic hooks sit in `apps/mobile/src/hooks/`, pure rules in `apps/mobile/src/lib/` with tests, prop-only components in `apps/mobile/src/components/` (Profile's in `components/profile/`); source-reading tests (in the style of `lib/classesScreen.source.test.ts` and `lib/epic35Screens.source.test.ts`) fail when a presentation file imports `@/services/*`, `@/lib/supabase` or `expo-router`.
- The Epic 35 patterns apply: a pure view model, `screenStateOf` for loading, error and empty faces, one shared styles file for the old styling while a story only extracts (so the hex allowlist does not grow), the hex allowlist only shrinks.
- Profile's "must not break" list (EXPERIENCE MA-12): `handleLanguageChange` (optimistic with rollback, `noteLanguageSynced`), the log-out cache-clearing sequence, the edit dirty check and the row-count check on the `users` update, the Anonymous toggle with `anonymousPendingRef` and the first-open notice, the engagement rows read from the device copy first, the switch semantics (`checked = !optedOut`), `LogEntrySheet` and `/onboarding/body-profile?from=profile`.

## Cross-Story Dependencies

- 36.2 builds on the files 36.1 creates; 36.5 and 36.6 build on 36.4; 36.11 builds on 36.10; the `detail` variant of `ListRow` (36.8) is reused by 37.7, the timeline (36.11) by 37.10, the Log entry sheet (36.3) by 37.8.
- Deferrals that name a later story in `deferred-work.md` (`closes_in`) are acceptance criteria of that story: 36.2 (Profile first-open notice back control and inset, `AppearanceControl` accessible name, `SwitchRow` state-word warning, off-thumb contrast, `FocusRing` inset and `ListRow` disabled state, the Profile "Version" line), 36.3 (a sheet that holds a field and the keyboard, a toast while a sheet is open, `BackControl` disabled look) and 36.11 (`AmountText` unit width, digit counts, one joined label). None names 36.1.
- Device checks go to Story 38.1 and measurements to 38.6; one EAS build at the end of the revamp.
