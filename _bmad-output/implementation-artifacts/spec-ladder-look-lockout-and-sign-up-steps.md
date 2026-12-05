---
title: 'Ladder look for the lockout screen and the four sign-up steps'
type: 'feature'
created: '2026-12-04'
status: 'done'
baseline_commit: '3f197a28f227bac82c86b19e6ee682dd8b8914a0'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-38-expo-go-pass.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** After the 2026-12-04 phone pass, Home, Profile, Streak and the three sign-in screens have the Ladder look the owner approved ("i so much like the login screens"). The lockout screen and the four sign-up steps (profile, goal, experience, plan) still have the old look, so the flow changes style halfway.

**Approach:** Restyle those five screens and the optional body-profile screen with the approved Ladder parts (uppercase headline, pill button, photos, `components/ladder/*`), changing presentation only, as an uncommitted preview for the owner's phone check.

## Boundaries & Constraints

**Always:**
- Sign-up and lockout logic stays the same text: reads, writes and their order, navigation calls, validation, lockout storage, resync, countdown, Android back swallowed.
- Accessibility behaviour stays: headings, radio groups and spoken labels, the progressbar element, title focus, the two lockout announcements, the timer numeral that is never a live region, live alerts.
- English and French; start/end layout properties; no hex literals (tokens only); proper margins, nothing touching an edge or another block.
- Weakest phone (Android 7, 2 GB): no new dependency, font or animation; memoised parts stay memoised.
- The lockout screen uses the sign-in frame (`AuthScreen`), with no back control, on the platform accent.
- Decided 2026-12-04: the sign-up steps are always dark, like sign-in.
- Decided 2026-12-04: each step has a photo band at the top fading into the page; the band is hidden while the keyboard is up.
- Decided 2026-12-04: body profile is included. In sign-up it matches the steps; opened from Profile it gets the shared header bar (`AppHeader`) and follows the app theme like other in-app screens, with the gym accent as today.
- Only photos already bundled in `assets/photos-preview/` are used.

**Never:**
- No change to the onboarding sequencing guard, onboarding context, services, schemas or migrations.
- No restyle of the awaiting-registration and gym-suspended gates.
- No edits to design documents or old-design test pins before the owner approves the look.
- No commit without the owner's word; nothing pushed; no HTML mocks.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Locked | Time remaining > 0 | Countdown shown, Try again disabled | N/A |
| Lock expired | Time remaining 0 | Countdown gone, Try again enabled, goes to phone | N/A |
| Keyboard on a step | Name or body field focused | Pinned button stays above the keyboard, field visible | N/A |
| Large font | 200% text, 360-wide screen | Screen scrolls; no clipped words; goal tiles go one per row | N/A |
| Plan states | Loading, load error, no plan, save failed | Same states and actions as today, in the new look | Same messages as today |

</frozen-after-approval>

## Code Map

Paths under `apps/mobile/src/`.

- `components/ladder/AuthScreen.tsx` -- dark photo frame with wash and keyboard handling; reuse for lockout, share the wash with the step band.
- `components/ladder/{PillButton,AppHeader}.tsx`, `photos.ts` -- pill, header bar, bundled photos (`rack`, `dumbbell` have no people).
- `app/onboarding/lockout.tsx` -- centred block, sized by `lib/otpView.ts`.
- `app/onboarding/{profile,goal,experience,plan,body-profile}.tsx` -- each has a back row, `FormFrame` with pinned `Button`, `headline` title; the first four have `ProgressSteps`.
- `components/ui/FormFrame.tsx`, `components/DetailRowList.tsx` -- used elsewhere; defaults must not change.
- `components/ui/{ProgressSteps,OptionRow}.tsx`, `components/plan/*` -- onboarding only; restyle in place.
- `app/onboarding/phone.tsx` -- reference composition (heading, error line, pill).
- `lib/**/*.source.test.ts` -- source pins; logic pins keep passing, old-look pins may fail.

## Tasks & Acceptance

**Execution:**
- [x] `apps/mobile` -- record the names of the currently failing tests before any edit -- the baseline of about 95 old-design pins.
- [x] `app/onboarding/lockout.tsx` -- compose in `AuthScreen` with uppercase title and `PillButton` -- matches sign-in.
- [x] `components/ladder/` -- add one shared sign-up step frame (always dark, photo band, back, progress, title, pinned pill) -- one layout for all steps.
- [x] `app/onboarding/{profile,goal,experience,plan}.tsx` and `body-profile.tsx` -- move onto that frame (body profile from Profile: `AppHeader`, app theme), presentation only.
- [x] `components/ui/ProgressSteps.tsx`, `components/ui/OptionRow.tsx`, `components/plan/*` -- Ladder styling of progress, choice cards and plan summary.
- [x] `_bmad-output/implementation-artifacts/epic-38-expo-go-pass.md`, `sprint-status.yaml` -- record the pass.

**Acceptance Criteria:**
- Given a new member, when they go from phone code through step 4, then every screen is dark with the photo band, uppercase headline and pill button.
- Given body profile opened from Profile on the Light setting, when it shows, then it is light, has the shared header bar and no photo band.
- Given the changed screens, when the mobile tests run, then each newly failing test pins old appearance only, and is listed for the owner.
- Given the web build at 390x844 and 360x640, when each changed screen is screenshotted in English and French, then margins hold and nothing is clipped or overlapping.

## Implementation Notes

- Web screenshot method, local server scripts and environment traps from the 2026-12-04 sitting: `/home/vscode/.claude/projects/-workspaces-gym-os/memory/project_expo_go_phone_qa_2026_12_04.md`. Stop any server you start.
- Built 2026-12-04, uncommitted. Results, the newly failing tests and the open items are in `epic-38-expo-go-pass.md`, "Lockout and sign-up steps".
- Checked after the build: typecheck, lint (0 errors) and i18n pass; mobile tests 118 failing of 5031 after the review fixes, the 95 of the baseline plus the same 23 new ones. Added `apps/mobile/src/lib/ladderSteps.source.test.ts` (28 tests, pass), one block for each matrix row; keyboard behaviour is pinned on the source only and still needs the phone.

## Spec Change Log

## Review Triage Log

| Finding | Verdict | Route | Evidence |
|---|---|---|---|
| gap-1 title focus ref unpinned | medium | patch | pre-verified: dropping the ref compiles and fails nothing |
| gap-2 body profile theme split unpinned | medium | patch | pre-verified: the old pin that read the two returns now fails |
| gap-3 useSignUpTheme use unpinned | low | patch | pre-verified; a test only |
| gap-4 French no-break replacement untested | low | patch | pre-verified; the replacement is an invisible literal |
| gap-5 pill focus ring unverified | low | patch | pre-verified; a test only |
| gap-6 StepScreen outside the start/end scan | low | patch | the list test was already red for other files; a scan of the new frame in the new test file covers it |
| gap-7 ladder spec tests cover an unused spec | low | defer | true; removal edits old-look pins, which the intent holds until approval |
| gap-other-1 test totals disagree | low | patch | pass doc and sprint-status say 5003, the run gives 5012 |
| gap-other-2 failing pins hide logic assertions | medium | patch | a test stops at its first failed expect, so later logic and accessibility checks do not run |
| gap-other-3 unbounded regex in the new test | low | patch | it would still match with the pill moved into the children |
| edge-1 lockout dead end when lockedUntil is null | medium | defer | true from the source (resync with no lock or an RPC error leaves Try again disabled, back swallowed); pre-existing, lockout logic untouched and the 37.4 pin names the dead end |
| edge-2 first render treats the lock as expired | low | reject | pre-existing one-frame state; the resync rewrites the hint, harm needs a kill in that window, fix changes frozen logic |
| edge-3 goal tile width with Extra large app text | low | reject | needs the in-app Extra large setting plus system 1.2-1.3 on a 360 screen during sign-up; fix adds a second input to the column rule |
| edge-4 dead ladder and lockout helpers | low | defer | no screen calls them; removal edits old-look pins, held by the intent until approval |
| edge-5 six new failures are HEAD-identity guards | low | reject | true and disclosed; they compare the working tree with HEAD and need no code change |
| blind-1 test totals wrong | low | patch | same as gap-other-1 |
| blind-2 failing pins hide logic assertions | medium | patch | same as gap-other-2 |
| blind-3 new tests cover less than claimed | medium | patch | dark frame, lockout frame and body profile branches are unpinned; same cause as gap-1 to gap-5 |
| blind-4 Android: focused field may sit behind the pinned area | maybe-false | defer | no device here; settle on a small Android phone with the body profile weight field (medium if true) |
| blind-5 profile step leaves the keyboard up on Continue | maybe-false | defer | unmounting the field may or may not close it; the old screen did the same; settle on the phone (medium if true) |
| blind-6 pill drops its label while loading | low | reject | one-line labels at normal size keep the height, the same pill the approved phone screen uses; fix adds an overlay |
| blind-7 140% headline cap | low | reject | headline stays large and the cap is what meets the matrix row "no clipped words"; the price numeral already has a cap; owner told |
| blind-8 faint progress track and card edges | low | reject | the drawn label carries the count, cards carry their words, and Increase Contrast turns border into border-strong (lib/contrastMode.ts); fix would undo the chosen look |
| blind-9 experience glyph not filled and misaligned when stacked | low | patch | LadderVariant ignores spec.glyphWeight; stacked glyphs centred in a 40 column |
| blind-10 invisible no-break literal | low | patch | same as gap-4 |
| blind-11 two ways of applying the dark scheme | low | reject | works as built and pinned by the gap-2 and gap-3 patches; fix is a refactor |
| blind-12 two copies of the keyboard hook | low | defer | the shared hook predates the baseline (3f197a28); FormFrame keeps its own copy |
| blind-13 body profile unreachable from Profile | medium | defer | root layout guard closes the onboarding group to onboarded members; same on origin/master; routing, not presentation |
| blind-14 photos of people with no model release | medium | defer | CREDITS.md says so; the intent allows bundled photos, so it is a gate before any merge or build |
| blind-15 superseded code and comments | low | defer | same cause as edge-4 |

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile typecheck` -- expected: clean
- `pnpm --filter @gymos/mobile lint` -- expected: 0 errors
- `pnpm check:i18n` -- expected: pass
- `pnpm --filter @gymos/mobile test` -- expected: no failure beyond the baseline and listed old-look pins

**Manual checks (if no CLI):**
- Headless web screenshots of each changed screen; keyboard, fonts and native feel are left to the owner's phone check in Expo Go.
