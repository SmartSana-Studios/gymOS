---
title: '34-5 Home redesign: header, gym identity, notices and the front-desk sheet (MA-09)'
type: 'feature'
created: '2026-12-01'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '101922fa1b072479ceaf99f5a2b858e568eab9af'
context:
  - '{project-root}/_bmad-output/planning-artifacts/epics-mobile-revamp.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-34-context.md'
  - '{project-root}/apps/mobile/AGENTS.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Home's header shows an unclipped raw `Image` and a hex-coloured bell badge, the notices are hand-drawn boxes with hex colours, the front-desk action is an OS alert, and the gym name and logo are re-fetched on every load.

**Approach:** Story 34.5 of `epics-mobile-revamp.md` is the source of truth for every acceptance criterion, including the four carried Epic 32 closure items it lists. Rebuild the header, the two notices and a new front-desk sheet from the shared Epic 32 components; take gym identity from the existing gym branding read; change no data behaviour.

## Boundaries & Constraints

**Always:** Header: `GymLogo` at 40 and the gym name (two lines before ellipsis) at the start, `BellBadge` bell and the 36 pt `Avatar` (no gym mark on it) at the end, using `start`/`end` offsets; bell and avatar hit areas at least 44 (iOS) and 48 (Android) with 8 between them. `BellBadge`: `inverse-surface` fill, `inverse-text` count in `caption`, at least 20 x 20, end-top corner, "9+" cap, the number in the bell's accessibility label; it shows at 0 (none), 3 and 12 (9+). Gym identity: extend the one existing `gyms` read in `hooks/use-gym-accent-color.tsx` and `lib/gymAccentCache.ts` to return `name` and `logo_url` with the colour (same RLS policy, no new query), keyed by gym id so another gym never shows the previous identity; remove the live name and logo read inside `use-home-data.ts` `loadHome` only if the cache covers the first paint (otherwise keep it and say why in the notes). Banners: both notices use `Banner` under the title row; pending (`pendingCheckInCount > 0`: `home.offlineSessionPending` for a charged member else `home.offlineSyncPending`) in warning tone; denial in info tone with a visible dismiss calling `dismissSessionDenials`, same copy except `home.sessionDeniedMore` becomes a plural message in `en.json` and `fr.json` ("+1 more", "+3 more"; "+1 autre", "+3 autres", no "(s)"); neither red. `FrontDeskSheet` opens on `BottomSheet` with the `info` glyph at 32, title "See the front desk" (`heading`), the existing `home.seeFrontDeskBody` unchanged, a "Show this at the desk" block with the gym name (and the 40 pt logo when present) and the member's name in `body-strong`, no payment method named, no member ID, one secondary "Close"; it opens only from the triggers the alert has today (the hero's See front desk action: expired member, grace or expiring member without Mobile Money, a gym that has not connected Mobile Money), needs no network; the `Alert.alert` call and the `home.seeFrontDeskTitle` key are removed. New keys in both catalogues, parity passes. No hex literal in the files touched (`OCCUPANCY_COLORS` stays until 34.6). Carried closure items, each closed or declined with a reason in `docs/decisions.md`: (1) the timer state machine of `Toast` (arm, pause, resume, close) moves into `lib/toastTiming.ts` with fake-timer tests (the reducer and `remainingAfterPause` already live there: move what is left, do not duplicate), `useToast()` outside a `ToastHost` is not silent in production (report it through the app's existing error reporting once, keep the dev warning), and the identical-message drop and the queue limit of three are stated in the story notes and tested; (2) Banner "Got it" is the tertiary `Button` or follows its rule (underline only under Increase Contrast, press feedback); (3) `GymLogo` does not latch hidden after one transient failure (a failed address is retried when the app returns to the foreground; the rule is a pure function with tests); (4) gym accent: a failed colour fetch is not cached as the platform accent for the whole session (retried on foreground), a sign-in to the same gym does not show the previous session's colour until the new fetch lands, and a colour with whitespace, `#RGB` shorthand or alpha is handled or rejected on purpose with tests naming the choice.

**Never:** Add a query or change an RLS policy. Touch `supabase/`. Change the hero (34.4), the blocks below it (34.6) or the check-in flow. Show red for a notice. Push. Start another story.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Bell badge | 0, 3, 12 unread | none, "3", "9+"; label carries the number | N/A |
| Long gym name | very long name | wraps to two lines then ellipsis, bell and avatar stay visible | N/A |
| No logo | null or failed address | no placeholder box | N/A |
| Another gym | switch gym | previous name, logo and colour never show | N/A |
| Denial notice | 1 and 3 extra denials | "+1 more" / "+3 more" (fr "+1 autre" / "+3 autres") | N/A |
| Front desk | hero action pressed offline | the sheet opens, no request | N/A |
| Colour fetch | fails, then app foregrounds | retried; not cached as platform accent for the session | N/A |
| Hex inputs | " #E0971F ", "#E91", "#E0971F80" | each handled or rejected as the notes say, tested | N/A |

</frozen-after-approval>

## Code Map

- `apps/mobile/src/components/home/HomeHeader.tsx` (raw `Image`, hex `#F87171`/`#0A0F17` badge), `HomeOfflineBanner.tsx` and `HomeDenialNotice.tsx` (hex boxes) -- rebuilt on `GymLogo`, `Avatar`, `Banner`; new `components/home/FrontDeskSheet.tsx` and `BellBadge.tsx`; reuse `components/ui/BottomSheet.tsx`, `SheetHeader.tsx`, `Banner.tsx`, `Button.tsx`.
- `apps/mobile/src/app/(tabs)/index.tsx` -- `handleSeeFrontDesk` (the `Alert.alert` at line 74) opens the sheet; keeps composition only. `lib/homeHero.ts` is read only.
- `apps/mobile/src/hooks/use-gym-accent-color.tsx` (`fetchGymPrimaryColour` reads `gyms.primary_color`), `lib/gymAccentCache.ts` (keyed cache, `selectGymHex`), `lib/accent.ts` (`normaliseHex`) -- extended; their tests (`gymAccentCache.test.ts`, `accent.test.ts`, `accent.source.test.ts`) stay green and grow.
- `apps/mobile/src/hooks/use-home-data.ts` -- `displayName`, `avatarUrl`, `gymName`, `gymLogoUrl` come from its `users` and `gyms` reads today (about lines 149 to 180).
- `apps/mobile/src/components/ui/Toast.tsx`, `lib/toastTiming.ts` (and test), `components/ui/Banner.tsx`, `GymLogo.tsx`, `lib/ui/structureSpec.ts` (`logoSource`), `lib/a11y.ts` -- the four closure items.
- `locales/en.json`, `fr.json` -- `home.sessionDeniedMore_one/_other`, front-desk sheet keys; remove `home.seeFrontDeskTitle`; `lib/voiceRules.test.ts` allowlist entries drop with removed keys.
- `lib/weeklyRing.source.test.ts` (`SCREEN_FILES`), `lib/homeView.source.test.ts` (component scan: the sheet and `BellBadge` are covered), `eslint/hex-allowlist.json` (entries for files now free of hex are removed; net never up).

## Tasks & Acceptance

**Execution:**
- [ ] `lib/gymAccentCache.ts`, `lib/accent.ts`, `hooks/use-gym-accent-color.tsx` and tests -- branding record (hex, name, logo), keyed by gym; closure item 4 with tests; show the keyed guard fails when removed
- [ ] `components/home/BellBadge.tsx`, `HomeHeader.tsx`, `HomeOfflineBanner.tsx`, `HomeDenialNotice.tsx`, `FrontDeskSheet.tsx`, `app/(tabs)/index.tsx`, `use-home-data.ts` -- build and wire; delete the alert
- [ ] `components/ui/Toast.tsx`, `lib/toastTiming.ts` and test, `Banner.tsx`, `GymLogo.tsx` -- closure items 1 to 3 with tests, or declined with a reason
- [ ] `locales/en.json`, `fr.json`, allowlists and source tests -- keys, parity, retargets, never weakened
- [ ] `docs/decisions.md` (dated entry, newest first; recheck line citations), `sprint-status.yaml` (`34-5` to `review`, one `last_updated` line), one local commit with "34-5" in the subject

**Acceptance Criteria:**
- Given Home, when the header renders for 0, 3 and 12 unread and a long gym name, then it is as above and nothing is cut off at 200% font scale.
- Given the pending banner or the denial notice, when shown, then both are `Banner`s, neither red, and "Got it" clears the denials as today.
- Given `pnpm run typecheck`, `pnpm --filter @gymos/mobile test`, `pnpm run check:i18n`, mobile lint and `scripts/ci-local.sh --only static` and `--only unit`, then they pass, lint warnings not up.

## Implementation Notes

Orchestrator read: the subagent's report checked against git (clean tree, commit 686501b6); built by a fresh subagent. For the owner: the Home header takes name and logo only from the cached gyms read, so if that read fails while the rest of Home loads, the header has no name or logo until the app returns to the foreground (the old live read would have shown them); Banner 'Got it' keeps the tone's text colour (the Button tertiary look fails 4.26:1 on light tints) and follows the tertiary rule through textActionLook; epic32Review.source.test.ts pin on the old denial box retargeted to the Banner. French strings need a native read: '+1 autre', '+3 autres', the front-desk sheet title and desk block ('Voir l'accueil' collides with the Home tab label 'Accueil'), 'Notifications, 3 non lues'. Per-story review skipped (lighter revamp cadence). Device checks move to Story 38.1.

Full reasoning is in the 2026-12-01 Story 34.5 entry of `docs/decisions.md`. In short:

- **Gym identity.** `useGymBranding()` (from the one `gyms` read, now `primary_color, name, logo_url`, keyed by gym id) feeds `use-home-data.ts`; the name and logo read in `loadHome` is removed because the cache read starts before Home mounts and lands no later than the old read did. Cost: a failed branding read leaves the header without name or logo until the next foreground return.
- **Closure 4 (accent).** A failed read is not cached and is retried on foreground; the provider's remembered result is stamped with the cache generation, so a same-gym sign-in does not show the previous session's colour; `normaliseHex` trims, expands `#RGB` and rejects alpha (tests in `accent.test.ts` name each choice). Both selection guards are shown to fail when removed (gym check and generation check).
- **Closure 1 (Toast).** `createToastTimer` (arm, pause, resume, cancel) in `lib/toastTiming.ts` with fake-timer tests; `Toast.tsx` has no timer. Outside a host `useToast().show` reports once via Sentry and keeps the dev warning. Identical-message drop: equal to the visible message or to the last waiting one (same text and kind); at most 3 wait behind the visible one, oldest dropped first. Both tested.
- **Closure 2 (Banner).** Not a `Button` (its accent text colour fails 4.5:1 on the light tints); follows the tertiary rule through `textActionLook` (underline only under Increase Contrast, press feedback).
- **Closure 3 (GymLogo).** A failed address is cleared on a foreground return (`isForegroundReturn`).
- **Beside the named files.** One review pin in `epic32Review.source.test.ts` (the hand-drawn denial box's border) is retargeted to the Banner; `home.sessionDeniedGotIt` is removed with the box; `hex-allowlist.json` loses two entries. The sheet takes no `returnFocusRef` (the hero button exposes no ref).

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile test` -- expected: all pass, with the cache, accent, toast timing and Home source tests extended
- `pnpm run typecheck`, `pnpm run check:i18n`, `pnpm --filter @gymos/mobile lint` -- expected: pass
- `bash scripts/ci-local.sh --only static` then `--only unit` -- expected: PASS per stage

**Manual checks (owner, Story 38.1):**
- Dark and Light, English and French: header with a very pale and a very dark gym colour and a long gym name; bell badge at 0, 3 and 12; front-desk sheet from an expired member and from a gym without Mobile Money; pending banner after an airplane-mode check-in; after switching gym no previous gym name or logo shows.

## Closure review (2026-12-01)

Reviewed with the whole of Epic 34 (six independent reviewers over the combined diff of 34.1 to 34.9: Blind Hunter and Edge Case Hunter on the logic and on the screens, a Verification Gap reviewer and an Acceptance Auditor). No acceptance criterion hard-failed. Fixed in the epic review (docs/decisions.md, 2026-12-01): the iOS camera layer stays reachable behind a result overlay, the announcement decision is a tested pure plan that does not lose a reader switched on mid-state and does not say "Scanning" during the flash, physical left and right keys in the Check In files, a race in the flag store refresh, the celebration screen off the deprecated focus path, an exhaustive hero action switch, empty-string guards, a stray catalogue key, https-only logo addresses, integer streak weeks, a throwing launch listener, and the hero top space for an unmeasured height. Deliberately left and carried into deferred-work.md and Story 38.1: the old gaps of the frozen Check In scan flow, the Home branding retry, hook glue that only has source pins, FCFA-only payment rows, and the launch overlay hide timing. The full local CI run on 2eea6ea9 was not green for reasons outside this epic (landing-gate timing, layout and e2e timeouts under a host load above 20, and one pgtap test in code this epic did not touch); a clean full run on a quiet machine is required before any merge. Device checks are carried into Story 38.1, the measurements into Story 38.6.
