---
title: '34-9 Check In: screen reader announcements, labels, live regions and focus (MA-10)'
type: 'feature'
created: '2026-12-01'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '2a70ca921c01f489dcc06505130ddbe14204c39d'
context:
  - '{project-root}/_bmad-output/planning-artifacts/epics-mobile-revamp.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-34-context.md'
  - '{project-root}/apps/mobile/AGENTS.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** A screen reader user on Check In hears a bare camera view, no scanning state, and a success result that disappears after 2.5 s; only two overlays have an alert role and none has a label or a focus target.

**Approach:** Story 34.9 of `epics-mobile-revamp.md` is the source of truth for every acceptance criterion, plus one deferral that names this story (`announce` and `focusElement` tests per platform and the deprecated `findNodeHandle` path, from `deferred-work.md` `closes_in: Story 34.9`). Add labels, modal overlays, a pure announcement table, focus movement and one screen-reader timing rule; change nothing else in how a check-in is recorded.

## Boundaries & Constraints

**Always:** Labels: the camera container is labelled "Camera. Point your phone at the QR code at the gym entrance."; permission faces carry labels; the viewfinder decoration is hidden from assistive tech; the title is a `header`; each overlay is a modal alert (`accessibilityViewIsModal` on iOS, background hidden from TalkBack) whose title is the first focus target; the instruction line names the front desk as the alternative `[ASSUMPTION: the owner confirms the wording, e.g. "Point at your gym's QR code. No camera? See the front desk."]`; every new string is a key in `en.json` and `fr.json`, parity passes. `lib/checkinAnnouncements.ts` exports a pure `checkinAnnouncement(event)` returning the catalogue key and params, or null, for scanning started ("Scanning"), the 15 s nudge ("Move closer"), wrong QR ("Code not recognised, try again") and "Checked in" (with the time and, offline, "Syncing"); the other overlays announce their own title; a repeat of the same event returns null. The hook announces through `announce` and `focusElement` from `lib/a11y.ts`: on iOS `announceForAccessibility` and `setAccessibilityFocus` on the overlay title when an overlay arrives; on Android live regions (`accessibilityLiveRegion` assertive for session required and denied, polite for the others); nothing fires with no screen reader on and nothing repeats for the same state. The screen reader state is `AccessibilityInfo.isScreenReaderEnabled()` read when Check In takes focus and re-read on `screenReaderChanged` (a small `hooks/use-screen-reader.ts` on the existing flag-store pattern of `hooks/use-reduce-motion.ts`). `successDismissMs(screenReaderOn)` in `lib/checkinView.ts` returns 2500 when off and 5000 when on; the success timer in the hook reads it, the `2500` literal moves into that function's default branch, and the one `lib/checkinScreen.source.test.ts` assertion on it is retargeted to that branch only; with the reader on, the success overlay stays until tapped (the overlay is then a button-role element) or 5 s, and focus moves to its title; with no reader the behaviour is exactly today's (2500 ms, `FLASH_DURATION_MS` 300, debounce, focus reset). This is the only change to the frozen overlay timing, limited to the screen reader case. Haptics stay as they are (Warning on offline verify, Error on session required, none added, still firing under Reduce Motion); `lib/checkinScreen.source.test.ts` pins both call sites and the absence of any other `Haptics.` call in the hook and components. Every focusable control (close, overlay buttons, Open settings) shows the `FocusRing` of 32.9, in `scanner-text` on the scanner surfaces so it stays visible on black; the focus order is title, offline banner, camera label, instruction, then the overlay (modal); a hardware keyboard or switch access reaches close and every overlay button. No polite notice is an `alert`, but a result overlay is. There is no non-camera way to check in: the recorded exception (WCAG 2.1.1), nothing is built for it. Offline with a screen reader: the banner is announced once when the screen takes focus, "Checked in, {time}, Syncing" as the overlay arrives (stays 5 s or until tapped), a charged guest's hourglass overlay is announced with its title and has no auto-dismiss. Deferral closed: `announce` and `focusElement` are tested per platform with a mocked `Platform`, and `focusElement` stops using the deprecated `findNodeHandle` path or the reason is recorded in `docs/decisions.md` (check what React Native 0.88 offers first). The screen meets contrast and touch-size rules for what it changes.

**Never:** Change `services/checkin.ts`, `lib/sessionState.ts`, offline sync, the scan debounce, `processingRef`, the queue, a haptic, or the 300 ms and 15000 ms values; add a non-camera check-in or any visible change for a user with no screen reader beyond the instruction copy; weaken an existing assertion (only the one retarget above). Edit tokens. Push. Start another story.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Announcement table | scanning started, nudge, wrong QR, checked in online, checked in offline | key and params for each; "Syncing" only offline | unknown event returns null |
| Repeat | the same event twice in a row | second returns null | N/A |
| Timing | `successDismissMs(false)` / `(true)` | 2500 / 5000 | N/A |
| Reader off | success overlay | auto-dismiss at 2.5 s as today, no tap target added | N/A |
| Reader on | success overlay | stays to 5 s or until tapped, focus on its title | N/A |
| Reader turns on or off | `screenReaderChanged` | the next success uses the new value | N/A |
| Platform | iOS / Android with a mocked `Platform` | `announce`, `focusElement` and live-region props behave as stated | empty ref does nothing |

</frozen-after-approval>

## Code Map

- `apps/mobile/src/app/(tabs)/checkin.tsx` (composition) and `components/checkin/` -- `CheckInHeader.tsx` (title `header`), `ScannerViewfinder.tsx` (camera container label, decoration hidden), `CheckInPermissionFace.tsx`, `CheckInOverlay.tsx` (modal alert, title ref and focus), `OverlayButton.tsx` (FocusRing).
- `apps/mobile/src/hooks/use-checkin-scanner.ts` -- announces and moves focus on state changes; the success timer reads `successDismissMs`. Logic otherwise frozen.
- `apps/mobile/src/lib/checkinAnnouncements.ts` and `.test.ts` -- new, pure; `lib/checkinView.ts` and `.test.ts` (`successDismissMs`, tested at both values); `lib/checkinScreen.source.test.ts` (one retarget, extended pins).
- `apps/mobile/src/lib/a11y.ts` and `a11y.test.ts` (`announce`, `focusElement`, `liveRegionProps`; existing tests at lines 76 to 105), `lib/accessibilityStore.ts` (`createFlagStore`), `hooks/use-reduce-motion.ts` (pattern), new `hooks/use-screen-reader.ts`, `components/ui/FocusRing.tsx` and `Banner.tsx` (announces itself once when it appears).
- `apps/mobile/src/locales/en.json`, `fr.json` -- new `checkin.*` keys (labels, announcements, the instruction line); `lib/voiceRules.test.ts` allowlist if a new string needs it.
- Tests that must pass unchanged apart from the one retarget: `services/checkin.test.ts`, `lib/sessionState.test.ts`, `lib/sessionState.cover.test.ts`, `lib/checkinScreen.source.test.ts`.

## Tasks & Acceptance

**Execution:**
- [ ] `lib/a11y.ts`, `a11y.test.ts` -- per-platform tests with a mocked `Platform`; `focusElement` off the deprecated path or the reason recorded
- [ ] `lib/checkinAnnouncements.ts`, `checkinAnnouncements.test.ts` -- each event, English and French keys exist, repeat returns null; `lib/checkinView.ts` `successDismissMs` and its test at both values; shown to fail when the 5000 branch is broken
- [ ] `hooks/use-screen-reader.ts`, `use-checkin-scanner.ts`, `components/checkin/*`, `app/(tabs)/checkin.tsx` -- labels, modal overlays, focus, live regions, the screen-reader timing and tap-to-dismiss
- [ ] `lib/checkinScreen.source.test.ts` -- the one retarget, plus pins for both haptic call sites and no other `Haptics.` call
- [ ] `locales/en.json`, `fr.json`; `docs/decisions.md` (dated entry, newest first; recheck line citations); `sprint-status.yaml` (`34-9` to `review`, one `last_updated` line); one local commit with "34-9" in the subject

**Acceptance Criteria:**
- Given a screen reader on, when a subscriber scans online or offline, then "Checked in" with the time (and "Syncing" offline) is announced, the overlay stays at least 5 s or until tapped, and focus is on its title.
- Given no screen reader, when any scan happens, then timing, haptics and every visible state are exactly as in Story 34.8.
- Given `pnpm run typecheck`, `pnpm --filter @gymos/mobile test`, `pnpm run check:i18n`, mobile lint and `scripts/ci-local.sh --only static` and `--only unit`, then they pass, lint warnings not up (static may fail only on the known load-sensitive `scripts/landing-gate` timing tests; say so if it does).

## Implementation Notes

Orchestrator read: report checked against git (commit 4ed6eb98); built by a fresh subagent. Closed: the 32.8 deferral (focusElement uses AccessibilityInfo.sendAccessibilityEvent, no findNodeHandle; celebration/[milestoneId].tsx still uses findNodeHandle itself, noted). Departures from the spec text, both recorded in decisions.md: the successDismissMs retarget touched two source-test pins (the 2500 literal and the call-site line) not one; a 34.8 pin that said no alert roles are added was replaced because 34.9 makes every overlay an alert; checkinAnnouncement takes the previous event as a second argument so a repeat can return null; FocusRing gained an optional color prop; the offline Banner mounts only while the screen is focused. Risks for the device pass: iOS may cut an announcement short when focus moves right after announce, TalkBack may read the live region and the focus event as two utterances, the zIndex and measured-height layout of the new tree is untested visually. ci-local static fails only on 8 load-sensitive scripts/landing-gate timing tests; unit green. Per-story review skipped (lighter revamp cadence); the epic-end review follows.

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile test` -- expected: all pass, with the three new or extended test files
- `pnpm run typecheck`, `pnpm run check:i18n`, `pnpm --filter @gymos/mobile lint` -- expected: pass
- `bash scripts/ci-local.sh --only static` then `--only unit` -- expected: PASS per stage

**Manual checks (owner, Story 38.1):**
- VoiceOver on iOS and TalkBack on Android, English and French, Dark and Light: open Check In (hear the title and the camera label, "Scanning"), wait 15 s ("Move closer"), scan a wrong QR, an Active member's QR (hear "Checked in" and the time, the overlay stays), an Expired member's QR (denied overlay announced, focus on its title), a guest with no session (session-required overlay, the price and "Pay now" readable), then repeat offline in airplane mode.

## Closure review (2026-12-01)

Reviewed with the whole of Epic 34 (six independent reviewers over the combined diff of 34.1 to 34.9: Blind Hunter and Edge Case Hunter on the logic and on the screens, a Verification Gap reviewer and an Acceptance Auditor). No acceptance criterion hard-failed. Fixed in the epic review (docs/decisions.md, 2026-12-01): the iOS camera layer stays reachable behind a result overlay, the announcement decision is a tested pure plan that does not lose a reader switched on mid-state and does not say "Scanning" during the flash, physical left and right keys in the Check In files, a race in the flag store refresh, the celebration screen off the deprecated focus path, an exhaustive hero action switch, empty-string guards, a stray catalogue key, https-only logo addresses, integer streak weeks, a throwing launch listener, and the hero top space for an unmeasured height. Deliberately left and carried into deferred-work.md and Story 38.1: the old gaps of the frozen Check In scan flow, the Home branding retry, hook glue that only has source pins, FCFA-only payment rows, and the launch overlay hide timing. The full local CI run on 2eea6ea9 was not green for reasons outside this epic (landing-gate timing, layout and e2e timeouts under a host load above 20, and one pgtap test in code this epic did not touch); a clean full run on a quiet machine is required before any merge. Device checks are carried into Story 38.1, the measurements into Story 38.6.
