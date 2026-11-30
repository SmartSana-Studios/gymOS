---
title: '32-3 Type scale with real range'
type: 'feature'
created: '2026-11-28'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: 'de3cfed86a9ea72bed3ab6ae27633e6d17f488a1'
context:
  - '{project-root}/_bmad-output/planning-artifacts/epics-mobile-revamp.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-32-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Member screens read the same size and weight everywhere (hand-written sizes per screen, every heading in 40 or 26 point uppercase), so the one thing that matters on a screen is not the first thing read, and nothing tests the floors the design sets.

**Approach:** Story 32.3 of `epics-mobile-revamp.md` is the source of truth for the acceptance criteria. This session adds the sixteen-style scale as data with a drift test against DESIGN.md, a pure resolver (Barlow family names, em tracking to points, Bold Text weights), the numeral fit rule with the spine's own figures, a new `Text` component and an `AmountText` layout, a Bold Text flag with one app-wide subscription, the dev-only design check page with its Type section, and removes the unused `linkPrimary` type. English and French only; no screen is restyled. The owner's device look is left to the owner.

## Boundaries & Constraints

**Always:** Presentation only; no behaviour changes. Style tables are built once at module load and frozen (the performance reference phone is the weakest supported one). `ThemedText` keeps its look and API. No hex outside `tokens.ts`. No font file added, so install size is unchanged (budget in `apps/mobile/perf/baseline.json`).

**Never:** Start another story; add a dependency or a native module; edit a screen file; add Tajawal or any `-ar` style (Arabic deferred, owner decision 2026-11-28); format numbers (Story 33.1); push; change Story 32.1 or 32.2 files (the one touch is the `themed-text.tsx` entry in `eslint/hex-allowlist.json`, which the 32.2 ratchet test requires removed once the file's last literal goes).

</frozen-after-approval>

## Spec Approval

Owner pre-approved the fast path (no taste questions, owner not available). Treated as approved at planning time. Per-story review subagents (step-04) are skipped under the revamp's lighter working cadence; the proof is the story's own tests, mobile test, typecheck, i18n check, mobile lint, `ci-local --only static` and `--only unit`.

## Code Map

- `apps/mobile/src/constants/typography.ts` -- new. `typographyTokens` (16 styles, frozen), flags (`numeral`, `maxFontScale`, `nonEssential`, `maxLinesAt360`), `LABEL_UPPERCASE_CALLERS`, numeral min/max scale.
- `apps/mobile/src/lib/typography.ts` -- new. `resolveTypography(name, bold?)` (both tables precomputed), `BARLOW_FAMILY`, `BOLD_TEXT_WEIGHT`, `trackingPoints`, `typographyBehaviour(name, truncate)`, `textTransformFor`. Pure.
- `apps/mobile/src/lib/numeralFit.ts` -- new. `amountFit` with the Barlow 800 metrics. Pure.
- `apps/mobile/src/lib/boldTextStore.ts` -- new (not in the story's file list). Adapter-driven store so the Bold Text logic is testable under the node runner; one subscription for the app.
- `apps/mobile/src/hooks/use-bold-text.ts` -- new. `useSyncExternalStore` over the store, wired to `AccessibilityInfo`.
- `apps/mobile/src/components/ui/Text.tsx`, `AmountText.tsx` -- new. `Text` takes `variant`, `themeColor` (colour role names of the resolved theme), `truncate`, `uppercaseFor`. `AmountText` is the payment amount layout using `amountFit`.
- `apps/mobile/src/app/dev/design-check.tsx` -- new. Returns `null` outside `__DEV__`; Type section.
- `apps/mobile/src/app/_layout.tsx` -- one line: `{__DEV__ ? <Stack.Screen name="dev/design-check" /> : null}`, outside every `Stack.Protected`.
- `apps/mobile/src/components/themed-text.tsx` -- `linkPrimary` type, style and `#3c87f7` removed; nothing used it. `apps/mobile/eslint/hex-allowlist.json` -- its `themed-text.tsx` entry removed (ratchet).
- Tests: `src/constants/typography.test.ts`, `src/lib/typography.test.ts`, `numeralFit.test.ts`, `boldTextStore.test.ts`, `designCheck.source.test.ts`; helper `src/lib/designSpineTypography.testsupport.ts` (nested `typography:` parser, Latin set only).
- `docs/decisions.md` -- dated entry: Bold Text on Android.

## Tasks & Acceptance

**Execution:**
- [x] `constants/typography.ts` and the drift test against the DESIGN.md `typography` block -- group 1
- [x] `lib/typography.ts`: family names, em to points, Bold Text mapping; tests -- groups 1 and 4
- [x] Floors, FR-253, truncation data and label casing as tests -- group 2
- [x] `lib/numeralFit.ts` and the spine cases (288.6, 243.7, about 305, about 0.85) -- group 3
- [x] `Text`, `AmountText`, `use-bold-text.ts` (+ `boldTextStore.ts`) -- groups 3 and 4
- [x] Android Bold Text check in RN 0.88 and Expo SDK 58 packages, written to `docs/decisions.md`, no custom code -- group 4
- [x] `ThemedText` loses `linkPrimary` and its literal -- group 4
- [x] `dev/design-check.tsx`, route registration, source-reading test -- group 5
- [x] Proof commands -- group 6

**Acceptance Criteria:**
- Given DESIGN.md, when the tests run, then any difference in size, line height, weight or tracking of any of the 16 styles fails (shown by changing `hero-numeral` line height 52 to 53: two tests failed, reverted).
- Given the resolved table, then headline = 2 x body, numerals >= 2 x body, only caption and tab-label are below 14 and both are non-essential.
- Given the spine cases, then `amountFit` reproduces 288.6 and unit below, 243.7 and unit inline (305), and 0.85 shrink with unit below.
- Given `__DEV__` is false, then the design check route is not registered and the screen renders nothing; the registration is in no `Stack.Protected` group.

## Implementation Notes

**What changed.** New: `constants/typography.ts`, `lib/typography.ts`, `lib/numeralFit.ts`, `lib/boldTextStore.ts`, `hooks/use-bold-text.ts`, `components/ui/Text.tsx`, `components/ui/AmountText.tsx`, `app/dev/design-check.tsx`, five test files, one test-support file. Changed: `_layout.tsx` (one registration line), `themed-text.tsx` (`linkPrimary` removed), `eslint/hex-allowlist.json` (one entry removed, 32 files left), `docs/decisions.md`. No screen file edited, no font added.

**Counts found at story time (code, not story text).**
- `ThemedText` consumers: 62 files import it (63 including `themed-text.tsx`), 456 `<ThemedText` usages; the story said 66. `linkPrimary` had no user.
- Mobile suite: 46 files and 1371 tests before, 51 files and 1435 tests after (+64).
- Mobile lint: 75 warnings, 0 errors, before and after (no new warning).
- Hex literals: `themed-text.tsx` had the only one this story touched (`#3c87f7`); allowlist went from 33 to 32 files.

**Differences from the story text.**
- `lib/boldTextStore.ts` is an extra file: a hook alone cannot be tested without a renderer, and one store means one `AccessibilityInfo` subscription for the whole app, not one per `Text`.
- Android Bold Text: React Native 0.88 cannot read it (`isBoldTextEnabled` is iOS-only and returns false on Android; `boldTextChanged` is iOS-only), so the limitation is in `docs/decisions.md` and no custom code was added. Found while checking: RN's own Android text layer applies `Configuration.fontWeightAdjustment` (API 31+) to the typeface; whether that changes the static Barlow files on a device is not verified.
- `celebration-numeral` is flagged tabular with the 1.3 cap as the story says, though the spine's own text gives it only the cap in its frontmatter.
- `themeColor` takes the colour role names of the resolved theme (`textPrimary`, `textSecondary`, `accentFill`, ...), the string-valued keys of `ResolvedColors`, not the legacy eight keys.
- `Text` has one extra prop, `uppercaseFor` (`'section-header' | 'stat-caption'`), the only way `label` becomes uppercase (UX-DR23); the section-header and stat-caption components themselves come in Story 32.11.
- `tab-label` sets no JS font cap (`maxFontSizeMultiplier` unset): "platform largest" means the OS's own limit; the tab bar's native label metrics are not ours to set.
- The 32.2 test-support parser reads flat two-level blocks only, so the nested `typography:` parser is a new sibling file instead of an edit.
- The design check page copy is English on purpose (dev-only, never shipped to a member), so it adds no i18n keys; `check:i18n` stays at 606 keys in parity.

**Not verified.** The owner's device check (dark theme, English: default scale and the largest Android Display Size with font scale 200%; numeral rows one line and shrinking instead of clipping, "25,000" with its unit inline at default scale). Whether Metro or expo-router also serves the `dev/design-check` URL on a release build (the screen returns `null` there, the route is not registered, so the URL should resolve to the unmatched route; not run). Baseline/bundle size not re-measured (`perf:bundle` not run; the dev page and four small modules are bundled in every build, a few kilobytes of JavaScript, no assets). `AmountText` and `Text` render paths are covered by pure-function and source tests only (no component renderer).

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile test`, `pnpm run typecheck`, `pnpm run check:i18n`, `npx turbo run lint --filter=@gymos/mobile` -- expected: pass
- `bash scripts/ci-local.sh --only static`, `--only unit` -- expected: pass

**Manual checks:**
- Owner: open `gymos://dev/design-check` on a development build, Type section, dark theme, English, at default scale and at Display Size largest with font scale 200%. Also turn Bold Text on (iOS, or Android Settings) and compare.

## Closure review (2026-11-30)

Reviewed with the whole epic. Fixed: Text spreads the caller's props before typographyBehaviour, so a numeral cannot be un-capped, un-shrunk or ellipsised by a stray prop (pinned by a source test). Deferred: AmountText items (unit width, digits and separators derived from the value, a joined accessibility label, the fits flag) to Story 36.11; header role on the title, headline and heading variants to the first screen story that adopts Text (34.4). Deferrals are in deferred-work.md under "epic 32 closure code review (2026-11-30)", each naming the story that closes it. The owner device check listed above is taken once, in the epic's real-phone pass (docs/decisions.md, 2026-11-30); it is not a condition for this status.
