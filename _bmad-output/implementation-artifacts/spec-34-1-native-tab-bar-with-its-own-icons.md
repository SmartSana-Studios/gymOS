---
title: '34-1 Native tab bar with its own icons'
type: 'feature'
created: '2026-11-30'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: 'f9907d5210b86642f0d54bdf77e6df3431c5746c'
context:
  - '{project-root}/_bmad-output/planning-artifacts/epics-mobile-revamp.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-34-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The bar still wears starter parts: English literals for four labels, a starter `home` and `explore` PNG, SF and Material symbols for the other three icons, a selected tint of `theme.text` and an indicator of the raw gym colour (no contrast guarantee, no Fill icon for the selected tab).

**Approach:** Story 34.1 of `epics-mobile-revamp.md` is the source of truth. Keep the OS native bar (`expo-router/unstable-native-tabs`), five tabs, no badge. Draw ten Phosphor PNG template images (Regular and Fill), take labels from the catalogues, and compute every colour in a pure, tested `resolveTabBarStyle` from the theme tokens and the adjusted gym accent roles.

## Boundaries & Constraints

**Always:** Five triggers in this order: `index` (`house`), `checkin` (`scan`), `classes` (`calendar-blank`), `streak` (`flame`), `profile` (`user`); each has `{ default: Regular, selected: Fill }` icons, `renderingMode="template"` and an accessibility label equal to its label. Bar background is `surface`, opaque. Unselected icon and label `text-secondary`; labels in the `tab-label` style, not uppercase. iOS selected icon `accent-fill`, selected label `accent-text`; Android indicator `accent-fill`, selected icon `on-accent`, selected label `accent-text`, all five labels shown. No hex literal in the component. Labels: new keys `tabs.home`, `tabs.checkIn`, `tabs.classes`, `tabs.profile` in both catalogues (French "Accueil", "Check-in", "Cours", "Profil"); Streak keeps `engage.streak.tab`. Label budget is 8 characters. The same ten PNGs come from the pinned `@phosphor-icons/core` (24 pt at 1x, 2x, 3x). The bar still redraws on a theme or language change without remounting the navigator. `BottomTabInset` stays.

**Never:** Custom bar shape, raised centre button, per-tab components, hidden tab, badge or dot, blur or `minimizeBehavior`. Add a repo dependency or touch the lockfile (the pnpm store holds `sharp` for Next; use it from a temporary script, or any local rasteriser; if none works, STOP and report). Edit `(tabs)/_layout.tsx`, `use-session.tsx` or any service. Push. Start another story.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Contrast | platform accent plus the ten `ACCENT_FIXTURES`, Dark and Light | label on `surface` at least 4.5:1, icon and indicator at least 3:1, Android icon on indicator at least 4.5:1 | the test names the failing colour |
| No accent | gym colour missing or malformed | the platform accent, adjusted like any other | N/A |
| Unsupported role | a request for a badge colour | `resolveTabBarStyle` returns nothing for it | N/A |
| Leftovers | repo search for `explore.png`, `tabIcons/home`, `sf=`, `md=` in the tab files | nothing found | N/A |

</frozen-after-approval>

## Code Map

- `apps/mobile/src/components/app-tabs.tsx` -- the five triggers; spreads `resolveTabBarStyle(theme tokens, useAccent())`; today `backgroundColor={theme.surface}`, `indicatorColor={accent}`, `labelStyle` selected `theme.text`.
- `apps/mobile/src/components/app-tabs.web.tsx` -- web variant, English literals to the same `tabs.*` keys; `TabButton` uses `useGymAccentColor` and `getContrastTextColor`, may move to `useAccent()` roles.
- `apps/mobile/src/lib/tabBarStyle.ts` and `.test.ts` -- new, pure. Reuse `useAccent()` (`hooks/use-gym-accent-color.tsx`, returns `fill`, `text`, `onAccent`), `useTheme()` (`hooks/use-theme.ts`), `resolveColors` (`lib/themeResolve.ts`), `contrastRatio` (`lib/color-contrast.ts`), `createAccentResolver` and `ACCENT_FIXTURES` (`lib/accent.ts`, `lib/accentFixtures.ts`), the `tab-label` text style in `constants/typography.ts`.
- `apps/mobile/node_modules/expo-router/build/native-tabs/types.d.ts` -- the props that exist: `iconColor` and `labelStyle` take `{ default, selected }`, plus `tintColor`, `indicatorColor`, `labelVisibilityMode`, `blurEffect`, `selectedIconColor`; read it before choosing which carry the iOS and Android roles.
- `apps/mobile/assets/images/tabIcons/` -- delete `home*.png`, `explore*.png`; add ten pairs (`house.png`, `house-fill.png`, and so on, each with `@2x`, `@3x`).
- `apps/mobile/src/constants/iconPaths.ts`, `scripts/icons/generate-icons.mjs`, `src/constants/icons.test.ts` -- the 46 Fill paths nothing draws yet; the Fill glyphs of these five tabs are drawn by the bar, so none to drop unless the implementer finds another unused set.
- `apps/mobile/src/lib/starterLeftovers.test.ts` -- lists the explore PNGs and `tabIcons/explore.png` under `UNTIL_EPIC_34` and asserts them; update both to the new truth (the explore files gone, the file still lists the splash items for 34.2).
- `apps/mobile/src/locales/en.json`, `fr.json` -- new `tabs` object.
- `docs/decisions.md` -- dated entry first (newest first), then recheck any line citations elsewhere in the file.

## Tasks & Acceptance

**Execution:**
- [ ] `docs/decisions.md` -- entry: OS native bar kept via `unstable-native-tabs`, no custom shape, no raised centre button, no per-tab components, five tabs, Streak never hidden, no dot or badge; what the two platforms can and cannot do with the Fill swap and a separate label tint; the chosen PNG route (Android drawables only if PNG fails on a device)
- [ ] `src/lib/tabBarStyle.ts`, `tabBarStyle.test.ts` -- pure resolver and the contrast matrix above for both themes and all ten fixtures plus the platform accent; asserts no badge colour exists; run it once against a deliberately bad accent to show it can fail
- [ ] `assets/images/tabIcons/` -- ten pairs exported from `@phosphor-icons/core` (black on transparent), old starter files deleted
- [ ] `src/components/app-tabs.tsx`, `app-tabs.web.tsx` -- five triggers per the Always rules, labels from `t()`, no `sf=`/`md=`, no hex
- [ ] `src/locales/en.json`, `fr.json` -- `tabs.*` keys; `pnpm run check:i18n` passes
- [ ] `src/lib/starterLeftovers.test.ts` -- updated as above
- [ ] Epic 32 closure items: (1) tab switch fade under Reduce Motion: look for a native-tabs or `react-native-screens` option; if none exists, decline with the reason in `decisions.md`; (2) Fill glyphs: used by the selected tab, recorded
- [ ] `sprint-status.yaml` (`34-1` and `epic-34` to `in-progress`, then `review`, one `last_updated` line), one local commit with "34-1" in the subject

**Acceptance Criteria:**
- Given the bar, when it renders in Dark or Light with any gym colour, then the five labels and icons are as the Always rules say and the contrast test passes.
- Given a theme or language change, when the member switches it in Profile, then the bar redraws with no change of active tab (by construction: props only, no key change).
- Given the repo, when `pnpm run typecheck`, `pnpm --filter @gymos/mobile test`, `pnpm run check:i18n`, mobile lint and `scripts/ci-local.sh --only static` and `--only unit` run, then they pass, lint warnings unchanged.

## Implementation Notes

Built by a fresh subagent from this spec (commit 84f909c5), then read against the diff by the orchestrator. `resolveTabBarStyle(colors, accent, platform)` returns the NativeTabs props; "returns nothing for a badge role" is the separate `tabBarColor(style, role)`. `engagementGate.test.ts` (Story 31.4 tab-bar source test) was updated to the new literals; `packages/types/src/analytics.ts` lost a stale decisions.md line citation. The Reduce Motion tab fade is declined (no transition option in expo-router 58 or react-native-screens 4.30), recorded in decisions.md. iOS 26 draws the bar background itself, so the contrast figures hold for the opaque case only. The new PNGs total about 12 KB against the six removed; `perf/baseline.json` plannedDeltas was not updated (not in the spec): Story 38.6 adds it. Per-story review skipped (lighter revamp cadence). Device checks move to Story 38.1.

## Spec Change Log

## Review Triage Log

## Design Notes

The fill versus regular swap and the separate label tint depend on what the native bar accepts per platform; if one platform cannot do one of them, build what it can, record the rest in `decisions.md`, and keep the contrast test honest for what is actually drawn.

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile test` -- expected: all pass, including `tabBarStyle.test.ts`
- `pnpm run typecheck`, `pnpm run check:i18n`, `pnpm --filter @gymos/mobile lint` -- expected: pass
- `bash scripts/ci-local.sh --only static` then `--only unit` -- expected: PASS per stage
- `npx expo export --platform android` from `apps/mobile` -- expected: bundles (the new PNGs resolve)

**Manual checks (owner, native build only, moved to Story 38.1):**
- Dark and Light, English and French, on a 360 dp Android phone at 200% font: five icons and labels visible, not clipped; the selected tab shows the Fill icon; re-tapping the active tab scrolls to top; the French "Check-in" fits.

## Closure review (2026-12-01)

Reviewed with the whole of Epic 34 (six independent reviewers over the combined diff of 34.1 to 34.9: Blind Hunter and Edge Case Hunter on the logic and on the screens, a Verification Gap reviewer and an Acceptance Auditor). No acceptance criterion hard-failed. Fixed in the epic review (docs/decisions.md, 2026-12-01): the iOS camera layer stays reachable behind a result overlay, the announcement decision is a tested pure plan that does not lose a reader switched on mid-state and does not say "Scanning" during the flash, physical left and right keys in the Check In files, a race in the flag store refresh, the celebration screen off the deprecated focus path, an exhaustive hero action switch, empty-string guards, a stray catalogue key, https-only logo addresses, integer streak weeks, a throwing launch listener, and the hero top space for an unmeasured height. Deliberately left and carried into deferred-work.md and Story 38.1: the old gaps of the frozen Check In scan flow, the Home branding retry, hook glue that only has source pins, FCFA-only payment rows, and the launch overlay hide timing. The full local CI run on 2eea6ea9 was not green for reasons outside this epic (landing-gate timing, layout and e2e timeouts under a host load above 20, and one pgtap test in code this epic did not touch); a clean full run on a quiet machine is required before any merge. Device checks are carried into Story 38.1, the measurements into Story 38.6.
