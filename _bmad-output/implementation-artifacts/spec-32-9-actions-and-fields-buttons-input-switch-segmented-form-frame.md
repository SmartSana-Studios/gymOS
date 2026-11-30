---
title: '32-9 Actions and fields: buttons, input, validation timing, switch, segmented control, focus ring, form frame'
type: 'feature'
created: '2026-11-28'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '0f5f11489a3c63f0ce5abd80ab51e62ea98b7901'
context:
  - '{project-root}/_bmad-output/planning-artifacts/epics-mobile-revamp.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-32-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Buttons are 26-pt pills with an opacity-based disabled state, the segmented control is an accent fill, there is no shared input, switch row, focus ring, validation rule or form frame, so every later screen would hand-roll them (FR-254, NFR-031, UX-DR14, UX-DR38, UX-DR46 to UX-DR52, UX-DR90, UX-DR91, UX-DR141, UX-DR155 stacking, UX-DR156, UX-DR157, UX-DR161, UX-DR165).

**Approach:** Story 32.9 of `epics-mobile-revamp.md` is the source of truth for the acceptance criteria. Each control's look is a pure spec module tested over both themes and the ten accent fixtures; the components read the spec once per render and carry no colour of their own. `Button` and `SegmentedControl` are rewritten in place with compatible props; `Input`, `SwitchRow`, `FocusRing`, `FormFrame` and `lib/fieldValidation.ts` are new. No screen adopts the new pieces except through the two rewritten components. English and French only (Arabic and RTL deferred; start/end layout properties).

## Boundaries & Constraints

**Always:** Presentation only: no behaviour change in forms, auth, payments or check-in; no haptic added. The reference phone is the weakest supported one: specs and styles built at module load or memoised, press feedback on the native driver (or an instant opacity swap under Reduce Motion), no shadow on a button, no dependency added. No new hex or `rgba` outside `tokens.ts`. New strings in `en.json` and `fr.json` with `check:i18n` passing. Existing tests pass unchanged.

**Never:** Start another story; adopt `FormFrame`, `Input` or `SwitchRow` in a screen (Epics 34 to 37 do that); add a haptic; push.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Typing without blur | edit a pristine field | no error | n/a |
| Blur without edit | focus then blur, value untouched | no error | n/a |
| Blur after edit, invalid | edit then blur | the rule's message is the field's error | n/a |
| Error stays | invalid field with an error, more typing that is still invalid | the same error stays (never changes per keystroke) | n/a |
| Fix by edit | an edit makes the value valid | the error clears at once | n/a |
| Two invalid fields on submit | submit with two bad fields | both get their error, first in order returned to focus with its message to announce | n/a |
| Required empty | a required field is empty | submit disabled, no error line | n/a |
| At-least-one rule | no value, note or photo | submit disabled with the persistent helper line | helper clears once one is present |

</frozen-after-approval>

## Spec Approval

Owner pre-approved the fast path (no taste questions, owner not available). Treated as approved at planning time. Per-story review subagents (step-04) are skipped under the revamp's lighter working cadence; the proof is the story's own tests, mobile test, typecheck, i18n check, mobile lint, `ci-local --only static` and `--only unit`.

## Code Map

- `apps/mobile/src/components/ui/Button.tsx` -- rewrite (40 uses in 22 files, counted: same). Props kept: `label`, `variant`, `loading`, `disabled`, `accentColor`, every `PressableProps` except `style`; `variant` gains `tertiary`, `destructive`; new `size="compact"`.
- `apps/mobile/src/components/ui/SegmentedControl.tsx` -- rewrite, same props. Callers: `app/leaderboard.tsx`, `app/(tabs)/classes/index.tsx`, `app/(tabs)/history/index.tsx` as the story says, plus `components/AppearanceControl.tsx` (added by 32.5, found in code). A 32.5 test pins `minHeight: Platform.OS === 'android' ? 48 : 44` and no `numberOfLines`; both stay literal.
- `apps/mobile/src/lib/ui/{buttonSpec,inputSpec,switchSpec,segmentedSpec}.ts` -- new, pure (no react-native import). Plus `focusRingSpec.ts` (extra: the focus state as a pure function and the ring geometry).
- `apps/mobile/src/lib/fieldValidation.ts` -- new, pure state machine.
- `apps/mobile/src/components/ui/{Input,SwitchRow,FocusRing,FormFrame}.tsx` -- new.
- Reused, unchanged: `hooks/use-theme.ts`, `hooks/use-gym-accent-color.tsx` (`useAccent`, `resolveAccent`), `hooks/use-reduce-motion.ts`, `lib/a11y.ts` (`hitSlopFor`, `fontScaleBand`, `announce`, `focusElement`), `constants/motion.ts`, `constants/tokens.ts` (`radiusTokens`, `spacingTokens`), `components/ui/{Text,Icon}.tsx`, `lib/accentFixtures.ts`.
- `apps/mobile/src/app/dev/design-check.tsx` -- new "Actions and fields" section. `apps/mobile/src/locales/en.json`, `fr.json` -- `controls.positionOf`. `docs/decisions.md` -- entry (Android input error finding, 0.96 scale on the native driver).
- Tests (new): `lib/ui/*.test.ts` (four specs and focus), `lib/fieldValidation.test.ts`, `lib/ui/actionsFields.source.test.ts`.
- Not changed: any screen file, `ThemedText`, the old `Card`, `AppearanceControl`.

## Tasks & Acceptance

**Execution:**
- [x] Spec modules (button, input, switch, segmented, focus ring) and their tests over 2 themes x 10 fixtures -- AC 1, 3, 4
- [x] `lib/fieldValidation.ts` and its tests -- AC 3
- [x] `FocusRing`, `Button`, `SegmentedControl` -- AC 2, 3, 4
- [x] `Input`, `SwitchRow`, `FormFrame` -- AC 3, 4, 5
- [x] Strings, `docs/decisions.md`, design check section, source tests -- AC 6
- [x] Proof commands -- AC 6

**Acceptance Criteria:**
- Given the story's six acceptance groups in `epics-mobile-revamp.md`, then each holds as written, apart from the deviations recorded under Implementation Notes.

## Implementation Notes

**What changed.** New: `lib/ui/buttonSpec.ts`, `inputSpec.ts`, `switchSpec.ts`, `segmentedSpec.ts`, `focusRingSpec.ts`, `lib/fieldValidation.ts`, `components/ui/Input.tsx`, `SwitchRow.tsx`, `FocusRing.tsx`, `FormFrame.tsx`, seven test files (137 new tests). Rewritten in place: `components/ui/Button.tsx` (variants primary, secondary, tertiary, destructive, `size="compact"`, radius 12, spec-driven, 0.96 press on the native driver, spinner over a kept label, no opacity disabled) and `components/ui/SegmentedControl.tsx` (pill track, `surface-raised` thumb with a 2-pt accent outline sliding over `duration-quick`, stacks into radio rows above font scale 1.3, role `tab` or `radio`, "1 of 3" hint). Edited: `app/dev/design-check.tsx` (section "Actions and fields": every variant and state in both themes, input states, a live validation demo through the pure machine, switch rows, segmented control, ten gym colours on primary and tertiary buttons, a full-screen form frame sample), `locales/en.json` and `fr.json` (`controls.positionOf`), `docs/decisions.md` (dated entry). No dependency, asset or native module added; hex allowlist unchanged (no hex added, none removed). No screen file edited.

**Counts found (code, not story text).** `Button`: 40 uses in 22 files, as the story said. `SegmentedControl`: the story counts three callers (`leaderboard.tsx`, `(tabs)/classes/index.tsx`, `(tabs)/history/index.tsx`); the code has a fourth, `components/AppearanceControl.tsx` (Story 32.5), whose test pins `minHeight: Platform.OS === 'android' ? 48 : 44` and no `numberOfLines`; both pins are kept literally. No caller passes `accentColor` today (the prop is kept). Callers use only `label`, `variant`, `loading`, `disabled`, `onPress` and a few Pressable props, so no prop change was needed anywhere. Mobile suite 67 files and 1696 tests before, 74 and 1833 after. Mobile lint 75 warnings and 0 errors before and after (two errors in my own files, `react-hooks/refs` on `useRef(new Animated.Value())`, fixed first). `check:i18n` 622 to 623 keys.

**Differences from the story text.**
- `focusRingSpec.ts` is an extra file (the focus state as a pure function and the ring geometry), so the story's "focus state is a pure function" has a home that needs no react-native import. `useFocusRing()` and `FocusRing` live in `components/ui/FocusRing.tsx` as the story says.
- `segmentedSpec.ts` imports `fontScaleBand` from `lib/a11y.ts`, which imports react-native, so its test mocks `react-native` as `a11y.test.ts` does; the other four specs import no react-native.
- A segmented option is 48 high on Android (not 44 plus a hit slop): adjacent options cannot take a slop without overlapping, and the 32.5 test pins the literal. `Button` takes its hit area from `hitSlopFor` as the story says (tertiary and compact buttons at 44 grow to 48 on Android).
- Input error for assistive technology: React Native 0.88 has no prop for Android's `TextInput.setError` (checked in `node_modules/react-native`); the error is the field's `accessibilityHint`, the error line is a polite live region and a submit announces it through `announce()`. Recorded in `docs/decisions.md`.
- DESIGN gives no values for a disabled input, a disabled switch thumb or a disabled tertiary button; chosen and recorded in `docs/decisions.md` (raised fill with the hairline border and tertiary text; `surface-raised` thumb; text action without container).
- The pressed state of the spec carries the 0.96 scale; the component animates it with one `Animated.Value` (native driver) and, under Reduce Motion, swaps opacity to 0.8 instantly (`PRESSED_OPACITY_REDUCED`, DESIGN says only "instant opacity swap").
- `FormFrame` is a `KeyboardAvoidingView` with padding on both platforms plus iOS `automaticallyAdjustKeyboardInsets`; the pinned area drops the bottom safe-area padding while the keyboard is up. No screen adopts it (a source test fails if one does).
- All contrast pairs the story lists passed on the first run for both themes and the ten fixtures, so no spec colour was adjusted. The off-switch thumb against the off track is only required at 1.5:1 (the thumb position is the other cue); the story states no ratio for it.

**Proof run.** `pnpm --filter @gymos/mobile test` 74 files, 1833 tests pass; `pnpm run check:i18n` pass; mobile lint 0 errors, 75 warnings; `tsc --noEmit` in `apps/mobile` clean; `bash scripts/ci-local.sh --only unit` PASS on the second run (the first run timed out one existing 32.6 property test in `accent.test.ts`, 5000 ms limit, under host load about 25 on 4 cores; it passes in the full mobile suite and on rerun). `bash scripts/ci-local.sh --only static`: typecheck 6 of 6 packages, lint 5 of 5 (mobile 0 errors, 75 warnings), `check:i18n`, `check:migrations`, `check:credentials-id`, `check:reserved-labels`, `check:host-neutral-env`, `check:landing-no-supabase`, `check:client-boundary` and `check:attendance-readers` all passed; `test:guardrails` failed 7 of 247 tests, all landing-gate removal CLI timing tests ("CLI: a gym that drops while it polls is timed from --since" and the six "CLI known bad: a server that keeps the removed gym in ..." cases), the known environmental flake (host load average 22 to 25, the same tests fail on a clean HEAD). It was not rerun because the load never fell below 8. `require-db-backup.test.sh` and `ci-local.selftest.sh` (the steps after `test:guardrails`) were run by hand and pass. `ci-local.sh` itself was not touched. Per-story review subagents skipped under the revamp's lighter cadence.

**Not verified.** No device and no renderer: the 0.96 press scale and the Reduce Motion opacity swap, the ring from a hardware keyboard or switch access on both platforms (and that `Pressable` `onFocus` fires for it), the thumb slide and its first-layout jump, the stacked radio rows at the largest font scale (including the Appearance control in Profile), the screen-reader reading of the segmented control (`tab` or `radio`, selected, "1 of 3", with a check that iOS does not also announce a position of its own) and of the switch row (one `switch` with its checked value), the `Input` error reading, `keyboardAppearance` following the theme, and `FormFrame` on iOS and Android (a field near the bottom scrolls into view, the pinned button stays above the keyboard at 200% font scale; with a tall pinned area at 200% the scroll area gets small). The old `ThemedText smallBold` label became `Text` `button` (Barlow 16/700), so every existing button label is a little larger; owner to look.

**French strings needing a native read.** `controls.positionOf` "{{index}} sur {{count}}" (English "{{index}} of {{count}}"; the spoken position of a segment, "1 sur 3").

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile test`, `pnpm run typecheck`, `pnpm run check:i18n`, `pnpm --filter @gymos/mobile lint` -- expected: pass
- `bash scripts/ci-local.sh --only static`, `--only unit` -- expected: pass

**Manual checks:**
- Owner, iOS and Android, both themes, English then French, default font scale and 200%: `gymos://dev/design-check` "Actions and fields" shows every variant and state; tab through with a hardware keyboard on a tablet or emulator (the ring is visible); the form sample keeps its button above the keyboard; the Appearance control in Profile reads clearly and stacks at the largest font scale.

## Closure review (2026-11-30)

Reviewed with the whole epic. Fixed: SegmentedControl has 8 points between options, selects nothing for an unknown value, renders nothing for no options and takes its height from segmentMinHeight; the Button inert, state and accessibility-state rules are pure and tested. Deferred: FormFrame keyboardVerticalOffset and the double adjustment with automaticallyAdjustKeyboardInsets, and the iOS announcement of a blur-time Input error (Story 37.5, the first form under a header); SwitchRow state-word false positives, FocusRing clipping on a full-bleed row, and the off-state switch thumb at 1.5:1 against 3:1 (a declared WCAG deviation to record) (Story 36.2); unused spec fields (buttonSpec.scale and ring) and the weak opacity source test (Story 38.3). A direct tap on the native switch of a SwitchRow toggling twice is unverified and goes on the device pass. Deferrals are in deferred-work.md under "epic 32 closure code review (2026-11-30)", each naming the story that closes it. The owner device check listed above is taken once, in the epic's real-phone pass (docs/decisions.md, 2026-11-30); it is not a condition for this status.
