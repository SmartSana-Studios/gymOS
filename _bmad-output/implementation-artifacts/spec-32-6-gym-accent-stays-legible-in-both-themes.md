---
title: '32-6 Gym accent stays legible in both themes'
type: 'feature'
created: '2026-11-28'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: 'e6702fdedeeb3c05ccaea8c98a0eb088b0eaecd3'
context:
  - '{project-root}/_bmad-output/planning-artifacts/epics-mobile-revamp.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-32-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** A gym owner can pick any colour (the dashboard only checks six hex digits), and the member app shows it raw: a very pale colour on the light theme or a very dark one on the dark theme makes buttons and text hard or impossible to read. The label colour is a YIQ guess, and the fetched colour is cached in one module variable that is not keyed by gym.

**Approach:** Story 32.6 of `epics-mobile-revamp.md` is the source of truth for the acceptance criteria. This session adds the pure OKLCH adjustment (`lib/accent.ts`, a port of the UX folder's `accent_test.py` checked against its ten-colour output), a memo per (colour, scheme), a gym-keyed in-memory cache cleared at sign-out, `useAccent()` beside the unchanged-string `useGymAccentColor()`, the white-or-black-by-contrast rule in `getContrastTextColor`, the provider at the root enabled only when fully onboarded, an Accent section on the design check page, and the decisions entry. English and French only (no string added). The owner's device look is left to the owner.

## Boundaries & Constraints

**Always:** This is one of the two accepted logic changes of Epic 32; nothing else in check-in, payments, auth or streaks changes, and the branding fetch semantics stay (one fetch per gym per app session, a failure is the platform accent). The adjustment is pure maths computed once per (colour, scheme) and memoised; nothing heavy per render (the performance reference phone is the weakest supported one, owner decision 2026-11-28). No new dependency (OKLCH inline). No new hex outside `tokens.ts`; the allowlist can only shrink.

**Never:** Start another story; add a persisted branding cache; let status, headings, borders, list or notification icons, avatars, the focus ring or occupancy take the accent; restyle the tab bar (34.1) or move `IconChip` off the accent tint (35 to 37); build the dashboard preview of the adjusted colour (UX-DR186); push.

</frozen-after-approval>

## Spec Approval

Owner pre-approved the fast path (no taste questions, owner not available). Treated as approved at planning time. Per-story review subagents (step-04) are skipped under the revamp's lighter working cadence; the proof is the story's own tests, mobile test, typecheck, i18n check, mobile lint, `ci-local --only static` and `--only unit`.

## Code Map

- `apps/mobile/src/lib/accent.ts` -- new, pure. `adjustAccent`, `accentMutedOver`, `lowestContrast`, `normaliseHex`, `createAccentResolver` (memo by colour and scheme, injectable compute), `resolveAccent`.
- `apps/mobile/src/lib/gymAccentCache.ts` -- new, pure. `createGymAccentCache(fetch)`: `peek`, `load`, `clear`; keyed by gym id, in flight shared, a fetch landing after `clear()` is dropped.
- `apps/mobile/src/lib/accentFixtures.ts` -- new. The ten fixture colours as numbers (no hex literal outside tokens) for the design check page.
- `apps/mobile/src/lib/color-contrast.ts` -- `getContrastTextColor` is white-or-black by higher contrast (tie white); pure black and white come from the `scanner-ground` and `scanner-frame` tokens; allowlist entry removed.
- `apps/mobile/src/hooks/use-gym-accent-color.tsx` -- context holds the raw hex or null; keyed cache from `gymAccentCache`; `enabled` prop; clears on session end; `useAccent()` new; `useGymAccentColor()` returns the adjusted `fill` string.
- `apps/mobile/src/app/_layout.tsx` -- `RootNavigator` wraps its `Stack` in `<GymAccentColorProvider enabled={isFullyOnboarded}>` (the block is re-indented, nothing else changes).
- `apps/mobile/src/app/dev/design-check.tsx` -- Accent section: ten fixtures plus a field for your own colour, dark and light side by side, with a primary button, selected chip, switch, progress bar and tab bar sample and the ratios.
- `apps/mobile/eslint/hex-allowlist.json` -- 26 files to 25.
- `apps/mobile/src/lib/test-node-shims.d.ts` -- `existsSync` declared for the source test.
- `docs/decisions.md` -- dated entry (algorithm, fixtures, keyed cache, no 24 h cache, honest cost).
- Not changed: `Button.tsx`, `SegmentedControl.tsx`, `app-tabs.tsx` and the other 24 `useGymAccentColor` importers (the string return and the contrast rule reach them); `engagementGate.test.ts`.
- Tests: `lib/accent.test.ts` (63), `lib/gymAccentCache.test.ts` (7), `lib/accent.source.test.ts` (11), all new.

## Tasks & Acceptance

**Execution:**
- [x] `lib/accent.ts` and `accent.test.ts`: the algorithm, the 20 script lines (hex exact, ratios to two decimals), the DESIGN.md rows, the tab bar figures against the `surface` bar, property tests over 4,096 colours -- AC 1, 2
- [x] `getContrastTextColor` rule change with a test over the fixtures -- AC 3
- [x] Gym-keyed cache, clear at session end, memo counted over many renders and a theme change, `useAccent()`, string `useGymAccentColor()` -- AC 3
- [x] Root provider enabled only when fully onboarded, three routes with none now covered, existing wrappers kept -- AC 4
- [x] Source test: status lookups and shared components import no accent hook -- AC 5
- [x] Design check Accent section, decisions entry -- AC 5, 6
- [x] Proof commands -- AC 6

**Acceptance Criteria:**
- Given the ten fixtures in both themes, then every fill and text hex and every ratio to two decimals equals the UX script's output, including `#12122E` dark `#6D7093` (3.02) / `#8A8EB2` (4.53) / white (4.78) and `#FFF3B0` light `#978B4B` (3.00) / `#796D2D` (4.55) / black (6.11).
- Given any of 4,096 seeded colours in either theme, then fill is at least 3:1, text at least 4.5:1, on-accent at least 4.58:1 on the fill, text is not weaker than fill and a second pass changes nothing.
- Given two gyms on one phone, then the second gym's colour is fetched and the first is not shown; given sign-out, then the cache is empty.
- Given the same colour and theme rendered thousands of times, then the adjustment ran once.

## Implementation Notes

**What changed.** New: `lib/accent.ts`, `lib/gymAccentCache.ts`, `lib/accentFixtures.ts`, the three test files. Changed: the files in the Code Map. No asset, font, string or dependency added, so install size and i18n are unchanged (`check:i18n` 610 keys in parity).

**Counts found at story time (code, not story text).** `useGymAccentColor` is imported by 24 files (the story said 24 callers: confirmed); `getContrastTextColor` is called from 10 files (including Button, SegmentedControl, IconChip, CalendarDayCell, CalendarPanel, classes, profile and app-tabs.web). 10 route files and the tabs layout carried their own `GymAccentColorProvider` (kept); the three routes with none were `notifications.tsx`, `progress/entries.tsx` and `progress/photo/[id].tsx` (confirmed). Mobile suite 55 files and 1495 tests before; 58 files and 1576 after (81 new). Mobile lint 75 warnings and 0 errors before and after. Hex allowlist 26 to 25 files (`color-contrast.ts` lost its last literals).

**Differences from the story text.**
- The 24 h branding cache is not in the code (confirmed by reading `use-gym-accent-color.tsx`: session-lifetime, no TTL); recorded in `docs/decisions.md`, nothing persisted.
- AC 5 says no status-bearing component imports `use-gym-accent-color`, but `IconChip` does today, for its `accent` tint (earned badge, streak flame and ring chip, about ten call sites). Removing it would restyle those screens, which later epics own. The source test therefore pins the real contract: the lookups and shared components that exist import no accent hook (checked when the later files appear), and `IconChip` reads the accent only inside its `accent` branch.
- `Button.tsx` is not edited: it already calls `getContrastTextColor(accent)`, which is now the new rule, and its `accentColor` override has no caller.
- `getContrastTextColor` returns `string` (it was the literal union `'#000000' | '#FFFFFF'`) so `color-contrast.ts` holds no hex literal; black and white come from the theme-invariant `scanner-ground` and `scanner-frame` tokens because DESIGN.md names no pure black or white token and `tokens.test.ts` forbids extras.
- The fixture colours reach the design check page as numbers in `lib/accentFixtures.ts` (a hex string would break the hex lint outside a test file); `accent.test.ts` pins them to the script's table.
- The `text` step has a guard (a text weaker than the fill takes the fill); it never fired over the ten fixtures or the 8,192 property cases, so the output is exactly the script's.
- `test-node-shims.d.ts` (a 32.4-era shared file) gained `existsSync`.
- Behaviour that follows from the story and is visible: the platform accent now adjusts in light everywhere (a Button on onboarding in light is `#BC7C06` with black text, not `#E0971F`); a mid blue such as `#1E88E5` gets black text where YIQ gave white. The tab bar and `IconChip` keep their current wiring and read the adjusted `fill`.
- Cross-gym reproduction: the story says not reproduced on a device; not reproduced here either (no renderer), the keyed cache is proved at module level.

**Not verified.** No device: the design check page's Accent section in both themes, a very pale and a very dark gym colour on Home, Streak and Profile, status colours unchanged, the accent following a sign-out of one gym and into another; that the root provider around the `Stack` does not disturb expo-router (typecheck and source pins only; no component test, no renderer). The `signedOut` clear and the provider's fetch effect are pinned by source, not run.

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile test`, `pnpm run typecheck`, `pnpm run check:i18n`, `pnpm --filter @gymos/mobile lint` -- expected: pass
- `bash scripts/ci-local.sh --only static`, `--only unit` -- expected: pass

**Manual checks:**
- Owner, both themes, English: design check page, Accent section (ten fixtures and your own colour: button, chip, switch, bar and tab sample all legible); then set the gym colour in the dashboard Settings to a very pale and a very dark colour in turn and look at Home, Streak and Profile; sign out of one gym and into another and see the accent follow.

## Closure review (2026-11-30)

Reviewed with the whole epic. Fixed: the provider's guard against another gym's colour is now selectGymHex, tested over gym A then gym B. Deferred to Story 34.5 (gym identity header): a failed colour fetch is cached as the platform accent for the session (unchanged behaviour); the colour just fetched is not cleared at sign-out (a same-gym sign-in shows it until the new fetch lands); a gym colour with surrounding whitespace, #RGB shorthand or alpha falls back to the platform accent. Deferrals are in deferred-work.md under "epic 32 closure code review (2026-11-30)", each naming the story that closes it. The owner device check listed above is taken once, in the epic's real-phone pass (docs/decisions.md, 2026-11-30); it is not a condition for this status.
