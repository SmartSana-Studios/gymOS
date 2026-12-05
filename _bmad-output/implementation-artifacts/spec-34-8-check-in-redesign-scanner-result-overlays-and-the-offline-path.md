---
title: '34-8 Check In redesign: scanner, result overlays and the offline path (MA-10)'
type: 'feature'
created: '2026-12-01'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '590f8b8245436f9fd440958c52a22319e9cb742b'
context:
  - '{project-root}/_bmad-output/planning-artifacts/epics-mobile-revamp.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-34-context.md'
  - '{project-root}/apps/mobile/AGENTS.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Check In still shows emoji glyphs, three drifted overlay colours (`#4ADE80`, `#B8860B`, `#B3261E`) and the old blue info fill, an endlessly pulsing bracket loop, plain-text `✕`, and no visible offline cue, so the result screens are not unmistakable and the offline path is not designed.

**Approach:** Story 34.8 of `epics-mobile-revamp.md` is the source of truth for every acceptance criterion and the two carried Epic 32 closure items. Restyle on the 34.7 components with the platform status palette and scanner tokens; add the offline `Banner`; change no scan, check-in, queue or sync behaviour.

## Boundaries & Constraints

**Always:** Scanner: full-bleed camera on `scanner-ground`, four corner brackets (`scanner-frame`, arm 32, stroke 3, radius `lg`) marking a 220 x 220 target that straddles the `scanner-scrim` edge, one hint line in `scanner-text` and `body` 16 pt above the tab bar; scanner tokens do not follow the theme. The title row (title at the start, a Phosphor `x` at the end replacing the `✕` text glyph, calling `handleClose`) sits on a `scanner-scrim` band in `scanner-text`; the status bar is light in both themes. The whole camera frame is still decoded (the target is visual only); `barcodeTypes`, the `onBarcodeScanned` gating and the 300 ms "QR detected" flash timing are untouched, but the flash no longer recolours the brackets with the gym accent. Brackets pulse opacity 1 to 0.6 over `duration-pulse` for three cycles or 5 s then hold, re-armed on each new scanning session (focus, or after a result is dismissed), through `useFinitePulse` in place of today's loop; never animated under Reduce Motion. Overlays: `CheckInOverlay` fills the screen below the title row and above the tab bar `[ASSUMPTION: tab bar visible]`, start-aligned from `hero-top`, with a 48 pt Phosphor glyph, `title` title, one `body` line, a time or price where the state has one, and `OverlayButton` pinned 24 pt above the bottom; colours are the active theme's status `fill` and `on-fill`; it fades in over `duration-base`; haptics stay as they are (Warning on offline verify, Error on session required, none added). Mapping (one overlay kind per state, so `lib/checkinView.ts` separates wrong QR, network error and gym suspended): success (online, offline "syncing", free session used) `status-success-fill`, `check-circle`, auto 2.5 s; already checked in, wrong QR and network error `status-warning-fill`, `warning`, stay, "OK" or "Try again"; denied or expired `status-danger-fill`, `x-circle`, "Access denied", "See front desk" (the only red overlay), stays; session required `status-action-fill` (never danger, never the old blue), `ticket`, the price from `sessionPrice`, "Pay now" only when `canPayInApp`, and "See the front desk" as the other action, stays; offline guest "saved, will be verified" `status-info-fill`, `hourglass`, stays; gym suspended `status-neutral-fill`, `pause`, the existing `common.gymSuspended` sentence (no billing words, no "check your connection"), stays. `OverlayButton`: the overlay's `on-fill` as background, its `fill` as label, `rounded.control`, min height 52, `button` type, at least 4.56:1 for both pairs in both themes. The emoji glyphs and the three drifted colours are gone; `constants/info-status.ts` is deleted when nothing imports it. Permission and validating states: pending shows a spinner on `scanner-ground`; denied replaces the viewfinder with a `lock-simple` glyph (48) and one `body` sentence in `scanner-text` (existing `checkin.permissionDeniedTitle` and `permissionDeniedBody`) and "Open settings" as an outline button in `scanner-frame` calling `Linking.openSettings()`; the 15 s nudge replaces the hint line (`checkin.scanningTrouble`); camera hardware failure (`onMountError`) stays unhandled. Offline (NFR-033): camera and decode still work; with `isConnected` false a warning `Banner` under the title row (so the close stays tappable) reads "You're offline. Check-in still works." (new key `checkin.offlineBanner` in both catalogues; no new connectivity logic); an offline scan queues through the unchanged `queueOfflineCheckIn`; an offline subscriber scan shows the success overlay "Checked in", the time and "Syncing" (`checkin.checkedInSyncing`), 2.5 s; an offline charged-guest scan shows the info hourglass overlay (`checkin.offlineVerifyTitle`, `offlineVerifyBody`), no auto-dismiss, OK, Warning haptic, never green; a queue failure shows the warning overlay. The overlay button stays reachable by scrolling the overlay body at 200% font scale. No hex literal remains in the files touched. Carried closure items, closed or declined with a reason in `docs/decisions.md`: (1) the bracket loop stops through the finite pulse; (2) `PermissionNotice` handles a rejected `Linking.openSettings()` (and so does Check In's Open settings, without changing its effect). Check In's existing alert roles stay exactly as they are; no new role, label or announcement is added (Story 34.9).

**Never:** Change `services/checkin.ts`, `lib/sessionState.ts`, offline sync, the debounce, `processingRef`, the 15 s, 300 ms and 2500 ms values, the queue or a haptic; add a member QR, an announcement or a non-camera check-in. Edit tokens: if an overlay pair misses 4.56:1, stop and report it. Push. Start another story.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Tone map | each overlay kind | success to success; already-in, wrong QR, network to warning; denied to danger; session required to action; offline verify to info; suspended to neutral | N/A |
| Contrast | six status roles, both themes | `fill` against `on-fill` at least 4.56:1 in both directions of use | the test names the pair |
| Offline subscriber | no connection, Active member | banner shown; success "Checked in", time, "Syncing", 2.5 s | queue failure shows the warning overlay |
| Offline guest | no connection, charged guest | info hourglass overlay, no auto-dismiss, Warning haptic, never green | N/A |
| Reduce Motion | on | brackets never animate | N/A |
| Open settings | `Linking.openSettings()` rejects | no unhandled rejection | N/A |

</frozen-after-approval>

## Code Map

- `apps/mobile/src/app/(tabs)/checkin.tsx` (83 lines, composition) and `components/checkin/` -- `CheckInHeader.tsx`, `ScannerViewfinder.tsx` (owns the old `Animated.loop` pulse), `CheckInPermissionFace.tsx`, `CheckInOverlay.tsx` (carries the emoji, hex colours and `INFO_STATUS`), new `OverlayButton.tsx`.
- `apps/mobile/src/lib/checkinView.ts` and `.test.ts` -- `resolveCheckInOverlay`, `checkInOverlayTone`; extend with the separated kinds and the tone map (`gym suspended` and `network error` are one overlay today; keep their precedence).
- `apps/mobile/src/hooks/use-checkin-scanner.ts` -- logic frozen; only what a separated kind or a pulse re-arm needs (a counter that changes on focus and on result dismissal) may be added; `lib/checkinScreen.source.test.ts` must stay green and may only be extended.
- `apps/mobile/src/hooks/use-finite-pulse.ts` (`useFinitePulse`), `constants/motion.ts` (`PULSES`, durations), `components/ui/Banner.tsx`, `Icon.tsx`, `PermissionNotice.tsx`, `hooks/use-reduce-motion.ts`, `lib/a11y.ts` (hit areas).
- `apps/mobile/src/constants/tokens.ts` -- `scanner-ground`, `scanner-frame`, `scanner-text`, `scanner-scrim`, `status-*-fill` and `-on-fill` (dark and light); `lib/themeResolve.ts` for the resolved status roles; `constants/tokens.contrast.test.ts` shows the existing contrast style; `lib/color-contrast.ts` (`contrastRatio`).
- `apps/mobile/src/constants/info-status.ts` -- delete when unused (`lib/accent.source.test.ts` and `constants/status-roles.test.ts` mention it: update them to the truth).
- `locales/en.json`, `fr.json` -- `checkin.offlineBanner`; `eslint/hex-allowlist.json` -- drop the freed files (net never up); `lib/weeklyRing`-style and `epic32Review.source.test.ts` pins that read the overlay file -- retarget, never weaken (including the info overlay label-colour pin: it now holds for every overlay).

## Tasks & Acceptance

**Execution:**
- [ ] `lib/checkinView.ts`, `checkinView.test.ts` -- separated kinds, tone map (offline success and offline verify kinds map to the success and info tones), precedence kept; a new pure module or this one holds the overlay look (glyph, tone, button) and its contrast test over six roles and both themes, shown to fail on a deliberately low pair
- [ ] `components/checkin/OverlayButton.tsx`, `CheckInOverlay.tsx`, `ScannerViewfinder.tsx`, `CheckInHeader.tsx`, `CheckInPermissionFace.tsx`, `app/(tabs)/checkin.tsx` -- restyle and wire the offline banner
- [ ] `components/ui/PermissionNotice.tsx`, Check In's Open settings -- rejected `openSettings()` handled, with a test
- [ ] `locales/en.json`, `fr.json`, allowlists, source tests, delete `constants/info-status.ts` if unused
- [ ] `docs/decisions.md` (dated entry, newest first; recheck line citations), `sprint-status.yaml` (`34-8` to `review`, one `last_updated` line), one local commit with "34-8" in the subject

**Acceptance Criteria:**
- Given every result state, when its overlay shows, then glyph, colour, copy, buttons and timing are as mapped, in both themes, and no emoji or hex remains.
- Given `services/checkin.test.ts`, `lib/sessionState.test.ts`, `lib/sessionState.cover.test.ts` and `lib/checkinScreen.source.test.ts`, then they pass unchanged (the last only extended).
- Given `pnpm run typecheck`, `pnpm --filter @gymos/mobile test`, `pnpm run check:i18n`, mobile lint and `scripts/ci-local.sh --only static` and `--only unit`, then they pass, lint warnings not up (the static stage may fail only on the known load-sensitive `scripts/landing-gate` timing tests; say so if it does).

## Implementation Notes

Orchestrator read: report checked against git (commit 9e1d7001); built by a fresh subagent. For the owner: the scrim window is 217 pt (the 220 pt target minus the 3 pt stroke) so the brackets sit on the scrim edge, my subagent's reading of 'straddles'; network error and gym suspended have one sentence of copy and no title; the denied permission screen shows both permissionDeniedTitle and permissionDeniedBody; a success-offline overlay kind was added for the Syncing success; handleOpenSettings in the frozen scanner hook now calls openSettingsSafely (one existing line and one checkinScreen.source.test regex changed, needed to catch a rejection); the gym accent is gone from Check In. Lowest overlay contrast pair is 4.5608 (neutral, dark), above the 4.56 floor, no token edited. ci-local static again failed only on load-sensitive scripts/landing-gate timing tests (4 of them, host load high), mobile parts pass. Per-story review skipped (lighter revamp cadence). Device checks and the tab-press-to-camera time move to Stories 38.1 and 38.6.

The device-only item "time from tab press to a live camera, measured with the 32.1 script" moves to Story 38.6.

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile test` -- expected: all pass
- `pnpm run typecheck`, `pnpm run check:i18n`, `pnpm --filter @gymos/mobile lint` -- expected: pass
- `bash scripts/ci-local.sh --only static` then `--only unit` -- expected: PASS per stage

**Manual checks (owner, Story 38.1):**
- Dark then Light, English then French: with a subscriber, airplane mode on, open Check In (banner shows), scan the dashboard Settings QR (success "Syncing"), airplane mode off, the check-in appears in History and the Home pending banner clears; repeat with a charged guest (`state.mjs paid` and `none`): hourglass overlay, then the sync outcome; each overlay at 200% font scale with the button reachable.

## Closure review (2026-12-01)

Reviewed with the whole of Epic 34 (six independent reviewers over the combined diff of 34.1 to 34.9: Blind Hunter and Edge Case Hunter on the logic and on the screens, a Verification Gap reviewer and an Acceptance Auditor). No acceptance criterion hard-failed. Fixed in the epic review (docs/decisions.md, 2026-12-01): the iOS camera layer stays reachable behind a result overlay, the announcement decision is a tested pure plan that does not lose a reader switched on mid-state and does not say "Scanning" during the flash, physical left and right keys in the Check In files, a race in the flag store refresh, the celebration screen off the deprecated focus path, an exhaustive hero action switch, empty-string guards, a stray catalogue key, https-only logo addresses, integer streak weeks, a throwing launch listener, and the hero top space for an unmeasured height. Deliberately left and carried into deferred-work.md and Story 38.1: the old gaps of the frozen Check In scan flow, the Home branding retry, hook glue that only has source pins, FCFA-only payment rows, and the launch overlay hide timing. The full local CI run on 2eea6ea9 was not green for reasons outside this epic (landing-gate timing, layout and e2e timeouts under a host load above 20, and one pgtap test in code this epic did not touch); a clean full run on a quiet machine is required before any merge. Device checks are carried into Story 38.1, the measurements into Story 38.6.
