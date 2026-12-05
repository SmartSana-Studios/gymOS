---
title: '32-12 Starter-template leftovers removed'
type: 'chore'
created: '2026-11-28'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: 'd860a75aa7b2d2ac01af4ff1dbc4136bb51cc961'
context:
  - '{project-root}/_bmad-output/planning-artifacts/epics-mobile-revamp.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-32-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The member app still carries Expo starter files the app never uses: a stat tile, a collapsible, a hint row, an external link and a web badge, the starter logo animation and its web variant and stylesheet, a web font map with `global.css` and `css.d.ts`, a `code` text type, the `reset-project` script and four starter images (343,207 bytes). Nobody should build on them, and the install carries the images (FR-255, UX-DR36, UX-DR187, UX-DR189).

**Approach:** Story 32.12 of `epics-mobile-revamp.md` is the source of truth for the acceptance criteria. Prove each file unreferenced by import search before deleting it; follow the code where it differs from the story text; keep `ThemedView`, `AnimatedSplashOverlay` and `splash-icon.png`, the Profile `explore` tab icon and `app-tabs.web.tsx`. A source-reading test keeps the names from coming back. Measure the real size win with `perf:bundle` and record it in `perf/baseline.json`. Presentation only: nothing the member sees changes.

## Boundaries & Constraints

**Always:** Search before every delete (static imports, dynamic `require`, `app.json`, `app.config.js`, tests, docs). A name still referenced stays, with the reason recorded. Hex allowlist entries for any file that no longer carries a literal are removed (the ratchet). English and French only. No dependency added or removed.

**Never:** Touch `AnimatedSplashOverlay`, `splash-icon.png`, `ThemedView`, `explore*.png` or `app-tabs.web.tsx` (Stories 34.1 and 34.2); edit Story 32.1 to 32.11 files beyond what the removal needs (said in Implementation Notes); start another story; push.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Deleted names | any file under `apps/mobile` (not `node_modules`) | none of the removed files exists and no source mentions the removed identifiers | source test fails naming the file or identifier |
| Kept for Epic 34 | `explore*.png`, `splash-icon.png`, `AnimatedSplashOverlay`, `app-tabs.web.tsx` | still present, listed in an `until` list | source test fails if one is gone early |
| Splash | cold start | same overlay as before | n/a |
| Size | `perf:bundle` after | asset total lower by the four images | delta appended to `plannedDeltas` |

</frozen-after-approval>

## Spec Approval

Owner pre-approved the fast path (no taste questions, owner not available). Treated as approved at planning time. The per-story review step (step-04) is skipped under the revamp's lighter working cadence; the epic review and the full `ci-local.sh` run belong to the orchestrator at the epic boundary.

## Code Map

- Delete: `src/components/ui/StatTile.tsx`, `ui/collapsible.tsx`, `hint-row.tsx`, `external-link.tsx`, `web-badge.tsx`, `animated-icon.web.tsx`, `animated-icon.module.css`, `src/global.css`, `src/css.d.ts`, `scripts/reset-project.js`, `assets/images/{expo-logo,logo-glow,expo-badge,expo-badge-white}.png`.
- Edit: `components/animated-icon.tsx` (drop `AnimatedIcon`, its three keyframes and styles and imports; keep `AnimatedSplashOverlay`), `components/themed-text.tsx` (drop `code`), `constants/theme.ts` (drop `@/global.css` import and `Fonts`), `package.json` (drop `reset-project`), `README.md` (drop the reset-project section), `lib/themeResolve.test.ts` (drop the `@/global.css` mock), `lib/perfBudget.test.ts` (one fixture line), `perf/baseline.json`, `docs/decisions.md`.
- New: `src/lib/starterLeftovers.test.ts`.
- Not changed: `ThemedView`, `AnimatedSplashOverlay`, `splash-icon.png`, `tabIcons/explore*`, `app-tabs.web.tsx`, `Spacing`, `MaxContentWidth`, `BottomTabInset`, the hex allowlist (no deleted file was in it).

## Tasks & Acceptance

**Execution:**
- [x] Measure `perf:bundle` on the base commit
- [x] Import search for every named file and identifier
- [x] Delete the files, edit `animated-icon.tsx`, `themed-text.tsx`, `theme.ts`, `package.json`, `README.md`
- [x] `starterLeftovers.test.ts` with an `until` list for Epic 34
- [x] `perf:bundle` after, `plannedDeltas`, `docs/decisions.md`
- [x] Proof commands, sprint status

**Acceptance Criteria:**
- Given the story's six acceptance groups in `epics-mobile-revamp.md`, then each holds as written, apart from the deviations recorded under Implementation Notes.

## Implementation Notes

**Import-search evidence.** Searched `apps/mobile` (excluding `node_modules`) for each file name, component name and import path, plus dynamic `require(`, `app.json`, `app.config.js`, `metro.config.js`, `tsconfig.json`, tests, README, repo-level `scripts`, `.github`, `docs`, `AGENTS.md`. Importers found: `StatTile`, `collapsible`, `hint-row`, `external-link`, `web-badge`: none (each matched only its own file; `collapsible` and `web-badge` import `ThemedView`, which stays). `animated-icon.web.tsx` and `.module.css`: the web file imported the stylesheet and nothing imported the web file (Metro resolves it only for a web build; `app-tabs.web.tsx` does not use it). `AnimatedIcon`: defined in the two animated-icon files, never imported; `_layout.tsx` imports only `AnimatedSplashOverlay`. `reset-project.js`: referenced by the package script and a README section only. `global.css`: imported by `theme.ts` and mocked in `themeResolve.test.ts`. `css.d.ts`: declared `*.module.css` and `*.css` for the web variant and `theme.ts`; no other `.css` import exists. `Fonts`: used by `ThemedText` `code` only. Images: `logo-glow.png` and `expo-logo.png` by both animated-icon files, the two badge images by `web-badge` only. After the edits the same search over `apps/mobile` returns only `starterLeftovers.test.ts` (the test must name them) and `perf/baseline.json` (the planned-delta record).

**Deviations from the story text (code won).**
- `ThemedText` had no `linkPrimary` (removed in 32.3) and `theme.ts` had been rewritten in 32.2; only `code`, `Fonts` and the `@/global.css` import were left to remove, and `Platform` stayed in `theme.ts` for `BottomTabInset`.
- The story says 343,207 bytes leave the bundle. Measured with `perf:bundle` (Android export, same machine, a clean base HEAD d860a75a against the working tree): 12,766,555 to 12,429,726 bytes, 336,829 fewer (assets 334,941, JS 1,888; assets 55 to 53 files, png 418,309 to 83,368). The two badge images (8,266 bytes) were reachable only from the web-only `WebBadge`, so no native bundle carried them; they leave the repository and a web export, not the phone. The 32.7 note's "after 12,582,828" is not the starting point because 32.8 to 32.11 added JS (9,409,803 to 9,540,447).
- Three existing tests of earlier stories needed one-line edits because they named removed things: `themeResolve.test.ts` (the `@/global.css` mock, now unneeded), `perfBudget.test.ts` (a fixture file name, `logo-glow.png` to `splash-icon.png`, so the search is clean; the test still proves a png line is not read as a font), `designCheck.source.test.ts` (`code` dropped from the list of ThemedText types that must remain). No behaviour assertion was weakened.
- The README's "Get a fresh project" section (the `reset-project` instructions) was removed so no file references the script.
- The hex allowlist needed no change: none of the deleted files was in it and `animated-icon.tsx` carried no literal.
- `expo-symbols` (only `collapsible` used it) and `expo-web-browser` (only `external-link` used it; it is also an `app.json` plugin) now have no importer in `src`. Not removed: a dependency change touches the lockfile and native build, outside this story's file list. Recorded for Story 38.3's final search.
- Recorded for later stories: `explore*.png` and `app-tabs.web.tsx` (34.1), `splash-icon.png` and `AnimatedSplashOverlay` in `animated-icon.tsx` (34.2); the `until` list in `starterLeftovers.test.ts` pins them. `ThemedText` still has `link` and `statNumeral`; Story 38.3 owns the rest of the starter component.

**What changed.** Deleted 14 files (10 source, 4 images). Edited `animated-icon.tsx`, `themed-text.tsx`, `constants/theme.ts`, `package.json`, `README.md`, three tests, `perf/baseline.json` (the 32.12 `plannedDeltas` entry now has `measuredDelta` -336829 and a note), `docs/decisions.md`. New: `src/lib/starterLeftovers.test.ts` (42 tests). Mobile suite 83 files and 2055 tests to 84 and 2097. No dependency, no member-facing string, no hex added. The splash code path (`AnimatedSplashOverlay`, `splash-icon.png`) is untouched.

**Proof run.** `pnpm --filter @gymos/mobile test` 2097 of 2097 (after the one-line designCheck fix; a first run failed only that test), `pnpm run typecheck` (mobile `tsc --noEmit` exit 0; 6 of 6 under ci-local), `pnpm run check:i18n` (627 keys, parity), mobile lint 0 errors and 75 warnings (unchanged). `bash scripts/ci-local.sh --only static`: typecheck 6 of 6, lint 5 of 5, i18n, migrations, credentials-id, reserved-labels, host-neutral-env, landing-no-supabase, client-boundary and attendance-readers passed; `test:guardrails` failed 7 of 247, all landing-gate removal CLI timing tests (228 "a gym that drops while it polls is timed from --since", 229, 230, 231, 232, 234 and 235 "CLI known bad: a server that keeps the removed gym in ..."), the known environmental flake (host load about 27 on 4 cores; the same tests fail on a clean HEAD), the other 240 pass; `require-db-backup.test.sh` and `ci-local.selftest.sh` run by hand and pass. `bash scripts/ci-local.sh --only unit` PASS (229 s). The full six-stage run and the epic code review are the orchestrator's, at the epic boundary. Per-story review (step-04) skipped under the lighter cadence.

**Not verified.** No device: cold start on iOS and Android showing the same splash and first screen, and Home, Profile and Check In opening without a missing-module red screen (the Android export resolved every import and typecheck passes, which makes a missing module unlikely, but a native run was not done). Installed size on a device (only bundle bytes were measured). A web export was not built, so nothing was checked about the web variants beyond the search.

**Epic 32 review fixes.** Six findings from the Epic 32 code review, fixed in one commit (presentation only, no behaviour change):
1. The design check page moved from `src/app/dev/design-check.tsx` to `src/dev/DesignCheck.tsx`, outside the router tree. The route file is now `export default __DEV__ ? require('@/dev/DesignCheck').default : DesignCheckDisabled` (a `Redirect` to `/`), so Metro folds `__DEV__` and the page body is not in a release bundle and `gymos://dev/design-check` only redirects home there. The five source tests that read the old path (including `themePreference.test.ts`) now read the new one; `designCheck.source.test.ts` pins the `__DEV__ ?` plus `require`, no top-level import, and no import from `src/dev` anywhere under `src/app`. The hex allowlist did not list the file. Measured with `perf:bundle` against the 32.12 "after" (JS 9,538,559, assets 2,891,167, total 12,429,726): JS 9,420,887 (117,672 fewer), assets 2,838,084 (53,083 fewer), total 12,258,971 (170,755 fewer).
2. `themePreference.ts`: the stored-choice read is raced against a 1500 ms timeout (`THEME_READ_TIMEOUT_MS`, injectable as `options.timeoutMs`). A read that never settles makes the store ready in System, so the root gate cannot stay blank. A late result still applies unless the member has chosen something meanwhile. Tests with fake timers.
3. `ThemeCrossFade.tsx` (confirmed): after the first fade the veil value is 0, and the effect that reset it to 1 ran after the commit, so the second and later theme change could paint one frame with no veil. The value is now set to 1 in the render-phase branch that creates the veil (a source test pins it).
4. `BottomSheet.tsx`: a layout effect releases the one-sheet slot as soon as `visible` is false (a layout effect runs before every passive effect of the commit, so tree order does not matter); closing A and opening B in one tick no longer refuses B. Registry unit test added.
5. `ThemeScope` takes `ignoreHighContrast` (default false, unchanged for every other caller); `ShareImageHost` sets it, so the shared PNG is the same whoever shares it. `scheme.test.ts` pin updated, source test added.
6. `Input.tsx`: `accessibilityHint` and `accessibilityState` are added to the props `Omit`, so a caller can no longer pass them only to have them dropped (the component owns both). Source test added.
Not fixed on purpose: the hex-rule coverage gap (hsl, named colours, built strings), recorded for Story 38.3.

## Closure review (2026-11-30)

Reviewed with the whole epic. No defect; all six criteria hold. Bookkeeping corrected: three earlier-story tests were edited, not four. Deferred to Story 38.3: the owner decision on web (animated-icon.web.tsx was deleted while the web script and the app.json web block remain, so web would render the native splash overlay), and apps/mobile/README.md, which is still the Expo starter text. Deferrals are in deferred-work.md under "epic 32 closure code review (2026-11-30)", each naming the story that closes it. The owner device check listed above is taken once, in the epic's real-phone pass (docs/decisions.md, 2026-11-30); it is not a condition for this status.
