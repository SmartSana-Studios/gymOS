---
title: '33-2 Decimal separator by locale'
type: 'feature'
created: '2026-11-30'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '876033005c24e631985b60808f69681a08ba8191'
context:
  - '{project-root}/_bmad-output/planning-artifacts/epics-mobile-revamp.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-33-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** A member with a French keyboard types "72,5" into a decimal field and the app rejects it ("Check the values you entered"), because `Number("72,5")` is `NaN`. The Progress screen then prints measurements with a dot in French ("72.4 kg", "+1.5 kg").

**Approach:** Story 33.2 of `epics-mobile-revamp.md` is the source of truth for the acceptance criteria. Add a pure `parseDecimalInput` (dot or comma, one separator) used by the three decimal-pad consumers, and `formatDecimal` in `lib/localeFormat.ts` used by every measurement the Progress screen displays. The shared schemas and every service stay untouched.

## Boundaries & Constraints

**Always:** English behaviour is unchanged: text that parsed before ("72.5", "72", "72.") parses to the same number, text that was invalid stays invalid, and an invalid or out-of-range value reaches the unchanged schema and gets the same error text. One cached `Intl.NumberFormat` per (locale, options) through `formatNumberWithLocale`. Units stay Latin text after a plain space. The delta colour rule is untouched. No new catalogue key, no new hex, no layout change.

**Never:** Change `packages/types`, any file under `services/`, `supabase/`, the OTP or phone inputs, or the keyboard type. Convert the thirteen raw calls left to later stories (this story's `formatChartDate` stays as it is). Add a minus sign or an exponent to what the fields accept. Push. Start another story.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Dot or comma | "72.5", "72,5", "72" | the number 72.5, 72.5, 72 | N/A |
| Edges | ".5", "5,", " 72,5 " | 0.5, 5, 72.5 (trimmed) | N/A |
| Empty | "", "   " | `null` (the field is not logged) | N/A |
| Not a decimal | "7,2,5", "1.234,5", "7.2.5", "abc", "-5", ",", ".", "7 2" | invalid; the screen hands `NaN` to the schema, as `Number("abc")` did | the schema's existing error text |
| Out of range | "0", "0,0", "600" | parses; the unchanged schema rejects it | the schema's existing error text |
| English display | 72.4, 86, delta 1.5, delta 0 | "72.4 kg", "86 cm", "+1.5 kg", "0.0 kg" | N/A |
| French display | 72.4, 86, delta 1.5, delta -1.5 | "72,4 kg", "86 cm", "+1,5 kg", the ICU minus then "1,5 kg" | N/A |

</frozen-after-approval>

## Code Map

- `apps/mobile/src/lib/decimalInput.ts` -- new, pure: `parseDecimalInput(text)` returns `{ kind: 'empty' | 'number' | 'invalid' }` (a number carries `value`), and `decimalForSchema(text)` returns `null`, the number, or `NaN`.
- `apps/mobile/src/lib/localeFormat.ts` -- add `formatDecimal(value, language, { fractionDigits?, signed? })` over `formatNumberWithLocale`: no grouping, `signDisplay: 'exceptZero'` when signed, exactly `fractionDigits` digits when given, else up to 10 and none forced.
- `apps/mobile/src/app/onboarding/body-profile.tsx` -- the two `bodyProfileSchema.safeParse` inputs (height, starting weight).
- `apps/mobile/src/components/LogEntrySheet.tsx` -- `toNumberOrNull` for the six measurements (weight, waist, chest, hips, arms, thighs); `hasAnyField` keeps its `trim() !== ''` rule.
- `apps/mobile/src/app/progress/index.tsx` -- `formatDelta` and the five displays (current weight, "since start" delta, chart point label and selected point, measurement rows with their deltas), all with `i18n.language`.
- `apps/mobile/src/app/progress/entries.tsx` and the photo detail screen -- read again: they show dates and field names only, no measurement value, so nothing to convert.
- `apps/mobile/src/lib/localeFormat.test.ts` -- new rows; `lib/decimalInput.test.ts` -- new.

## Tasks & Acceptance

**Execution:**
- [x] `lib/decimalInput.ts` and `lib/decimalInput.test.ts` -- parser and the matrix above, plus a table of every string that parsed to a finite number before and still does -- the English parity guarantee
- [x] `lib/localeFormat.ts` and `lib/localeFormat.test.ts` -- `formatDecimal`; rows for English and French, zero, negative, whole, one-digit delta, and what Node's ICU emits for the minus sign and for -0.04 at one digit
- [x] `app/onboarding/body-profile.tsx`, `components/LogEntrySheet.tsx` -- parse with `decimalForSchema`; same error handling
- [x] `app/progress/index.tsx` -- `formatDelta` and the displays through `formatDecimal`
- [x] `lib/decimalInput.source.test.ts` -- every source file with `keyboardType="decimal-pad"` (today three fields in two files) imports `decimalForSchema` and has no bare `Number(` on field text, and fails when a new decimal field skips the parser (gates reach their consumers); `progress/index.tsx` has no `toFixed(` and no `} kg` or `} cm` template
- [x] `docs/decisions.md` (dated entry, newest first), `sprint-status.yaml` (`33-2` to `review`, `last_updated` line), one local commit with "33-2" in the subject

**Acceptance Criteria:**
- Given the French keyboard, when "72,5" is typed in Body profile or the Log entry sheet, then it saves as 72.5 online and offline (the queued path), with the same "at least one field" rule and the same client entry id on retry.
- Given the Progress screen, when the language is French, then weights, measurements, deltas and the chart labels read with a comma and in English with a dot, and the delta colour rule is unchanged.
- Given `pnpm run typecheck`, `check:i18n`, mobile lint and the mobile tests, then they pass and no service test changed.

## Implementation Notes

Built by a fresh subagent from this spec, then read against the diff by the orchestrator. Differences from the text above, all recorded in `docs/decisions.md` (2026-11-30, Story 33.2): the parser also accepts a leading "+" (`Number` did, so English parity holds); Node prints the ASCII hyphen-minus for the French negative delta, not U+2212, so the test compares with a direct `Intl.NumberFormat("fr-FR")` call and accepts either sign (the matrix row says "the ICU minus": it means whatever the platform prints); `Intl` and `toFixed(1)` can differ by one tenth at an exact binary tie (a delta of 0.95 reads "+1.0"); `src/dev/DesignCheck.tsx` has a decimal-pad field that saves nothing and is excluded from the gate test by name. Orchestrator review fixes: a non-finite value gives an empty string like `formatFcfa` (the subagent had it read as 0), the minus-sign comment says "the platform's minus", one mis-indented line in `LogEntrySheet.tsx`. The lighter revamp cadence skips the per-story review ceremony; the matrix audit found every row covered by a test that ran and passed.

## Spec Change Log

## Review Triage Log

## Design Notes

A pasted "1e3" or "0x1f" parsed before (1000, 31) and is now invalid; a decimal pad cannot type them and both fail the schema ranges anyway. A signed delta that rounds to zero ("-0.04" at one digit) printed "-0.0" before and prints "0.0" now (`signDisplay: 'exceptZero'`).

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile test` -- expected: all pass, including the new files
- `pnpm run typecheck`, `pnpm run check:i18n`, `pnpm --filter @gymos/mobile lint` -- expected: pass, lint warnings unchanged
- `bash scripts/ci-local.sh --only static` and `--only unit` -- expected: PASS per stage

**Manual checks (owner, Expo Go, French then English):**
- Phone A Amina Njoya `+237 699000001`, OTP `123456`: type "72,5" in Log entry and in Body profile, both save; Progress shows "72,5 kg" and "+1,5 kg" in French, "72.5 kg" and "+1.5 kg" in English; log an entry in airplane mode and see it sync after reconnecting.

## Closure review (2026-11-30)

Reviewed with the whole of Epic 33 (four independent reviewers over the combined diff of 33.1, 33.2 and 33.3, the full local CI green for 31739a7d). No acceptance criterion violated. Fixed in the epic review (docs/decisions.md, 2026-11-30): the date cache limit is 64 (it was 24, which the app's own patterns and call sites can exceed after a language switch), with a test that a second pass of every pattern builds no formatter; the cache key skips undefined and serialises object options; `formatDecimal` decides the sign itself (a gain's "+", no sign on zero, no "-0") so it does not depend on Hermes honouring `signDisplay`, and clamps `fractionDigits`; the Progress measurement formatters live in `lib/progressFormat.ts` with tests for both languages. Device checks (French keyboard, the minus sign, the date patterns on the weakest Android) are carried into Story 38.1.
