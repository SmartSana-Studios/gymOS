---
title: '35-11 Share image: fixed dark composition (MA-20, MA-21 share path)'
type: 'feature'
created: '2026-12-02'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: 'e1711c9e80b452b151edb1555fec69445076a500'
context:
  - '{project-root}/_bmad-output/planning-artifacts/epics-mobile-revamp.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-35-context.md'
  - '{project-root}/apps/mobile/AGENTS.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The share image is drawn from the legacy `ThemedText` and `IconChip`, which take their colours from the theme-following hooks (`useTheme`, `useScheme`, `useGymAccentColor`); the image is dark only because `ShareImageHost` wraps it in a dark `ThemeScope`, so a missing wrapper would silently make it light. Its mini month falls back to the same hooks (the 35.10 follow-up), its logo is a 48 pt clipped circle on a raw `Image`, and its type is the legacy scale.

**Approach:** Story 35.11 of `epics-mobile-revamp.md` (with the Epic 35 intro and DoD-S1 to DoD-S6) is the source of truth for every acceptance criterion. Presentation only: the same 360 by 640 pt composition captured at 1080 by 1920 px, drawn from the token set's dark values read explicitly by pure functions (never by a hook), on the new `Text` scale, with the gym logo up to 120 and the mini month given the dark colours as a required prop. What the image contains (`buildShareComposition`), the share flow, the capture, the cache file and every word stay as they are. The new pure rules are the dark colour set and the logo size that keeps the whole composition inside 640. `deferred-work.md` entry from 35.10 ("Share-path colours for Story 35.11") is closed here.

## Boundaries & Constraints

**Always:** Share logic is frozen. `lib/shareImage.ts` (its `SHARE_BACKGROUND` is already `colorTokens['background-dark']`, pinned by `shareImage.test.ts` and `scheme.test.ts`), `lib/shareImage.test.ts`, `lib/shareFlow.ts`, `hooks/use-share-image.ts`, `hooks/use-share-context.ts`, `components/ShareImageHost.tsx` (its dark `ThemeScope` stays as a second line of defence and is pinned by `scheme.test.ts` and `epic32Review.source.test.ts`), `components/ui/IconChip.tsx` and the 35.9 files stay byte-identical (a source test pins it with `git diff --quiet` against the baseline). `shareImage.test.ts` passes unedited; `shareFlow.test.ts` keeps every expected value, and the one pin that counts `<ThemedText` in `ShareImageComposition.tsx` ("every text ignores the device font scale") is retargeted to count the composition's `<Text` elements, with the same rule (each one carries `allowFontScaling={false}`, at least one exists), because the composition no longer uses `ThemedText`. The image still has no GymOS wordmark, member name, phone, email or payment data: the composition reads only the nodes of `ShareComposition` and the gym's colour (one `useGymBranding().hex` context read, which is not a theme read).

`lib/shareImageStyle.ts` (pure, no React, no I/O) exports `shareColors(gymHex: string | null | undefined)`, a frozen `ShareColors` object memoised by the normalised hex: `background` and `text` and `textSecondary` and `border` and `logoBackground` from `resolveColors('dark')` (high contrast never on, so a phone's Increase Contrast cannot change the image), `lit` and `onLit` from `resolveAccent(hex, 'dark')` (the gym colour adjusted for dark; the platform `accent-fill-dark` and `on-accent-dark` when the gym has none or a malformed one). `shareLogoSize(composition)` estimates the height of every other node from the type scale (`gymName` `subheading` 1 line, numeral `celebration-numeral` 1 line, `unit` `label`, `headline` and `badgeName` `title` at 2 lines, `date` `body-small` 1 line, `caption` `body-small` at 3 lines, the badge glyph 72, the mini month `28 x rows + 4 x (rows - 1)`), adds `spacingTokens['2']` between nodes and `spacingTokens['6']` padding top and bottom, and returns the room left for the logo rounded down, at most `SHARE_LOGO_MAX_SIZE` (120) and never below `SHARE_LOGO_MIN_SIZE` (48, today's size): so a milestone with no month gets 120, a 6-week month gets less, nothing ever overflows 640 at the worst case, and the French milestone line, which wraps, is budgeted for two lines. `shareImageStyle.test.ts` mocks nothing of React; it runs the dark set for a pale, a dark and a missing gym colour, and the logo rule for milestone and badge, with and without a month of 4, 5 and 6 rows.

`components/CelebrationMiniMonth.tsx` makes `colors: MiniMonthColors` required and loses `useTheme`, `useGymAccentColor` and the theme fallback (the 35.10 item). Its cells are unchanged (28 pt, `sm` radius, lit filled and bordered `colors.lit`, empty 1 pt `colors.empty`, blank draws nothing, decorative and hidden from assistive tech). The celebration screen already passes its colours; the composition passes `{ lit: colors.lit, empty: colors.border }` from `shareColors`.

`components/ShareImageComposition.tsx` is rewritten with the same props (`composition`, `onLogoSettled`), the same logo settle protocol (`onLogoSettled` once when the logo loaded, failed or is absent; a failed logo dropped for that URL only; the `const dropped = currentLogo !== null && failedUri === currentLogo;` line kept) and the same forwarded ref on the `collapsable={false}` canvas, hidden from assistive tech. It reads no theme hook: no `useTheme`, `useScheme`, `useAccent`, `useGymAccentColor`, `useHighContrast`, `ThemedText`, `IconChip`, `Spacing` and no `Text` component from `components/ui` (those read the theme), so a Light-mode phone captures the same dark image even without the host's `ThemeScope`. Texts are React Native `Text` with `resolveTypography(name, false)` (device Bold Text off, so the image never depends on the phone) and a colour from `shareColors`, all with `allowFontScaling={false}`: gym name `subheading` in `text` (one line), numeral `celebration-numeral` in `text` (one line), unit `label` in `textSecondary`, headline and badge name `title` in `text`, date and caption `body-small` in `textSecondary`, all `textAlign: 'center'`. The logo is the same raw `Image` on `onLoad` and `onError` (the capture waits for it), now `shareLogoSize(composition)` square on `logoBackground` with radius `sm` and `resizeMode="contain"` (the shared unclipped look of `GymLogo`, `gymLogoSpec(resolveColors('dark'))`). The badge glyph is a 72 pt box with `lg` radius and a `border` hairline on `lit`, holding `Icon` (`xl`, `tint={colors.onLit}`; a tint is an already resolved colour, so the icon reads no scheme). Padding `spacingTokens['6']`, gap `spacingTokens['2']`, column 100% wide. No hex literal, no `rgba`, no physical left or right, no literal sentence.

No new key (the image's words are the existing `engage.celebration.*` and `engage.share.caption.*` keys built by `buildShareComposition`), so `check:i18n` and en/fr parity are unchanged. `eslint/hex-allowlist.json` has no entry for any share file (they left it earlier, or were never in it) and may only shrink; it is not edited. Nothing under `src/dev` or using `__DEV__` is touched, so the dev bundle does not need a Metro request.

**Never:** Edit the frozen files above. Add a request, a route, a hook or a store key, or a permission. Put a GymOS wordmark, member name, phone, email or payment figure on the image, or change which nodes `buildShareComposition` produces. Read a theme-following hook in `ShareImageComposition.tsx` or in the share path of `CelebrationMiniMonth.tsx`. Make the image depend on the phone (font scale, Bold Text, Increase Contrast, theme). Weaken a test (retarget lists and pins only). Push. Start another story.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Share from a Light-theme phone | milestone 7 / 30 / 100 or a badge, theme Light | 360 by 640 composition, `background-dark`, `text-primary-dark` text, captured at 1080 by 1920; identical to a Dark-theme phone | N/A |
| Gym with a pale colour / a dark colour | `primary_color` `#FFFF00` / `#101820` | lit days and the badge glyph box in the colour adjusted for dark (contrast 3:1 on `background-dark`) | N/A |
| Gym with no colour or a malformed one | `hex` null or `zzz` | lit days and glyph box in `accent-fill-dark`, label on it `on-accent-dark` | N/A |
| Gym logo | `logoUrl` set | logo up to 120 (`shareLogoSize`), unclipped on `surface-raised-dark`, radius `sm`; capture waits for it | a failed logo is dropped for that URL, the image is made without it |
| No logo / no gym name | `logoUrl` null / `gymName` null | no logo node, no name line, no caption (as `buildShareComposition` decides) | N/A |
| Month of 6 rows, French milestone | 30 visites, 6-week month, long gym name | logo shrinks toward 48, nothing overflows 640, headline wraps to two lines without clipping | N/A |
| Badge | badge name, glyph, earned date | glyph box (72), name `title`, date `body-small` | N/A |
| Large device text, Bold Text, Increase Contrast | any phone setting | image unchanged (no font scaling, no bold, no high contrast) | N/A |
| Share error | capture or share fails | existing message and Retry on the screen (unchanged) | unchanged |
| Share image content | any input | no wordmark, member name, phone, email or payment data | N/A |
| Mini month on the celebration screen | screen passes `{ lit: accent.fill, empty: border }` | unchanged | N/A |

</frozen-after-approval>

## Code Map

- `apps/mobile/src/components/ShareImageComposition.tsx` (126 lines) -- rewritten as above; loses `ThemedText`, `IconChip`, `Spacing`, `LOGO_SIZE` 48 circle; keeps the settle protocol, the ref, the node order.
- `components/CelebrationMiniMonth.tsx` (49) -- `colors` required, hooks and fallback removed; new `lib/shareImageStyle.ts` and `lib/shareImageStyle.test.ts`.
- Reuse: `lib/themeResolve.ts` (`resolveColors`), `lib/accent.ts` (`resolveAccent`), `lib/typography.ts` (`resolveTypography`), `constants/typography` (`typographyTokens` for the line heights), `constants/tokens` (`spacingTokens`, `radiusTokens`), `lib/ui/structureSpec.ts` (`gymLogoSpec`), `components/ui/Icon`, `hooks/use-gym-accent-color` (`useGymBranding` only), `lib/celebrationLayout.ts` (`LOGO_MAX_SIZE` is the same 120; the share file keeps its own constant so the two stay independent). Read only: `lib/shareImage.ts`, `ShareImageHost.tsx`, `hooks/use-share-image.ts`, `hooks/use-share-context.ts`, `app/celebration/[milestoneId].tsx`, `components/BadgeDetailSheet.tsx` (the badge share path).
- Tests retargeted, never weakened: `lib/shareFlow.test.ts` (the font-scale pin counts `<Text` instead of `<ThemedText`; every other expected value holds), `lib/epic35Screens.source.test.ts` (new files join `EPIC_35_FILES`; the 35.9 and 35.10 byte-identity lists drop `ShareImageComposition.tsx`, which this story edits, and keep every other file; the 35.10 pins of the mini month's optional `colors` and its theme fallback and of the composition passing no colours are retargeted to the required prop and the dark set; new pins: the composition reads no theme-following hook, no `ThemedText` or `IconChip`, the mini month reads none either, the dark set comes from `shareColors`, `allowFontScaling={false}` on every text, the settle protocol lines, the frozen share files clean, no wordmark or member field), `lib/weeklyRing.source.test.ts` (`SCREEN_FILES` gains `lib/shareImageStyle.ts`; no sentence, no date work), `lib/scheme.test.ts` and `lib/epic32Review.source.test.ts` (host and `SHARE_BACKGROUND` pins unchanged), `lib/hexLiterals.test.ts` (no change expected), `lib/shareImage.test.ts` (unedited).

## Tasks & Acceptance

**Execution:**
- [x] `lib/shareImageStyle.ts`, `.test.ts` -- `shareColors` (dark set, pale, dark and missing gym colour; frozen; same object for the same colour; high contrast never read; every value equals the `-dark` token) and `shareLogoSize` (cap 120, floor 48, milestone and badge, months of 4, 5 and 6 rows, a total that never exceeds 640 minus padding at the worst case, with and without a logo node); run once with a wrong cap or a theme-following colour to show a test can fail
- [x] `CelebrationMiniMonth`, `ShareImageComposition` -- build and wire as above
- [x] source tests and the allowlist check above -- retarget; extend `epic35Screens.source.test.ts`; stage the edits with `git add` before the mutation proof (reintroduce `useTheme` into the composition and see the pin fail, then restore)
- [x] `docs/decisions.md` (dated entry, newest first; no fragile line citations), `sprint-status.yaml` (`35-11-share-image-fixed-dark-composition` to `review`, one `# last_updated` line), `deferred-work.md` (close the 35.10 share-path item; device checks to 38.1; the redundant host `ThemeScope`), one local commit with "35-11" in the subject

**Acceptance Criteria:**
- Given a milestone or a badge is shared from a Light or a Dark phone, in English or French, with or without a logo, then the image is composed at 360 by 640, captured at 1080 by 1920, dark with the token set's dark values, lit days and badge glyph in the gym colour adjusted for dark or `accent-fill-dark`, the logo up to 120, the numeral in `celebration-numeral`, and nothing private or GymOS-branded on it.
- Given the composition and the mini month's share path, then neither reads a theme-following hook, and `epic35Screens.source.test.ts` pins that.
- Given behaviour parity, then the nodes, gym name and logo, lit days, the share flow and the error message with Retry equal today's, and `shareImage.test.ts` and `shareFlow.test.ts` pass with no expected value changed.
- Given the commands under Verification, then they pass, lint warnings not up (73 or fewer); `scripts/ci-local.sh --only static` may fail only on the known load-sensitive `scripts/landing-gate` timing tests.

## Implementation Notes

Orchestrator read: built from the spec by one agent in two phases (spec, then code). `lib/shareImage.ts` already had `SHARE_BACKGROUND = colorTokens['background-dark']` and no share file was in the hex allowlist, so those two epic lines were already true and are now pinned. For the owner: the image is dark by construction (a pure dark colour set, no theme hook; the host's `ThemeScope` stays but nothing depends on it); the logo is now unclipped on `surface-raised-dark` up to 120 (a pure rule shrinks it toward 48 when a six-week month needs the room), no longer a 48 pt circle; the composition is on React Native `Text` with the type scale, never Bold Text, never font scaling. Existing pins retargeted, not weakened: `shareFlow.test.ts` counts `<Text` instead of `<ThemedText` for the font-scale rule (the one edit to a share test, no expected value changed), the 35.9 and 35.10 byte-identity lists drop `ShareImageComposition.tsx` (and the 35.9 list `shareFlow.test.ts`), the 35.10 mini month pins follow the required `colors` prop; `shareImage.test.ts` is unedited. `CelebrationMiniMonth` lost its fallback. Per-story review skipped (lighter revamp cadence). Device checks to Story 38.1.

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile test` -- expected: all pass, incl. `shareImageStyle`, the unedited `shareImage` tests and the retargeted source tests
- `pnpm run typecheck`, `pnpm run check:i18n`, `pnpm --filter @gymos/mobile lint` -- expected: pass, no new keys, warnings not above 73
- `bash scripts/ci-local.sh --only static` then `--only unit` -- expected: PASS per stage (no edits while it runs)
- `.claude/skills/bmad-sprint-planning/scripts/sprint_plan.py validate --status-file _bmad-output/implementation-artifacts/sprint-status.yaml` -- expected: valid

**Manual checks (owner, Story 38.1):**
- Share an image from a Light-theme phone and from a Dark-theme phone, in English and French, for a milestone and for a badge, with and without a gym logo, with a pale and a dark gym colour; confirm both are dark, the logo and lit days look right, the French milestone line does not clip, and nothing carries member data or a GymOS mark. Share on a phone with large text, Bold Text and Increase Contrast on: the image does not change.
