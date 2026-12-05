---
title: 'Body profile opens from Profile, and no sign-up step flashes after the code'
type: 'bugfix'
created: '2026-12-04'
status: 'done'
baseline_commit: '923a41ec0791567bd1932eff8094e7bae0c47be4'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-38-expo-go-pass.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Found in the owner's phone check of 2026-12-04: "clicking body proprofile from profile menu sends yuou to hom", and "that slight onboaridng screen that shows before disappearing when account is already configured, its not good experience".

**Approach:** Give Body profile a route that a finished member may open, and make the code screen wait for the account's state before it shows any sign-up step.

## Boundaries & Constraints

**Always:**
- Both faults are fixed in this one pass (owner approved).
- Decided 2026-12-04: opened from Profile, the two fields start filled with the saved height and starting weight; Save keeps what was not edited, and a field the member clears is erased. Save waits for that read; if the read fails, nothing is overwritten with blanks and the member is told.
- From Profile, Body profile keeps its approved look (shared header bar, app theme, gym accent); back, Skip and a successful Save return to Profile.
- Inside sign-up, Body profile behaves and looks as today.
- After a correct code, a member whose sign-up is finished goes straight to Home (or to the awaiting-registration or suspended screen), with the code screen's spinner as the only wait.
- A member with sign-up unfinished still lands on the goal step (has a name) or the profile step (no name).
- If the account state cannot be read, behave as today: go to the goal or profile step.

**Never:**
- No change to the root guards' conditions, the onboarding sequencing guard, services, schemas or migrations.
- No push; commit only on the owner's word.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Finished member | Correct code | Spinner, then Home; no sign-up step drawn | N/A |
| Unfinished, has a name | Correct code | Goal step | N/A |
| New member | Correct code | Profile step | N/A |
| Fee unpaid or gym suspended | Correct code | The matching gate; no sign-up step drawn | N/A |
| State read fails | Correct code | Goal or profile step, as today | No new message |
| Row in Profile | Tap Body profile | Body profile opens over Profile with the saved values | N/A |
| Saved values unread | Read fails or still running | No save can erase a value the member never saw | Warning line with a way to retry |

</frozen-after-approval>

## Code Map

Paths under `apps/mobile/src/`.

- `app/(tabs)/profile.tsx:49` -- pushes `/onboarding/body-profile?from=profile`; the `onboarding` group is guarded by `!isFullyOnboarded` in `app/_layout.tsx`, so the router lands on Home.
- `app/_layout.tsx` -- register the new route inside the `isFullyOnboarded` group, next to `progress/*`.
- `app/onboarding/body-profile.tsx` -- default export already branches on `from === 'profile'`; reuse it from the new route (`app/body-profile.tsx`) so existing source pins keep their file. `handleSave` writes `height_cm` and `starting_weight_kg`, blank as null.
- `app/onboarding/otp.tsx` `verifyCode` -- `verifyOtp` sets the session, then `router.replace` to goal or profile runs before `useSession` has read `members`; hence the flash.
- `hooks/use-session.tsx` -- `refresh()` re-reads the account state and resolves after it is committed (null on failure); `isOnboarded`, `isSuspended`, `isAwaitingRegistration` drive the root guards, which leave onboarding by themselves. No change needed.
- `lib/epic37Screens.source.test.ts` ("verifyCode takes the code as an argument…") and `lib/epic36Screens.source.test.ts` (Profile destinations) -- pin the old order and the old path; update those two to the new behaviour.
- `lib/tabRoutes.source.test.ts` -- sibling pin from the History routing fault.

## Tasks & Acceptance

**Execution:**
- [x] `app/body-profile.tsx` (new), `app/_layout.tsx`, `app/(tabs)/profile.tsx`, `components/profile/ProfileTrainingRows.tsx` comment -- route in the onboarded group, row pushes it with `from: 'profile'`.
- [x] `app/onboarding/body-profile.tsx` -- from Profile only, read the current member's `height_cm` and `starting_weight_kg` and fill the fields; block Save until that read succeeds; sign-up path unchanged.
- [x] `app/onboarding/otp.tsx` -- after verification and the name lookup, await `refresh()`, hold the chosen step, and replace only once the committed state shows the member is not onboarded, suspended or awaiting; the spinner covers the wait.
- [x] `lib/signInRoutes.source.test.ts` (new) -- one test per matrix row, plus a scan that no screen outside `app/onboarding/` navigates to an `/onboarding/*` route except to sign-in after log out.
- [x] `lib/epic36Screens.source.test.ts`, `lib/epic37Screens.source.test.ts` -- update only the two pins named above.
- [x] `_bmad-output/implementation-artifacts/epic-38-expo-go-pass.md`, `sprint-status.yaml` -- record the pass.

**Acceptance Criteria:**
- Given a finished member on Profile, when they tap Body profile and then Back or Skip, then they return to Profile.
- Given the mobile tests, when they run, then no test newly fails except guards that compare the working tree with HEAD.

## Implementation Notes

- Many mobile tests already fail on old-design pins: record the failing names before editing and compare after.
- The owner's phone test server (Metro on port 8083, started from a scratchpad script) serves this working tree: leave it running. Local logins and the web screenshot method: `/home/vscode/.claude/projects/-workspaces-gym-os/memory/project_expo_go_phone_qa_2026_12_04.md`. Do not edit `apps/mobile/.env.development.local`.
- Built: while the saved values are unread, Save is not drawn (rather than drawn disabled), so the one pinned `PillButton` of `lib/ladderSteps.source.test.ts` stays as it is; the fields are disabled meanwhile.
- The new route made `lib/reviewChecklist.source.test.ts` count a 32nd screen: it now leaves out a route file that only re-exports another screen, and the MA-27 row of the checklist names both ways in.
- Matrix row "Fee unpaid": no sign-up step is drawn, but the member lands on `/dev/design-check`, not the awaiting screen, on a cold launch too. Older routing fault, not fixed here; details in `epic-38-expo-go-pass.md`.

- Matrix row "Fee unpaid or gym suspended": the build found that an awaiting member landed on `/dev/design-check` (an unnamed route in release is open, and the router picks the open route with the shortest name when a guard closes; read in `expo-router` `GuardContext.js` and `Route.js`). `app/_layout.tsx` now declares the dev page inside `Stack.Protected guard={__DEV__ && !showAwaiting}`; the existing guards are unchanged. Pins updated in `lib/designCheck.source.test.ts`; `lib/signInRoutes.source.test.ts` now requires every root route to be declared in a guarded group (seen failing on the old layout). Web check after the change: awaiting member reaches the waiting screen after the code and on cold launch, also with the dev route module emulating release.

- After review (supersedes the two earlier notes on Save and on the fee-unpaid row): Save is drawn busy while the saved values are read and is hidden only after a failed read; both waits are bounded at 8 s; a bare `/body-profile` redirects to Profile; the read moved to `lib/readSavedBody.ts`. The awaiting-member routing fault is fixed.
- Final checks: typecheck, lint (0 errors) and i18n pass; mobile tests 119 of 5052 fail uncommitted and 112 of 5052 in a simulated commit, no name failing that did not fail before. Web check on the local stack after the review fixes passed: busy Save, 8 s failed read and retry, bare link, 8 s account read then the goal step.
- Committed locally on the owner's word ("1", the commit item); no phone result had been reported at that point.

## Spec Change Log

## Review Triage Log

| Finding | Verdict | Route | Evidence |
|---|---|---|---|
| edge-1 bare /body-profile opens the sign-up version | medium | patch | read: no from param gives blank fields, Save writes null to both, goHome waits on a flip that already happened; only a hand-typed link reaches it |
| edge-2 cold deep link has no screen to go back to | low | reject | only a deep link nothing sends; the other pushed screens use router.back() the same way; fix adds a branch |
| edge-3 code screen wait has no limit | medium | patch | await refresh() is three reads with no timeout in the path; the spec says an unreadable state behaves as before |
| edge-4 Back during the wait drops the held step | low | reject | needs a deliberate Back inside a short wait and signing in again recovers; fix adds back and gesture guards |
| edge-5 Resend live during the wait | low | patch | disabled only by the countdown; a one-condition fix |
| edge-6 saved-values read can stall | medium | patch | no timeout: disabled fields, no warning, no retry |
| edge-7 language change re-reads over typed text | low | patch | the effect lists the i18n wrapper; fix is direct |
| edge-8 current membership changes between read and Save | low | reject | needs a new membership added while the screen is open; fix adds state and a branch |
| edge-9 tiny value prints in exponent form | low | reject | needs a saved height or weight below 0.000001; fix is more than a correction for a value nobody enters |
| edge-10 matrix row: still running has no warning or retry | medium | patch | same cause as edge-6 |
| edge-11 records still call the gate fault unfixed | medium | patch | pass doc and sprint-status were written before the layout fix |
| blind-1 /body-profile unsafe without from | medium | patch | same as edge-1 |
| blind-2 wait after the code has no limit | medium | patch | same as edge-3 |
| blind-3 Resend and Back stay live | low | patch | Resend as edge-5; the Back part rejected as edge-4 |
| blind-4 read overwrites edits or locks the form on language change | low | patch | same cause as edge-7 |
| blind-5 reading state gives no feedback and Save pops in | low | patch | PillButton loading already blocks the press, so showing it is a direct change; the no-exit part is edge-6 |
| blind-6 generated routes break the guard claim | low | patch | main claim false: useStore.js builds the route tree with skipGenerated true, and the web check landed on the waiting screen; true part: comment and test title overstate |
| blind-7 records contradict the code | medium | patch | same as edge-11; counts rewritten after the final run |
| blind-8 spec not updated for the added dev page guard | low | reject | fix edits this spec; the Story 32.3 purpose holds, the guard is closed in release; the addition is in Implementation Notes and reported to the owner |
| blind-9 owner checklist DW-71 out of date | low | patch | row DW-71 still calls the route an open question |
| blind-10 sign-up wording when opened from Profile | low | defer | the wording of the from=profile variant predates this change; new copy is the owner's choice |
| blind-11 tests weaker than their names | low | patch | the silent re-export skip becomes an explicit list (edge-1 patch); the other points rejected: no renderer, no .ts route files, out-of-range saved values can be corrected on screen |
| gap-1 readSavedBody never executed | medium | patch | pre-verified; moved to lib with executed tests (services stay untouched) |
| gap-2 refresh() post-commit resolution untested | medium | defer | pre-verified; needs a renderer or an extraction wider than this fix |
| gap-3 redirect target asserted from layout text only | medium | patch | pre-verified; assert with expo-router sort order |
| gap-other-1 bare /body-profile | medium | patch | same as edge-1 |
| gap-other-2 new file missing from CHANGED_SINCE_FORK | low | patch | the list comment requires it; the test was already red for other files |
| gap-other-3 code wait has no timeout | medium | patch | same as edge-3 |

## Design Notes

App launch was read too: the root draws nothing until the first account read has finished, so the flash after the code is the path found. A launch whose account read fails still shows sign-up; that is older behaviour and outside this fix.

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile typecheck` -- expected: clean
- `pnpm --filter @gymos/mobile lint` -- expected: 0 errors
- `pnpm --filter @gymos/mobile test` -- expected: only the earlier old-look failures

**Manual checks (if no CLI):**
- Web build at 390x844: tap Body profile in Profile; sign in as a finished member and watch for a sign-up step. Phone check by the owner in Expo Go.
