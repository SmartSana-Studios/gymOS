# Epic 32 real-phone test (Android)

One pass, by the owner, at the end of the epic. Every Epic 32 spec lists a device check; this sheet is all of them in the order that costs the least switching, plus the additions from the 2026-11-30 closure review (docs/decisions.md). Stories 32-1 to 32-12 are done on the code; this pass is what the specs say only a phone can show.

Scope: Android only (decision of 2026-11-30). TalkBack replaces VoiceOver. The iPhone items of the specs (VoiceOver, hardware keyboard on iPad) are left for a later pass; they are marked "iOS" in the specs.

## What this pass is and is not

- It looks at **Dark** everywhere and at **Light on the design check page only**. In Light, the real screens (Home, Check In, Profile, ...) are knowingly half-converted until Story 38.3 (spec 32-4: "the owner should not review before Epic 38"). A mixed light screen is not a failure of Epic 32. Look at them once, to see nothing crashes, and move on.
- The **design check page** (`gymos://dev/design-check`) exists only in a development build. A preview or production build redirects it to Home. So the page needs the development build below.
- Nothing here is in production. The development build runs against a throwaway local database.

## Setup (once)

On the phone: note the model, Android version and RAM (Settings, About phone). The 32-1 numbers want the weakest phone you own; write it down even if it is not.

Two routes. **Start with Expo Go** (no build, ready today); use a real build only for the rows tagged **[real build]**.

**Route 1, Expo Go (rows tagged [Expo Go])**
1. Install **Expo Go for SDK 58** (Expo publishes 58.0.6 for React Native 0.88.1, the same as this app). Open Expo Go, About: it must say SDK 58. An SDK 57 Expo Go will not open the app. Older notes in the QA kit (SDK 57) are out of date.
2. Host side, in this devcontainer (local Supabase must be up):
   - `node scripts/epic30-31-qa/seed.mjs` (recreates "Epic19 QA Gym", about 15 s)
   - `scripts/epic19-qa/start-mobile.sh` (Metro and two Cloudflare tunnels; it prints an `exps://` URL and a QR)
3. In Expo Go open that URL. The app runs with `__DEV__` on, so the design check page is there: from Home use the URL form `exps://<tunnel>/--/dev/design-check` (in Expo Go the `gymos://` scheme is not used; the page is the route `/dev/design-check`).
4. Sign in as **Amina Njoya**: phone `+237 699000001`, OTP `123456` (phone B is `+237 670000001`, Boris Ekani). Account state after the seed: member of "Epic19 QA Gym", active membership, weekly goal 3, nothing visited.
5. When you are done: `node scripts/epic30-31-qa/teardown.mjs` (required before any ci-local or pgTAP run).

What Expo Go cannot show, and why: the app's own **splash, launch and native root colour** (they are Expo Go's), the **Activity behaviour** of changing the system theme from inside the app, **push** (`expo-notifications` is stubbed in the QA build), possibly **sharing** (`react-native-view-shot`, `expo-sharing`), and any **size or speed number**.

**Route 2, development build (rows tagged [real build])**
`cd apps/mobile && npx eas build --platform android --profile development` (`developmentClient: true`; the EAS queue plus a few minutes), install the APK, then on the host `MODE=dev-client scripts/epic19-qa/start-mobile.sh` and open the URL it prints in that build. Same account and teardown as above.

Tell me if a step fails; do not work around it.

## A. Dark, English, default font size (about 15 minutes)

Rows are **[Expo Go]** unless tagged **[real build]**. In Expo Go, A10 still tests the stored choice, the fade and the "follow the phone"; it cannot test the launch frame (A11).

Account: Amina Njoya, signed in, phone theme set to **Dark** (Settings, Display).

| # | Spec | Do | Expect |
|---|---|---|---|
| A1 | 32-2 | Home, Profile, Streak, Check In, Classes | Same look as before the epic, except two retired greys: raised surfaces are a navy, the selected wash is the muted accent. |
| A2 | 32-3 | `gymos://dev/design-check`, Type section | Every style readable; the two amounts (120,000 and 25,000) on one line each with a unit; no ellipsis on a number. |
| A3 | 32-4 | Design check, Colour, Status, Elevation | Dark: surfaces navy, cards flat with a hairline; nothing red except where the section says it is a red state. |
| A4 | 32-6 | Design check, Accent section | The ten colours and your own: button, chip, switch, bar and tab sample all legible. |
| A5 | 32-7 | Design check, Icons section; then Home, Profile, Streak, Calendar, Badges, Notifications, Goal, Plan, country picker | Phosphor glyphs everywhere; none missing, none a box, none changed in meaning (calendar corner star, shield, check, clock). **[Expo Go]** Then share a badge and see its glyph in the image: **[real build]** (a share that will not run in Expo Go is not a failure). |
| A6 | 32-8 | Design check, Motion | Count-up lands; the pulse runs three cycles and stops. Turn **Remove animations** on (Settings, Accessibility): count-up lands at once, pulse static. Turn it off again: the count-up must **not** replay (closure fix). |
| A7 | 32-9 | Design check, Actions and fields | Every button variant and state; disabled is a raised fill with an outline, not faded; press feels like a small shrink; the form sample keeps its Save button above the keyboard; type a short phone number, leave the field: error appears; keep typing: same error stays; nine digits: clears. |
| A8 | 32-10 | Design check, Feedback | Each banner tone, chips, error face, empty state, permission notice, notice card, refresh row; **nothing red**; the three toast buttons: toast stays long enough to read and pauses while held; skeleton pulses three times and stops. |
| A9 | 32-11 | Design check, Structure | List rows, stat strip, avatar (letter, emoji, photo), gym logo, back control; bottom sheet: swipe down closes, scrim tap closes, Close closes; the grabber is easy to hit; open the sheet with the Close disabled (the demo's saving state): nothing dismisses it. |
| A10 | 32-5 | Profile, Appearance: pick Dark, Light, System, killing and reopening the app each time | The choice survives; on System, switching the phone theme makes the app follow. Log out and in: the choice is kept. On the design check page: type in the field, tap the counter, change Appearance: text and count stay. |
| A11 **[real build]** | closure | Phone theme **Light**, Appearance **Dark**: force-stop, reopen | **No light frame at any moment** from the splash to Home. (Closure fix 1.) Then Appearance **System**: the app turns light with a short fade. |
| A12 **[real build]** | 32-12 | Force-stop, reopen, three times | Same splash and same first screen every time; Home, Profile, Check In open with no red "missing module" screen. |

## B. Light, design check page only (about 5 minutes)

Phone theme **Light** (or Appearance Light). Open the design check page and go through Colour, Status, Elevation, Accent, Icons, Actions and fields, Feedback, Structure. Expect a designed warm-paper set (not an inversion), cards white with a soft shadow, status colours still colour plus icon plus word. Do **not** judge Home or Check In here (see "What this pass is not").

## C. Font size 200% and French (about 10 minutes)

Settings, Display: **Font size and display size** to the largest, and note it in the report. Then Appearance and the app language to **Français** (Profile). Look at the design check sections Type, Actions and fields, Feedback, Structure and at Profile.

Expect: nothing clipped or overlapping; labels wrap instead of ellipsising; the segmented control (Appearance) stacks into rows above 130%; amounts shrink to fit on one line; essential facts wrap. French strings read naturally: **Apparence, Système, Clair, Sombre**, the `spoken.*` labels and the new button labels (**Compris**, **Actualiser**, **Voir tout**, **Poignée de déplacement**). Write down any that sound wrong; the list needs a native read.

## D. TalkBack (about 10 minutes)

Settings, Accessibility, TalkBack on. On the design check page:

- Motion: each numeral reads as one label (not the intermediate numbers).
- Actions and fields: the segmented control reads its role, selected state and position ("1 of 3"); the switch row reads once, with its label.
- Feedback: a banner or toast is read when it appears; the skeleton group is announced as loading.
- Structure: opening the bottom sheet reads the **title first** and the page behind is silent; closing returns focus to the opener.
- A direct tap on the native switch of a switch row toggles **once** (not twice).

## E. Real screens, Dark (about 10 minutes)

| # | Do | Expect |
|---|---|---|
| E1 | Check In, scan the gym QR (dashboard Settings page shows it; `owner@epic19qa.test`, password `Epic19Pass!`, `cd apps/dashboard && pnpm dev`) | Camera opens; status bar icons stay light; success overlay. |
| E2 | Check In while a **pay-per-session** or **offline-verify** state is reachable (airplane mode, then scan) | The blue info overlay: title, body and button label are **readable** (closure fix 2). If you cannot reach it within five minutes, skip it and say so. |
| E3 | Home: sign out and in as phone B | No trace of Amina's gym logo or avatar while B loads (closure fix, `recyclingKey`). Set the gym colour very pale and very dark in the dashboard Settings in turn: Home, Streak, Profile stay legible. |
| E4 | Home with a denial notice (a session-denied check-in) | The notice has a visible border. |
| E5 | Calendar, in the narrowest cell width (a small phone, or font size largest) | The corner star, shield, check, clock do not overlap the day number. |

## F. Story 32-1 device numbers **[real build]** (separate preview build; about 45 minutes with the builds)

This needs a **preview** build of commit `7d0dc274` with the timing marks on, not the development build. The full procedure is `apps/mobile/perf/README.md` section 2; in short: build that commit with `EXPO_PUBLIC_PERF_MARKS=1` and the `preview` profile, install it, set the network to 4G, read the installed size with `adb`, then take one throwaway launch and ten cold starts each for Home and Check In from `adb logcat -s ReactNativeJS`. Home is timed when its first load finishes; Check In includes your tap on the tab, so tap the moment Home is ready and redo any run over about two seconds. Write the median and the 90th percentile (the 9th of 10 sorted) into `perf/baseline.json` (`screens`, `installed`, `referenceDevice`, `coldRuns`) and confirm or change `budget`.

Which backend the preview environment uses is not recorded in the repo. Before signing in with a real account on a preview build, check which Supabase project it points at; production has real gyms.

## Report back

For every row: pass, fail, or "could not reach", with a short note, and a screenshot for any fail. Account and state you used. The phone model, Android version, RAM and the font size setting. Anything that crashed or showed a red screen. Do not fix on the spot; send me the list and I will group it into one review-fix commit.

## Results (2026-11-30, Expo Go SDK 58, Android, owner)

Tested through Expo Go against the local Supabase (QA kit), Dark and Light, English and French, normal and largest font size.

| Rows | Result |
|---|---|
| A1, A10 (real screens in Dark; Appearance Dark, Light, System, survives a reload) | pass |
| A2 to A9 (design check page: Type, Colour, Status, Elevation, Accent, Icons, Motion, Actions and fields, Feedback, Structure) | pass |
| A10b (counter and text survive an Appearance change) | pass |
| B (Light on the design check page) | pass |
| C (largest font size and French, including the eight new French strings) | pass |
| E1, E2, E2b, E4 (Check In success; pay-per-session info overlay, readable in Dark; offline verify overlay; Home denial notice with a border) | pass |
| E5 (calendar corner glyphs: check, shield, star) | pass |
| E5c, E5d (at-risk clock glyph and hint) | not confirmed: the hint was not seen. A scan queued on the phone while offline as Boris may have hidden it (`hintFor` returns nothing when a visit is already queued today). Not investigated. |
| D (TalkBack) | skipped by the owner; carried to Story 38.1 |
| E3 (gym switch, logo and avatar) | not testable locally (both test members are in one gym); carried to Story 38.1 |
| A11, A12 (cold-start flash, splash and first screen) | moved to Story 38.1 (owner decision 2026-11-30: one EAS build, at the end of the revamp) |
| F (32-1 device numbers) | moved to Story 38.6: build the git tag `perf-baseline-32-1` (7d0dc274) with the timing marks, on the final phone and network |

Found by this pass and fixed the same day (dafc65b5): the development bundle did not build because of a wrong asset path after the first review fix; no automated check built a development bundle.
Also fixed: the Epic 19 QA kit `state.mjs` looked plans up case-sensitively and failed on the uppercase names stored locally (e5424af4).
