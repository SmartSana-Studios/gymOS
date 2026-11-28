# Epic 33 Context: Groundwork: English and French formatting, and one version number

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

A member reads every date, time, price and measurement in the mobile app the way their language writes it, and every GymOS app (mobile, dashboard, super-admin) says the same version, 1.9. The epic is the formatting layer that the screen epics (34 to 37) import, so it changes no screen's look. Arabic and right-to-left were deferred by the owner on 2026-11-28; the epic records what moved so it can be picked up later.

## Stories

- Story 33.1: Number, date and money formatting for English and French
- Story 33.2: Decimal separator by locale
- Story 33.3: One version, 1.9, shown in the mobile app and the web apps

## Requirements & Constraints

- Presentation only, except one accepted logic change (33.2): a French keyboard can type 72,5 as well as 72.5, and measurements display with the language's decimal separator. Schemas in `packages/types` do not change.
- Languages are English and French only. Western digits, Gregorian calendar, Monday-first week in every locale. No ordinal suffixes, never "12/10".
- Every converted call site prints exactly what it printed before (parity tests against the legacy `toLocale*` calls).
- New catalogue keys exist in both `en.json` and `fr.json`; `pnpm run check:i18n` passes; new copy is never concatenated.
- The reference phone is the weakest supported one (Android 7.0, about 2 GB RAM): Intl formatters are costly to construct on Hermes, so they are cached, not built per render.
- Version 1.9 lives in one source file that every app reads; store build numbers stay with EAS; the landing app and public gym pages show no label.

## Technical Decisions

- One module `apps/mobile/src/lib/localeFormat.ts` holds `intlLocale` (`fr-FR` for French, `en-GB` otherwise; `weeklyGoalSheet.ts` re-exports it), `formatWithLocale`, one function per date and time pattern, `formatFcfa` and `formatAmountDigits`, and later `formatDecimal`.
- A source-reading test forbids raw `toLocale*String` and `Intl.DateTimeFormat`/`Intl.NumberFormat` calls under `apps/mobile/src` outside this module, `lib/sessionState.ts` (an `en-CA` ISO date key never shown) and a per-file ceiling table of calls left to the screen stories that rewrite them. Ceilings only go down; Story 38.4 requires the table to be empty.
- A date-only string ("YYYY-MM-DD") is that UTC calendar day with no shift; any other input is an instant in the phone's own zone. `lib/weeklyRing.source.test.ts` pins calendar code and must keep passing.
- Money is an integer with no decimals followed by a no-break space and "FCFA".
- The mobile suite is node-only vitest (`src/**/*.test.ts`), with no component renderer; the owner proves looks on a device at the epic's end.

## UX & Interaction Patterns

- Date and time patterns: long date, short date (year only when not the current year), weekday and short date, month and year, time (English 12-hour, French 24-hour), relative day (Today, Yesterday, then the short date) and countdown m:ss, each one formatter call per locale.
- Units stay Latin text after a plain space; a delta is signed ("+1.5 kg" / "+1,5 kg").

## Cross-Story Dependencies

- 33.1 replaces the private amount helper of `lib/spoken.ts` (Story 32.8).
- 33.2 adds `formatDecimal` to the `localeFormat.ts` of 33.1.
- Epics 34 to 37 import patterns from 33.1 and 33.2 by name; 35.3, 35.8, 36.x and 37.7 convert the call sites 33.1 leaves.
- 33.3 is the only story in the revamp that touches the web apps (dashboard and super-admin shell, build config).
