---
title: '34-2 Branded launch: splash, app icon and the resolve cross-fade'
type: 'feature'
created: '2026-12-01'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '3d755351bd61649516f52cc1ca66278ad2d417aa'
context:
  - '{project-root}/_bmad-output/planning-artifacts/epics-mobile-revamp.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-34-context.md'
  - '{project-root}/apps/mobile/AGENTS.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The launch plays a starter 600 ms elastic keyframe that fades out on first layout, long before the app has resolved, and the native splash draws the mark at 76 pt from a 228 px image (blurry above 1x).

**Approach:** Story 34.2 of `epics-mobile-revamp.md` is the source of truth. Draw the splash mark at 96 pt from a sharper export, replace `AnimatedSplashOverlay` with a `LaunchOverlay` that holds the same mark until the app has resolved and then cross-fades out. No session, onboarding or auth logic changes.

## Boundaries & Constraints

**Always:** The splash is the existing two-colour mark (gold bars, white G) on `background-dark` in both themes, no gym branding, no spinner, no text. `app.json` `imageWidth` is 96 and `splash-icon.png` is re-exported from `assets/expo.icon/Assets/gymos-mark.png` (the G is white on transparent: composite it on `background-dark`, crop to the mark's bounds with the same padding ratio as today, at least 288 px wide; 576 px preferred). `LaunchOverlay` draws the same mark at 96 pt wide, same position, calls `SplashScreen.hideAsync()` on its first layout, and stays until the root is resolved. "Resolved" is the exact condition the guard uses to stop returning `null` (session not loading, stored theme read, Barlow loaded or failed). No new loading condition. The overlay then fades out in 280 ms with the `exit` easing, no scale, spring or elastic; under Reduce Motion in 180 ms (`useReduceMotion()`). The overlay size comes from one constant derived from the PNG's aspect and 96, and a test reads the PNG header and `app.json` so they cannot drift. Colour from tokens (`background-dark`), no hex literal. The app icon is the mark on `brand-navy` `#1B2A41`: check `icon.png`, `expo.icon/icon.json` fill and the three Android layers with `adaptiveIcon.backgroundColor` by reading their pixels, and change a file only if it differs. In `_layout.tsx` every existing line is byte-identical (the three `Stack.Protected` guards in order, `showSuspended`, `showAwaiting`, `isFullyOnboarded`, the early `return null`, the language sync and push registration effects, the status bar, navigation theme and provider wiring); the only edits are the overlay import and mount line, the import of the signal below, and one added effect placed before the early return. Read the Expo SDK 58 docs for `expo-splash-screen` first (`apps/mobile/AGENTS.md`) if reachable.

**Never:** Edit `use-session.tsx`, onboarding, auth or session logic. Add a spinner, text, scale or spring. Add a repo dependency. Change the splash for light mode. Push. Start another story.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Cold launch | root not resolved | overlay shows the mark, native splash hidden on its first layout, no blank frame | N/A |
| Resolve | root becomes resolved | one signal; overlay fades 280 ms (`exit` easing) then unmounts | signal fires once, a second call changes nothing |
| Reduce Motion | setting on | fade is 180 ms | N/A |
| Slow resolve | longer than about 2 s | overlay stays unchanged | nothing added |
| Drift | `app.json` `imageWidth` or PNG aspect changes | the test fails naming both numbers | N/A |
| Leftovers | repo search for `AnimatedSplashOverlay`, `logo-glow`, `expo-logo` | nothing found | N/A |

</frozen-after-approval>

## Code Map

- `apps/mobile/src/app/_layout.tsx` -- mounts the overlay where `AnimatedSplashOverlay` is (inside `ThemedChrome`, before `RootNavigator`); `RootNavigator` computes the resolved condition inline in its early `return null` (`isLoading || !themeReady || (!fontsLoaded && !fontsError)`); the added effect calls `markLaunchResolved()` when that condition is false. Decision: the overlay sits outside `RootNavigator` and fonts are read inside it, so a one-way signal is the only way to reuse the condition without a second font load; the spec's "overlay import and mount line only" is read as "no existing line changes".
- `apps/mobile/src/lib/launchOverlay.ts` and `.test.ts` -- new, pure: the resolved-signal store (`markLaunchResolved`, `useLaunchResolved` via `useSyncExternalStore`, a test reset), `launchFadeMs(reduceMotion)` (280 or 180, from `constants/motion.ts` `quick` and `base`), the overlay height from the PNG aspect.
- `apps/mobile/src/components/LaunchOverlay.tsx` -- new: absolute fill, `background-dark`, the image, React Native `Animated` on the native driver as `components/ThemeCrossFade.tsx` does; `pointerEvents` none once resolved.
- `apps/mobile/src/components/animated-icon.tsx` -- delete.
- `apps/mobile/src/lib/starterLeftovers.test.ts` -- its `UNTIL_EPIC_34` list and the "layout still imports the splash overlay" test change to the new truth: `animated-icon.tsx` gone, `splash-icon.png` stays (re-exported). Leave `app-tabs.web.tsx` as that test already treats it.
- `apps/mobile/app.json` -- `imageWidth` 76 to 96. `assets/images/splash-icon.png` -- re-export (sharp from the pnpm store via a throwaway script, no dependency added).
- `apps/mobile/src/lib/launchOverlay.source.test.ts` -- new: `_layout.tsx` has the three guards in the same order and no `AnimatedSplashOverlay`; the overlay calls `hideAsync` in `onLayout`; `use-session.tsx` is unedited (`git diff` empty in the review notes).
- `apps/mobile/src/hooks/use-session.tsx` -- read only. Record in `docs/decisions.md` (dated entry, first) what the code does: a failed gym-status or member lookup returns without committing state, so `isOnboarded` stays false and a stored-session member may be routed to onboarding on an offline cold launch; no "session expired" string or redirect exists in `apps/mobile/src`. Not confirmed on a device: add both items to `_bmad-output/implementation-artifacts/deferred-work.md` as follow-up with that observed behaviour (owner confirms offline cold launch in Story 38.1); no change to session logic.

## Tasks & Acceptance

**Execution:**
- [ ] `lib/launchOverlay.ts`, `launchOverlay.test.ts` -- store, fade durations, aspect and the PNG-versus-`app.json` drift test; show the drift test fails on a wrong width
- [ ] `assets/images/splash-icon.png`, `app.json` -- re-export and width 96; pixel-check icon and Android layers against `#1B2A41`, report each as same or changed
- [ ] `components/LaunchOverlay.tsx`, `app/_layout.tsx`, delete `animated-icon.tsx`, update `starterLeftovers.test.ts`, add `launchOverlay.source.test.ts`
- [ ] `docs/decisions.md` (entry, then recheck its line citations), `deferred-work.md` (two follow-up items)
- [ ] Run `npx expo prebuild --no-install --platform android` from `apps/mobile`: expected to complete; then delete the generated `android/` folder (check `git status` shows none); if it cannot run for a network reason, say so
- [ ] `sprint-status.yaml` (`34-2` to `review`, one `last_updated` line), one local commit with "34-2" in the subject

**Acceptance Criteria:**
- Given the launch, when the root resolves, then the overlay cross-fades out with no scale or spring and the guard lines of `_layout.tsx` are unchanged (the diff of that file is only the import swap, the mount line, the signal import and one effect).
- Given `pnpm run typecheck`, `pnpm --filter @gymos/mobile test`, `pnpm run check:i18n`, mobile lint, `expo export --platform android` and `scripts/ci-local.sh --only static` and `--only unit`, then they pass, lint warnings unchanged.

## Implementation Notes

Built by a fresh subagent from this spec (commit 337537ad), then read against the diff by the orchestrator. Splash PNG 576x336 (was 228x133, +15 KB; perf/baseline.json plannedDeltas not updated, Story 38.6), imageWidth 96, overlay height 56 from the PNG aspect, drift test shown to fail on a wrong width. Icon and Android layers read pixel by pixel: all already #1B2A41 or transparent, nothing changed. `_layout.tsx`: import swap, mount line, signal import and one effect before the early return; one comment line that named the old overlay was reworded so the leftovers search finds nothing (the only change to an existing line). `use-session.tsx` has an empty diff. `expo prebuild` completed and rewrote the android and ios scripts in package.json, reverted, android/ removed. Offline cold launch and the missing session-expired redirect recorded in decisions.md and deferred-work.md, not built. Per-story review skipped (lighter revamp cadence). Native checks move to Story 38.1.

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile test` -- expected: all pass, including the two new files
- `pnpm run typecheck`, `pnpm run check:i18n`, `pnpm --filter @gymos/mobile lint` -- expected: pass
- `bash scripts/ci-local.sh --only static` then `--only unit` -- expected: PASS per stage

**Manual checks (owner, native build only, moved to Story 38.1):**
- iOS and Android, English and French, light-theme and dark-theme phone: cold launch shows no blank frame between native splash and overlay, no jump in mark size or position, no flash of onboarding for a returning member, then a cross-fade (a dark splash into a light Home is expected); the new icon on the home screen and in the app switcher; airplane-mode cold launch with a stored session lands where.

## Closure review (2026-12-01)

Reviewed with the whole of Epic 34 (six independent reviewers over the combined diff of 34.1 to 34.9: Blind Hunter and Edge Case Hunter on the logic and on the screens, a Verification Gap reviewer and an Acceptance Auditor). No acceptance criterion hard-failed. Fixed in the epic review (docs/decisions.md, 2026-12-01): the iOS camera layer stays reachable behind a result overlay, the announcement decision is a tested pure plan that does not lose a reader switched on mid-state and does not say "Scanning" during the flash, physical left and right keys in the Check In files, a race in the flag store refresh, the celebration screen off the deprecated focus path, an exhaustive hero action switch, empty-string guards, a stray catalogue key, https-only logo addresses, integer streak weeks, a throwing launch listener, and the hero top space for an unmeasured height. Deliberately left and carried into deferred-work.md and Story 38.1: the old gaps of the frozen Check In scan flow, the Home branding retry, hook glue that only has source pins, FCFA-only payment rows, and the launch overlay hide timing. The full local CI run on 2eea6ea9 was not green for reasons outside this epic (landing-gate timing, layout and e2e timeouts under a host load above 20, and one pgtap test in code this epic did not touch); a clean full run on a quiet machine is required before any merge. Device checks are carried into Story 38.1, the measurements into Story 38.6.
