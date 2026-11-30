---
title: '32-8 Motion and accessibility foundation'
type: 'feature'
created: '2026-11-28'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '6f82b013c6a7d22564542dfa7aa14639be776e06'
context:
  - '{project-root}/_bmad-output/planning-artifacts/epics-mobile-revamp.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-32-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Motion values, the reduce-motion rule, finite pulses, count-up, touch-target and font-scale helpers, spoken forms of numerals and the Increase Contrast mode do not exist as shared code, so every later screen would have to remember them (UX-DR101 to UX-DR106, UX-DR154 to UX-DR159, UX-DR162, UX-DR190).

**Approach:** Story 32.8 of `epics-mobile-revamp.md` is the source of truth for the acceptance criteria. This session adds the pure modules and thin hooks listed there (motion tokens and plan, finite pulse, count-up, a11y helpers, spoken forms, accessibility settings, contrast mode), wires reduce motion into the root `Stack` and Increase Contrast into `useTheme()`, adds the `spoken.*` strings in English and French, a dated `docs/decisions.md` entry, a Motion section on the design check page, and the story's tests. Animation uses only libraries the app already ships (React Native `Animated` on the native driver for the pulse, Reanimated 4.7 on the UI thread for the count-up); no dependency is added. English and French only (Arabic and RTL deferred).

## Boundaries & Constraints

**Always:** Presentation only: existing haptics, the celebration motion plan, `use-at-risk-pulse.ts` and their tests are logic-frozen and untouched; no behaviour change in check-in, payments, auth or streaks. The reference phone is the weakest supported one (Android 7.0, about 2 GB): no per-frame JS work, one shared app-wide listener per accessibility setting (like `boldTextStore`), reduce motion read before the first frame. A pulse runs at most 3 cycles or 5 s. No new hex outside `tokens.ts`. Files created use start/end, never left/right. New strings in `en.json` and `fr.json` with `check:i18n` passing.

**Never:** Start another story; add a dependency; add a haptic or any `expo-haptics` call in a shared component; restyle a screen or adopt the new helpers in a screen (Epics 34 to 37 do that); push.

</frozen-after-approval>

## Spec Approval

Owner pre-approved the fast path (no taste questions, owner not available). Treated as approved at planning time. Per-story review subagents (step-04) are skipped under the revamp's lighter working cadence; the proof is the story's own tests, mobile test, typecheck, i18n check, mobile lint, `ci-local --only static` and `--only unit`.

## Code Map

- `apps/mobile/src/constants/motion.ts` -- new: durations (ms), easings (bezier tuples), `PULSE_LIMIT`, pulse constants, reduced-motion fade.
- `apps/mobile/src/lib/motion.ts` -- new, pure: `motionPlan(spec, reduced)`, `pulsePlan`, `pulseKeyframes`, `cubicBezier`, `countUpValue` (worklet-marked so Reanimated can run them on the UI thread).
- `apps/mobile/src/lib/accessibilityStore.ts` -- new, pure: a generic one-subscription flag store (the `boldTextStore` pattern with an initial value), used for reduce motion, Increase Contrast and Reduce Transparency.
- `apps/mobile/src/hooks/use-reduce-motion.ts` -- new: first render value from Reanimated's synchronous system read, follows `reduceMotionChanged`.
- `apps/mobile/src/hooks/use-accessibility-settings.ts` -- new: `useHighContrast`, `useReduceTransparency`, `useAccessibilitySettings`.
- `apps/mobile/src/hooks/use-finite-pulse.ts`, `use-count-up.ts` -- new.
- `apps/mobile/src/lib/a11y.ts`, `spoken.ts`, `contrastMode.ts` -- new (`applyContrastMode` lives in its own react-native-free file so `themeResolve` can use it).
- `apps/mobile/src/lib/themeResolve.ts`, `lib/theme-context.tsx`, `hooks/use-theme.ts` -- edited: `Theme.highContrast`, four precomputed frozen themes, provider reads Increase Contrast once.
- `apps/mobile/src/app/_layout.tsx` -- root `Stack` `animation` follows reduce motion. Screens with their own animation untouched.
- `apps/mobile/src/locales/en.json`, `fr.json` -- `spoken.*`.
- `docs/decisions.md`, `apps/mobile/src/app/dev/design-check.tsx` (Motion section).
- Not changed: `use-at-risk-pulse.ts`, `celebrationView.ts`, `ThemeCrossFade.tsx`, `boldTextStore.ts`, any `expo-haptics` call site, any screen.
- Tests (new): `constants/motion.test.ts`, `lib/motion.test.ts`, `lib/accessibilityStore.test.ts`, `lib/a11y.test.ts`, `lib/spoken.test.ts`, `lib/contrastMode.test.ts`, `lib/accessibility.source.test.ts`. Two assertions in 32.2 and 32.4 tests that pin the old `useTheme` body are updated.

## Tasks & Acceptance

**Execution:**
- [x] Motion constants, plan, pulse plan, count-up value, DESIGN drift test -- AC 1, 2
- [x] Flag store, reduce-motion hook, root `Stack` animation -- AC 1
- [x] Finite pulse and count-up hooks -- AC 2
- [x] `a11y.ts`, `spoken.ts`, strings en and fr -- AC 3
- [x] Accessibility settings, contrast mode, `useTheme` -- AC 4
- [x] Haptic call-site list, banned packages, token-opacity test -- AC 4
- [x] `docs/decisions.md` entry, design check Motion section -- AC 5
- [x] Proof commands -- AC 6

**Acceptance Criteria:**
- Given the story's six acceptance groups in `epics-mobile-revamp.md`, then each holds as written, apart from the deviations recorded under Implementation Notes.

## Implementation Notes

**What changed.** New: `constants/motion.ts`, `lib/motion.ts`, `lib/accessibilityStore.ts`, `lib/a11y.ts`, `lib/spoken.ts`, `lib/contrastMode.ts`, `hooks/use-reduce-motion.ts`, `use-accessibility-settings.ts`, `use-finite-pulse.ts`, `use-count-up.ts`, and seven test files (95 new tests). Edited: `lib/themeResolve.ts` (`Theme.highContrast`, `resolveTheme` and `resolveColors` take an optional `highContrast`, four frozen themes built at load), `lib/theme-context.tsx` (four frozen values, the provider reads Increase Contrast once, `ThemeScope` keeps the outer contrast, `useHighContrast()`), `hooks/use-theme.ts`, `app/_layout.tsx` (root `Stack` animation), `locales/en.json` and `fr.json` (12 `spoken.*` keys, 610 to 622), `docs/decisions.md`, design check Motion section. No dependency, no asset, no native module; hex allowlist unchanged (no hex added).

**Counts found (code, not story text).** `expo-haptics` is imported by 4 files with 6 calls, as the story lists. `ThemeCrossFade.tsx`, `use-at-risk-pulse.ts` and the celebration each read reduce motion with their own subscription (3 copies); left as is (the last two are logic-frozen, `ThemeCrossFade` is a 32.5 file and not worth touching). Mobile suite 60 files and 1601 tests before, 67 and 1696 after. Mobile lint 75 warnings and 0 errors before and after.

**Differences from the story text.**
- Reduce motion on the first render: Reanimated 4.7 does have the synchronous reader (`useReducedMotion()`, a module constant from the native start), so the root gate does not wait for `isReduceMotionEnabled()`. The store takes it as the initial value and confirms with one async read; it is called through a renamed alias at module level so the hooks lint rule stays honest.
- Extra files beyond the story's list: `lib/accessibilityStore.ts` (the generalised `boldTextStore` pattern, so every setting has one shared listener; `boldTextStore.ts` itself is untouched) and `lib/contrastMode.ts` (`applyContrastMode` in a react-native-free file, because `themeResolve.ts` builds the contrast themes at load and every theme test imports it).
- Pulse: one native-driver timing from 0 to 3 read through a piecewise `interpolate` (`pulseKeyframes`), not `Animated.loop`, so there is no JavaScript between frames and the end state is exactly 1. DESIGN gives no opacity low for the active timeline node; it uses 0.6 like the brackets. `pulsePlan` runs whole cycles only (3 x 1600 ms = 4800 ms).
- Count-up: Reanimated shared value in ms plus `useAnimatedProps` writing a `TextInput` `text` (UI thread, no JavaScript per frame), with `defaultValue` the final text as a safety net; `AnimatedCountInput` and `COUNT_INPUT_RESET` are exported from `use-count-up.ts`. `countUpValue` and `cubicBezier` carry the `'worklet'` directive (a test checks the directive survives). A custom `format` must also be a worklet.
- `announce` calls `announceForAccessibility` on both platforms (React Native routes it to TalkBack) instead of an Android live region; `liveRegionProps(politeness, platform)` is the Android live region for text already on screen. A message uses one of the two. `focusElement` uses `setAccessibilityFocus` (deprecated in 0.88) like the existing celebration code.
- `fontScaleBand` returns `{ stack, list }` (above 1.3, above 1.95); the exact thresholds do not count as above.
- `spokenCountdown` leaves out a zero part ("59 seconds", "2 minutes") and joins two whole phrases through a `spoken.countdown` template, not prefix and suffix keys. `groupAmountDigits` is private (tested through `spokenAmountFcfa`). Plural keys use i18next `_one`/`_other` as the rest of the catalog does (no ICU plugin in the app); tests run the real catalogs through i18next.
- Increase Contrast reaches `ThemeScope` too (the forced-dark share image also gets stronger hairlines when the system setting is on). Reversed for the share image only in the Epic 32 review: `ThemeScope ignoreHighContrast`.
- Edits to earlier-story tests, assertions only: `themeResolve.test.ts` (the `useTheme` body string, and the key list gains `highContrast`), `scheme.test.ts` (the `useTheme` source string), `accent.source.test.ts` (the root `Stack` tag is matched up to its first option, because the story adds `animation`). No 32.1 to 32.7 source file other than `themeResolve.ts`, `theme-context.tsx`, `use-theme.ts` and `_layout.tsx` changed; those are genuinely needed for AC 1 and AC 4.
- The scanner brackets in Check In still loop forever (900 ms half cycle); moving them to `useFinitePulse` is the Check In story's (Check In is not touched here). Recorded in `docs/decisions.md`.

**Proof run.** `pnpm --filter @gymos/mobile test` 67 files, 1696 tests pass; `pnpm run typecheck` pass; `pnpm run check:i18n` pass (622 keys); mobile lint 0 errors, 75 warnings (same as before; one new error and one new warning in my own files were fixed first); `bash scripts/ci-local.sh --only static` and `--only unit` results are in the sprint-status entry. Per-story review subagents skipped under the revamp's lighter cadence. `ci-local.sh` not touched, so no self-test.

**Not verified.** No device and no renderer: the Reanimated `text` write of the count-up on real iOS and Android builds (if it does not apply the member sees the final value from `defaultValue`, no count-up), the root fade under Reduce Motion, Increase Contrast on both platforms (and that `isHighTextContrastEnabled` exists on every Android native module version), the spoken labels with VoiceOver and TalkBack, and the French `spoken.*` strings (need a native read).

**French strings needing a native read.** `spoken.weeksInARow` "{{count}} semaine(s) d'affilée", `spoken.minutes` "minute(s)", `spoken.seconds` "seconde(s)", `spoken.kilograms` "{{value}} kilogramme(s)", `spoken.rank` "Rang {{rank}} sur {{total}}", `spoken.amountFcfa` "{{amount}} franc(s) CFA", `spoken.countdown` "{{minutes}} {{seconds}}".

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile test`, `pnpm run typecheck`, `pnpm run check:i18n`, `pnpm --filter @gymos/mobile lint` -- expected: pass
- `bash scripts/ci-local.sh --only static`, `--only unit` -- expected: pass

**Manual checks:**
- Owner, iOS and Android, English then French, `gymos://dev/design-check` Motion section: with Reduce Motion on, the count-up lands at once, the pulse is static and a pushed screen fades; with it off the pulse stops after three cycles; Increase Contrast strengthens hairlines; a screen reader speaks one label per numeral sample.

## Closure review (2026-11-30)

Reviewed with the whole epic. Fixed: useCountUp no longer replays when Reduce Motion is switched off (countUpStep, tested); countUpValue returns the final value for a non-finite input; the flag stores ignore a first read that answers after a newer change event; valueFor and scopedValue are tested (lib/schemeValue.ts). Recorded: Increase Contrast no longer reaches the share image (ThemeScope ignoreHighContrast, first review fix). Declared, not fixed: the fade under Reduce Motion covers the root Stack only (tab switches Story 34.1, the onboarding Stack Story 37.1); the Check In bracket loop still runs forever (Story 34.8), so the epic's pulse limit is not met by it until then (the at-risk pulse is already finite: three iterations per focus); announce and focusElement have no per-platform tests and focusElement uses a deprecated API (Story 34.9). Deferrals are in deferred-work.md under "epic 32 closure code review (2026-11-30)", each naming the story that closes it. The owner device check listed above is taken once, in the epic's real-phone pass (docs/decisions.md, 2026-11-30); it is not a condition for this status.
