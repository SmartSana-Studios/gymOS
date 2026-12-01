# Epic 34 Context: Daily path: Home, Check In, tabs and launch

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

The screens a member opens every day (the launch, the tab bar, Home and Check In) look and feel like a product of their own, in both themes and in English and French. Home leads with one hero module whose largest element is the member's state (streak weeks, days left or a status headline) and one next action. Check In is a dark, full-bleed scanner whose result overlays use the platform status palette. Check-in, including the offline path, behaves exactly as before; only its presentation, its accessibility announcements and one screen-reader timing rule change.

## Stories

- Story 34.1: Native tab bar with its own icons
- Story 34.2: Branded launch: splash, app icon and the resolve cross-fade
- Story 34.3: Home: separate presentation from logic
- Story 34.4: Home redesign: the hero module and its states
- Story 34.5: Home redesign: header, gym identity, notices and the front-desk sheet
- Story 34.6: Home redesign: the stack below the hero and every state
- Story 34.7: Check In: separate presentation from logic
- Story 34.8: Check In redesign: scanner, result overlays and the offline path
- Story 34.9: Check In: screen reader announcements, labels, live regions and focus

## Requirements & Constraints

- Presentation only. Check-in, payments, streaks and authorization do not change. Two narrow behaviours are the only logic changes: the success overlay does not auto-dismiss at 2.5 s while a screen reader is on (34.9: 5 s or until tapped), and Home keeps an in-memory last-updated time for its inline "Refresh" row (34.6).
- Extraction before restyle: 34.3 (Home) and 34.7 (Check In) move logic into hooks and pure `lib/` modules and presentation into prop-only components, proven by existing tests passing before and after plus characterisation tests written first. Restyle stories (34.4 to 34.6, 34.8, 34.9) build on those files.
- Every screen story meets six items: tokens only and Epic 32 components reused; every spine state reachable (loading, empty, error, offline, suspended); light and dark both pass the contrast floor and the gym accent is checked with a very pale and a very dark colour; English and French with key parity and start/end layout properties (Arabic deferred); 200% font scale, 44/48 pt hit areas, roles and reduced motion; behaviour and data unchanged, proven by tests plus a stated device check.
- The offline check-in path must keep working in the new look in both themes. Scanning stays QR-only; there is no non-camera check-in (a recorded accessibility exception).
- Tab bar, splash and app icon are native assets: they change `app.json` and bundled images, are judged only on a native build, and ship in the single end-of-revamp EAS build. No OTA channel exists.
- Gate precedence in the root layout (no session, suspended, awaiting registration, onboarding, tabs) is frozen; `use-session.tsx` is not edited. Offline cold launch and session-expired redirect are unverified existing behaviour: record, do not build.
- Mobile test suite is node-only vitest (no component renderer): proof is pure-function tests, source-reading tests, typecheck, `check:i18n`, mobile lint and the owner's device check.

## Technical Decisions

- Native tabs via `expo-router/unstable-native-tabs` are kept: five tabs (Home, Check In, Classes, Streak, Profile), no custom shape, no badge or dot; icons are Phosphor PNG template pairs (Regular and Fill). The decision is logged in `docs/decisions.md` before tab work.
- Colours come from pure functions fed by theme tokens and the adjusted gym accent roles (`accent-fill`, `accent-text`, `on-accent`); no hex literals in touched files. Dates, times and money use `lib/localeFormat.ts` (`formatFcfa`, the date and time patterns, `formatDecimal`).
- `lib/weeklyRing.source.test.ts` reads Home sources as text and pins rules (single `loadEngagementForHome(`, no `consumePendingToast`, no literal sentences); new Home files join its `SCREEN_FILES` and nothing is weakened.
- Motion helpers from Epic 32: `useReduceMotion`, `useCountUp`/`countUpValue`, `useFinitePulse`, `announce` and `focusElement` in `lib/a11y.ts`; durations `duration-base` 280 ms, `duration-quick` 180 ms, `duration-count-up` 700 ms.
- Home and Check In performance is measured against the Story 32.1 baseline; the gate is Story 38.6.

## UX & Interaction Patterns

- Home is Hero and stack: header (gym logo and name at the start, bell and avatar at the end), then one hero module (status chip, numeral or headline, sentence, one primary action, up to two quiet actions), then plain rows separated by section headers, never cards. The See front desk action opens a bottom sheet instead of an OS alert.
- Check In is a Scanner archetype: scanner tokens ignore the theme; result overlays fill the screen with the status palette (success green, warning amber, denied red only for denied or expired, session-required action tone, offline guest info, suspended neutral), each with a 48 pt glyph, title, one body line and a pinned button.
- Launch: GymOS mark at 96 pt on dark navy in both themes, then a 280 ms cross-fade into the resolved screen; no spinner or text.

## Cross-Story Dependencies

- Depends on Epic 32 (tokens, theme store, accent roles, Phosphor icons, shared components, motion and a11y helpers) and on Story 33.1 and 33.2 formatting.
- 34.4 to 34.6 build on 34.3's files; 34.8 and 34.9 build on 34.7's. 34.4 owns the Home day-count catalogue keys; 34.5 and 34.6 each carry named items from the Epic 32 closure review.
- Device-only checks (tab bar, splash, icon, screen reader) move to Story 38.1 at the end of the revamp.
