# Epic 38 Expo Go phone pass (not the formal acceptance)

Started 2026-12-04, by the owner, on Android in Expo Go (SDK 58) against the local stack, branch `feat/mobile-revamp` at 7be05896. Continues from the Epic 32 phone pass (`epic-32-device-test.md`, 2026-11-30). The formal acceptance stays in `epic-38-owner-review-checklist.md` and needs the development build. Walk: Light, English.

## Results

| ID | Screen | Result | Owner's note |
|----|--------|--------|--------------|
| MA-01 | Language | fail | "the language selection screen is not good"; "we shall find a better font". Which part of the layout is wrong: asked, not yet answered. |
| MA-02 | Phone number | no failure reported | Reached and passed through. Overall remark: "look different". The individual checks were not reported one by one. |
| MA-03 | Code | no failure reported | Same as MA-02. |
| MA-05 | Profile (step 1 of 4) | pass | |
| MA-06 | Goal (step 2 of 4) | pass | |
| MA-07 | Experience (step 3 of 4) | pass | |
| MA-08 | Plan (step 4 of 4) | pass | |

| MA-09 | Home | fail | "overall i dont like it, maybe try a best font first, one used by a popular similar US or England gym". |

## Font preview (temporary, uncommitted)

Gym website fonts read from their stylesheets on 2026-12-04 (apps may differ): PureGym Poppins and Inter (free); Equinox its own Equinox Sans; Crunch Interstate; Orangetheory PP Right Grotesk, Klavika, Proxima Nova; Barry's Antenna, Benton Sans, United Sans (paid or own). Preview on the phone: Poppins 400 to 700 loaded under the Barlow family names in `app/_layout.tsx`, files in `apps/mobile/assets/fonts-preview/`; the 800 numerals stay Barlow because Poppins has no tabular figures (no `tnum`, unequal digit widths). Undo: `git checkout apps/mobile/src/app/_layout.tsx` and delete that folder.

## Open items

| # | Item | State |
|---|------|-------|
| 1 | Font: the owner wants a better one than Barlow (the type scale of DESIGN.md, UX-DR20, five static weights, loaded in `app/_layout.tsx`). Affects every screen. | Candidate and decision open. |
| 2 | MA-01 layout rework. | Waiting for the owner's description. |

## Findings after the Poppins preview (2026-12-04)

Owner: "poppins looks good but the font size looks like its all big througout"; "you poorly made use of mobbin"; the notification bar on Home should be static; on Streak the "Aucune visite ce mois..." text runs to the screen edges; "your revamp look so poor overall".

| Finding | Done (uncommitted, awaiting the owner's look) |
|---|---|
| Text too large with Poppins | Preview sizes in `lib/typography.ts` and `components/themed-text.tsx` (body 16 to 14, title 28 to 23, headline 32 to 26; body-small 14 to 13 is under the UX-DR25 14 floor). Numerals unchanged. |
| Home header scrolls away | Header moved above the scroll view. Check on device: re-tapping the Home tab still scrolls to top. |
| Streak month sentence touches both edges | `CalendarPanel` now gives the sentence the same side margin as its other blocks. |
| Mobbin use, overall look | Open. New Home and Streak references searched; direction not yet chosen. |

Checks: typecheck clean; mobile tests 9 failures on the first run: 3 typography tests (the preview sizes), 2 byte-identical-to-HEAD tests (uncommitted changes), 4 that passed on rerun (one after trimming the Home file, three with a longer timeout under load).

## Profile preview and verdict (2026-12-04)

Owner on Profile: "too local"; then, after the Mobbin-based preview work started: "i think you have to rebuilt all screens", "what you did is poor". Profile preview (cover band, overlapping avatar, stat rings, grouped icon cards) is uncommitted; Member A was set to the `veteran` persona to fill the stats. Margin audit of all screens (static trace): no other flush text; Profile and Streak titles scroll away; seven pushed screens have a 4 pt end inset on their title rows. Next: the owner chooses the visual model before any rebuild.

## Ladder rebuild of Home, Profile, Streak (2026-12-04)

Owner: "ladder with photos, rebuild home, profile and streak first". Uncommitted preview: always dark (theme-context), near-black dark tokens, `components/ladder/*`, photos in `apps/mobile/assets/photos-preview/` (CC0, see CREDITS.md). Member A: persona veteran plus one check-in today. Waiting for the verdict.

## Round 2 (2026-12-04)

Owner: "profile page , i love it". Asked: week days out of Home's fixed top and into the content; shorter photo; padding below the header; a static header bar on all screens; edit profile "like whatsapp ... a sort of drawer form"; "the calender and bundle card are touching each other , always check proper margins".

Done (uncommitted): `components/ladder/AppHeader.tsx` on Home, Classes, Streak, Profile and the pushed and modal screens (check-in, goal sheet and onboarding keep their own fixed top rows; language, lockout, suspended, awaiting-registration and celebration have none); `WeekStrip` in Home's content; Home photo 430 to 300; numeral above its caption; Streak and Home gaps; edit profile in a `BottomSheet` (photo with camera badge, take or choose rows, name, read-only phone, Save pinned) opened from the row, the avatar or a pencil on the cover. Checked by headless web screenshots (layout only, not a device). Tests: 83 failing of 5002.

## Round 3 (2026-12-04)

Owner: "for the padding below the header, i meant margin, the header bar looks too high"; "Edit drawer: Save stays above the keyboard" (pass); "theme change dit not work".

Done (uncommitted): header bar 48 high with a 12 margin below (Home avatar 36 in a 40 ring); the forced-dark preview line in `lib/theme-context.tsx` reverted; `PhotoCard` renders its words and controls in a dark `ThemeScope`; Home notice card on `surface`. Checked in the web build: tapping Light and Dark in Profile changes the theme at once. Open when the design is approved: the splash colour in `app.json` and the launch icon still use the old `background-dark`.

## Round 4 (2026-12-04)

Owner: "good , very good"; asked: reduce the font again, a font size edit in settings ("check for a proper example"), and a more beautiful ring design than the dashed circle in Profile.

Done (uncommitted): default sizes one step down (body 13, secondary 12, label 11: under the UX-DR25 14 floor, to reconcile in DESIGN.md if kept); `lib/textSizeStore.ts` and `components/TextSizeControl.tsx` (stepped A to A slider with preview, after XChat and Grok; Extra large is the design token scale); `components/ladder/StatRing.tsx` replaces `TickRing` (after the Ladder profile). Checked in the web build: slider changes the size at once, light and dark.

## Round 5 (2026-12-04)

Owner: the Preferences card "fill too big"; "in the home, the calender after the header, add a little top margin"; "streak is good in english, but \"serie\" for french is not good". Word chosen when asked: **Flamme**.

Done (uncommitted): `SegmentedControl` gained `compact` (34 high, hit area kept with hitSlop) for Language and Appearance; smaller slider block and preview; Home content starts 8 lower; every French streak string in `locales/fr.json` says "flamme" (the planning docs and screen-reader rows that quote the old French need the same change when the design is approved).

## Profile stuck loading (2026-12-04)

Owner: "profile is loading endlessly". Evidence: local API log, 12:21:54, the profile reads users, gym and member, then never reads the plan name or preferences. Cause: `mountedRef` only ever set false (effect cleanup), so after React re-ran effects on a mounted screen (live update in Expo Go) `loadProfile` returned early and skipped `setLoading(false)`. Fixed in `hooks/use-profile.ts`, `app/progress/entries.tsx`, `app/progress/photo/[id].tsx`. Not reproduced under a debugger; the owner to confirm.

## Approval (2026-12-04)

Owner: "profile loads now, flamme is good, approved, commit". Committed locally. Same message, open: "the version 1.9 , its too local and poor"; "in home, the recent activity, the elements have arrows, where does it lead to".

## History unreachable and version footer (2026-12-04)

Owner: "the version 1.9 , its too local and poor"; "in home, the recent activity, the elements have arrows, where does it lead to".

- The rows lead to History (a check-in) and the receipt (a payment). On a phone neither could open: both were under `app/(tabs)` without a native tab. Moved to `app/history/`; `lib/tabRoutes.source.test.ts` guards it; decisions.md entry. Seen working in the browser only. **Open: check History on an installed 1.8, which has the same layout.**
- Footer: after the Ladder settings footer (Mobbin): app mark, name and version, privacy policy link (owner.gymosapps.com/privacy).
- Test server: the tunnels dropped (error 530); restarted on port 8083 because 8082 stayed held.

## Sign-in screens (2026-12-04)

Owner: "lands on history screen"; "please make a better language selection , you havent updated the login pages too ... ?". Language, phone and code rebuilt (`components/ladder/AuthScreen.tsx`), always dark, photos `rack.webp` and `dumbbell.webp` (no people). Checked in the browser in English and French; keyboard behaviour to be checked on the phone. Still the old look: lockout, sign-up steps 1 to 4. EXPERIENCE.md MA-01 to MA-03 to be updated with the other design documents on approval.

## Keyboard on the code screen (2026-12-04)

Owner: "i so much like the login screens"; the code screen "starts below" the keyboard left open by the phone screen. Fix: `Keyboard.dismiss()` on Continue and on a verified code; `OtpInput` `autoFocusDelayMs` (500 ms) instead of `autoFocus`. Browser shows the code field focused on arrival; the keyboard itself can only be checked on the phone. The sign-up profile step may share the fault (not restyled yet).

## Lockout and sign-up steps (2026-12-04)

Spec `spec-ladder-look-lockout-and-sign-up-steps.md`. Uncommitted preview, waiting for the owner's phone check.

Done: the lockout screen sits in the sign-in frame (`rack` photo, no back control, platform accent). New `components/ladder/StepScreen.tsx` (always dark, photo band hidden while the keyboard is up, back control, step progress, uppercase headline, pinned pill) carries steps 1 to 4 (`press`, `sprint`, `ropes`, `dumbbell`) and body profile in sign-up (`back`); body profile opened from Profile has `AppHeader`, follows the app theme and keeps the gym accent. Progress bar, goal tiles, experience cards and the plan summary restyled; the experience ladder line is gone. Screen logic unchanged. Headline text scaling is capped at 140%.

Checked: typecheck clean, lint 0 errors, i18n pass. Headless web screenshots in English and French at 390x844 and 360x640 (lockout locked and expired; steps 1 to 4 with loading, load error, no plan, save failed; body profile in sign-up and from Profile), plus 200% text emulated at 360 wide: no word broken, screens scroll, goal tiles one per row. One fault found and fixed: the French "?" alone on a line in the goal headline at 360. Web only: no keyboard, no native fonts, text scaling and the price's shrink-to-fit are not the device's.

Tests: 118 failing of 5031 (95 before); `lib/ladderSteps.source.test.ts` (new, passes) covers the behaviour table and re-pins the logic and accessibility checks that the failing old tests no longer reach. The 23 new ones: 17 pin the old look or composition (`epic37Screens.source.test.ts`: Lockout 3, Profile step 2, Goal and experience 5, Plan 2, Body profile 2; `actionsFields.source.test.ts` 1, the new `FormFrame` importer; `optionRowSpec.test.ts` 2, the unselected goal tile) and 6 are "byte-identical to HEAD" guards that fail while the files are uncommitted.

Review (three reviewers): the test gaps closed, the experience card glyph now fills when selected and lines up when stacked, the no-break space written as an escape. Triage in the spec; later items in `deferred-work.md`.

Open:
- On the Light setting the phone and code screens probably draw light-theme error colours on their dark frame (read from the source, not seen).
- **Body profile row in Profile does not open it.** Seen in the web build: the tap lands on Home, because the route is under the `onboarding` group, closed to an onboarded member. The same guard and push are on origin/master. Not changed (routing, outside this pass).
- Phone check: keyboard on the name field (step 1) and the body fields; the price on step 4 at the largest text size.
- On approval: the old-look pins, the design documents, add `StepScreen.tsx` to the changed-files list of `formatAndLayout`, remove the now unused `optionLadderSpec`, `ladderLine`, `lockoutRegionHeight`; the photos with people have no model release.

## Phone check of the sign-up restyle (2026-12-04)

First load in Expo Go failed with "Cannot find native module 'ExpoSQLite'" and "'ExpoCrypto'" (Xiaomi M2010J19SG, Android 10). After a force stop of Expo Go was suggested, the next load had neither error and the owner signed in; cause not established.

Owner, new member: "everthy seems ok , except that , clicking body proprofile from profile menu sends yuou to hom". Member with sign-up finished (Light errors and lockout): "all worked well". Also: "that slight onboaridng screen that shows before disappearing when account is already configured, its not good experience". Approved ("i wanted to approuve"); restyle committed locally. Both faults go to the next pass.

## Body profile route and the sign-up flash (2026-12-04)

Spec `spec-fix-body-profile-route-and-sign-in-flash.md`. Uncommitted, waiting for the owner's phone check.

Done: the Profile row opens a new onboarded-group route, `app/body-profile.tsx` (the same screen). From Profile the saved height and starting weight fill the two fields; until they have been read the fields are disabled and Save is busy; a read that fails, or has not answered after 8 s, hides Save and shows a warning line with Try again. A bare link to the route goes to Profile. After a correct code the screen reads the account state before it opens any sign-up step (`signUpStepToOpen`, `lib/otpView.ts`), with its spinner as the wait (8 s at most, then the step opens) and Resend off meanwhile. Sign-up body profile unchanged.

Checked: `lib/signInRoutes.source.test.ts` (new) covers the spec's table, `lib/readSavedBody.test.ts` and `lib/withTimeout.test.ts` the read and its limit; `body-profile.tsx` is listed as a second route in `lib/reviewChecklist.source.test.ts`. Web build at 390x844 on the local stack: finished member goes from the code to Home with no sign-up step drawn; unfinished, new, suspended and unreadable state as specified; Body profile from Profile (read, Back, Skip, unchanged Save, cleared weight, failed read, retry) in English, French values and failure at 360 wide. That web run was before the review changes (the two 8 s limits, Resend off, the busy Save, the bare-link redirect). Web only: no phone check yet.

Found and fixed:
- **A member awaiting registration did not reach the awaiting screen.** They landed on `/dev/design-check`, on a cold launch too, so the code screen was not the cause. When a root guard closes, expo-router redirects to the first open route in its own order, and the unguarded `dev/design-check` came before `awaiting-registration`; with the dev route in its release form (emulated in the web bundle) the app looped between `/` and `/dev/design-check`. The route is on this branch only, not on origin/master. Fixed in `app/_layout.tsx`: the dev page is always declared inside `Stack.Protected guard={__DEV__ && !showAwaiting}`; a web check reached the waiting screen. `lib/signInRoutes.source.test.ts` checks the first open route of each account state with the router's own sort.

After the review fixes: web check on the local stack passed (busy Save during the read, failed read after 8 s with a working retry, a bare `/body-profile` ending on Profile, a stalled account read opening the goal step after 8 s). Typecheck, lint (0 errors) and i18n pass; mobile tests 112 of 5052 fail in a simulated commit (old-design pins, none new), 119 uncommitted (7 guards compare with the last commit). No ci-local run.

Owed from the owner: phone check of Body profile from Profile, of sign-in on a finished account, and the commit. Open question: the sign-up wording ("Skip", "Log your first progress entry") when opened from Profile.

The owner answered "1" to the decision list (commit): committed locally. No phone result had been reported at that point.

Wording from Profile (owner: "yes make that change"): "Cancel" in place of "Skip", the subtitle without the skip sentence, and "Log a progress entry"; sign-up keeps its words. English and French checked in the web build, 390 and 360 wide. Typecheck, lint (0 errors) and i18n pass; 114 of 5053 mobile tests failed before the commit, the 112 from before plus 2 guards that compare with the last commit. Committed locally on the owner's word.

## The look recorded as the design (2026-12-04, into 2026-12-05)

Spec `spec-record-the-ladder-look.md`, from the triage `ladder-look-triage-112.md`. Uncommitted.

Done: the faults of the triage fixed (focus rings, the language buttons' spoken label, dark error colours on the phone and code screens, muted accent, splash colour and image, money width, Streak loading placeholder, photo cards at large text); the gym logo back in Home's bar and the faint shapes strengthened (both decided 2026-12-04); a wrapped gym name keeps 4 above and below in the header bar; unused code and its tests removed; `DESIGN.md` and `EXPERIENCE.md` rewritten to the built look; decisions.md entry; later items in `deferred-work.md`.

Checked: mobile tests 0 of 5115 fail, uncommitted and in a simulated commit; typecheck clean; lint 0 errors; i18n pass; the Android development bundle builds. The tests of the fixed faults were run against an export of e3ff9f48 and failed there, except the header-wrap padding pins (`homeHeader.source.test.ts`, `epic36Screens.source.test.ts`), added later: they assert text the old code does not contain. Web screenshots on the local stack at 390x844 and 360x640, English and French, Dark and Light (sign-in, lockout, sign-up steps 2 to 4, Home, Upcoming classes, Streak and its loading placeholder, calendar, Profile and the edit drawer, Body profile from Profile), keyboard focus rings, and emulated 200% text on Home, Streak and Profile (no photo card clips; the stacked Profile stats overlap in the web build only, where `flex: 0` means something else than on a phone). Web only: no phone check of any of it.

Owed from the owner: the phone check (dashed waiting bar on Android, gym logo with a real logo, Light-setting errors, Profile stats at the largest text, photo cards at the largest text, how far down Home's primary action sits on a small Android phone), the splash after a native build, model releases or new photos, the commit.

