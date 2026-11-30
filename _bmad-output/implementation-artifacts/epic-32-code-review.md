# Epic 32 code review (2026-11-30)

Scope: stories 32-1 to 32-12 plus the first review-fix commit 613ffc18 (`7d0dc274^..613ffc18`, source and tests, 19,047 diff lines; lockfile, `_bmad-output` and the generated `iconPaths.ts` excluded). Story 33-1 (aef6f407) is NOT part of this review, but HEAD includes it, so ci-local ran on it.
Method: 4 chunks (A 32-2..32-6, B 32-7 and 32-8, C 32-9..32-11, D 32-1, 32-12 and 613ffc18), each read by Blind Hunter, Edge Case Hunter, Verification Gap and Acceptance Auditor (16 reviewers). The headline findings were re-checked against the code at HEAD by the orchestrator; findings marked (V) are verified, (R) are reviewer-reported only.

## Verdict

No acceptance criterion of 32-1 to 32-12 is hard-failed. The five defects of section A and the cheap test gaps of section B were fixed the same day (decisions.md, 2026-11-30); the findings that belong to a later screen story were written into that story's acceptance criteria (epics-mobile-revamp.md) and deferred-work.md; stories 32-1 to 32-12 are set to done. The epic itself stays in progress until the owner's real-phone pass. Release gate unchanged: light theme live on dark-tuned screens (section E).

## Disposition after the fixes

| Item | State |
|---|---|
| A1 cold-start light flash | fixed (lib/themeCrossFade.ts, tested) |
| A2 Check In info overlay contrast | fixed (role on-fill colour) |
| A3 useCountUp replay | fixed (countUpStep, tested) |
| A4 plannedDeltas double count | fixed (summable rows, sumPlannedDeltas, tested) |
| A5 SegmentedControl | fixed (8 pt gap, no selection for an unknown value, no zero-option division) |
| B test gaps | Icon fill, colour table, valueFor, Button inert, sheet dismiss, accent gym guard, Text prop order, markScreenReady, import walk over all of src: done; Text prop builder and ThemeCrossFade veil colour covered through the pure functions; release bundle sentinel deferred to 38.6 |
| C smaller items | fixed: Home notice border, recyclingKey, grabber hit area and dismiss action, flag store races, measure-bundle cleanup, MIT notice file, perf README method; the rest named per story in deferred-work.md |
| D bookkeeping | spec closure sections, 32-5 and 32-12 and 32-7 and 32-8 lines corrected, decisions.md entry written |

## Gates (ci-local on aef6f407)

| Stage | Result |
|---|---|
| static | PASS |
| deno | PASS |
| layout | PASS |
| unit | PASS, but turbo cache hit (FULL TURBO): the tests did not re-execute in this run |
| pgtap | 243/244; `no_expiry_notifications_for_inactive_gyms.test.sql` fails tests 3-6 and 9. Cause (V): the local database has no `0194` row in `supabase_migrations.schema_migrations` (0193 and 0195 are there) and its `private.send_push_notification` is the pre-0194 body without the inactive-gym guard. The epic range touches 0 files under `supabase/`. Fix is local only: apply 0194 (or find out why it was rolled back); production is not involved. |
| e2e | first run failed at "EADDRINUSE :::3200" before any test ran (known port trap, 3210 also a ghost port); rerun with `E2E_LANDING_PORT=3240`: PASS, 64 tests in 8.7 min. |

## A. Fix before closing the epic

1. **Light flash on a dark choice at cold start (V).** `ThemeCrossFade` is mounted outside the theme-ready gate and takes its first scheme from the device. When the stored choice lands, the gate opens and the scheme changes in one emit, so a veil in the old (device) colour covers the first frame and fades over 180 ms. Violates 32.5 AC 2 and the decisions entry. A late read after the 1,500 ms timeout does the same. Fix: no veil on the first ready transition. Also `reduceMotion` starts false, so Reduce Motion users get it too.
2. **Check In info overlay below 4.5:1 in dark (V).** Fill `#3B82F6` with hard-coded white text is 3.68:1; the token pairs the fill with black on-fill (`status-info-on-fill-dark #000000`, 5.7:1). The old `#1D4ED8` passed; 32.4 regressed it. Dark is the default theme and the overlay carries essential facts. Fix: use `info.onFill` for the title, body and button label.
3. **`useCountUp` replays when Reduce Motion is switched off (V).** The reduced branch returns before `playedFor.current = runKey`. Contradicts the hook's comment and 32.8 AC 2. No production screen uses it yet. Fix: set `playedFor` in the reduced branch; extract the decision as a pure function so it can be tested.
4. **`perf/baseline.json` `plannedDeltas` double-counts (V).** The three 32.7 rows sum to -777,870 against a real -388,935; the 32.12 row says -343,207 where its note says 336,829 measured; the -170,755 of 613ffc18 has no row; `bytes` 30,405 beside `measuredDelta` -32,095 mixes two quantities. The README tells Story 38.6 to add the rows. Fix: one authoritative row per measured change, breakdown rows marked non-summable.
5. **`SegmentedControl` (V).** Options sit 4 pt apart (`gap: SEGMENT_INSET`), epic requires 8; unknown `value` selects the first option (was none); zero options divides by zero; 44/48 hard-coded instead of the touch tokens; `segmentMinHeight()` is dead code. The Appearance control and three screens use it.

## B. Test gaps (cheap: extract a pure function, assert it)

Each of these would stay green if the line were broken, because the suite has no component renderer and the glue is pinned by source text only.

- `Icon`: `tint` precedence over `color`; size and weight lookup (`Icon.tsx:29`).
- `icons.test.ts`: colour-table check passes when a token is missing (both sides `undefined`); assert a hex string per entry.
- `theme-context.tsx` `valueFor`: the four (scheme x highContrast) cases and `ThemeScope` pass-through; also `ignoreHighContrast`.
- `Button`: `disabled={inert}` is the only thing stopping a loading button from firing `onPress` (double-submit on save and pay).
- `BottomSheet`: `closeDisabled` gating (scrim, swipe, Close, grabber) and the exit-unmount condition.
- Gym accent provider: `fetched?.gymId === activeGymId` (a regression shows gym A's colour for gym B).
- `Text`, `AmountText`, `Card`: prop composition (`resolveTypography(variant, bold)`, `typographyBehaviour` spread, placement).
- `ThemeCrossFade`: veil colour and Reduce Motion branch as a pure `(prev, next, reduceMotion)` function.
- `markScreenReady('home')` and `('checkIn')` call sites (Story 38.6 measures them).
- Release bundle: nothing proves `perf:bundle` output lacks the design-check page. The import test walks only `src/app` and static imports. Add a sentinel string check to `--check`, and walk all of `src` and dynamic `import()` / `require`.
- `designCheck.source.test.ts`: `toContain('Type')` is always true; the "returns null outside `__DEV__`" test now reads the unreachable page file, not the route stub.
- `fieldValidation`: empty required field with no `requiredMessage` returns `ok:false` with nothing to say.

## C. Smaller defects and design gaps (V unless marked R)

- Home denial notice: border and background are both `info.tint`, border invisible.
- `BackControl` has no disabled look; `ListRow` has no disabled state (R).
- Sheet grabber is a 24 pt pressable (below 44/48); it dismisses on tap.
- Banner "Got it" is always underlined and ignores Increase Contrast; it re-implements a tertiary button instead of using `Button`.
- Toast raised while a `BottomSheet` is open renders behind it (R). Toast queue drops identical consecutive messages and evicts the oldest past 3 (documented in decisions, not in the spec).
- `FormFrame`: no `keyboardVerticalOffset`; `KeyboardAvoidingView` plus `automaticallyAdjustKeyboardInsets` may double-adjust (R). `BottomSheet` has no keyboard handling although its demo is a form.
- `Input`: a blur-time error is silent on iOS (no live regions, `announce` only at submit) (R).
- `screenStateOf`: a failed refresh after a first load shows stale content with no signal; `{loading, hasLoadedOnce, no data}` returns `content`.
- `SwitchRow`: `labelRepeatsState` false-positives on "Reminders on rest days" and warns during render.
- Gym accent: a transient fetch failure is cached as `null` for the session (comment says unchanged behaviour); `fetched` is not reset at sign-out; colour with whitespace, `#RGB` or 8-digit alpha silently falls back to platform gold (R).
- `boldTextStore` and `createFlagStore`: a late initial read can overwrite a newer change event (R).
- Reduce Motion: only the root `Stack` fades. Tab switches and the onboarding `Stack` still slide; the `_layout.tsx` comment overclaims.
- `getContrastTextColor` changed from YIQ to contrast and now returns `string`; mid-tone colours now get black text.
- Hex lint misses named colours, `hsl()`, `PlatformColor` and `0x` numbers; the ratchet tracks files, not literal counts.
- `badgeColors()` has no fallback for an unknown role (`chipColors` does).
- French `spoken.*` lacks `_many`; `spokenKilograms` selects the plural from the unrounded value.
- Calendar corner glyphs are 16 pt in cells that can shrink below 32 pt (overlap) (R); decisions entry says "+2" where check, clock and shield grew by 4.
- `animated-icon.web.tsx` deleted while the `web` script and `app.json` web block remain; web now resolves the native overlay (R). Decide: stub or drop web.
- `perf` tooling: `measure-bundle.mjs` leaks its temp dir on a failed export, swallows `--check` after `--out`, uses `npx expo`, parses fonts from CLI text; `baseline.json` names a commit that has no `perfMarks` code; marks use `performance.now()` since JS start (32.1 AC 1 says process start); Check In time includes the tester's tap.
- `generate-icons.mjs`: no `viewBox` check, no duplicate-name check.
- Phosphor MIT notice exists only in a comment of the generated file.
- Pulses: the Check In bracket loop still runs forever (frozen by 32.8, recorded). The epic rule "pulses stop after 3 cycles or 5 s" is therefore not met by it. (Corrected 2026-11-30: the at-risk pulse was listed here too; it runs three iterations per focus and is finite.) This needs a named later story in `deferred-work.md`.
- `ICON_BADGE_GLYPHS` is not exported from `constants/icons.ts` as spec 32.7 says (the map is a private `GLYPHS` in `badgesView.ts`); not recorded as a deviation.
- `accent.test.ts` (32.6 file) edited in the 32.11 batch with a file-wide `vi.setConfig({ testTimeout: 30_000 })`; per-test timeouts on the two property loops would be narrower.
- GymLogo and Avatar: no `recyclingKey`; the previous gym's bitmap may show until the new one decodes (R, device check).

## D. Spec and decision bookkeeping

- 613ffc18 has no `decisions.md` entry (design-check move, 1,500 ms read timeout and its trade-off, `ignoreHighContrast`, sheet slot release).
- Spec 32.5 still says "the root gate has no timeout on the read".
- Spec 32.8 says Increase Contrast reaches `ThemeScope` (the share image); `ignoreHighContrast` reverses that.
- 32.8 decisions entry says "no screen adopts them", but `_layout`, `useTheme` and `SchemeProvider` do.
- 32.12 spec says four earlier tests were edited; three were.
- DESIGN.md still carries the 6.03 contrast figure (real lowest 5.51) and the "24 h branding cache" claim, both recorded as wrong only in `decisions.md`.
- Epic context line 45 names `src/app/dev/design-check.tsx` as the dev page; the page is `src/dev/DesignCheck.tsx` behind a route stub.
- The `*.source.test.ts` "no screen adopts X yet" guards (`actionsFields`, `feedback`, `structure`, `screenState`) fail by design when Epics 34-37 adopt a component; each adopting story must update the allowlists.

## E. Release gate

From 32-4 the light scheme follows the device, but about 30 allowlisted screens still hard-code dark colours until Story 38.3. A member whose phone is in light mode sees mixed screens. Declared in the spec. Production has real gyms: this branch must not reach master or a store build before Epic 38.

## F. Reviewer findings that do not hold at HEAD

- Design-check page shipping in release: fixed by 613ffc18 (route stub plus `__DEV__` require).
- `Input` overwriting a caller's `accessibilityHint` / `accessibilityState`: omitted from the props type at HEAD.
- Root gate hanging forever on a hung read: 1,500 ms timeout at HEAD.
- Stale "Story 33.1 replaces it" comment in `spoken.ts`: gone at HEAD (33-1 landed).
- `ThemeCrossFade` flash on the second theme change: fixed in 613ffc18 (but pinned by source text only).
- `SwitchRow` double toggle: unverified, on the device checklist.
- `SheetHeader` grabber dismissing during `closeDisabled`: `BottomSheet` passes `requestClose`, which is guarded.

## G. Verified clean by the auditors

Token drift against DESIGN.md, contrast rows, the eight legacy aliases, hex rule and ratchet wiring, the sixteen type styles and `amountFit` spine cases, status-role registry (exactly eight red states, processing moved to action), accent algorithm and the twenty fixture lines, theme preference store, 46 glyphs in both weights and the Material to Phosphor mappings, motion constants against DESIGN.md, haptic call sites, `spoken.*` keys in both languages, 32.9 button states and validation timing matrix, 32.10 feedback specs and `screenStateOf` matrix, 32.11 list, avatar, sheet motion and swipe rule, all 32.12 criteria, no hex in new non-test source, no left/right properties in new files.

## Owner device checklist (additions to what the story specs already list)

Cold start with a dark choice on a light phone (no light frame); Check In info overlay in dark; gym switch shows no previous logo or avatar; `SwitchRow` direct tap on the native switch; Appearance control stacking and 44/48 targets; toast timing and pause; FormFrame above the keyboard under a header; calendar corner glyphs at the narrowest cell.
