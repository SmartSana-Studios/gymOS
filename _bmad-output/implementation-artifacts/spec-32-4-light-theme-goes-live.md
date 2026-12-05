---
title: '32-4 Light theme goes live: scheme provider, status palettes, elevation, fixed-dark surfaces'
type: 'feature'
created: '2026-11-28'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '98530b62bd89cfeeea33c1607650699d05fbba46'
context:
  - '{project-root}/_bmad-output/planning-artifacts/epics-mobile-revamp.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-32-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The member app is dark only: `useTheme()` returns one fixed theme, status colours are dark-tuned hex in three lookup files, `Card` draws a black shadow, the share image background is a literal, and the navigation chrome is forced to `DarkTheme`. The light set exists as tokens (Story 32.2) but nothing serves it.

**Approach:** Story 32.4 of `epics-mobile-revamp.md` is the source of truth for the acceptance criteria. This session adds a scheme provider with a nested `ThemeScope`, makes `useTheme()` read the scheme in force (the device's until Story 32.5), builds the navigation theme and status bar from tokens, sets the native root view colour, turns the three status lookup tables into role maps with a state registry and the red rule as data, gives `Card` and `IconChip` token-based looks, puts the share image in a dark scope, and adds the theme toggle with Colour, Status and Elevation sections to the dev check page. English and French only. The owner's device look is left to the owner.

## Boundaries & Constraints

**Always:** Presentation only; no behaviour changes in check-in, payments, streaks or auth. Context values and resolved themes are precomputed and frozen, so the provider causes no extra re-render (the performance reference phone is the weakest supported one, owner decision 2026-11-28). No new hex outside `tokens.ts`. No new font, asset or dependency (`expo-system-ui` and `expo-status-bar` were already installed). Consumer-screen edits are lookup lines only.

**Never:** Start another story; build the theme preference store or the Profile control (Story 32.5); change gym accent adjustment (Story 32.6); push; restyle a screen; edit Story 32.1 or 32.2 test intent (the one touch is two 32.2 `use-theme` tests that assumed a hook callable outside React, replaced by one source test, listed below).

</frozen-after-approval>

## Spec Approval

Owner pre-approved the fast path (no taste questions, owner not available). Treated as approved at planning time. Per-story review subagents (step-04) are skipped under the revamp's lighter working cadence; the proof is the story's own tests, mobile test, typecheck, i18n check, mobile lint, `ci-local --only static` and `--only unit`.

## Code Map

- `apps/mobile/src/lib/theme-context.tsx` -- new. `SchemeProvider` (device scheme, unknown resolves to dark), `ThemeScope`, `useScheme`. One frozen value per scheme, no `useMemo`.
- `apps/mobile/src/lib/themeResolve.ts` -- adds `resolveDeviceScheme`.
- `apps/mobile/src/hooks/use-theme.ts` -- `resolveTheme(useScheme())`; `hooks/use-color-scheme.ts` untouched (the provider reads RN's through it).
- `apps/mobile/src/lib/navTheme.ts` -- new, pure. `buildNavigationThemes(fonts)`, `statusBarStyleFor`.
- `apps/mobile/src/app/_layout.tsx` -- `SchemeProvider` above `RootNavigator`; `ThemedChrome` (navigation theme, `StatusBar`, `SystemUI.setBackgroundColorAsync`).
- `apps/mobile/src/constants/status-roles.ts` -- new. `STATE_ROLE` registry, `DANGER_STATES`, `NEVER_DANGER_STATES`, `badgeColors`, `chipColors` (cached per colour set).
- `constants/subscription-status.ts`, `payment-status.ts`, `info-status.ts` -- hold roles, no hex.
- `components/ui/IconChip.tsx` (roles), `components/ui/Card.tsx` + new `lib/cardLook.ts` (token elevation), `components/ShareImageHost.tsx` (dark `ThemeScope`), `lib/shareImage.ts` (`SHARE_BACKGROUND` is the `background-dark` token).
- Lookup-line consumers: `(tabs)/index.tsx`, `(tabs)/classes/index.tsx`, `(tabs)/history/index.tsx`, `(tabs)/checkin.tsx` (two `INFO_STATUS.solid` lines, the one `StatusBar` line and its import, one `useTheme` line), `plan.tsx`, `progress/index.tsx`, `components/GoalRing.tsx` and its three users of `WARNING_COLOR` (`CalendarDayCell.tsx`, `AtRiskHint.tsx`, `WeeklyRingCard.tsx`).
- `apps/mobile/src/app/dev/design-check.tsx` -- theme toggle, Colour, Status, Elevation.
- `apps/mobile/eslint/hex-allowlist.json` -- six entries removed (32 to 26 files).
- Tests: `constants/status-roles.test.ts`, `lib/cardLook.test.ts`, `lib/scheme.test.ts`, additions to `lib/designCheck.source.test.ts`, two tests in `lib/themeResolve.test.ts` replaced by one.

## Tasks & Acceptance

**Execution:**
- [x] Scheme provider, `ThemeScope`, `useTheme` reads the scheme, root layout wiring, navigation theme from tokens, status bar, native root colour -- group 1
- [x] Check In keeps a light status bar while focused (one `StatusBar` line) -- group 1
- [x] `status-roles.ts` registry, red rule as tests, three lookup files hold roles, `IconChip` from roles, consumers' lookup lines -- group 2
- [x] `Card` elevation from tokens, no `rgba` literal, `cardLook` tests -- group 3
- [x] Share image in a dark `ThemeScope`, `SHARE_BACKGROUND` token, `app.json` drift test -- group 4
- [x] Design check page: toggle, Colour, Status, Elevation -- group 5
- [x] Allowlist ratchet (six entries removed), proof commands -- group 6

**Acceptance Criteria:**
- Given the device scheme changes, then `useTheme()` consumers read the other set; unknown resolves to dark; the navigation theme and status bar follow it (provider wiring pinned by source tests; the live switch is the owner's device check).
- Given the registry, then `danger` appears for exactly the eight red states and none of the never-red states (shown by changing `offline` to `danger`: three tests failed, reverted).
- Given a light raised card, then it is white with the two-layer token shadow and no border; dark raised is `surface-raised` with a hairline and no shadow.
- Given `app.json`, then the splash colour equals `background-dark` and the Android adaptive icon colour equals `brand-navy`.

## Implementation Notes

**What changed.** New: `lib/theme-context.tsx`, `lib/navTheme.ts`, `lib/cardLook.ts`, `constants/status-roles.ts`, three test files. Changed: the files listed in the Code Map. No asset, font or dependency added, so install size is unchanged.

**Counts found at story time (code, not story text).**
- Consumers of the three tables: 6 screens plus `GoalRing` (and its `WARNING_COLOR` users); `(tabs)/history/payment/[id].tsx` is in the story's list but reads none of the three tables, so it was not edited. `ThemedText`-style usages untouched.
- Mobile suite: 51 files and 1435 tests before, 54 files and 1465 after. Mobile lint: 75 warnings, 0 errors, before and after. Hex allowlist: 32 files before, 26 after (`info-status`, `payment-status`, `subscription-status`, `Card`, `IconChip`, `shareImage`).

**Differences from the story text.**
- `GoalRing.tsx` exported `SUCCESS_COLOR` and `WARNING_COLOR` as module constants from the old hex. A module constant cannot follow the theme, so both exports are removed and `GoalRing`, `CalendarDayCell`, `AtRiskHint` and `WeeklyRingCard` read `theme.colors.status.*` (three files beyond the story's list; lookup lines only). Warning text and glyphs use `warning.text`; the at-risk outlines use `warning.fill` as the spine says.
- `Home` also had two `'#4ADE80'` literals for the sessions line; they now read `success.text` (same lookup kind). The occupancy colours stay (allowlist, Story 35.x).
- Status chips have no visible border (the spine gives none): the chip border colour is the tint colour, so layout is unchanged.
- Check In: `StatusBar` is rendered only while the tab is focused (`isFocused`, already in the file), because tab screens stay mounted and an unconditional line would keep light icons on the other tabs in light. It also needed the `expo-status-bar` import, a `useTheme` import and one line for the overlay fill (the two `INFO_STATUS.solid` lookups), so the file has more than one edit.
- `info` overlay fill changes from `#1D4ED8` to the token `#3B82F6` (dark), as the spine's `status-info-fill`; the overlay's white label on it is not changed here (the overlay is restyled in its screen story), so its contrast is below the spine's `on-fill` pairing until then. Flagged for the owner's look.
- Two 32.2 tests in `themeResolve.test.ts` called `useTheme()` outside React and read `const darkTheme`; `useTheme` is now a hook over context, so they are replaced by one source test pinning `return resolveTheme(useScheme());`. The same-reference guarantee is still tested on `resolveTheme` itself.
- Card in light uses `boxShadow`, which React Native draws from Android 9; on Android 7 and 8 (below API 28, the support floor) a native `elevation: 3` stands in.
- `hooks/use-color-scheme.ts` is not edited; the provider reads it as it is. The "pressed row is a `surface` background" rule of AC 3 has no component yet (list row is Story 32.11), so nothing pins it here.

**Not verified.** The owner's device check (both themes, English: switch the phone between light and dark and look at the check page, Home and Profile; Check In's status bar stays light; no wrong-colour flash on keyboard open). Whether `SystemUI.setBackgroundColorAsync` in an effect shows a wrong first frame on a cold start in the other theme (the native splash covers it, not seen). That RN 0.88's `boxShadow` renders the light raised card on iOS and Android 9+ and elevation on Android 7. `ThemedChrome` and `ThemeScope` render paths have no component test (no renderer). A light device shows part-converted screens until Story 38.3 (hex on the allowlist: check-in overlays, Home occupancy, the hand-rolled toasts); the owner should not review before Epic 38.

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile test`, `pnpm run typecheck`, `pnpm run check:i18n`, `pnpm --filter @gymos/mobile lint` -- expected: pass
- `bash scripts/ci-local.sh --only static`, `--only unit` -- expected: pass

**Manual checks:**
- Owner: device check above.

## Closure review (2026-11-30)

Reviewed with the whole epic. Fixed: the Check In info overlay used a fixed white label on the dark info fill (3.68:1, under 4.5); it now uses the role's on-fill colour (5.7:1 dark, white on the light fill). The Home denial notice has a visible border (info fill on info tint). Recorded: the checkin.tsx edit goes beyond the one added line the story allowed (the focused-only status bar line needs the hook and the import); the design check Colour section lists 12 roles and measures against the background only (a dev page, accepted). Release gate, not a defect: light follows the device from this story while about 30 screens stay dark-tuned until Story 38.3, so the branch must not reach master or a store build before Epic 38. The owner device check listed above is taken once, in the epic's real-phone pass (docs/decisions.md, 2026-11-30); it is not a condition for this status.
