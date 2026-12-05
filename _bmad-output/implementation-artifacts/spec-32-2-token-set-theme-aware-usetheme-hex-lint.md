---
title: '32-2 Token set, theme-aware useTheme with dark parity, hex-literal rule, mobile lint in the gate'
type: 'feature'
created: '2026-11-28'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '89d35f49b12ae8b682a1122ff862ac1dbfab0470'
context:
  - '{project-root}/_bmad-output/planning-artifacts/epics-mobile-revamp.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-32-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The member app keeps colour as per-screen hex values and a hand-written two-set `Colors` file, so nothing stops a new screen adding another hex, light mode has no real palette, and mobile lint is not part of the gate.

**Approach:** Story 32.2 of `epics-mobile-revamp.md` is the source of truth for the acceptance criteria. This session builds the token file from the DESIGN.md frontmatter, a pure resolver, contrast helpers with tests that reproduce the spine's computed figures, a `useTheme()` that resolves from the tokens (dark only, eight legacy keys kept as aliases), the hex-literal lint rule with a shrinking allowlist and its ratchet test, and adds mobile lint to `ci.yml` and `scripts/ci-local.sh`. The owner's device look (dark app looks the same except two greys) is left to the owner.

## Boundaries & Constraints

**Always:** Presentation only; no behaviour changes. `useTheme()` still returns dark. Both schemes are resolved once at module load, frozen, and the same object comes back on every call (owner decision 2026-11-28: the performance reference phone is the weakest supported phone, so no per-render work). The new `stage_static` lint line ends in `|| return 1`. Numbers recorded are measured.

**Never:** Start another story; add a dependency; edit a screen file; touch Arabic or French strings; push; change Story 32.1 files.

</frozen-after-approval>

## Spec Approval

Owner pre-approved the fast path (no taste questions, owner not available). Treated as approved at planning time. Per-story review subagents (step-04) are skipped under the revamp's lighter working cadence; the proof is the story's own tests, typecheck, i18n check, mobile lint, `ci-local --only static` and `--only unit`, plus the gate-capability checks below.

## Code Map

- `apps/mobile/src/constants/tokens.ts` -- new. Spine names verbatim (`colorTokens` with `-dark`/`-light` suffixes, `radiusTokens`, `spacingTokens`, `elevationTokens`). The only file allowed hex and `rgba()`.
- `apps/mobile/src/lib/themeResolve.ts` -- new. `resolveColors(scheme)`, `resolveTheme(scheme)`, `legacyColors`, both schemes precomputed and frozen at load.
- `apps/mobile/src/hooks/use-theme.ts` -- returns the precomputed dark theme (same reference every call). 46 screen/component files call it (47 files mention it with the hook file); none edited.
- `apps/mobile/src/constants/theme.ts` -- `Colors` derived from the resolver; starter comment gone; `Spacing`, `Fonts`, `BottomTabInset`, `MaxContentWidth` untouched (57 files import `Spacing`).
- `apps/mobile/src/constants/brand.ts` -- `primary` and `accent` from `brand-navy` and `platform-accent`.
- `apps/mobile/src/lib/color-contrast.ts` -- adds `relativeLuminance`, `contrastRatio`, `blend`; `getContrastTextColor` unchanged.
- `apps/mobile/eslint/hex-rule.js` (+ `.d.ts`), `hex-allowlist.json`, `apps/mobile/eslint.config.js` -- the rule, the list, the wiring.
- `.github/workflows/ci.yml`, `scripts/ci-local.sh` -- mobile joins the lint line; header and comment updated.
- Tests: `src/constants/tokens.test.ts`, `src/constants/tokens.contrast.test.ts`, `src/lib/color-contrast.test.ts`, `src/lib/themeResolve.test.ts`, `src/lib/hexLiterals.test.ts`; helper `src/lib/designSpine.testsupport.ts` (parses the DESIGN.md frontmatter).

## Tasks & Acceptance

**Execution:**
- [x] `apps/mobile/src/constants/tokens.ts` -- all colour roles for both themes, invariants, radius, spacing, elevation -- group 1
- [x] `apps/mobile/src/lib/themeResolve.ts` -- resolver, theme, legacy aliases; unknown scheme throws -- group 1 and 3
- [x] `apps/mobile/src/lib/color-contrast.ts` -- luminance, ratio, blend -- group 2
- [x] `apps/mobile/src/constants/tokens.contrast.test.ts` -- reproduces the spine rows, asserts floors, border below 3 -- group 2
- [x] `apps/mobile/src/hooks/use-theme.ts`, `constants/theme.ts`, `constants/brand.ts` -- derive from tokens, dark parity -- group 3
- [x] `apps/mobile/eslint/*`, `eslint.config.js`, `src/lib/hexLiterals.test.ts` -- rule, allowlist, ratchet, Linter test -- group 4
- [x] `.github/workflows/ci.yml`, `scripts/ci-local.sh` -- mobile lint in the gate -- group 5
- [x] Proof commands and the by-hand lint failure check -- group 6

**Acceptance Criteria:**
- Given the DESIGN.md frontmatter, when the tests run, then any colour, radius, spacing or shadow drift from `tokens.ts` fails.
- Given dark, when `useTheme()` is called twice, then the same object comes back, and every legacy key equals its old `Colors.dark` value except `backgroundElement` and `backgroundSelected`.
- Given a scratch file with a non-allowlisted literal, when mobile lint runs, then it exits non-zero; with it removed it exits 0.

## Implementation Notes

**What changed.** New: `tokens.ts` (86 colour entries read from the frontmatter, 10 radius, 22 spacing, 5 elevation), `themeResolve.ts`, five test files plus `designSpine.testsupport.ts`, `eslint/hex-rule.js`, `hex-rule.d.ts`, `hex-allowlist.json`. Changed: `use-theme.ts`, `theme.ts`, `brand.ts`, `color-contrast.ts`, `eslint.config.js`, `ci.yml`, `ci-local.sh`. No screen file edited.

**Counts found at story time (code, not story text).**
- Hex literals outside tests and the token file: 117 hex-colour literals (3, 4, 6 or 8 digits) plus 3 `rgb()`/`rgba()` literals in 33 files (story said about 100 six-digit and 3 rgba in about 35 files). The scan counts string and template literals, including type-position literals such as the `'#000000' | '#FFFFFF'` return type in `color-contrast.ts`, which is therefore on the allowlist.
- `useTheme()` callers: 46 files (47 including the hook file; story said 47).
- `Spacing` importers: 57 files (story said 61; 61 was every file importing `@/constants/theme`, including the hook file).
- Lint warnings: 75 warnings, 0 errors, before and after (the story's number holds). After adding mobile lint the new code adds no warnings.
- Tests: mobile suite 41 files and 1286 tests before, 46 files and 1371 tests after (+85).

**Differences from the story text.**
- The DESIGN.md "Computed contrast" row for status `text` says 6.03 light "lowest on any surface". Computed from the token values, 6.03 is the lowest against `background` only (action); against all three surfaces the lowest is 5.51 (action on `surface`). The test reproduces 6.03 against `background` and pins 5.51 for all three; both clear 4.5. The spine row should say "on background" for light. Not edited (the spine is frozen; owner can correct it).
- `Brand.background` (`#F4F4EF`, the retired placeholder light background) is removed; its only user was the old `Colors.light`.
- The hex rule has two selectors, each a `:matches(Literal, TemplateElement)` pair, so a JSX attribute string, a plain string and a template chunk are all covered. A hex counts when `#` is not preceded by `&`, has 3, 4, 6 or 8 hex digits and is not followed by another letter or digit (`#hashtag`, `C#`, `&#123;`, `#12345` pass).
- The allowlist is applied with brackets escaped (`[id].tsx` routes), otherwise a glob reads them as character classes and the two Expo Router files in `[id]` folders failed the lint.
- Mobile lint was reported as 0 errors by the first measurement on this branch, but later runs on the same tree (including a clean checkout of the baseline) reported one error: `import/namespace` on `Notifications.AndroidImportance` in `src/services/pushTokens.ts`, a false positive (expo-notifications' compiled enum file puts `export var` after a `*/` on one line, so eslint-plugin-import does not treat the file as an ES module). Cause of the change between runs not found. To keep the gate deterministic the rule is turned off for that one file in `eslint.config.js`, with a comment. No source change. Needs the owner's eye only if they prefer a different fix.

**Gate capability shown.** Changing `border-strong-dark` by one digit failed the drift test and the contrast test; a scratch `src/lib/zzScratchHex.ts` with `'#FF00AA'` made `npx turbo run lint --filter=@gymos/mobile` exit 1 (1 error, "Hard-coded colour ...") and made the ratchet test fail; both were reverted and removed. `scripts/ci-local.selftest.sh` was run (result in the sprint-status entry).

**Not verified.** The device check (dark app looks the same except the two greys) is the owner's. Nothing was checked in light (not served until 32.4). The first lint run in GitHub Actions is untested here (the CI line is the same filter as ci-local).

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile test` -- expected: all pass
- `pnpm run typecheck`, `pnpm run check:i18n` -- expected: pass
- `npx turbo run lint --filter=@gymos/mobile` (also with `CI=true`) -- expected: exit 0
- `bash scripts/ci-local.sh --only static`, `--only unit`, `bash scripts/ci-local.selftest.sh` -- expected: pass

**Manual checks:**
- Owner: dark app on a real phone, English, looks the same as before; only difference is the two retired greys (`backgroundElement` now the navy raised surface, `backgroundSelected` now the muted accent wash).

## Closure review (2026-11-30)

Reviewed with the whole epic. No defect. Deferred: hex lint hardening (named colours, hsl(), PlatformColor, 0x numbers, and a ratchet that counts literals not files) to Story 38.3. Deferrals are in deferred-work.md under "epic 32 closure code review (2026-11-30)", each naming the story that closes it. The owner device check listed above is taken once, in the epic's real-phone pass (docs/decisions.md, 2026-11-30); it is not a condition for this status.
