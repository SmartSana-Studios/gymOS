---
title: '37-10 Gates: awaiting registration and gym suspended (MA-31 and MA-32 restyle)'
type: 'feature'
created: '2026-12-02'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '2d4ea302'
context:
  - '{project-root}/_bmad-output/planning-artifacts/epics-mobile-revamp.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-37-context.md'
  - '{project-root}/apps/mobile/AGENTS.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** the two gate screens are the last two screens of the member app still on the old building blocks. `app/suspended.tsx` (a centred column: a raw `⏸️` emoji at 48, the statement at `subtitle`, a bare `Pressable` Log out) and `app/awaiting-registration.tsx` (a centred column: the title at `subtitle`, one sentence telling the member to "contact your gym", a note, a link-styled Check again and a bare Log out) use `ThemedText`, `ThemedView`, a literal glyph, an `ActivityIndicator` swapped in for the label, `Pressable`s with no 44-pt guarantee and no focus ring, a centred block, and no diagram of where the member is. Story 37.9 already gave both the identity block (name and logo, `GateIdentity`).

**Approach:** Story 37.10 of `epics-mobile-revamp.md` (with the Epic 37 intro and rules, DoD-S1 to DoD-S6, EXPERIENCE MA-31 and MA-32, DESIGN "Gate" archetype, `timeline` `node-neutral` and "Gate and launch") is the source of truth. Presentation only (NFR-030): no logic, service, data read or copy beyond the catalog keys named below. Five pieces.

1. **MA-32 Gym suspended** (`app/suspended.tsx`), top to bottom, start-aligned, no vertically centred block: the identity block (`GateIdentity`, 37.9, unchanged, it carries the `hero-top` space), the 48-point Phosphor `pause` glyph (`Icon` `xl`, `text-secondary`, hidden from assistive technology), the statement (`suspended.message`, verbatim, unchanged in both languages) at `headline` as a `header` element that takes the screen reader focus after navigation, and "Log out" as the shared `Button` `secondary`, the only action. Neutral tone (no status colour at all: `text-primary` and `text-secondary`), no billing word, no Check again, no back control, no tab bar, no second sentence (the catalog holds one, none is invented). Log out shows the shared button's spinner while signing out `[ASSUMPTION: spinner, as the spine]`, which ends if the sign-out fails.

2. **MA-31 Awaiting registration** (`app/awaiting-registration.tsx`), top to bottom, start-aligned: the identity block; the title (`awaitingRegistration.title`, unchanged) at `headline` as a `header` that takes the screen reader focus; the three-step shared `Timeline` as the dominant element, every node in the neutral family; the message at `body`; the optional status note; "Check again" as the shared `Button` `primary` in the platform accent; "Log out" as the shared `Button` `tertiary` (a text link, 44 pt visual, the button's hit slop reaches 48 on Android). The three steps come from a new pure `lib/awaitingSteps.ts` (tested): "Phone verified" (reached: neutral node with the `check` glyph), "Registration with your gym" (current: the same neutral node, with the visible line "You are here"), "Your membership" (next: the outline node). No numbers, no "step" words, no onboarding question. Each step is one accessible element that speaks its title plus a state word from the catalog ("Phone verified, done"; "Registration with your gym. You are here"; "Your membership, next": the current step's state word is its visible line, so it is not said twice). No animation: the active pulse is not used (the current node is `neutral`, which never animates). The message is `[ASSUMPTION: copy in the spine and in the source]` "Your gym is finishing your registration. See the front desk, then check again." (French drafted for a native read), replacing "Your registration isn't complete yet. Please contact your gym to finish it."

3. **Check again states** (logic frozen, presentation only): idle; checking (the button's own spinner over its unchanged label, so the width does not change, named "Checking" for assistive technology, busy and not pressable); still awaiting (`awaitingRegistration.stillAwaiting`, neutral tone); couldn't check (`awaitingRegistration.refreshFailed`, warning tone with the `warning-circle` glyph). The note is a `LiveAlert` with the `alert` role (announced once when it appears; `handleCheckAgain` clears it first, so a repeated result is announced again). `handleCheckAgain` and the three notes are the same text as today; `refresh()` (true still awaiting, false settled so the root guard unmounts the screen, null failed), the foreground refresh in `useSession` and the rule that suspended wins are untouched.

4. **Log out on both gates moves onto the shared `confirmLogOut`** (Story 37.7's hand-off). The two inline copies of the sequence (the confirm "Log out of GymOS?", the five cache clears, `signOut`, the failure alert) are replaced by one call. `lib/logOut.ts` gains one additive third argument `{ onStart, onFailed }` (called when the member confirms, and when the sign-out failed, before the failure alert) so a gate can show and end its spinner; its default path (both omitted: the plan step) is byte-for-byte the same sequence. Behaviour is identical: the same alert, the same caches cleared in the same order before `signOut`, the same failure alert, available offline. The profile tab's own copy (`hooks/use-profile.ts`) is not in this story's files and is not touched. The pins that held the old inline text in the two gates are retargeted (not dropped) to: each gate calls `confirmLogOut` and holds none of the clears, `signOut` or alert itself, and `lib/logOut.ts` holds the five clears in order before `signOut`, the same failure alert and the callbacks.

5. **Shared screen checks** (DoD-S1 to DoD-S6): both files leave the old blocks (`ThemedText`, `ThemedView`, the raw glyph, `Pressable`) and join `EPIC_37_FILES` so the standing scans (no hex, no physical side, no literal sentence, no Material icon, no old building block) cover them; neither hex-allowlist entry exists (the list is already empty); the accent is the platform accent (no provider and no accent hook at a gate, pinned since 37.9); the one safe area takes the edges once and the `ScrollView` inside it holds the content; at 200% font scale the statement, the title and the timeline text wrap, the screens scroll and the buttons stay reachable (buttons wrap their labels and grow); the timeline text sits beside a fixed-width node column so a large font never squeezes it (`Timeline`, 36.11); the buttons carry the shared focus ring; both gates are the "gate" cell of the suspended and offline rows: Log out stays available offline, Check again offline shows "couldn't check".

**Closures.** Entries of `deferred-work.md` naming 37.10: (a) 36.11's note that `Timeline`'s `neutral` node is "built and tested but not drawn by any screen yet" and that 37.10 reuses it (reused as it is, `components/ui/Timeline.tsx` and `lib/ui/timelineSpec.ts` byte-identical to HEAD); (b) 37.7's hand-off that the gates move onto `confirmLogOut` (done, piece 4; the profile hook's copy is the remaining one, left for a later story, recorded); (c) 37.9's notes that the state sentence becomes the screen's title here and that `GateIdentity` is reused as is (done; `GateIdentity.tsx`, the hook and `lib/gateIdentity.ts` byte-identical to HEAD). None names a different acceptance. The device check goes to Story 38.1 and the weakest phone to 38.6 (`deferred-work.md`).

## Boundaries & Constraints

**Always (frozen logic, NFR-030):** gate precedence (suspended over awaiting registration over onboarding over tabs), `refresh()` semantics, the foreground refresh, `handleCheckAgain` and its three notes, the confirm alert text and keys, the five cache clears before `signOut` in that order and the failure alert are unchanged in behaviour; `app/_layout.tsx`, `hooks/use-session.tsx`, `services/milestones.ts`, `hooks/use-gate-branding.ts`, `components/GateIdentity.tsx`, `lib/gateIdentity.ts`, `components/ui/GymLogo.tsx`, `components/ui/Timeline.tsx`, `lib/ui/timelineSpec.ts`, `components/ui/Button.tsx`, `components/ui/LiveAlert.tsx`, the accent provider and cache, the onboarding screens, the profile tab and its hook, and `supabase/` are read, not edited (byte-identical to HEAD, pinned by `git diff --quiet`). The only edited shared file is `lib/logOut.ts` (one optional third argument, default path unchanged).

**Screen rules:** tokens only (no hex, no physical left or right: `start` and `end`; no literal sentence: every word is a locale key; no `MaterialIcons`, no `ThemedText` or `ThemedView`, no raw glyph); the shared `Text`, `Button`, `Icon`, `Timeline`, `LiveAlert` and `GateIdentity` are reused and none is rebuilt; the title or statement is a `header` and takes the screen reader focus after the navigation has settled (the same 120 ms rule as the onboarding screens); the note has the `alert` role and is announced once; every control has an accessible name; the bottom inset is applied once; content scrolls; weakest phone: no per-frame JavaScript, memoised step list (`useMemo` keyed by language), style objects built once, no animation on either gate.

**Copy (new keys, English and French, parity enforced):** `awaitingRegistration.message` (text replaced), and new `awaitingRegistration.steps.phoneVerified`, `.registration`, `.membership`, `.youAreHere`, `awaitingRegistration.states.done`, `.next`, `awaitingRegistration.stepLabel` (`{{title}}, {{state}}`). The French of all of them is a first draft for a native read (Story 38.1). No other key is added or changed; `suspended.message`, `awaitingRegistration.title`, `.checkAgain`, `.checking`, `.stillAwaiting`, `.refreshFailed`, `profile.logOut`, `profile.logOutConfirmTitle`, `profile.errorSaveFailed` and `common.cancel` keep their text.

**Never:** change gate precedence, `refresh()`, `useSession`, the root layout, the data read of 37.9, or the copy of the other keys; add a payment option or a billing word; add a Check again to the suspended gate; add a back control, a tab bar, an animation or a step number; show a status colour (success, danger, info, action) anywhere on a gate (the warning note is the one tone the spine specifies); mount the gym accent provider; add a migration, RLS, RPC or Edge Function; edit the expected value of an existing test or drop or loosen an assertion (a pin whose subject this story deliberately changes is retargeted to a stricter or equal pin, each listed in the notes); push; start another story; close the epic.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| MA-32 renders | suspended gym | identity block, 48-pt `pause` in `text-secondary`, the statement at `headline` (a header, focused), Log out secondary; nothing else | N/A |
| MA-32 Log out | member confirms | the five caches cleared, `signOut`; the button shows its spinner and is inert until the root guard unmounts the screen | a failed sign-out ends the spinner and shows the existing failure alert |
| MA-32 offline | no network | the same screen; Log out stays available | N/A |
| MA-31 renders | fee unsettled | identity block, title (header, focused), the three-step timeline, the message, Check again primary, Log out tertiary | N/A |
| Timeline | always | "Phone verified" neutral check node; "Registration with your gym" neutral node with "You are here"; "Your membership" outline node; no numbers; no animation | N/A |
| Check again tapped | idle | spinner in the button over its unchanged label, named "Checking", busy and inert, width unchanged; note cleared | `finally` always ends it |
| `refresh()` true | still awaiting | neutral note "Your registration is still not complete.", announced | N/A |
| `refresh()` null | refresh failed or offline | warning note "Couldn't check right now. Please try again." with the warning glyph, announced | N/A |
| `refresh()` false | settled | the root guard moves the member on and unmounts the screen; no note | N/A |
| Tapped again, same result | same note twice | the note is cleared first, so it is announced again | N/A |
| MA-31 Log out | member confirms | same sequence as MA-32 (shared `confirmLogOut`), spinner in the tertiary button | failure alert, spinner ends |
| 200% font scale | any | statement, title and timeline text wrap; the buttons grow; the screen scrolls to Log out | N/A |
| Reduce Motion | any | nothing animates on either gate (the neutral node never pulses) | N/A |
| Screen reader | a gate opens | the title or statement takes focus; each timeline step is read as one element; the glyph is hidden; the note is announced | N/A |
| Light, dark, French | any | tokens only, platform accent only, every sentence from the catalog | N/A |

</frozen-after-approval>

## Code Map

- `apps/mobile/src/lib/awaitingSteps.ts` and `awaitingSteps.test.ts` (new, pure) -- the three timeline steps (id, title, line, node state, label) from the catalog function.
- `apps/mobile/src/app/suspended.tsx`, `apps/mobile/src/app/awaiting-registration.tsx` -- restyled; Log out through `confirmLogOut`.
- `apps/mobile/src/lib/logOut.ts` and `logOut.test.ts` (new test: the default path, `onStart`, `onFailed`) -- the one additive argument.
- `apps/mobile/src/locales/en.json`, `fr.json` -- the keys above.
- `apps/mobile/src/lib/epic37Screens.source.test.ts` -- the two gates join `EPIC_37_FILES`; a `Gates (Story 37.10)` block; the 37.9 block's gate pins (the old inline text, the `<Pressable` and `ThemedText` order checks, `logOut.ts` in the byte-identical list, and the locale files in it) are retargeted, listed in the notes; `lib/weeklyRing.source.test.ts` three-site pin retargeted to the profile hook and `lib/logOut.ts`.
- `docs/decisions.md`, `_bmad-output/implementation-artifacts/deferred-work.md` (device walk to 38.1, weakest phone to 38.6, judgment calls, the profile hook's remaining copy), `sprint-status.yaml`.
- Read only, must pass unchanged: `lib/ui/timelineSpec.test.ts`, the 36 and 37 pins not named above, `lib/hexLiterals.test.ts`.

## Tasks & Acceptance

**Execution:**
- [x] baseline: the mobile suite is green before any edit (count recorded)
- [x] pure first: `lib/awaitingSteps.ts` and its test (states, labels, the current step's line, no numbers, French and English through a catalog stub), `lib/logOut.test.ts`
- [x] `lib/logOut.ts` additive argument; locale keys en and fr; the two gates
- [x] tests: `Gates (Story 37.10)` block and the retargets; stage first, then show a new pin fail against the old gates and against mutations (the inline sequence back in a gate, a `ThemedText`, a `Pressable`, a dropped header role, a dropped focus, a dropped `alert` role, the timeline removed, a step number, the neutral node swapped for the active one, a status colour, a Check again on the suspended gate, a dropped `onFailed`)
- [x] diff the frozen files against HEAD
- [x] `docs/decisions.md` (dated, newest first, no line citations), `deferred-work.md`, `sprint-status.yaml` (`37-10` to `review`, one `last_updated` line, the epic stays in-progress), the story notes, one local commit with "37-10" in the subject

**Acceptance Criteria:**
- Given MA-32, then it shows top to bottom the identity block, the 48-pt `pause` in `text-secondary`, the verbatim statement at `headline` as a header that takes focus, and Log out as the only action (secondary), neutral, no Check again, no back, no tab bar, no new sentence; Log out keeps the confirm alert, the five cache clears before `signOut` and the failure alert through the shared `confirmLogOut`, and shows a spinner while signing out.
- Given MA-31, then it shows the identity block, the title at `headline` as a header that takes focus, the three-step neutral timeline (reached with a check, current with "You are here", next an outline), the new message, the note with the `alert` role, Check again primary in the platform accent with a spinner and "Checking" in place and the width unchanged, and Log out as a tertiary text link of at least 44 pt; no number, no "step" word, no payment option and no billing word.
- Given the frozen logic, then precedence, `refresh()`, the foreground refresh, `handleCheckAgain` and the three notes are unchanged, `_layout.tsx`, `use-session.tsx` and the 37.9 files are byte-identical to HEAD, and `Timeline` and `timelineSpec` are reused, not edited.
- Given the shared checks, then both files hold no hex literal, physical side, literal sentence, `ThemedText`, `ThemedView`, raw glyph or Material icon, are scanned in `EPIC_37_FILES`, take the one safe-area inset once inside a scroll view, and the device checks (each gate in light and dark, English and French; awaiting registration settled from the dashboard to see Check again move the member on; Log out on both; a screen reader on the timeline and the note; Reduce Motion; 200% font scale; offline Check again and Log out) are recorded in `deferred-work.md`.
- Given `pnpm --filter @gymos/mobile test`, `pnpm run typecheck`, `pnpm run check:i18n`, mobile lint (warnings not above 73), `scripts/ci-local.sh --only static` and `--only unit` and the sprint-status validator, then they pass (static may fail only on the known load-sensitive `scripts/landing-gate` timing tests; rerun once and say so).

## Implementation Notes

Built in the right order: the spec and the sprint-status line were committed (`0139e7d0`) before any code. Baseline: 4794 tests in 149 files, green before the first edit. After: 4830 tests in 151 files (36 new: `lib/awaitingSteps.test.ts` 6, `lib/logOut.test.ts` 5, the `Gates (Story 37.10)` block 13 and the standing scans of the three new `EPIC_37_FILES` entries 12). Typecheck, `check:i18n` (806 keys, en and fr in parity) and lint (72 warnings, limit 73) pass. New files: `lib/awaitingSteps.ts` and its test, `lib/logOut.test.ts`; edited: `app/suspended.tsx` and `app/awaiting-registration.tsx` (restyled, Log out through `confirmLogOut`), `lib/logOut.ts` (one additive optional third argument), `locales/en.json` and `fr.json` (message replaced, `steps`, `states`, `stepLabel` added). Deferred-work entries naming 37.10 (36.11's neutral node, 37.7's `confirmLogOut` hand-off, 37.9's reuse of `GateIdentity`) were folded in; none changed the acceptance.

Test edits beyond new tests (retargets, none weakened): the 37.7 pin on the sequence in `logOut.ts` now includes the `onFailed` call in the `catch` (stricter: the same text plus the callback); in the 37.9 block the per-gate pin compares the identity block's position with the styled body instead of the old first `ThemedText`, the "gate logic same text" pin keeps Check again and the three notes and the two titles and drops the inline Log out text (moved to the shared function, pinned in the new block and in `logOut.test.ts` by behaviour), and the byte-identical list lost `lib/logOut.ts` and both locale files (this story edits them); `weeklyRing.source.test.ts`'s three-site pin now reads the profile hook and `lib/logOut.ts`. `EPIC_37_FILES` gained the two gates and `lib/awaitingSteps.ts`. New pins shown failing (edits staged first): the old gates from HEAD fail 9 of the 13 new block tests; fourteen mutations each fail at least one test (secondary dropped, header role dropped, focus dropped, a status colour on the glyph, `onFailed` dropped in a gate and in `logOut.ts`, the alert role dropped, the timeline removed, the spinner dropped, tertiary swapped to secondary, a note dropped, the current step set to the active node, a cache clear dropped in `logOut.ts`, an inline `signOut` in a gate). All restored.

Not proved here: nothing is rendered in a test, so the layout (start alignment, the timeline's node column and wrapping, the button spinner keeping the width, the 44 and 48 pt hit areas, 200% font scale, the scroll), the screen reader order and announcements, Reduce Motion and both themes are device checks (Story 38.1); the weakest phone is 38.6, both in `deferred-work.md`. No `src/dev` or `__DEV__` file was touched, so no DEV bundle request was needed. `ci-local --only static` failed twice, both times only on the load-sensitive `scripts/landing-gate` CLI timing tests (8 and 9 `not ok` among tests 227 to 235; every mobile, dashboard and super-admin lint, the i18n check and all other guardrails passed), the known host flake, and was not rerun a third time; `--only unit` failed once on a 5 s timeout of `src/lib/homeHero.test.ts` under load (it passes alone in 6 s) and passed on the rerun (311 s). The epic is not closed here.

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile test` -- expected: all pass, the baseline count plus the new tests
- `pnpm run typecheck`, `pnpm run check:i18n`, `pnpm --filter @gymos/mobile lint` -- expected: pass, warnings not above 73
- `bash scripts/ci-local.sh --only static` then `--only unit` -- expected: PASS per stage (no edits while it runs)
- `uv run .claude/skills/bmad-sprint-planning/scripts/sprint_plan.py validate --status-file _bmad-output/implementation-artifacts/sprint-status.yaml` -- expected: valid

**Manual checks (owner, Story 38.1):** awaiting registration (`scripts/epic18-qa/seed.mjs`, member "Awaiting Mobile", `+237 699000001`; settle the fee from the dashboard and tap Check again) and suspended (a member added to the gym `scripts/epic23-qa/seed.mjs` inserts as suspended), each in light and dark, English and French; Log out on both; a screen reader on the timeline and the note; Reduce Motion; 200% font scale; offline Check again and Log out; weakest phone (38.6).
