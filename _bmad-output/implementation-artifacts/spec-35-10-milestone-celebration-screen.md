---
title: '35-10 Milestone celebration screen (MA-20)'
type: 'feature'
created: '2026-12-02'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: 'f8f401f6ceeb61313ebe0c03a6b9f52fb2ae2293'
context:
  - '{project-root}/_bmad-output/planning-artifacts/epics-mobile-revamp.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-35-context.md'
  - '{project-root}/apps/mobile/AGENTS.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The milestone celebration is a centred `Card` on the legacy `ThemedView` and `ThemedText`: a 48 pt round logo, a 96 pt numeral that counts up by calling `setState` on every frame of an `Animated.Value` (a JavaScript render of the whole screen per frame), an emoji text slot, a `Pressable` text link for "See your badges", and a mini month that reads the theme and the raw gym colour itself, so Story 35.11 could not hand it the dark colours for the share path. There is no backdrop slot and the pre-visible frame uses the legacy view.

**Approach:** Story 35.10 of `epics-mobile-revamp.md` (with the Epic 35 intro and DoD-S1 to DoD-S6) is the source of truth for every acceptance criterion. Presentation only: a full-bleed screen on `background` with no card, the shared `GymLogo` (up to 120), the `Text` styles, `CountUpNumeral` (one text node, static label) in `celebration-numeral`, the shared `Button` for all three actions, an empty backdrop slot behind everything, a zero-height mascot slot, and a mini month that takes its colours as a prop. Every word, the motion plan, the shown-store, the record-then-acknowledge close and the share flow stay as they are. The new pure rules are the logo cap, the content width, whether the mini month is wanted and which backdrop layers draw. No `deferred-work.md` entry names this story (`closes_in`); follow-ups carry out (below).

## Boundaries & Constraints

**Always:** Celebration logic is frozen. `lib/celebrationView.ts`, `services/milestones.ts`, `hooks/use-home-celebration.ts` and their tests (`celebrationView.test.ts`, `services/milestones.test.ts`) stay byte-identical (a source test pins it with `git diff --quiet` against the baseline, as in 35.8 and 35.9). The record-then-acknowledge order, `shouldOpenHome`, `closeRecord`, `closeDestination`, `celebrationButtons`, `celebrationVisible`, `reduceMotionFrom` and the route's guards are used exactly as they are used today; `useShareImage`, `ShareImageHost`, `ShareImageComposition.tsx` and `lib/shareImage.ts` are not edited. `weeklyRing.source.test.ts` (the Story 30.7 and 31.3 entries) stays green with no change to any expected value (retargets of a pinned shape only, listed below).

`lib/celebrationLayout.ts` (pure, no I/O, no date work; it imports `showMiniCalendar` and `MINI_CELL_SIZE` from `lib/celebrationView.ts` unchanged) exports: `LOGO_MAX_SIZE` = 120; `celebrationContentWidth(windowWidth)` = the window less two `screen-margin` (20) insets, at most `content-max-width` (480), never below 0; `celebrationLogoSize(contentWidth)` = the content width rounded down, at most 120, never below 0 (a narrower column makes the logo smaller, never wider than the column); `miniMonthWanted(month, windowHeight, fontScale)` = `month !== null && showMiniCalendar(windowHeight, fontScale)` (height 640 or more and font scale under 1.3, so 1.29 shows and 1.3 hides, the rule being `celebrationView`'s own); `backdropLayers(hasImage)` = `{ image: hasImage, scrim: hasImage }` (the scrim is drawn only over an image; with none, nothing is drawn and the plain `background` shows). `celebrationLayout.test.ts` mocks `@react-native-async-storage/async-storage` as `celebrationView.test.ts` does. Proof that the numeral fits is a test and not a new runtime branch: through the existing `amountFit` (`lib/numeralFit.ts`, numeral size 96, three digits for 100, no separator), 7, 30 and 100 fit on one line without shrinking at 320, 360 and 412 wide and at font scales 1, 1.3 and 2, and the width at 2 equals the width at 1.3 (the cap); `typographyBehaviour('celebration-numeral')` is one line capped at 1.3. A test also pins that the frozen `COUNT_UP_MS` equals `motionDurations['count-up']` (700), because the count-up now runs through `CountUpNumeral` (which uses the motion token) while `motionPlan` stays the plan of record.

`components/CountUpNumeral.tsx` gains one value of `variant`, `'celebration-numeral'` (the cap and the style both come from it, as for `display-numeral`), and one optional prop `align?: 'start' | 'center'` (default `start`, so Home and the Streak tab are unchanged; `center` adds `textAlign: 'center'`). The Streak source test that pins the exact `variant` union is retargeted to the longer union, not weakened.

`components/CelebrationMiniMonth.tsx` keeps its rows from `buildMiniMonth` (unchanged, Monday first, no numerals) and gains an optional `colors?: { lit: string; empty: string }` prop (exported type `MiniMonthColors`). Cells are 28 pt (`MINI_CELL_SIZE`), `sm` radius, gap `spacingTokens['1']`; a lit cell is filled with `colors.lit` and bordered with it, an empty cell has a 1 pt `colors.empty` border, a blank cell outside the month draws nothing; no `Pressable`, decorative and hidden from assistive tech (`accessibilityRole="none"`, `accessibilityElementsHidden`, `importantForAccessibility="no-hide-descendants"`). With no `colors` it falls back to today's behaviour (the active theme's `border` and the gym accent), which is what `ShareImageComposition.tsx` still gets because that file is not edited here; Story 35.11 passes the dark token set and drops the fallback. The screen passes `{ lit: useAccent().fill, empty: theme.colors.border }`.

`components/CelebrationBackdrop.tsx` and `components/celebrationBackdropImage.ts` are the backdrop slot (UX-DR35 image 2), built as `classesEmptyImage.ts` was: `celebrationBackdropImage` is `null` and no image file ships. `CelebrationBackdrop({ source })` draws, by `backdropLayers`, nothing when there is no image, and with an image an `expo-image` (`contentFit="cover"`) filling the screen with a `theme.colors.celebrationScrim` layer (`background` at 75%) over it, the whole slot absolutely positioned behind the content, `pointerEvents="none"`, hidden from assistive tech, so adding the image moves nothing. The duotone in `brand-navy` is part of the asset: the owner's approved image is delivered already treated as a single-colour duotone (a grey-to-navy file), because React Native has no cheap per-pixel colour filter and a runtime filter would cost the weakest phone; the code never filters. An image is added only after the owner has chosen it, its licence is recorded and the owner has approved the image, its duotone and its look under the scrim on a device in both themes; if the licence is not cleared the screen stays on plain `background`.

`app/celebration/[milestoneId].tsx` keeps every hook, effect and guard it has (the shown-store read, the motion read before the first frame, the branding and visit-day reads, the Home redirect, `close('continue' | 'badges')`, the Android back handler, the once-only announcement with focus on the headline, `useShareImage`, `ShareImageHost`) and changes only what it draws. Pre-visible frame: one `View` filled with `background` (never a spinner, never `ThemedView`). Visible: a root `View` on `background`; `CelebrationBackdrop`; a `SafeAreaView` and `ScrollView` centred in a column of at most 480 with `screen-margin` side padding; inside it one `Animated.View` (opacity and the 0.96 to 1 scale from `motionPlan(reduceMotion)`, native driver, no `setState` per frame) holding, in order: the zero-height mascot slot (a `View` with `height: 0`, hidden from assistive tech, no text, no `view.mascot` read: the emoji text is gone and the slot stays in the layout), the alert block (`accessibilityRole="alert"` with `accessibilityLabel={view.a11y}`, as the card had) with `GymLogo` (`size = celebrationLogoSize(celebrationContentWidth(width))`, unclipped on `surface-raised` with `sm` radius, rendering nothing when there is no logo or it fails), the gym name (`subheading`, `text-secondary`, wraps, shown when not empty), the numeral (`CountUpNumeral` with `variant="celebration-numeral"`, `align="center"`, `value={view.milestone}`, `label={view.numeral}`), the unit (`label`, `text-secondary`), the headline (`title`, in the `View` with `ref={headlineRef}`, `accessible`, role `header`, label `view.headline`), the sub line (`body`, `text-secondary`), the mini month when `visible && miniWanted && month && litDays`; then, outside the alert block, the inline share message (`Text` `body-small`, alert role) with its Retry (`Button` secondary) as today, then the button stack: Share (primary, `loading` while sharing, inside the `collapsable={false}` `View` that carries `shareButtonRef`, shown by `celebrationButtons(share.canShare).showShare`), Keep going (`variant={buttons.continueVariant}`), and "See your badges" as `Button variant="tertiary" accessibilityRole="link"` calling `close('badges')`. The stack is full width, centred text, a regular `Button` is 52 high with a 44 or 48 hit area, the tertiary link is 44 with the hit slop to 48. All text centred with `textAlign: 'center'`; no left or right. Colours only through `useTheme()` tokens and `useAccent()`; spacing only from `spacingTokens`.

The count-up is `CountUpNumeral`'s (700 ms, one text node, `ease-enter` curve, a static `accessibilityLabel` with the final value, final value at once under Reduce Motion, `defaultValue` the final text so the number at rest is always the server's milestone); the route no longer holds a numeral state, a `progress` value or `numeralAt`. The fade and scale, the Success haptic (once, also under Reduce Motion) and the plan come from `motionPlan(reduceMotion)` as today. No loop, sound, confetti or `setInterval` anywhere in the celebration files.

No new key: every word is a key that exists (`engage.celebration.*`, `engage.celebration.cta.*`, the share message keys of `lib/shareFlow.ts`), so `check:i18n` and the en/fr parity are unchanged. `engage.celebration.mascot.*` stay empty and are still read by the frozen view model. No hex literal (`eslint/hex-allowlist.json` has no celebration entry and may only shrink; it is not edited), no `rgba` in the touched files (the scrim is the `celebrationScrim` token), no left or right, no `ThemedText`, `ThemedView`, `Card`, `MaterialIcons` or emoji, no literal sentence. Nothing under `src/dev` or using `__DEV__` is touched, so the dev bundle does not need a Metro request.

**Never:** Edit the frozen files above or the share files. Add a request, a route, a hook or a store key. Change which number is shown, when the screen opens or is skipped, what is recorded or acknowledged, or the order of record and acknowledge. Show a value other than the server's pending milestone at rest. Add confetti, a loop or a sound. Ship an image file or a runtime image filter. Show a spinner before the first frame. Weaken a test (retarget lists and pins only). Push. Start another story.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Pending 7 / 30 / 100, store read, motion read | `milestoneId` 7, 30 or 100, device has not shown it | full-bleed `background`, centred: logo, name, numeral counting to 7 / 30 / 100, unit, headline, sub, optional mini month, Share primary, Keep going secondary, badges link | N/A |
| Sharing unavailable | `share.canShare` false | no Share; Keep going is primary; link below | N/A |
| Share error | `share.status` error | existing message (alert role) and a Retry button above the stack | Retry runs `share.share()` |
| No logo / logo fails | `logoUrl` null or load error | `GymLogo` renders nothing, no gap, no placeholder | N/A |
| No gym name read yet | `branding` null | name line absent; the announcement waits up to 1 s as today | N/A |
| Reduce Motion on | system setting | 150 ms fade only, numeral shows the final value at once, haptic still fires, no scale | N/A |
| Large text | font scale 1.3 / 2 | numeral capped at 130% on one line; mini month hidden from 1.3; screen scrolls, nothing clips | N/A |
| Short window | height 639 / 640 | mini month hidden / shown (with font scale under 1.3 and lit days read) | N/A |
| Backdrop | `celebrationBackdropImage` null (shipped) / an approved image | plain `background`, nothing drawn / image under the 75% scrim, hidden from assistive tech | N/A |
| Keep going, Android back | screen visible | record, acknowledge in the background, close to Home | unchanged |
| See your badges | screen visible | record, acknowledge, then `replace('/badges')` | unchanged |
| Back before visible | store or motion read not in | goes Home, records nothing | unchanged |
| Shown already / not a milestone | `shouldOpenHome` true | opens Home, never draws the screen | unchanged |
| Share path mini month | `ShareImageComposition` passes no `colors` | today's theme-following look, unchanged | N/A |

</frozen-after-approval>

## Code Map

- `apps/mobile/src/app/celebration/[milestoneId].tsx` (375 lines) -- logic kept; markup rebuilt on `Text`, `Button`, `GymLogo`, `CountUpNumeral`, `CelebrationBackdrop`; loses `ThemedText`, `ThemedView`, `Card`, `Spacing`, the numeral state and `progress` value.
- `components/CelebrationMiniMonth.tsx` (49) gains `colors`; new `components/CelebrationBackdrop.tsx`, `components/celebrationBackdropImage.ts`; new `lib/celebrationLayout.ts` and `celebrationLayout.test.ts`; `components/CountUpNumeral.tsx` gains the variant and `align`.
- Reuse: `components/ui/Button`, `GymLogo`, `Text`; `useAccent()`, `useTheme()`; `lib/numeralFit.ts` (`amountFit`, test only); `constants/tokens` (`spacingTokens`, `radiusTokens`), `constants/motion`; `components/classesEmptyImage.ts` as the pattern for the empty slot. Read only: `lib/celebrationView.ts`, `services/milestones.ts`, `hooks/use-home-celebration.ts`, `hooks/use-share-image.ts`, `ShareImageHost.tsx`, `ShareImageComposition.tsx`.
- Tests retargeted, never weakened: `lib/weeklyRing.source.test.ts` (`SCREEN_FILES` gains the three new files; the celebration block pins the numeral as `CountUpNumeral` with a label instead of a hidden `ThemedText`, four `Button`s and the badges link as a tertiary `Button` instead of a `Pressable`; every other pin holds), `lib/epic35Screens.source.test.ts` (files above join `EPIC_35_FILES`; new pins: the order, pre-visible frame, `CountUpNumeral` props, no numeral state, tertiary link, zero-height mascot slot, backdrop slot null and hidden, mini month colours prop and no hook when passed, the frozen files clean; the Streak pin of the `variant` union is retargeted), `lib/accessibility.source.test.ts` (the route still has exactly one Success haptic; the count of files using `Animated` is checked there if it pins the route), `lib/hexLiterals.test.ts` via `eslint/hex-allowlist.json` (no change expected), `lib/localeFormat.source.test.ts` (no date call added).

## Tasks & Acceptance

**Execution:**
- [x] `lib/celebrationLayout.ts`, `.test.ts` -- the five exports and every matrix row (logo cap at 120 and below, content width at 360 and 1000, mini month at 639 / 640 and 1.29 / 1.3 and a null month, backdrop layers with and without an image, the numeral fit at 320, 360 and 412 and 1, 1.3 and 2, the 700 equality); run once with a wrong threshold to show a test can fail
- [x] `CountUpNumeral`, `CelebrationMiniMonth`, `CelebrationBackdrop`, `celebrationBackdropImage`, `app/celebration/[milestoneId].tsx` -- build and wire as above
- [x] source tests and the allowlist check above -- retarget; extend `epic35Screens.source.test.ts`
- [x] `docs/decisions.md` (dated entry, newest first; no fragile line citations), `sprint-status.yaml` (`35-10-milestone-celebration-screen` to `review`, one `# last_updated` line), `deferred-work.md` (the stock image and its licence, the duotone asset step, the screen-reader redundancy check, the share-path colours for 35.11, the device checks), one local commit with "35-10" in the subject

**Acceptance Criteria:**
- Given a pending milestone of 7, 30 or 100, when the screen opens in Light and Dark, English and French, with and without a logo, then it is full-bleed on `background` with no card, centred, in the order above, the numeral reaches the server's number and the buttons stack at 52 high.
- Given Reduce Motion, large text or a short window, then the plan, the numeral cap and the mini month rule are as above and nothing clips.
- Given the buttons and back, then Keep going and Android back record then acknowledge then close to Home, See your badges does the same then replaces with `/badges`, back before visible records nothing, swipe down does nothing.
- Given the commands under Verification, then they pass, lint warnings not up; `scripts/ci-local.sh --only static` may fail only on the known load-sensitive `scripts/landing-gate` timing tests.

## Implementation Notes

Orchestrator read: built from the spec by one agent in two phases (spec, then code); `lib/celebrationView.ts`, `services/milestones.ts`, `hooks/use-home-celebration.ts`, their tests and the share files are untouched (pinned by a `git diff --quiet` source test). For the owner: the numeral now counts up through `CountUpNumeral` (one text node, static label `view.numeral`) instead of a per-frame `setState`; the fade and scale stay on the frozen `motionPlan`; no new key and no hex-allowlist change (no celebration file was in it); the backdrop slot is `null` with no image file, and the duotone is part of the asset the owner supplies (the app never filters at run time); the emoji mascot text is no longer drawn (a zero-height empty slot stays); "See your badges" is a tertiary `Button` with the `link` role; `CelebrationMiniMonth` takes `colors` but keeps a theme fallback for the untouched share composition until 35.11. Existing pins retargeted, not weakened: the numeral pin (a hidden `ThemedText` became the labelled `CountUpNumeral`), the `Button` count (three to four) and the badges link (a `Pressable` to a tertiary `Button`) in `weeklyRing.source.test.ts`, the `GymLogo` adopter list in `structure.source.test.ts`, and the `CountUpNumeral` variant union in the Streak pin. `sprint_plan.py validate` needs `--status-file`. Per-story review skipped (lighter revamp cadence). Device checks to Story 38.1, weakest-phone feel to 38.6.

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile test` -- expected: all pass, incl. `celebrationLayout`, the unedited `celebrationView` and `services/milestones` tests and the retargeted source tests
- `pnpm run typecheck`, `pnpm run check:i18n`, `pnpm --filter @gymos/mobile lint` -- expected: pass, no new keys, warnings not above 74
- `bash scripts/ci-local.sh --only static` then `--only unit` -- expected: PASS per stage (no edits while it runs)
- `.claude/skills/bmad-sprint-planning/scripts/sprint_plan.py validate --status-file _bmad-output/implementation-artifacts/sprint-status.yaml` -- expected: valid

**Manual checks (owner, Story 38.1):**
- Reach a 7-visit milestone with the `scripts/epic30-31-qa` persona and look at the celebration in Light and Dark, English and French, at 200% font scale, with Reduce Motion on, with and without a gym logo, and with the stock image if one has been approved (image, duotone and scrim in both themes); Keep going, See your badges and Android back each close it once; a screen reader hears the announcement once with focus on the headline, and the numeral, unit and headline do not read as three repeats. The count-up and fade feel on the weakest phone moves to Story 38.6.
