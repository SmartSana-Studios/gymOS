---
title: '37-2 Country picker (the sheet of MA-02, presentation only)'
type: 'feature'
created: '2026-12-02'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '47d82783'
context:
  - '{project-root}/_bmad-output/planning-artifacts/epics-mobile-revamp.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-37-context.md'
  - '{project-root}/apps/mobile/AGENTS.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** the country sheet that `PhoneInput` opens (`components/ui/CountryPickerModal.tsx`, 195 lines) is the last old-style surface of MA-02. It is a bare React Native `Modal` with `presentationStyle="pageSheet"` (a page sheet on iOS, a full-screen page with no grabber on Android), a `ThemedText` title, a bare `TextInput` with a raw 1-pt border, no visible label and an `autoFocus` that raises the keyboard over the list the moment it opens, a `FlatList` whose `renderItem` is an inline closure that builds a new `Pressable`, `onPress` arrow and style array for every row on every render (the list is up to the 50 or so Sub-Saharan countries plus a held one), rows of `ThemedText` at the default weight with no `body-strong` name or `body-small` dial code, a 20-pt flag, a selected mark with no spoken state beyond `selected`, a plain "No country found" text with no announcement, no swipe or scrim dismissal, no focus move on open or return on close, and the search folding and filter logic inlined in the component so no test can reach it. The keyboard of the number field behind it can still be up.

**Approach:** Story 37.2 of `epics-mobile-revamp.md` (with the Epic 37 intro and rules, DoD-S1 to DoD-S6, EXPERIENCE MA-02 "Country picker", DESIGN `sheet-country-picker` and "Sheet: country picker", `bottom-sheet` and `list-row`) is the source of truth. Rebuild the sheet on the shared `BottomSheet` (full height, which also gives the title with focus on open, the visible Close, swipe-down, scrim tap and Android back), with the title "Select country", the shared `Input` (the search field, first), then divided rows built on the `list-row` pattern: a 24-pt flag emoji hidden from assistive technology (the only place flag emoji remain), the country name at `body-strong`, the dial code at `body-small` at the end edge, and a `check` in `text-primary` on the selected row; one spoken label per row, "Côte d'Ivoire plus 225", with the selected state. The accent-folding and filter logic moves unchanged into the pure `lib/countrySearch.ts` with a test. An empty result reads "No country matches" and is announced. Selecting a row selects, closes and clears the query; closing clears it too. Focus returns to the country-code button on close. Nothing the member could do before is lost and no phone logic changes.

## Boundaries & Constraints

**Always (frozen logic, NFR-030):** `onChange` of `PhoneInput` still emits a valid E.164 string or `null`; the Sub-Saharan filter (`isTargetCountry(code) && Boolean(COUNTRY_NAMES[code])`), the Tara Money list, the held-number extra option, the alphabetical sort by displayed name (`localeCompare` in the caller's locale), `DEFAULT_COUNTRY`, `deriveFromValue`, `emit`, `handleSelectCountry` and the external-reset effect of `PhoneInput` are the same text; `renew.tsx`, `pay-session.tsx` and `components/payment/PaymentPayerPhone.tsx` are not edited and keep opening the same picker (their phone fields inherit it). The picker's contract with `PhoneInput` stays `visible`, `onClose`, `countries`, `selectedCode`, `onSelect(code)` (plus one additive optional `returnFocusRef`); `PickerCountry` keeps its three fields. The search is today's: it folds accents (NFD, combining marks removed), turns curly apostrophes into straight ones, lowercases, trims the query, and a country matches when its folded name includes the folded query or its dial code includes the query as typed; an empty query returns every country in the order given. These move into `lib/countrySearch.ts` with the same behaviour (the same expressions), and the flag emoji helper moves with them unchanged.

**Screen rules, the sheet:** it is the shared `BottomSheet` with `fullHeight` and `avoidKeyboard` (it holds a field) and a new additive `listBody` prop (below), title "Select country" (the existing `phoneInput.selectCountry`), so the sheet gives: the grabber, the `heading` title with the `header` role and the visible Close (`x`, 44 hit area, labelled "Close") at the end of the title row, swipe-down on the header, scrim tap and Android back dismissal, and focus moved to the title on open. `returnFocusRef` is the country-code button of `PhoneInput`, so the screen reader's focus returns to it on close (a close by selection, a swipe, the scrim, Back or Close alike). The search is the shared `Input` (label "Search country", always visible; not a placeholder), no `autoFocus` (focus belongs on the title on open, and a keyboard raised over a full-height list hides the list; the member taps the field when they want to type) [ASSUMPTION], `autoCorrect` and `autoCapitalize` off, `returnKeyType="search"`. The number field's keyboard is dismissed when the picker opens (`Keyboard.dismiss()` in `PhoneInput`'s opener), so a full-height sheet never opens under a raised keyboard [ASSUMPTION]. Then the list, as the sheet's own scrolling body: a `FlatList` with `keyboardShouldPersistTaps="handled"` and `keyboardDismissMode="on-drag"`, a stable `renderItem` and `keyExtractor`, and a memoised prop-only row. A sheet body that is a `ScrollView` would nest a vertical list in a scroll view and lose virtualisation, so `BottomSheet` gains the additive `listBody` prop: the body is a plain flexible `View` (no `ScrollView`), the host's list scrolls itself, and the footer, the header and the keyboard behaviour are unchanged; a sheet that does not pass it is byte-for-byte the same.

**The row (the `list-row` pattern, `lib/ui/structureSpec.ts` `listRowSpec`):** at least 56 high (`row-min-height`, which clears 44 pt iOS and 48 dp Android), content inset by `screen-margin`, a hairline `border` divider, pressed shows `surface`, the focus ring drawn inside the row. In order: the flag at 24 pt (fixed, it does not scale), the name at `body-strong` (wraps in full, never ellipsised), the dial code "+225" at `body-small` `text-secondary` at the end edge, and a 24-pt slot at the very end that holds the `check` (`text-primary`) on the selected row and nothing otherwise, so selecting never re-wraps the name. The gap between those four parts is 8 (`spacing-2`) [ASSUMPTION: the epic's "8-pt gap between adjacent rows" is read as the gap between a row's adjacent parts, because a divided list has no gap between rows]. Above 130% font scale (`FONT_SCALE_STACK`, a pure `countryRowStacks(fontScale)` in `lib/largeFontLayout.ts`) the dial code moves under the name (`body-small`, start edge) instead of sharing the line, so a long name keeps the width at 200%; the flag and the check stay. One spoken label per row from one catalogue message ("{{name}} plus {{code}}", French "{{name}} plus {{code}}"), the `button` role, `accessibilityState={{ selected }}`; the flag is `accessibilityElementsHidden` and `importantForAccessibility="no-hide-descendants"`. The row is memoised, takes primitives (code, name, calling code, `selected`, `stacked`) and one stable `onSelect(code)`, and builds no object per render beyond its own small style arrays; a long list never re-renders every row when the selection changes (only the two rows whose `selected` flips).

**Empty result:** when the filter finds nothing the list shows one compact line, "No country matches" (`body`, `text-secondary`, start-aligned, 16 under the field), mounted through `LiveAlert` so it is spoken when it appears (iOS `announce`, Android live region). There is no compact variant of the shared `EmptyState` (it is a 48-pt-glyph, title and body block) and the epic asks for no new shared part, so the line is built here from `Text` and `LiveAlert`; recorded as a judgment call. The old key `phoneInput.noCountryFound` is replaced by `phoneInput.noCountryMatches` (en and fr).

**Design system rules (DoD-S1 to DoD-S6):** no hex literal, no physical left or right (start and end only), tokens only, copy through locale keys with `en.json` and `fr.json` parity (French flagged for a native read), no `ThemedText`, `ThemedView`, `Card`, `IconChip`, no `TextInput` of its own and no MaterialIcons in a rewritten file; the picker and the row are prop-only (no supabase, service, router, offline-context or data hook; `useTheme` allowed); 200% font scale wraps and clips nothing; the safe-area bottom inset is applied once, by the sheet (the list's content container adds none of its own); the sheet is a modal over MA-02 with no loading, error or suspended state (the list is local data); weakest phone: no per-frame JS, no animated value of its own, the filter runs once per query in a `useMemo`, `initialNumToRender` and `windowSize` kept small, no `getItemLayout` (row heights vary with the name wrapping).

**Never:** change what `onChange` emits, the country list, its order or its Sub-Saharan filter, the held-number option, a `PhoneInput` prop's meaning, a call site, a service, `supabase/`, `package.json` or the lockfile; add a dependency or a new shared component beyond the row and the additive `BottomSheet` prop; build a third-party picker or a new route; edit `renew.tsx`, `pay-session.tsx`, `PaymentPayerPhone.tsx`, `lib/i18n.ts`, `lib/onboarding-context.tsx` or `COUNTRY_NAMES` (the names table is generated, and its correction is a separate deferred item); edit the expected value of an existing test or drop or loosen an assertion (a pin whose subject this story deliberately changes is retargeted to a stricter or equal pin, each listed in the notes); push; start another story; close the epic.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Open from MA-02 | tap the country-code button | the number field's keyboard is dismissed; a full-height sheet slides up with the title "Select country", Close, the search field, the full list; focus on the title | N/A |
| Open under Reduce Motion | on | the sheet fades (shared behaviour), nothing travels | N/A |
| Selected row | Cameroon selected | its row shows the `check` at the end edge; no other row does | N/A |
| Type "cote" | accent-free query | "Côte d'Ivoire" listed (folded match) | N/A |
| Type "côte d’ivoire" | accent and curly apostrophe | same row (apostrophe normalised) | N/A |
| Type "225" | dial code | every country whose dial code includes "225" | N/A |
| Empty query or spaces | "" or "   " | the whole list in the caller's order | N/A |
| Type "zzz" | no match | one line "No country matches", announced; no rows | N/A |
| Select a row | tap Nigeria | `onSelect("NG")`, the sheet closes, the query is cleared, `PhoneInput` selects it and emits as before; focus returns to the country-code button | N/A |
| Reopen after a close | any | the query is empty and the full list shows | N/A |
| Dismiss without selecting | swipe the header, tap the scrim, Android back or Close | the sheet closes, the query is cleared, the country is unchanged; focus returns to the button | N/A |
| Screen reader | VoiceOver or TalkBack | the title is a header; each row is one element "Côte d'Ivoire plus 225" with the selected state; the flag is silent; the empty line is spoken when it appears | N/A |
| Long name at 200% font scale | font scale 2 | the name wraps in full, the dial code sits under it, the row grows, the flag and the check stay, nothing clipped | N/A |
| Keyboard up (the member tapped the search field) | any | the sheet gives way to the keyboard (`avoidKeyboard`), the list scrolls, a tap on a row still works (`keyboardShouldPersistTaps="handled"`) | N/A |
| Held number from another country | value from a non-target country | its country is the extra option in the list, selected, and can be picked again | unchanged |
| From Renew and Pay for session | tara-money list | the same sheet with that list, the same selection | unchanged |
| Another sheet open | any | not applicable: no screen that holds a `PhoneInput` opens a `BottomSheet` at the same time; if one ever did the shared one-level rule closes the picker again | shared rule |

</frozen-after-approval>

## Code Map

- `apps/mobile/src/lib/countrySearch.ts` and `countrySearch.test.ts` (new, pure) -- `foldForSearch` (the same expressions), `filterCountries(countries, query)` (the same filter, generic over `{ name, callingCode }`), `flagEmoji(code)` (moved unchanged). Tests: "Côte d'Ivoire" by an accented and a plain query, by a curly apostrophe, a dial-code query, an empty and a spaces-only query (the same array back), no match, and the flag for CM and CI.
- `apps/mobile/src/lib/largeFontLayout.ts` and its test -- `countryRowStacks(fontScale)` (above `FONT_SCALE_STACK`).
- `apps/mobile/src/components/ui/CountryRow.tsx` (new, prop-only, memoised) -- one row on `listRowSpec`.
- `apps/mobile/src/components/ui/CountryPickerModal.tsx` -- rewritten around the same props plus `returnFocusRef`: `BottomSheet` (`fullHeight`, `avoidKeyboard`, `listBody`), the shared `Input`, the `FlatList` of `CountryRow`, the compact empty line through `LiveAlert`; the query state, `handleClose` and `handleSelect` clear the query.
- `apps/mobile/src/components/ui/BottomSheet.tsx` -- one additive prop, `listBody`: the body is a flexible `View` and not a `ScrollView`. A sheet that does not pass it is unchanged.
- `apps/mobile/src/components/ui/PhoneInput.tsx` -- additive: a ref on the country-code button, handed to the picker as `returnFocusRef`, and `Keyboard.dismiss()` where the picker opens. The picker is still opened and fed as before.
- `apps/mobile/src/locales/en.json`, `fr.json` -- `phoneInput.searchCountry` (the label, no ellipsis), `phoneInput.noCountryMatches` (replaces `noCountryFound`), `phoneInput.countryRow` ("{{name}} plus {{code}}").
- `apps/mobile/src/lib/epic37Screens.source.test.ts` -- `EPIC_37_FILES` gains the picker, the row and `lib/countrySearch.ts`; a `Country picker (Story 37.2)` block; the byte-identical list loses `CountryPickerModal.tsx` (its subject is deliberately changed here: retargeted to the new pins) and keeps the callers.
- `apps/mobile/src/lib/ui/sheetSpec.test.ts` or the epic test -- a pin that `BottomSheet` without `listBody` still renders its `ScrollView` with the same props.
- `docs/decisions.md`, `_bmad-output/implementation-artifacts/deferred-work.md`, `sprint-status.yaml`.
- Read only, must pass unchanged: `lib/phoneInputTargetCountries.source.test.ts`, `lib/epic32Review.source.test.ts`, the `PhoneInput` pins of `epic36Screens.source.test.ts` and `epic37Screens.source.test.ts`, `lib/ui/sheetSpec.test.ts`.

## Tasks & Acceptance

**Execution:**
- [x] baseline: the mobile suite is green before any edit (count recorded)
- [x] pure first: `lib/countrySearch.ts` (moved logic, same expressions), `countryRowStacks` and their tests
- [x] locale keys in en and fr (French flagged for a native read); `BottomSheet` `listBody`; `components/ui/CountryRow.tsx`; `CountryPickerModal.tsx` rewritten; `PhoneInput` additive (ref, opener)
- [x] tests: the `Country picker (Story 37.2)` block in `lib/epic37Screens.source.test.ts`; stage first, then show a new pin fail against the old picker and one against a mutation (an inline `renderItem`, a `ScrollView` body for the list, `autoFocus` on the search, a raw `accessibilityLiveRegion`)
- [x] diff the picker's search and flag logic against HEAD (the expressions are the same text, only moved)
- [x] `docs/decisions.md` (dated, newest first, no line citations), `deferred-work.md` (follow-ups; the device walk to 38.1, weakest phone to 38.6), `sprint-status.yaml` (`37-2` to `review`, one `last_updated` line, the epic stays in-progress), the story notes, one local commit with "37-2" in the subject

**Acceptance Criteria:**
- Given the picker opens from the country-code button, then it is a full-height sheet on the shared `BottomSheet` with the title "Select country", a visible Close (`x`, 44 hit area, labelled "Close"), swipe-down, scrim tap and Android back dismissal, focus moved to the title on open and returned to the country-code button on close.
- Given the sheet content, then the search `Input` comes first, then divided rows on the `list-row` pattern: a 24-pt flag emoji hidden from assistive technology, the name at `body-strong`, the dial code at `body-small` at the end edge, and a `check` in `text-primary` on the selected row; the flag emoji appear nowhere else in the picker's files besides this row.
- Given the list and the search, then the list stays alphabetical by the displayed name (the caller's order), the search ignores accents and curly apostrophes and matches the name or the dial code, an empty result reads "No country matches" in one compact announced line, and a selection selects, closes and clears the query (a dismissal clears it too).
- Given `lib/countrySearch.ts`, then its test covers accented and plain queries for "Côte d'Ivoire", a dial-code query, an empty query and no match, and the folding and filter expressions are the same text as before.
- Given each row, then it is one element for a screen reader ("Côte d'Ivoire plus 225", one catalogue message) with its selected state, the row is memoised with a stable handler and a stable `renderItem` (no inline closure per row), and above 130% font scale the dial code drops under the name.
- Given `BottomSheet`, then it gained only the optional `listBody` prop (a sheet without it renders the same `ScrollView`), and `lib/epic32Review.source.test.ts` and `lib/ui/sheetSpec.test.ts` pass unchanged.
- Given DoD-S1 to DoD-S6, then no hex literal, no physical side, no `ThemedText`, key parity, 200% font scale wraps without clipping, hit areas hold (the row at least 56, Close 44 or 48), the bottom inset is applied once (by the sheet), and the device checks (the picker opened from MA-02, Renew and Pay for session looks the same and still selects, in light and dark and in English and French; TalkBack and VoiceOver; an Android phone with Display size largest; the weakest phone scroll) are recorded in `deferred-work.md`.
- Given NFR-030, then `onChange` still emits a valid E.164 string or `null`, the Sub-Saharan filter, the held-number option and the other strings of `lib/phoneInputTargetCountries.source.test.ts` pass unchanged, `renew.tsx`, `pay-session.tsx` and `PaymentPayerPhone.tsx` are not edited (diff against HEAD), and the existing tests pass.
- Given `pnpm --filter @gymos/mobile test`, `pnpm run typecheck`, `pnpm run check:i18n`, mobile lint (warnings not above 73), `scripts/ci-local.sh --only static` and `--only unit` and the sprint-status validator, then they pass (static may fail only on the known load-sensitive `scripts/landing-gate` timing tests; rerun once and say so).

## Implementation Notes

Built in the right order: the spec and the sprint-status line were committed (`0ef4cfab`) before any code. Baseline before any edit: 4436 tests in 141 files, green. After: 4471 tests in 142 files (35 new: `lib/countrySearch.test.ts`, `countryRowStacks` in `largeFontLayout.test.ts`, the `Country picker (Story 37.2)` block of `lib/epic37Screens.source.test.ts`). Typecheck, `check:i18n` (790 keys, parity) and lint (72 warnings, baseline 73, none in a touched file) pass. New files: `lib/countrySearch.ts`, `components/ui/CountryRow.tsx`; rewritten: `components/ui/CountryPickerModal.tsx` (195 to about 110 lines); additive: `BottomSheet.tsx` (`listBody`), `PhoneInput.tsx` (a ref on the country-code button, `returnFocusRef`, `Keyboard.dismiss()` where the picker opens), `largeFontLayout.ts` (`countryRowStacks`), the locale files.

Judgment calls: see the decisions entry and the third `deferred-work.md` entry of 37.2 (no autofocus on the search, the keyboard dismissed on open, the one-line empty result instead of a compact `EmptyState`, the 8-pt gap read as the gap between a row's parts, the French first draft). Test edits beyond new tests (retargets, each equal or stricter): the byte-identical list of `epic37Screens.source.test.ts` no longer lists `CountryPickerModal.tsx` (its subject is deliberately changed, now pinned by the new block; the callers `renew.tsx`, `pay-session.tsx` and `PaymentPayerPhone.tsx` stay in it and are unedited), and the `Input` adopter allowlist of `actionsFields.source.test.ts` gains the picker. New pins shown failing (edits staged first): the old picker from HEAD fails seven of the new pins; an inline `renderItem`, an `autoFocus` on the search, a missing query clear on select, the picker without `listBody` and a flag no longer hidden from assistive technology each fail exactly their own pin; all restored. Search and flag expressions diffed against HEAD: the same text, moved.

Not proved here: nothing is rendered in a test, so layout, scroll, virtualisation behaviour, the keyboard, focus movement and announcements on both platforms are device checks (Story 38.1), the weakest phone is 38.6, both in `deferred-work.md`.

Verification run: the mobile suite 4471 tests in 142 files pass; `bash scripts/ci-local.sh --only static` PASS (99 s, no landing-gate flake); `--only unit` PASS (69 s); the sprint-status validator reports valid. No `src/dev` or `__DEV__` file was touched, so no DEV bundle request was needed.

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile test` -- expected: all pass, the baseline count plus the new tests
- `pnpm run typecheck`, `pnpm run check:i18n`, `pnpm --filter @gymos/mobile lint` -- expected: pass, warnings not above 73
- `bash scripts/ci-local.sh --only static` then `--only unit` -- expected: PASS per stage (no edits while it runs)
- `uv run .claude/skills/bmad-sprint-planning/scripts/sprint_plan.py validate --status-file _bmad-output/implementation-artifacts/sprint-status.yaml` -- expected: valid

**Manual checks (owner, Story 38.1):** open the picker from MA-02, from Renew and from Pay for session in light and dark, English and French (same look, still selects); VoiceOver and TalkBack on the title, a row and the empty line; swipe down, tap the scrim, Android Back and Close each return focus to the country-code button; search "cote", "côte d’ivoire" and "225"; an Android phone with Display size largest (long names wrap, the dial code under the name, nothing clipped); scroll the list on the weakest phone (38.6); the search field is not auto-focused, check that is acceptable.
