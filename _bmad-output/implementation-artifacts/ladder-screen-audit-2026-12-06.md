# GymOS member app: Ladder look consistency audit

Date: 2026-12-06. Branch master. Read-only audit of the app code. I only looked at pictures from the web build served by Metro on port 8083 (Chrome engine, not a phone).
All screenshots are in `/tmp/claude-1000/s/131361426864/scratchpad/audit/shots/`. Name pattern: `<pass>-<screen>-<n>.png`.
Passes: p1 = English, dark, 390x844. p2 = English, light, 390x844. p3 = French, dark, 360x640. e1 = empty-data states (Amina, dark, English). Files named `sh-*.png` are side-by-side sheets of the same shots.

## Summary

Home, Streak and Profile are the only tab screens with the full Ladder body. The rest of the app has the new header bar, the near-black colours and Poppins, so it feels like the same family. But the bodies are the older design.
The older design means: no photos, no cards, plain rows split by hairlines, and the older rounded-rectangle button (radius 12) where Home and sign-up use the full-width pill. Only the Body profile screen (opened from Profile) really matches the look. I found no screen that is plainly broken. I did find a few real defects: a doubled "You" on the leaderboard, a three-line button in French on the workout plan, a left margin of 16 on My visits, and link buttons indented 16 pixels from the text column on 8 screens.
Nothing looked unreadable in light theme. I judged this by eye and did not measure contrast ratios.

## Verdict table

A = matches the look. B = minor gaps. C = clearly older body or inconsistent. D = defect (a visible wrong thing). "(ref)" = reference screen, not rated.

| Screen | Route file | Verdict | One-line reason |
|---|---|---|---|
| Home | `(tabs)/index.tsx` | A (ref) | Reference. |
| Streak | `(tabs)/streak/index.tsx` | A (ref) | Reference. |
| Profile | `(tabs)/profile.tsx` | A (ref) | Reference. |
| Body profile (from Profile) | `body-profile.tsx` -> `onboarding/body-profile.tsx` | A | Restyled: pill Save, pinned footer, same inputs as sign-up. |
| Check In | `(tabs)/checkin.tsx` | B | Own black scanner face (by design). Outlined rectangle button, not a pill. Camera itself not seen. |
| Classes | `(tabs)/classes/index.tsx` | C | Plain rows. Outlined 12-radius Book/Cancel buttons. No card, no photo. Segmented control and day strip are fine. |
| My visits (calendar) | `calendar.tsx` | B | Body margin is 16, header is 20. Otherwise close to the Streak calendar. |
| Badges | `badges.tsx` | B | Own tile style (thick accent border, filled accent glyph box). Coherent, but not a Ladder card. |
| Leaderboard | `leaderboard.tsx` | D (also C) | Duplicate "You You". Plain rows. Own-rank box is the older style. Pinned old-style buttons. |
| Notifications | `notifications.tsx` | B | Plain list, no cards. Dots and dividers break the margin. Close X at end is correct. |
| History | `history/index.tsx` | B | Segmented control matches Classes. Plain rows. Meta line wraps to two lines. |
| Payment receipt | `history/payment/[id].tsx` | B | Big numeral and status chip are good. Detail rows are bare lines whose dividers run to the right edge. |
| Plan details | `plan.tsx` | B | Same bare detail list. No card. No photo. |
| Renew | `renew.tsx` | C | Older Button (radius 12, mixed case) in a pinned footer. Old-style form block. |
| Buy a paid session | `pay-session.tsx` | C | Seen only as the "see the front desk" notice. Secondary Back is the older Button. |
| Workout plan | `workout-plan.tsx` | C (D in French) | Four big outlined "Mark complete" buttons dominate. In French the label wraps to 3 lines. |
| Progress | `progress/index.tsx` | C | Small "Log" rectangle, chart, bare rows, 16-px-indented links. Empty state is a ghost "Log" button. |
| Progress entries | `progress/entries.tsx` | C | Bare rows with red "Delete" text buttons. Nothing Ladder. |
| Progress photo | `progress/photo/[id].tsx` | B | Photo frame is fine. Switch row is plain with an odd switch. |
| Weekly goal | `goal.tsx` | C | Its own sheet style. Pill options are fine, but "Save goal" is the older outlined Button. |
| Celebration | `celebration/[milestoneId].tsx` | C | Centred text, old Share/Keep going buttons, no photo (backdrop slot is empty). |
| Awaiting registration | `awaiting-registration.tsx` | C | No header bar, no photo, older Button. Timeline is fine. |
| Suspended | `suspended.tsx` | C | Same as awaiting. Only a headline and an outlined button. |

## What the reference look is made of (from code and pictures)

- Header bar: one row, 48 high, margin 20, back arrow or X, title in `heading`. Used by almost every screen through `components/ladder/AppHeader.tsx`. Home uses `HomeBar`.
- Cards: radius 16 to 24 (Home week card 20, photo card 24). Surface `#17181B` on `#0B0B0D`. A 1-px border on grouped lists (Profile menu).
- Photo cards (`PhotoCard`) on Home, Streak, Profile cover.
- `PillButton`: full width, uppercase, accent fill, caret. Used on Home, sign-up, Body profile.
- Section labels: small uppercase with letter spacing.
- Screen margin: 20 (`spacingTokens['screen-margin']`).

## Cross-cutting problems

1. **Two kinds of button (the biggest gap).** `components/ui/Button.tsx` (radius 12, mixed case, outlined for secondary) is used by about 14 screens. `PillButton` appears only on Home, sign-up and Body profile.
   Screens with the older button: Classes (Book, Cancel, Browse available), Check In (Open Settings), Leaderboard (Show my name, Appear as Anonymous), Workout plan (Mark complete), Progress (Log), Weekly goal (Save goal), Renew (Confirm Renewal), Buy a paid session (Back), Celebration (Share, Keep going), Awaiting registration (Check again), Suspended (Log out). The Body profile screen shows the target: `PillButton` in a pinned footer with a hairline above and a plain "Cancel" link.
   Fix: use `PillButton` for each screen's one primary action. Make secondary actions the plain accent text link used on Body profile, or keep an outlined pill. For per-row actions (Book, Mark complete, Delete) keep a compact control but pill-shaped. Size: M overall, S per screen.
2. **Bare bodies: no card, no photo.** Plan, Receipt, History, Notifications, Entries, Workout, Progress measurements, Calendar and Leaderboard are bare rows on the page background split by hairlines. Home and Profile put grouped content in a surface card (radius 16 to 20) and use photos as structure.
   Fix: wrap detail lists (Plan, Receipt, Progress measurements, Workout exercises) in the same card as the Profile menu (`components/profile/ProfileMenu.tsx` uses `components/ui/Card.tsx`). Give Plan details and Celebration a `PhotoCard` or a header image like the Streak card. Size: M to L.
3. **Margin and alignment slips.**
   - Link-style (tertiary) buttons have 16 padding, so their text starts at x=36 while the page text starts at x=20. Seen on Refresh, "Mark all complete" (`p1-workout-1`), "View all entries" and Refresh (`p1-progress-1`), "Log a progress entry" (`p1-bodyprofile-1`, also the approved screen), "See your badges", Log out on awaiting. Code: `components/ui/Button.tsx` line 161 sets `paddingHorizontal` 16 for tertiary.
   - Hairlines under rows run to the right screen edge (x=390) but start at the margin on the left. Seen on Home Recent activity (reference), Notifications, Receipt, Plan, Entries, Workout, History, Progress measurements. The line should end at the right margin, or the whole line should be full width.
   - My visits uses a 16 margin (`p1-calendar-1`: numeral and legend at x=16, header at x=20). Cause: `app/calendar.tsx` uses `calendar-grid-inset` (line 67) while the Streak tab passes 20.
   - Leaderboard rows start at x=34 and the rank column is inset from the 20 margin (`p1-leaderboard-list-1`).
   Fix: S each, but they touch shared components (`Button`, `ListRow`, `DetailRowList`), so test Home and Profile again.
4. **Little use of the gym colour and imagery away from the three reference screens.** Badges is the exception (accent-heavy, with filled amber glyph boxes). Everything else is white text on black with one amber link. The Celebration screen has an empty backdrop slot (code comment says it waits for an approved image).
5. **Switches look different on different screens.** Profile switches use an amber track with a teal thumb (`p1-profile-3`). Leaderboard and Progress photo use a slate track with a near-black thumb on the left (`p1-leaderboard-list-2`, `p1-photo-1`). In dark theme the dark thumb on slate reads as disabled. Fix: one shared switch style (`components/ui/SwitchRow.tsx`). Size: S.

## Per screen: C and D first

### Leaderboard (D, also C) `app/leaderboard.tsx`
Seen: `p1-leaderboard-1` (opt-in notice), `p1-leaderboard-list-1/2` (board, by faking the "notice seen" answer in the browser, no database write), `p2-leaderboard-list-1/2`, `p3-leaderboard-1`, `p3-leaderboard-list-1`.
- Defect: the own-rank row shows "You" as the name and again as a chip ("You You") in `p1-leaderboard-list-2`. Code to check: `components/OwnRankBlock.tsx` and `components/LeaderboardRow.tsx` (locale key `leaderboard.you`).
- The notice page is a text page with an 8-px-different header (title plus gym name subtitle makes the bar taller than other screens) and two pinned buttons: filled rectangle and outlined rectangle.
- Own-rank box is a radius-12 accent outline on a brown wash: older style, different from the Profile card.
- Rows are bare, with a small "Tied" chip and a grey avatar circle. Numerals in Barlow 800 for the big "15".
- Change: use `PillButton` for "Show my name" and a text link for "Appear as Anonymous". Put the board in one Card with row dividers inside the card. Remove the duplicate "You". Size: M.
- French at 360: no clipping. "Ex aequo" chip sits under the name; fine.

### Workout plan (C; D in French) `app/workout-plan.tsx`, `components/workout/*`
Seen: `p1-workout-1`, `p2-workout-1`, `p3-workout-1`, `e1-workout-1` (empty).
- Four big outlined "Mark complete" rectangles (about 144 x 45) dominate the page. The exercise name is smaller than the button.
- "Mark all complete" is an amber link indented to x=36.
- French at 360: "Marquer comme terminé" wraps to three lines and makes each row about 85 px tall. The coach note is cut with an ellipsis ("Pause one second at the ..."), see `p3-workout-1`.
- Empty state: grey icon, headline, one line, in the top third; plain but consistent with other empty states.
- Change: one Card per exercise or one Card with rows. Replace the buttons by a round check control (checkbox-style, `Icon` `check`) with the words "Mark complete" as its accessible label. Keep "Mark all" as a pill under the title. Size: M.

### Classes `app/(tabs)/classes/index.tsx`
Seen: `p1-classes-1`, `p2-classes-1`, `p3-classes-1`, `e1-mybookings-1`, `p1-mybookings-1`.
- Header, segmented control and day strip match the look. Rows are bare: time in large Barlow numerals, uppercase class name, coach and spots line, outlined "Book" rectangle or a green "Booked" chip.
- No photo. The Home "Upcoming classes" already has a photo card for the same data (`p1-home-2`), so Classes is visibly plainer than Home for the same content.
- Change: reuse the Home upcoming-class photo card (`PhotoCard`) for each session, or at least a Card per session with a pill "Book". Size: M.
- French at 360: "11 places restantes" wraps to two lines next to the chip; acceptable.

### Progress `app/progress/index.tsx`, `progress/entries.tsx`
Seen: `p1-progress-1/2`, `p2-progress-1`, `p3-progress-1/2`, `p1-entries-1`, `p3-entries-1`, `e1-progress-1`, `e1-entries-1`.
- Headline weight numeral in Barlow is good. "Log" is a small amber rectangle at the right (not a pill). Chart is fine. Measurements are bare rows. Photo grid has a 56-px thumbnail with radius 8 and a lock badge. "View all entries" and Refresh are indented links.
- Entries: bare rows with red "Delete" text and trash icon. No confirmation shown (not seen).
- French: "Taille" is used for waist and also for height in Body profile. Two different things with one word (`p3-progress-1`, `p3-bodyprofile-1`). Locale fix: `locales/fr.json` (use "Tour de taille" for waist).
- Change: Card for the weight block, pill "Log" (or a floating plus), Card for measurements, larger photo tiles with radius 16. Size: M to L.

### Weekly goal `app/goal.tsx`
Seen: `p1-goal-1`, `p2-goal-1`, `p3-goal-1`.
- Own sheet style (raised surface, drag handle, X at the end, `SheetHeader`). Number options are pills and look right. "Save goal" is the older outlined Button; disabled, it reads as an empty box.
- The sheet on web fills the whole screen; on a phone it should be a sheet. I could not confirm the sheet height on a device.
- Change: `PillButton` (disabled style already exists) for Save goal. Size: S.

### Renew and Buy a paid session `app/renew.tsx`, `app/pay-session.tsx`
Seen: `p1-renew-1`, `p2-renew-1`, `p3-renew-1`, `p1-paysession-1`, `p2-paysession-1`, `p3-paysession-1`.
- Renew: large numeral plus plan name, a phone field with a country-code box, and a pinned footer with a hairline and "Confirm Renewal" (12-radius rectangle, mixed case). The body is mostly empty black between the field and the footer.
- Pay session was only seen in its "not available, see the front desk" state: an info icon, headline, text and an outlined Back button.
- Not seen: waiting, failed, success and timeline states (code only: `components/payment/*`, `components/ui/Timeline.tsx`).
- Change: `PillButton` in the pinned footer exactly as Body profile does; keep the field style. Size: S for the button, M if the states are redone.

### Celebration `app/celebration/[milestoneId].tsx`
Seen: `p1-celebration-1`, `p2-celebration-1`, `p3-celebration-1/2` (opened with `/celebration/7?today=2026-12-06`).
- Centred layout: gym name, big numeral, unit, headline, text, a mini month grid (rounded 28-px cells) and three buttons: filled rectangle, outlined rectangle, amber link. No header bar (by design: full-bleed).
- The mini month grid is slightly off-centre: the first row starts in the third column and the rows are not aligned to a weekday header. It reads as a pattern and is not wrong.
- At 360 x 640 the screen scrolls by 29 px: the last link is at the bottom edge.
- Change: use a `PhotoCard`-style full-bleed photo behind the numeral (the slot exists), `PillButton` for Share. Needs a licensed photo. Size: M.

### Awaiting registration and Suspended `app/awaiting-registration.tsx`, `app/suspended.tsx`
Seen with faked server answers in the browser (no database write): `p1-awaiting-1`, `p2-awaiting-1`, `p3-awaiting-1`, `p1-suspended-1`, `p2-suspended-1`, `p3-suspended-1`.
- Both start with the gym name in small bold at the top left (`components/GateIdentity.tsx`), no header bar, no photo, no logo (this gym has no logo set). Awaiting has a three-step timeline, text, a filled rectangle "Check again" and an amber "Log out" link. Suspended has a pause icon, a very large headline and an outlined rectangle.
- Suspended's headline is far bigger than any other screen's (about 28 px bold, 3 lines in English, 5 in French).
- Change: reuse the sign-up screen frame (`components/ladder/AuthScreen.tsx`, photo on top, pill button below). Size: M. These are rarely seen screens; lowest value.

### Check In `app/(tabs)/checkin.tsx`
Seen: `p1-checkin-1`, `p2-checkin-1`, `p3-checkin-1`. Web shows only the "Camera access needed" face on pure black, with an outlined "Open Settings" rectangle. The scan view with its frame and overlays was not seen. Title left, X at the end. Black ground is the scanner colour (design token `scanner-ground`), the same in light theme. B.

### Notifications `app/notifications.tsx`
Seen: `p1-notifications-1`, `p2-notifications-1`, `p3-notifications-1`, `e1-notifications-1` (empty).
- Day labels, round icon chips in status colours, title with time at the end, body in two lines. Unread dot sits in the left margin (x=24, outside the 20 text column) and dividers run to the right edge.
- Server-written text is not translated or formatted: "Your payment of 15000 XAF to EPIC19 QA GYM was confirmed." appears in English with no thousands separator in the French pass (`p3-notifications-1`). Source is the database trigger, not the app.
- Change: Card per day group, dot inside the margin. Size: S to M.

### Badges `app/badges.tsx`
Seen: `p1-badges-1`, `p2-badges-1`, `p3-badges-1/2`, `e1-badges-1`. A hero tile and a two-column grid. Earned tiles have a 2-px accent border, filled accent glyph box with black glyph and a check at the corner. This is a strong accent use, more than Profile. Radius is about 16 and the surface is correct, so it sits fairly close to the look. No overflow in French. B.

### My visits `app/calendar.tsx`
Seen: `p1-calendar-1`, `p2-calendar-1`, `p3-calendar-1/2`. Fine apart from the 16 margin. The Streak tab shows the same calendar at margin 20 (`p1-streak-2`) so the two disagree. B.

### History, Receipt, Plan (B)
Seen: `p1-history-1..3`, `p1-historypay-1`, `p2-historypay-1`, `p3-historypay-1`, `p1-receipt-1`, `p1-receipt-fee-1`, `p1-receipt-pending-1`, `p2-receipt-1`, `p3-receipt-1`, `p1-plan-1`, `p2-plan-1`, `p3-plan-1`, `e1-history-1`.
- History opens on the Check-ins tab, not Payments (the "last payment" line is only on the Payments tab). Payment rows: amount, meta line that wraps to two lines (date, plan, method), status chip at the end. The chips are good.
- A raw test method string "mobile_money" is printed in Receipt and History. It comes from my test row; known values show words ("Cash"). I could not check what real values look like.
- Receipt and Plan: big numeral or uppercase plan name, status chip, then bare label/value rows. Reads clean. Matches Home's uppercase plan title (`p1-home-1`). Missing: a Card and an image.

## Defects found regardless of look

1. Leaderboard shows "You" twice in the own row: `p1-leaderboard-list-2.png`, `p2-leaderboard-list-2.png`. Code: `components/OwnRankBlock.tsx`, `components/LeaderboardRow.tsx`.
2. Workout plan in French at 360 wide: the button label wraps to three lines and the coach note is clipped with an ellipsis: `p3-workout-1.png`. Code: `components/workout/WorkoutExerciseRow.tsx`.
3. My visits has a 16 margin against 20 elsewhere: `p1-calendar-1.png`. Code: `app/calendar.tsx` line 67.
4. Link buttons are indented 16 px from the text column: `p1-workout-1.png`, `p1-progress-1.png`, `p1-bodyprofile-1.png`, `p1-classes-1.png`, `p1-badges-1.png`. Code: `components/ui/Button.tsx` line 161.
5. Divider lines run to the right screen edge: `p1-receipt-1.png`, `p1-plan-1.png`, `p1-notifications-1.png`, `p1-home-2.png`.
6. French "Taille" is used for both waist and height: `p3-progress-1.png`, `p3-bodyprofile-1.png`. File: `apps/mobile/src/locales/fr.json`.
7. Switch thumbs differ between Profile and Leaderboard/Progress photo: `p1-profile-3.png`, `p1-leaderboard-list-2.png`, `p1-photo-1.png`.
8. Server notification text is English, with unformatted "15000 XAF", in the French pass: `p3-notifications-1.png`.
9. Home in light theme: the "View Plan" band is the darker amber while the Check In pill on the photo is the brighter amber, so two ambers sit on one screen: `p2-home-1.png`. (Reference screen; reported only.)
No clipped or overlapping text at 360 x 640 in any other screen I could see. Contrast was judged by eye only.

## Not seen

- Native behaviour: real camera scanning, native tab bar, fonts and shadows as on a phone, bottom sheets as real sheets (Weekly goal and Log entry show full screen on web). The web tab bar overlays the top of tab screens; I hid it with a style change in the browser only for the screenshots.
- Check-in scanner view, scan success/denied overlays: code only (`components/checkin/*`), not seen.
- Renew and Pay session in their flow states (sending, waiting, still waiting, success, failed): code only (`components/payment/*`). Only the first form and the "not available" notice were seen.
- Celebration for 30 and 100 visits, share flow and share image: not seen.
- Log entry sheet, Badge detail sheet, Edit profile drawer, delete-entry confirmation: not opened.
- Loading skeletons and error faces (`ErrorFace`, `Banner`): not captured, except a brief logo splash while the app starts.
- Progress photo with a real image: I faked the image answer in the browser (no storage write), so the photo area looks as expected but the real signed-URL flow was not tested.
- Classes empty state of the "Available" tab (the gym always had classes); I saw the empty "My Bookings" tab (`e1-mybookings-1`).
- Right-to-left (Arabic): not covered by the request, not checked.
- Home, Streak and Profile were checked in French only for the first frames; the lower parts of Home and Streak at 360 were seen in a sheet (`sh-p3a.png`), Profile only in part.

## Test data changed and restored

Database writes on the local database (Boris, member `b004ffa6-acfc-4ec9-99d1-769213ac565b`, gym "EPIC19 QA GYM"):
- 3 payments, 4 notifications (plus 1 more made by a database trigger when a payment was inserted), 2 classes ("AUDIT YOGA FLOW", "AUDIT HIIT 45") with 2 class sessions, 1 booking, 1 workout plan with 4 exercises, 3 progress entries, 1 progress photo row.
- All removed with `/tmp/claude-1000/s/131361426864/scratchpad/audit/restore.sql`. Afterwards counts for Boris are 0 for payments, notifications, bookings, workout plans and exercises, progress entries and photos, and 0 rows remain for the AUDIT classes and sessions. Boris had 0 notifications before I started, so deleting all of his notifications restored the original state.
- Checked unchanged afterwards: engagement state row (`updated_at` 2026-12-05 02:05:00), attendance events (56 rows, newest 2026-12-05 01:51:40), member preferences for both members (leaderboard notice still not seen, hidden false, same `updated_at`).
- The browser blocked every direct table write from the app during the audit. Two things were faked in the browser only, with no database change: "awaiting registration" and "suspended" server answers, and the leaderboard "notice seen" answer.
- Not touched: seed and teardown scripts, `apps/mobile/.env.development.local` (it exists, untouched), Metro on 8083 (still answering 200), repository files (git status clean).
- Side effect: I signed in once as Boris and once as Amina with the test code, which creates two extra login sessions for them. It does not sign out the owner's phone.
