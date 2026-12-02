# Epic 37 Context: Onboarding and gates

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

A new member's first minutes (language, phone, code, profile, goal, experience, plan, optional body profile) and the two gate screens (awaiting registration, gym suspended) look and read right in light and dark, in English and French. Each screen has one dominant element, every state is designed, nothing the member could do before is lost, and the gate screens name the member's gym with its logo when that data can be read. The platform accent is used throughout; a gym colour is never shown before a gym is known.

## Stories

- Story 37.1: Language and phone (MA-01, MA-02)
- Story 37.2: Country picker (the sheet of MA-02)
- Story 37.3: Verification code (MA-03)
- Story 37.4: Lockout (MA-04)
- Story 37.5: Profile step and step progress (MA-05)
- Story 37.6: Goal and experience steps (MA-06, MA-07)
- Story 37.7: Plan step (MA-08)
- Story 37.8: Body profile and the end of onboarding (MA-27)
- Story 37.9: Gate identity: the gym's name and logo on the gates (MA-31, MA-32; the epic's one logic change)
- Story 37.10: Gates: awaiting registration and gym suspended (MA-31, MA-32 restyle)

## Requirements & Constraints

- Presentation only (NFR-030) except Story 37.9 (gym name and logo on the gates). Frozen: the OTP digit filter and single hidden input, the onboarding write order at MA-08, the `isOnboarded` wait at MA-27, gate precedence (suspended over awaiting registration over onboarding over tabs), the sequencing guard in `app/onboarding/_layout.tsx`, the lockout back interception. The OTP lockout "Try again" dead end stays as it is, restyled only (follow-up, not built). Services and Supabase auth flows (existence check `phone_has_membership` before `signInWithOtp`, `verifyOtp`, resend, lockout state) are not edited.
- Platform accent only: no file under `apps/mobile/src/app/onboarding` and neither gate screen mounts `GymAccentColorProvider` (one exception, MA-27 with `?from=profile`, in 37.8). The accent roles are primary action, selection and progress (UX-DR180).
- Language: today's two languages, English and French, and today's language behaviour stay exactly as they are. Every new or changed catalogue key goes into `en.json` and `fr.json`; `pnpm run check:i18n` stays green. Arabic is deferred (UX-DR167 to UX-DR170): nothing right-to-left is built or tested; layout files use start and end properties so it can be added later.
- Screen stories meet DoD-S1 to DoD-S6 (dominant element and tokens only, every state designed, both themes, English and French with key parity, 200% font scale with 44 and 48 pt hit areas and reduced motion, parity and proof with a device check line).
- Reuse before building. Shared parts (Phosphor icons, button, input, focus ring and form frame from 32.9, banner, skeleton and error face from 32.10, avatar, gym logo, back control, bottom sheet and list row from 32.11, the announce and reduced-motion helpers from 32.8, `LiveAlert` and the form frame bottom-inset rule from the Epic 36 review, the timeline from 36.11, the Log entry sheet from 36.3, the `detail` variant of `ListRow` from 36.8) are reused unchanged; a change to a shared component is additive only. Parts built here because they are specific to these screens: `option-row` (37.1; row variant here, ladder and grid variants in 37.6), `step-progress` (37.5), `sheet-country-picker` (37.2), OTP boxes (37.3), the gate identity block (37.9).
- Dates, times and amounts use `lib/localeFormat.ts` (Epic 33). New copy goes through locale keys, never concatenated; every sentence is one ICU-style message with placeholders.
- The mobile suite is node-only vitest with no component renderer: proof is pure-function and source-reading tests, typecheck, `check:i18n`, lint (no new error and no new warning on the touched files), and the owner's device check once at the end of the revamp (Story 38.1; measurements 38.6).

## Technical Decisions

- Pure rules sit in `apps/mobile/src/lib/` with tests, shared prop-only components in `apps/mobile/src/components/ui/` over a pure spec in `lib/ui/`; source-reading tests (in the style of `lib/epic36Screens.source.test.ts`, mirrored as `lib/epic37Screens.source.test.ts`) fail when a presentation file holds a hex literal, a physical side or a `ThemedText`, and pin the frozen onboarding flow text. The hex allowlist only shrinks.
- Epic 36 review lessons apply to every story: use `LiveAlert` (or `announce()`) for every inline error, because iOS ignores a raw `accessibilityLiveRegion`; every input has an accessible name and a disabled state is never opacity alone; a pinned bottom action and the scroll bottom inset are applied exactly once (`FormFrame`); a `ScrollView` that holds an input has `keyboardShouldPersistTaps="handled"`.
- Validation timing is one rule (EXPERIENCE "Validation timing"): a field validates when it loses focus after an edit and when Continue is tapped, never per keystroke; the error sits under the field in the danger tone with an icon and words, is linked to the field through its hint, is announced, and stays until an edit makes the value valid; Continue is disabled only while a required field is empty, and a tap with an invalid field does not submit and moves focus to the field.
- Offline: MA-02 and MA-03 show the line "You're offline. Connect to continue." instead of the shared network line when `useOfflineSync().isConnected` is false (an `[ASSUMPTION]`).

## Cross-Story Dependencies

- 37.1 builds `option-row` (row variant) and `lib/phoneExample.ts`; 37.6 adds the ladder and grid variants to the same component; 37.2 replaces the country sheet that `PhoneInput` opens; 37.3 reuses the offline line of 37.1; 37.5 builds `step-progress`; 37.7 reuses the `detail` variant of `ListRow` (36.8); 37.8 reuses the Log entry sheet (36.3); 37.10 reuses the timeline (36.11, node-neutral for MA-31); 37.9 comes before 37.10 and adds the identity block above each gate's existing content.
- Deferrals that name a later story in `deferred-work.md` (`closes_in`) are acceptance criteria of that story: 37.1 (the onboarding `Stack` is a fade under Reduce Motion; the session-expired grep result), 37.5 (`FormFrame` takes a `keyboardVerticalOffset` and does not double-adjust with `automaticallyAdjustKeyboardInsets` under a navigation header; a blur-time `Input` error is announced on iOS), 37.7 (the `detail` variant of `ListRow`). Entries naming 37.2, 37.3, 37.4, 37.6, 37.8, 37.9 or 37.10 are none at the time of this compilation.
- Device checks go to Story 38.1 and measurements to 38.6; one EAS build at the end of the revamp.
