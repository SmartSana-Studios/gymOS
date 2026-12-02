---
title: '37-7 Plan step (MA-08, presentation only, plus the one specified Log out)'
type: 'feature'
created: '2026-12-02'
status: 'in-progress'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '22e2f0da'
context:
  - '{project-root}/_bmad-output/planning-artifacts/epics-mobile-revamp.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-37-context.md'
  - '{project-root}/apps/mobile/AGENTS.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** the plan step (`app/onboarding/plan.tsx`, 356 lines) is an old-style `ThemedView` and `ThemedText` page: a bare "←" text for the back control, a `subtitle` title, a `Card` holding the plan name, the duration, the price joined as `{price} {currency} {suffix}` ("25000 XAF / month", no grouping, the code and not "FCFA"), and two lines joined with a colon ("Active from: 12/10/2026", "Expires: ..."), the dates from a raw `toLocaleDateString` call, a spinner for the load, a hard-coded red `#F87171` for the error lines, and a plain-text "Try again" link. The price is not the dominant element, nothing is spoken as one amount ("25,000 francs CFA per month"), the load error and the save error are red and silent to a screen reader, and the "no plan assigned" card is a dead end: a member whose gym never assigned a plan can only retry the same query forever, with no way to leave. Confirm is a plain button under the note, with no scroll and no pinned area, so at 200% font scale the card pushes it off the screen. The back control is not the shared one and the title is not a header that takes focus. The file is on the hex allowlist and holds the last raw date call of the onboarding flow.

**Approach:** Story 37.7 of `epics-mobile-revamp.md` (with the Epic 37 intro and rules, DoD-S1 to DoD-S6, EXPERIENCE MA-08 and Voice "Currency", "Sentence assembly" and "Date and time patterns", DESIGN archetype "Summary", the `list-row` detail row, the Single-question step archetype and the Epic 36 review lessons) is the source of truth. Five pieces.

1. **`lib/onboardingPlanView.ts`** (new, pure, tested): maps the loaded plan to the screen: the name, the price as one string through `formatFcfa` ("25,000 FCFA", "25 000 FCFA"; a plan whose currency is not a CFA franc keeps its own currency code, grouped digits, a no-break space and the code), the interval key (`annual` is the year, anything else the month, as the screen did), the spoken form of the price with its interval ("25,000 francs CFA per month", the French form from the catalog), and the detail rows in order: Duration (`No fixed duration` for a pay-per-session plan or a null `durationDays`, else "N days"), Active from, and Expires (the date, or "No expiry"), the dates through `formatShortDate` of Story 33.1 (no ordinal, no raw call), each row a separate label key and value. Also the body of the error face (the offline sentence when the connectivity flag is false). Nothing here reads React, a theme, a service or the network.

2. **MA-08 Plan**, the Single-question step with a summary, in the shared `FormFrame` with "Confirm and start" pinned as its action, inside a `SafeAreaView` that takes the top and the sides (the frame applies the bottom inset once), the shape of `goal.tsx` (37.6): the shared `BackControl kind="back"` at the start of a header row (`router.back()`); in the scrolling body the shared step progress ("Step 4 of 4"), the title "Your membership plan" at `headline` as a `header` that takes the screen reader focus after the navigation settles; then one of four faces and nothing else changes places: **content** (the plan name at `title`, a header; the price at `hero-numeral` on one line, with "per month" or "per year" under it at `body`, the two together one accessible element spoken as "25,000 francs CFA per month"; the shared `DetailRowList` (the `detail` variant of `ListRow`: label at the start in `text-secondary`, value at the end in `body-strong`, hairline dividers, no `Card`, labels wrap, values never ellipsise) bled to the screen edges so the rows' own `screen-margin` inset does not add to the frame's; the note "This plan was set by your gym. Contact them to make changes." at `body-small` in `text-secondary`), **skeleton** (the shared `SkeletonGroup` shaped like the content: a plan-name line, the price block, three rows; replaces only what is under the title, so the back control, the progress and the title are always there), **error** (the shared `ErrorFace`, warning tone, "Couldn't load your plan" with the body from the connectivity flag and "Try again" that keeps the face up with its spinner while it retries; announced through `LiveAlert`; never red and never the words "Network error") and **no plan assigned** (a neutral `Banner` with the existing sentence "No plan assigned yet. Contact your coach or gym manager.", the shared secondary "Try again", and the new "Log out" as a shared tertiary button, 44 pt). Submitting is the spinner inside the shared "Confirm and start" with its width unchanged; a failed save is the sentence "Couldn't save your profile. Check your connection and try again." under the button in the warning tone (glyph plus words, through `LiveAlert`), and tapping the button again is the retry, as today.

3. **The one new action, Log out in the no-plan state** (specified by the spine; flagged for the owner in the report): `lib/logOut.ts` (new, shared) holds the confirm alert and the sequence of the profile tab exactly (`Alert.alert(profile.logOutConfirmTitle, undefined, [Log out destructive, Cancel])`, then `clearCachedProgressPayload()`, `clearShown()`, `clearBadgesCache()`, `clearShieldNotices()`, `clearCachedWorkoutPlan()`, `supabase.auth.signOut()` with the same failure alert) and calls an optional `onSignedOut` after a successful sign-out. The profile tab and the two gates keep their own copies in this story (their pins stay as they are; Story 37.10 moves the gates to the shared function, and the profile tab's hook follows: recorded in `deferred-work.md`). What happens after `signOut` here, verified in code: the root `Stack.Protected` guard keeps the onboarding group mounted (no session is "not fully onboarded"), the onboarding layout and its in-memory context stay mounted with `otpVerified` still true and the phone, goal and level still set, and the plan screen stays on screen with no session. The smallest change that fixes it: `OnboardingProgressProvider` gains an additive `reset()` (the five values to their initial state; nothing else in the context changes), and the plan screen's `onSignedOut` calls `router.replace('/onboarding/language')` and `reset()`. The sequencing guard itself is not edited.

4. **Copy.** `onboarding.plan.perMonth` and `perYear` become "per month" and "per year" ("par mois", "par an"); the `activeFrom` and `expires` colon-join keys are replaced by `durationLabel`, `activeFromLabel` and `expiresLabel` (separate label and value); new `priceSpokenPerMonth` and `priceSpokenPerYear` (one ICU message each, the amount as a parameter); no Log out key is added (the shared `profile.logOut` and `profile.logOutConfirmTitle` are reused), the error title and body reuse the catalog's `plan.errorLoadTitle`, `plan.errorLoadFailed` and `plan.errorLoadOffline` (same sentences as MA-13), and the orphaned `onboarding.plan.errorLoadFailed` is removed. En and fr parity (French is a first draft for a native read).

5. **Closures.** The raw date call of `plan.tsx` goes (the `CEILINGS` entry of `localeFormat.source.test.ts` for this file and its total of three drop to two), the `#F87171` literal goes and `plan.tsx` leaves `eslint/hex-allowlist.json`, and the `deferred-work.md` entry that names Story 37.7 (the `detail` variant of `ListRow` and `DetailRowList`, the raw date call, the "Active from: {{date}}" keys) is closed.

## Boundaries & Constraints

**Always (frozen logic, NFR-030, UX-DR114):** these are the same text after this story, each pinned by a source test (comments aside): the whole of `loadPlan` (the session read, the `members` read with its `deactivated_at` and ordering and `.single()`, the `subscriptions` read filtered to `status = 'active'` with `.single()`, the PGRST116 branch to `noPlanAssigned`, the `isSubscriptionRow` guard, the `setPlan` fields), the whole of `handleConfirm` (the guard `if (!plan || !goal || !experienceLevel) return;`, the `users` update of `preferred_language` first with the zero-row check, the `members` update of `goal`, `experience_level` and `onboarding_completed_at` last with the zero-row check, no `refreshSession`, `router.push('/onboarding/body-profile')`, never a `replace`), `const TOTAL_STEPS = 4;`, `const CURRENT_STEP = 4;`, the Confirm disabled condition `disabled={!plan || !goal || !experienceLevel || loading}` and `loading={submitting}`. The language written is `language ?? i18n.language` from the onboarding context, as today. `app/onboarding/_layout.tsx` (the sequencing guard), `profile.tsx`, `goal.tsx`, `experience.tsx`, `language.tsx`, `phone.tsx`, `otp.tsx`, `lockout.tsx`, `body-profile.tsx`, `lib/supabase.ts`, `lib/i18n.ts`, `FormFrame.tsx`, `ProgressSteps.tsx`, `ListRow.tsx`, `DetailRowList.tsx`, `ErrorFace.tsx`, `Banner.tsx`, `Button.tsx` and `LiveAlert.tsx` are read, not edited (byte-identical to HEAD, pinned by `git diff --quiet`). `lib/onboarding-context.tsx` gains only `reset`: its other lines are the same text. The profile tab's hook, `app/suspended.tsx` and `app/awaiting-registration.tsx` are not edited.

**Screen rules:** the platform accent only (never `useGymAccentColor` or the provider; an onboarding screen shows no gym colour). Tokens only: no hex literal, no physical left or right, no `ThemedText`, `ThemedView`, `Card`, `IconChip` or MaterialIcons, no literal sentence, copy through locale keys with en and fr parity, no `{price} {currency}` concatenation, no `label: value` join. The scroll view is the frame's, the bottom inset is applied once (the frame's pinned area; the safe area takes top, left and right). The price is on one line, never split at a digit group, capped at 130% font scale and shrunk to fit by the shared numeral rule of `Text`; a long plan name wraps in full; the detail rows wrap (a value that cannot share its line with its label drops to a start-aligned second line). Loading and error changes are announced (the error through `LiveAlert`; the skeleton group is one "Loading" element); a disabled Confirm is never opacity alone (the shared button); hit areas: the back control 44 or 48, Confirm at least 48, Try again and Log out 44. There is no offline face of its own (a failed load while offline is the error face with its offline sentence) and no suspended face (the root gate catches a suspended gym). RTL: only `start` and `end`; the price and dates are isolated by the platform's own bidi handling; nothing right-to-left is built or tested beyond that.

**Weakest phone:** one `SkeletonGroup` (one native-driver opacity) and no animation after; the rows, the view and the styles are built once per plan and language in `useMemo`; the summary and the skeleton are prop-only and memoised; no `onLayout` of its own, no per-frame work.

**Never:** change what the screen reads or writes, in what order or with what arguments; reorder the two updates; call `refreshSession` here; make the step skippable; touch the sequencing guard; mount `GymAccentColorProvider`; edit `supabase/`, `package.json` or the lockfile; add a dependency; edit the profile tab's hook or either gate; change the plan price, the plan rows read or the interval rule; build the Arabic layout; edit the expected value of an existing test or drop or loosen an assertion (a pin whose subject this story deliberately changes is retargeted to a stricter or equal pin, each listed in the notes); push; start another story; close the epic.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| First load | arrive from MA-07 | back, "Step 4 of 4" over four filled segments, the title, then the skeleton (name line, price block, three rows) under it, Confirm disabled | N/A |
| Plan loaded, monthly | name "Monthly Gold", price 25000, `monthly`, 30 days, start and expiry | name at `title`, "25,000 FCFA" at `hero-numeral` with "per month" under it (one element, spoken "25,000 francs CFA per month"), rows Duration "30 days", Active from "12 Oct", Expires "11 Nov", the note, Confirm enabled | N/A |
| Plan loaded, annual | `annual` | "per year" under the price | N/A |
| Pay-per-session or `durationDays` null | any | Duration "No fixed duration" | N/A |
| Expiry null | `expiryDate` null | Expires "No expiry" | N/A |
| French | language fr | "25 000 FCFA" with a no-break space before the unit, "par mois", French labels and dates | N/A |
| Currency not CFA | currency "USD" | "25,000 USD" (grouped digits, no-break space, the code) and its spoken form "25,000 USD per month" | N/A |
| Load fails | network or a malformed row | the error face (warning tone) "Couldn't load your plan", "Check your connection and try again." (or "You're offline. Reconnect and try again." when the connectivity flag is false), "Try again"; announced; Confirm disabled | the face stays up with a spinner while the retry runs |
| No plan assigned | PGRST116 | a neutral banner with "No plan assigned yet. Contact your coach or gym manager.", Try again and Log out; Confirm disabled | N/A |
| Log out | tap Log out, then confirm | the five cache clears, `signOut`, then `reset()` of the onboarding context and a replace to `/onboarding/language` | a failed sign-out shows the existing alert and stays on the step |
| Log out, cancel | tap Cancel | nothing happens | N/A |
| Confirm | plan, goal and level exist | the spinner inside the button with its width kept; `users` then `members`; then `router.push('/onboarding/body-profile')` | N/A |
| Confirm fails | either update errors or touches zero rows | the warning-toned line under the button, announced; tapping the button again retries | the second write never runs after a failed first |
| 200% font scale | font scale 2 | the title and plan name wrap, the price stays on one line at the capped size, the rows wrap, the screen scrolls and Confirm stays pinned and reachable | N/A |
| Screen reader | VoiceOver or TalkBack | back, one progress element "Step 4 of 4", the title as a header that receives focus, the plan name as a header, the price as one element "25,000 francs CFA per month", each row as label then value, the note, Confirm | N/A |
| Reduce Motion, dark, light | any | the skeleton is static under Reduce Motion; both themes read from tokens | N/A |

</frozen-after-approval>

## Code Map

- `apps/mobile/src/lib/onboardingPlanView.ts` and `onboardingPlanView.test.ts` (new, pure) -- the view of a plan (name, price string, interval key, spoken form, rows) and the error body.
- `apps/mobile/src/lib/logOut.ts` and `logOut.source.test.ts` (new) -- the shared confirm and sign-out sequence.
- `apps/mobile/src/lib/onboarding-context.tsx` -- additive `reset`.
- `apps/mobile/src/components/plan/OnboardingPlanSummary.tsx`, `OnboardingPlanSkeleton.tsx` (new, prop-only).
- `apps/mobile/src/app/onboarding/plan.tsx` -- redrawn; the frozen logic is the same text.
- `apps/mobile/src/locales/en.json`, `fr.json` -- the plan keys above.
- `apps/mobile/src/lib/epic37Screens.source.test.ts` -- `EPIC_37_FILES` gains `plan.tsx` and the new files; a `Plan step (Story 37.7)` block; the byte-identical list of the 37.6 block loses `plan.tsx` and `onboarding-context.tsx` (retargeted, listed in the notes).
- `apps/mobile/src/lib/localeFormat.source.test.ts` -- the `CEILINGS` entry for `plan.tsx` and the total drop (stricter).
- `apps/mobile/src/lib/ui/actionsFields.source.test.ts`, `structure.source.test.ts` (adopter lists: `FormFrame`, `BackControl`) -- the screen joins them; `apps/mobile/eslint/hex-allowlist.json` loses `plan.tsx`.
- `docs/decisions.md`, `_bmad-output/implementation-artifacts/deferred-work.md` (close the 37.7 entry; follow-ups; the device walk to 38.1, the weakest phone to 38.6), `sprint-status.yaml`.
- Read only, must pass unchanged: `lib/planDetailsView.test.ts`, `lib/paymentReceiptView.test.ts`, the 36.8 pins of `epic36Screens.source.test.ts`, the 36 log-out pin on the profile hook, `lib/hexLiterals.test.ts`, the 37.5 and 37.6 blocks apart from the retargets.

## Tasks & Acceptance

**Execution:**
- [ ] baseline: the mobile suite is green before any edit (count recorded)
- [ ] pure first: `lib/onboardingPlanView.ts` and its test (monthly, annual, pay-per-session, `durationDays` null, expiry null, French spacing, non-CFA currency, the date-only no-shift, the error body, every key in en and fr)
- [ ] locale keys in en and fr; `reset` in the context; `lib/logOut.ts`; the two prop-only components; `plan.tsx` redrawn with `loadPlan` and `handleConfirm` as the same text
- [ ] tests: the `Plan step (Story 37.7)` block, the retargets, the adopter lists, the `CEILINGS` drop; stage first, then show a new pin fail against the old screen and against mutations (the two updates swapped, a `refreshSession`, a `router.replace` to body-profile, the gym accent hook, a hex literal, the rows not bled, a missing reset after sign-out)
- [ ] diff the frozen logic of the screen against HEAD
- [ ] `docs/decisions.md` (dated, newest first, no line citations), `deferred-work.md` (close the 37.7 entry; follow-ups; device walk to 38.1, weakest phone to 38.6), `sprint-status.yaml` (`37-7` to `review`, one `last_updated` line, the epic stays in-progress), the story notes, one local commit with "37-7" in the subject

**Acceptance Criteria:**
- Given the plan screen, then top to bottom: back, "Step 4 of 4", the title, the plan name at `title`, the price at `hero-numeral` with "per month" (or "per year") under it at `body`, plain detail rows (Duration, Active from, Expires or "No expiry") without a `Card`, the note at `body-small`, and Confirm and start pinned; the price is one catalog-independent `formatFcfa` string on one line, the old `{price} {currency} {suffix}` concatenation and the "Active from: {{date}}" and "Expires: {{date}}" keys are gone; a non-CFA currency keeps its code.
- Given the dates, then they use the shared date patterns with no ordinal and no raw call, and a date-only value never shifts a day.
- Given the states, then loading is a skeleton matching the layout (no spinner), a load error is the shared error face in the warning tone, announced, with a Try again that keeps the face up while retrying, and "no plan assigned" keeps its sentence and its Try again and gains Log out at 44 pt using the same confirm alert, the same five cache clears and the same `signOut` as the profile tab; after sign-out the member is on `/onboarding/language` with the onboarding context cleared.
- Given the frozen write path, then `users.preferred_language` is written before `members.onboarding_completed_at`, both with the zero-row guards, then `router.push('/onboarding/body-profile')`, `refreshSession` is never called here, Confirm is disabled until the plan, goal and level exist, and a source test pins the order, the absence, the push and the condition.
- Given the shared screen checks, then neither the screen nor the new files hold a hex literal, a physical side, a `ThemedText` or a literal sentence; `plan.tsx` left the hex allowlist; key parity; the bottom inset applied once; the detail rows are not double-inset; at 200% font scale the price stays on one line and the rest wraps; the price is spoken as one amount with its interval; and the device checks (a fresh member through to MA-08 in light and dark, English and French; a member with no active subscription and its Log out; a long plan name; Confirm over a bad connection) are recorded in `deferred-work.md`.
- Given `pnpm --filter @gymos/mobile test`, `pnpm run typecheck`, `pnpm run check:i18n`, mobile lint (warnings not above 73), `scripts/ci-local.sh --only static` and `--only unit` and the sprint-status validator, then they pass (static may fail only on the known load-sensitive `scripts/landing-gate` timing tests; rerun once and say so).

## Implementation Notes

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile test` -- expected: all pass, the baseline count plus the new tests
- `pnpm run typecheck`, `pnpm run check:i18n`, `pnpm --filter @gymos/mobile lint` -- expected: pass, warnings not above 73
- `bash scripts/ci-local.sh --only static` then `--only unit` -- expected: PASS per stage (no edits while it runs)
- `uv run .claude/skills/bmad-sprint-planning/scripts/sprint_plan.py validate --status-file _bmad-output/implementation-artifacts/sprint-status.yaml` -- expected: valid

**Manual checks (owner, Story 38.1):** a fresh member through to MA-08 in light and dark, English and French (the price numeral, "per month", the three rows, the note); a member with no active subscription (the no-plan state, Try again, Log out and the landing on the language step); a long plan name; Confirm and start over a bad connection (the warning-toned line, then retry); 200% font scale (the price on one line, Confirm reachable); VoiceOver and TalkBack reading the price as one amount; weakest phone (38.6).
