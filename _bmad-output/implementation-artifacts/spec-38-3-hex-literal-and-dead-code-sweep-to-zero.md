---
title: '38-3 Hex literal and dead-code sweep to zero (the colour rule with an empty list, the unused files and dependencies, hexAndDeadCode.source.test.ts)'
type: 'chore'
created: '2026-12-03'
status: 'in-progress'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '40d61692'
context:
  - '{project-root}/_bmad-output/planning-artifacts/epics-mobile-revamp.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-38-context.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-38-owner-review-checklist.md'
  - '{project-root}/apps/mobile/AGENTS.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Epics 32 to 37 moved every screen onto the token file, and the hex allowlist (`apps/mobile/eslint/hex-allowlist.json`) was emptied by 37.8, but the sweep is not finished: the lint rule catches only `#hex` and `rgb()`/`rgba()` strings (a named colour, `hsl()`, `PlatformColor` or a `0xRRGGBB` number passes it, and one file, `accentFixtures.ts`, already hides colours as `0x` numbers), the ratchet counts files rather than literals, the config adds the exception block only while the list has an entry (so "an empty list" is not a tested steady state, and nothing fails if the rule is switched off or disabled by a comment), two components nothing imports are still in the tree (`ui/ListItem.tsx`, `ui/Badge.tsx`), four dependencies nothing imports are still installed, `apps/mobile/README.md` is still the Expo starter text, and five items carried from the Epic 32 closure review are open.

**Approach:** Story 38.3 of `epics-mobile-revamp.md` (with the Epic 38 intro, `epic-38-context.md`, the Epic 32 closure items in `deferred-work.md`, FR-252, FR-255, NFR-030, NFR-032, UX-DR11, UX-DR36) is the source of truth. Presentation only (NFR-030): no screen, state, effect, request, guard or navigation line changes. Seven pieces.

1. **The colour rule, whole.** `eslint/hex-rule.js` also catches a string that is exactly a CSS named colour (lower case; `transparent` is allowed, it carries no colour), `hsl()`, `hsla()`, `hwb()`, `lab()`, `lch()`, `oklab()`, `oklch()`, a `0x` number of 6 or more digits, and `PlatformColor` / `DynamicColorIOS` calls and imports. The rule is applied to `src/**` in one block whose `ignores` are the test files, the token file and the allowlist entries; the exception block that exists only while the list has an entry is deleted, so an empty list is the steady state and the rule is always on. The allowlist gains a `counts` object keyed by file (the ratchet counts literals, not files); both are empty. The one place a `0x` number is allowed is `src/lib/accentFixtures.ts` (the ten accent test inputs, not theme colours), exempted from the number selector only and pinned as the only such exemption; this is raised to the owner in the report.
2. **`src/lib/hexAndDeadCode.source.test.ts`** (new): scans every `.ts` and `.tsx` file under `src` that is not a test or the token file with its own regexes (so a change to the lint rule cannot hide a literal) and fails on a hex string, an `rgb`/`rgba`/`hsl`/`hsla` literal, a named colour, `PlatformColor`, a `0x` colour number outside the one exempt file, or an `eslint-disable` comment naming `no-restricted-syntax` or disabling everything; asserts the allowlist is empty and the rule is live in the real config (resolved with the ESLint API for a file under `src`, and a hex snippet linted with it), so a test fails if the rule is switched off or the list is refilled; asserts the removed starter files and names are gone (the 38.3 list: `StatTile`, `collapsible`, `hint-row`, `external-link`, `web-badge`, `animated-icon` and its stylesheet, `Fonts` and `global.css`, `reset-project.js`, the four starter images, the `explore` and `home` tab icons, `ListItem`, `Badge`) and that no source file names them; and asserts every file under `assets/images` is referenced by `app.json`, a `require(...)` or an `import` (an orphan image fails). The `app.json` native colours (splash `backgroundColor` = `background-dark`, Android adaptive icon `backgroundColor` = `brand-navy`) are already pinned by `scheme.test.ts` ("app.json: splash is background-dark, the Android adaptive icon is brand-navy"), so the test cites it and adds nothing.
3. **Dead code removed, each only after a repo search.** `components/ui/ListItem.tsx` (no importer; the old string-sniffed `'→'` and `'×'` row, replaced by `ListRow`) and `components/ui/Badge.tsx` (no importer; replaced by `StatusChip`) are deleted. `ThemedText` and `ThemedView` stay (still used by Home, Streak, Calendar, Classes, `HomeStreakLine` and the web tab bar); moving those screens off them is a restyle, not a sweep, and is recorded as a follow-up. A reachability scan from every file under `src/app` finds no other unreachable non-test source file (the two Epic 36 test-support files and `brand.ts` are imported by tests only and stay).
4. **Dependencies.** Every dependency of `apps/mobile/package.json` is checked against `src`, `app.json` plugins, `app.config.js`, Metro, ESLint, the scripts and the other packages' peer requirements, and listed in the decisions entry. Confirmed unused with no plugin and no required peer (`expo-symbols`, `expo-glass-effect`, `@expo/ui`, `react-native-gesture-handler`: each is at most an optional peer of `expo-router`) are removed with `pnpm-lock.yaml` updated by pnpm, never by hand; if pnpm cannot update the lockfile offline, the removal is left as a listed follow-up. Kept with the reason written next to it: `expo-application` (an optional peer `posthog-react-native` reads), `expo-dev-client` (the development profile), `expo-linking`, `react-native-screens`, `react-native-worklets` (required peers of `expo-router` and `react-native-reanimated`), `expo-web-browser` (an `app.json` plugin), `@sentry/cli` (the Sentry plugin and sourcemap upload), `react-native-web` and `react-dom` (the web decision below). The `38.3-unused-deps` planned delta of `perf/baseline.json` is updated with the Android bundle measured before and after. The first build after this change uses `--clear-cache` (`docs/deploy-runbook.md` section 5); recorded, no build is made here.
5. **Web.** Decision, recorded: the web target is kept as a developer-only target. Nothing in CI, the EAS profiles or the release path builds it, but `scripts/epic18-qa/README.md` runs `expo start --web`, `metro.config.js` carries the `wasm` asset type for it, and `app-tabs.web.tsx` and `use-color-scheme.web.ts` are pinned by the tab-bar and engagement tests; so the story's condition for removal ("nothing builds the web target") is not met. The Epic 32 worry (web rendering the native splash overlay) no longer holds: the starter animation is gone and `LaunchOverlay` uses `expo-image`, `expo-splash-screen` and `Animated`, which run on web. Dropping web altogether (the `web` script, the `web` block of `app.json`, the two `.web` files, `react-native-web`, `react-dom`) stays the owner's call and is a deferred-work entry.
6. **Epic 32 closure items.** (1) the rule and the ratchet as in piece 1. (2) `segmentedSpec.ring` (set from the text colour, read by nothing; the control draws `FocusRing`) is removed; `buttonSpec.scale` is declined with a reason (it is the spec's tested statement of the pressed look, the button animates `pressFeedback`, which also knows Reduce Motion, so wiring the field in would break the Reduce Motion rule and removing it needs a test edit this story's rules forbid); the "no opacity-based disabled styling" source test now also catches an opacity several lines from `disabled`. (3) `scripts/icons/generate-icons.mjs` rejects a glyph whose `viewBox` is not `0 0 256 256` and a duplicate name in `GLYPHS`, tested in `constants/icons.test.ts`. (4) web: piece 5. (5) `apps/mobile/README.md` is rewritten (the Expo starter text goes; it names the app, the commands, the test and lint gates, the token rule, the dev kits and the `--clear-cache` note), and `starterLeftovers.test.ts` already pins that it names none of the removed starter names.
7. **Bookkeeping.** Dated `docs/decisions.md` entry (the allowlist was empty at the start, so the "files still on the allowlist" list is empty and says so; the dependency table; the web decision; what was declined), `deferred-work.md` (the 38.3 Epic 32 closure item closed, the toast entry answered, new follow-ups), the checklist's Note column names each touched file for the owner's off-palette look, sprint-status `38-3` to `review` with one `last_updated` line carrying the repo search command and its empty result, this spec's closure.

## Boundaries & Constraints

**Always:** the mobile suite passes with no existing test edited except a pin that names a removed file or the rule's own tests extended for the wider rule (each edit listed and justified in the closure); the existing contrast and accent fixture tests (`tokens.contrast.test.ts`, `accent.test.ts`, `accentFixtures` consumers) pass unchanged; a dependency leaves `package.json` only with the lockfile updated by pnpm; a file is deleted only after a repo search finds no importer; the allowlist stays empty (`files: []`, `counts: {}`); every touched file is named in the checklist Note column; typecheck, `check:i18n`, mobile lint (warnings at most 73), the mobile suite, `ci-local --only static` (the landing-gate timing tests may flake: rerun once) and `--only unit` pass.

**Never:** add a hex, `rgb()` or other colour literal to the token file or anywhere; add a file to the allowlist; hand-edit `pnpm-lock.yaml`; push; build with EAS; change a screen, hook, service or logic line; decide an owner decision (dropping web, the toast host, `ThemedText` and `ThemedView` for the remaining screens); start another story; close the epic. A leftover colour that cannot map to a token stops the sweep for that file and is raised.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Named colour | `color: 'white'` in a non-test file under `src` | lint error and the source test fails | the message names the token file |
| `transparent` | `backgroundColor: 'transparent'` | allowed (no colour), the 8 existing uses stay | pinned in the rule test |
| Other function and number forms | `hsl(0 0% 0%)`, `PlatformColor('x')`, `0xFF00AA` | each reported by the rule and the source test | `accentFixtures.ts` is the one file allowed `0x` numbers |
| Rule switched off | `no-restricted-syntax` removed or turned off for `src`, or an `eslint-disable` naming it | the source test fails | n/a |
| List refilled | an entry appears in `files` or `counts` | the source test fails (steady state is empty) | n/a |
| Orphan image | a file in `assets/images` no `app.json`, `require` or `import` names | the source test fails naming the file | n/a |
| Removed name returns | `ListItem`, `Badge`, `StatTile`, `animated-icon` ... named in a source file | the source test fails | n/a |
| Bad glyph | an SVG with another `viewBox`, or a repeated name in `GLYPHS` | `generate-icons.mjs` throws naming it | n/a |
| Lockfile cannot update offline | `pnpm install --offline` fails | the removal is not made; listed as a follow-up | no hand edit |

</frozen-after-approval>

## Code Map

- `apps/mobile/eslint/hex-rule.js`, `hex-rule.d.ts`, `hex-allowlist.json`, `apps/mobile/eslint.config.js` -- the rule, its list, the always-on block.
- `apps/mobile/src/lib/hexLiterals.test.ts` -- the ratchet (counts literals, wider patterns), the rule's own tests extended.
- `apps/mobile/src/lib/hexAndDeadCode.source.test.ts` (new) -- the scan, the empty-list and live-rule pins, the removed-names and orphan-image checks.
- `apps/mobile/src/components/ui/ListItem.tsx`, `Badge.tsx` (deleted); `apps/mobile/src/lib/ui/structure.source.test.ts` (the pin that "leaves ListItem for Story 38.3").
- `apps/mobile/src/lib/ui/segmentedSpec.ts` (`ring` removed), `apps/mobile/src/lib/ui/actionsFields.source.test.ts` (stricter opacity pin).
- `apps/mobile/scripts/icons/generate-icons.mjs`, `apps/mobile/src/constants/icons.test.ts`.
- `apps/mobile/package.json`, `pnpm-lock.yaml` (pnpm only), `apps/mobile/perf/baseline.json`, `apps/mobile/perf/README.md` if it names a removed package.
- `apps/mobile/README.md`.
- `_bmad-output/implementation-artifacts/epic-38-owner-review-checklist.md` (Note column), `deferred-work.md`, `docs/decisions.md`, `sprint-status.yaml`, this spec.
- Read only: `apps/mobile/app.json`, `app.config.js`, `metro.config.js`, `eas.json`, `src/lib/scheme.test.ts`, `src/lib/starterLeftovers.test.ts`, `src/lib/accentFixtures.ts`, `docs/deploy-runbook.md`.

## Tasks & Acceptance

**Execution:**
- [ ] widen `hex-rule.js`; always-on block in `eslint.config.js`; `counts` in the allowlist; ratchet counts literals; the rule's own tests extended
- [ ] `hexAndDeadCode.source.test.ts`; show once that each of its checks can fail
- [ ] delete `ListItem.tsx` and `Badge.tsx` after the search; retarget the one pin that named `ListItem`
- [ ] remove `segmentedSpec.ring`; strengthen the opacity pin; `generate-icons.mjs` checks and tests
- [ ] dependency audit; remove the confirmed unused with pnpm; prove both platform exports still resolve; update the `38.3-unused-deps` delta
- [ ] README rewrite
- [ ] checklist Note column, deferred-work, decisions, sprint-status review line, spec closure; one local commit with "38-3" in the subject

**Acceptance Criteria:**
- Given the allowlist, then it holds no file and no count, the rule is applied to every non-test non-token file under `src`, and `pnpm --filter @gymos/mobile lint` reports no colour literal of any form.
- Given `hexAndDeadCode.source.test.ts`, then it fails on a hex, `rgb`, `hsl`, named colour, `PlatformColor` or `0x` colour, on an `eslint-disable` naming the rule, on a refilled list, on a switched-off rule, on a removed starter name or file, and on an orphan image.
- Given the repo search for each removed name over `apps/mobile` (excluding `node_modules`), then it returns nothing, and the command and its empty result are in the sprint-status line.
- Given the dependencies, then each removed one has no importer, no plugin and no required peer, `pnpm-lock.yaml` was changed by pnpm, and each kept one has its reason in the decisions entry.
- Given NFR-030, then no screen, hook or service changed, the contrast and accent fixture tests pass unchanged, and typecheck, `check:i18n`, mobile lint (at most 73 warnings), the mobile suite, `ci-local --only static` and `--only unit` pass.

## Implementation Notes

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile test`, `pnpm run typecheck`, `pnpm run check:i18n`, `pnpm --filter @gymos/mobile lint` -- expected: pass, warnings not above 73
- `bash scripts/ci-local.sh --only static`, then `--only unit` -- expected: PASS (known landing-gate timing flake aside)
- `uv run .claude/skills/bmad-sprint-planning/scripts/sprint_plan.py validate --status-file _bmad-output/implementation-artifacts/sprint-status.yaml` -- expected: valid

**Manual check (owner):** during the four walks, no screen shows a colour that looks off-palette in either theme; each file this story touched is named in the checklist's Note column.
