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
