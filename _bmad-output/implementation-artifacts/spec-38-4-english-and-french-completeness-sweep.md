---
title: '38-4 English and French completeness sweep (completeness.test.ts, formatAndLayout.source.test.ts, the date and number ceiling table emptied)'
type: 'chore'
created: '2026-12-03'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '688287a1'
context:
  - '{project-root}/_bmad-output/planning-artifacts/epics-mobile-revamp.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-38-context.md'
  - '{project-root}/_bmad-output/planning-artifacts/ux-designs/ux-gym_os-2026-11-28/EXPERIENCE.md'
  - '{project-root}/apps/mobile/AGENTS.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Key parity between `en.json` and `fr.json` is checked, but nothing proves that every key the app asks for exists, that a French value is not the English one pasted in, that every `{{placeholder}}` and plural form is there, that no screen holds a hard-coded sentence, that no date, number or amount is formatted outside `lib/localeFormat.ts`, or that the files the revamp touched use logical start and end. The ceiling table of Story 33.1 still holds two raw date calls (`lib/weeklyGoalSheet.ts`, `lib/homeView.ts`).

**Approach:** Story 38.4 of `epics-mobile-revamp.md` (with the Epic 38 intro, `epic-38-context.md`, UX-DR171, UX-DR172, EXPERIENCE "Date and time patterns", DoD-S4, NFR-030) is the source of truth. A proof story: two new tests and the smallest presentation fixes the sweeps reveal.

1. **`src/locales/completeness.test.ts`** (new). Catalogue: the same key set in both files and `scripts/check-i18n-key-parity.mjs` reports the mobile folder in parity (and still lists the other three folders); no empty value except the six reserved mascot keys; every plural key has `_one` and `_other` in both languages and no bare form; a key whose count is a money amount (the only count that can reach a million, where French selects `many`) also has `_many`; every `{{placeholder}}` of an English value is in the French value and the French value adds none; no French value equals its English value unless the key is on an allowlist with a reason, and no allowlist entry is stale; `voiceRules.test.ts`'s allowlist holds at most `engage.badges.grantsNothing`. Key usage, read with the TypeScript parser over every non-test file under `src`: every literal first argument of `t()` / `i18n.t()` (both branches of a conditional), every `<Trans i18nKey>`, every string shaped like a catalogue key (this covers the tables and the `titleKey`-style properties) and every dotted string in a `...Key` property or table resolves in both catalogues; a key built at run time is either expanded from a listed template (file, template, every key it can build) or sits on a named allowlist with file, expression and the table that builds it, which the test reads; stale entries fail. Hard-coded text: no string, template text or JSX text of two or more words, no JSX text with a word and no literal `label`, `title`, `placeholder`, `message`, `body`, `accessibilityLabel` or `accessibilityHint` in any file under `src/app` or `src/components`, with an allowlist for developer-only logs (file, text, reason).
2. **`src/lib/formatAndLayout.source.test.ts`** (new). Formatting: no `toLocaleString`, `toLocaleDateString`, `toLocaleTimeString`, `Intl.NumberFormat`, `Intl.DateTimeFormat`, `Intl.RelativeTimeFormat` or `Intl.PluralRules` in any non-test file under `src` outside `lib/localeFormat.ts` (allowlist: `lib/sessionState.ts`, an `en-CA` date key never shown); the 33.1 ceiling table is empty; no amount joined to a currency word in code outside the formatter (allowlist with file and reason), and no catalogue value joins `{{amount}}` to `FCFA`. Layout: over a fixed list of the files under `src/app` and `src/components` that changed since the fork (`git diff --name-only b133dc0`, 198 files that still exist and are not tests), no `marginLeft`/`Right`, `paddingLeft`/`Right`, `borderLeft*`/`Right*`, `textAlign` left or right, unpaired `left:` or `right:` offset (paired means both in the same style object with the same value), and no `←`, `→`, `‹`, `›`, `✓` or `⚠` glyph; every other file under the two folders must be on the short "untouched since the fork" list, so a new file fails until it is listed.
3. **The ceiling table emptied.** `lib/weeklyGoalSheet.ts` formats through `formatWithLocale` with the same options (same text). `lib/homeView.ts`'s hero expiry date takes the short-date pattern of `lib/localeFormat.ts` (the screen story that was to convert it did not): "Expires 11/24/2026" / "Expire le 24/11/2026" become "Expires 24 Nov" / "Expire le 24 novembre", as every other date on Home reads (UX-DR171, "never 12/10"). This is the one visible date change and is named for the owner.
4. **Fixes the sweeps reveal**, presentation only: the session price on Check In's "paid session needed" overlay is joined as `{price} {currency}` in the frozen scan service and hook ("5000 XAF"); the overlay now shows it through a pure `formatSessionPrice` in `lib/checkinView.ts` (CFA codes through `formatFcfa`, anything else unchanged), the service and hook byte-identical. `spoken.amountFcfa` gets its `_many` form in both catalogues (French at exactly 1,000,000 fell back to the English catalogue; the words are the same). `ShareImageHost`'s off-screen parking offset becomes `start`.
5. **Bookkeeping.** The French copy problems found by reading `fr.json` are listed in `deferred-work.md` for the native read, not rewritten; the English-only native permission strings of `app.json` (gap table row 19, "38.4: out of scope, recorded") and the other follow-ups are recorded; dated `docs/decisions.md` entry; checklist Note cells for the two visible changes; sprint-status `38-4` to `review`; spec closure.

## Boundaries & Constraints

**Always:** NFR-030: no state, effect, request, guard or navigation line changes; `services/**` and `hooks/**` untouched; `localeFormat.ts` and `localeFormat.test.ts` unchanged and green; every allowlist entry has a file (or key) and a reason and fails when stale; the ceiling table is emptied, never raised; an existing test is edited only where a pin names something this story changed (each listed with its reason); typecheck, `check:i18n`, mobile lint (warnings at most 73), the mobile suite, `ci-local --only static` (the landing-gate timing tests may flake: rerun once) and `--only unit` pass.

**Never:** rewrite French copy that is neither English pasted in nor missing an accent; change catalogue wording otherwise; add a colour; push; build with EAS; start another story; close the epic.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| English pasted into French | `fr.json` value equals `en.json` value, key not listed | test fails naming the key | n/a |
| Missing placeholder or plural form | `{{count}}` dropped in French, `_one` removed | test fails naming the key | n/a |
| Key that does not exist | `t('home.nope')`, a table value or `titleKey` with a typo | test fails with file and line | n/a |
| New run-time key | `t(variable)` in a file not on the allowlist | test fails until listed with its table | stale entries fail |
| Hard-coded English | a sentence or a JSX word in a screen or component | test fails | developer logs listed |
| Raw date or number call | any listed call outside `localeFormat.ts` | test fails | `sessionState.ts` listed |
| Physical offset | `marginLeft`, lone `left:`, `textAlign: 'right'` in a listed file | test fails | `left: 0, right: 0` passes |
| New screen or component file | not on either file list | test fails until listed | n/a |
| Session price | "5000 XAF" in French | "5 000 FCFA" (narrow and no-break spaces) | empty, non-CFA or unreadable text shown as it came |
| French amount of 1,000,000 | `spokenAmountFcfa` | resolves from `fr.json` (`_many`) | n/a |
| Goal sheet dates | `2026-11-23` | "23 Nov", "Mon 23 Nov", "23 novembre", "lun. 23 novembre" as today | n/a |

</frozen-after-approval>

## Code Map

- `apps/mobile/src/locales/completeness.test.ts` (new), `apps/mobile/src/lib/formatAndLayout.source.test.ts` (new).
- `apps/mobile/src/lib/weeklyGoalSheet.ts` (`part()` only), `apps/mobile/src/lib/homeView.ts` (`formatDateOnly`), `apps/mobile/src/lib/checkinView.ts` (`formatSessionPrice`), `apps/mobile/src/components/checkin/CheckInOverlay.tsx` (the price passed to the copy), `apps/mobile/src/components/ShareImageHost.tsx`.
- `apps/mobile/src/locales/en.json`, `fr.json` (`spoken.amountFcfa_many`).
- `apps/mobile/src/lib/localeFormat.source.test.ts` (table emptied, its sum pin), `apps/mobile/src/lib/homeView.test.ts` (the one `formatDateOnly` pin).
- `_bmad-output/implementation-artifacts/epic-38-owner-review-checklist.md`, `deferred-work.md`, `docs/decisions.md`, `sprint-status.yaml`, this spec.
- Read only: `lib/localeFormat.ts`, `lib/localeFormat.test.ts`, `lib/voiceRules.test.ts`, `lib/weeklyRing.source.test.ts`, `locales/engage.test.ts`, `scripts/check-i18n-key-parity.mjs`, `services/checkin.ts`, `hooks/use-checkin-scanner.ts`, `app.json`.

## Tasks & Acceptance

**Execution:**
- [x] `completeness.test.ts`; show once that its checks can fail
- [x] `formatAndLayout.source.test.ts` with the two file lists; show once that its checks can fail
- [x] empty the ceiling table (`weeklyGoalSheet.ts`, `homeView.ts`); `formatSessionPrice`; `_many`; `ShareImageHost`
- [x] French read; deferred-work, decisions, checklist Note, sprint-status review line, spec closure; one local commit with "38-4" in the subject

**Acceptance Criteria:**
- Given the catalogues, then parity, plurals, placeholders, the French-equals-English allowlist and the voice allowlist hold, and every literal or run-time key under `src` resolves in both.
- Given `src/app` and `src/components`, then no hard-coded sentence outside the developer-log allowlist.
- Given `src`, then no raw date or number call outside `localeFormat.ts` (one listed exception), the 33.1 ceiling table is empty and the 33.1 formatter tests pass unchanged.
- Given the files changed since the fork, then no physical offset and no text-glyph icon.
- Given the story closes, then typecheck, `check:i18n`, mobile lint (at most 73 warnings), the mobile suite, `ci-local --only static` and `--only unit` pass, and the sprint-status line says what was proved and what was not (whether French reads well, whether a screen looks right).

## Implementation Notes

Built in the right order: the spec and the sprint-status line were committed (`0583496b`) before any code. Baseline from 38.3: 4938 tests in 153 files; now 4973 in 155 files (35 new: 22 in `completeness.test.ts`, 13 in `formatAndLayout.source.test.ts`), all pass on the committed tree.

**What the sweeps found and fixed.** (1) The two ceiling-table calls: `weeklyGoalSheet.ts` (same text) and the hero's numeric expiry date in `homeView.ts` (now the short date: the one visible date change). (2) "5000 XAF" on Check In's paid-session overlay: `formatSessionPrice`, service and hook untouched. (3) `spoken.amountFcfa_many` missing (French at 1,000,000 fell back to the English catalogue). (4) One physical offset, `ShareImageHost` `left: -2000`. **Found nothing:** no missing or extra key, no placeholder drift, no key asked for that does not exist (more than 700 literal uses, 49 run-time entries, 11 templates), no English pasted into French and no missing accent, no hard-coded sentence on a screen (four developer logs listed), no physical margin, padding, border or text alignment and no text-glyph icon in the 198 changed files, voice allowlist already at the one owner key.

**Against the spec as frozen.** Two exemptions the spec did not name, both mechanical: the first argument of a PostgREST `.select(` / `.or(` is query syntax, not text; three AsyncStorage keys under `..._KEY` names are listed as not catalogue keys. The currency-word allowlist has no `lib/checkinView.ts` entry (its codes sit in a regular expression, which writes nothing).

**Existing tests edited.** `localeFormat.source.test.ts` (two entries deleted, "exactly two calls" became "empty", header comment) and `homeView.test.ts` (the one `formatDateOnly` pin, which named `toLocaleDateString`). `localeFormat.test.ts` and `voiceRules.test.ts` unchanged. Five "byte-identical to HEAD" pins of `epic35Screens` and `epic36Screens` read `git diff HEAD`, so they failed while the edits were uncommitted and pass on the committed tree.

**Shown failing.** Before the fixes the new tests failed on the missing `_many`, both ceiling entries, the raw date, the unformatted price and the physical offset. With the work staged, probes then failed them for English pasted into `fr.json`, a changed placeholder, a mistyped key, an unlisted run-time key, a literal accessibility label and an unlisted new component file; all restored.

**Not proved here.** Whether any French string reads well; whether any screen looks right; Hermes plural rules and date patterns (Node ICU only); anything on a phone. No `src/dev` or `__DEV__` file was touched, so the DEV bundle was not requested.

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile test`, `pnpm run typecheck`, `pnpm run check:i18n`, `pnpm --filter @gymos/mobile lint` -- expected: pass, warnings not above 73
- `bash scripts/ci-local.sh --only static`, then `--only unit` -- expected: PASS (known landing-gate timing flake aside)
- `uv run .claude/skills/bmad-sprint-planning/scripts/sprint_plan.py validate --status-file _bmad-output/implementation-artifacts/sprint-status.yaml` -- expected: valid

**Manual check (owner):** the two French walks of the checklist, in both themes.
