# Epic 38 review set-up kit

How the owner puts a phone member in every hard state of the review walks (`_bmad-output/implementation-artifacts/epic-38-owner-review-checklist.md`, EXPERIENCE.md Flow 23) on the **local** stack. Nothing here touches production: every new script here refuses to run unless the database is local (`127.0.0.1`, through the `supabase_db_gym_os` container) and prints what it changed.

The two phone members are `+237 699000001` (**A**) and `+237 670000001` (**B**), OTP `123456`. Every command takes `A` or `B` (default `A`). After any command that changes who the member is or which gym they are in, **sign out and in again** on the phone; after a seed, the session is stale (the seed deleted the user).

## Read this first: two corrections to Flow 23 and one to the old kit notes

1. **A member added from the dashboard cannot sign in on the phone with OTP `123456`.** Only `+237 699000001` and `+237 670000001` have a test OTP (`supabase/config.toml`, `[auth.sms.test_otp]`; the `237699000001` entry is the Play Store review account). A fresh onboarding therefore does not add a new number: it returns one of the two phone members to the not-onboarded state (`states.mjs fresh`).
2. **The review is done on a GymOS development build, not Expo Go.** Use the `development` profile in `apps/mobile/eas.json` (internal distribution, development client), started with `MODE=dev-client scripts/epic19-qa/start-mobile.sh`. The new tab icons, the splash and the app icon are native assets, and `expo-notifications` and the share modules are native, so Expo Go (SDK 58) cannot show them. With `MODE=dev-client` the script no longer stubs `expo-notifications` (the stub is for Expo Go only). The build itself is made once, at the end of the revamp (Story 38.5); until then there is no development build and these commands can only be tried against Expo Go for the parts Expo Go can show.
3. **The seeds leave both phone members NOT onboarded** (`members.onboarding_completed_at` is null after every seed; Flow 23 assumed the opposite). A first sign-in after a seed therefore goes through onboarding (the profile step MA-05, because the display name is empty). To skip it, run `node scripts/epic38-qa/states.mjs onboarded A`.

## Which seed first (one gym holds a phone number at a time)

The `epic18-qa`, `epic19-qa`, `epic23-qa` and `epic30-31-qa` seeds each delete and recreate their own QA gym (the Epic 19 and Epic 30-31 seeds share "Epic19 QA Gym"). The Epic 19 and 30-31 seeds use both phone numbers; the Epic 18 seed uses `+237 699000001` (A) only. A number belongs to one of these worlds at a time: whichever seed ran last takes it.

**What the Epic 18 seed destroys:** phone A wherever it is. After the Epic 30-31 seed that is "Amina Njoya": the member and everything recorded for her (plan, visits, payments, bookings, notifications, weekly goal). Phone B, the other members and "Epic19 QA Gym" stay. **How to restore:** run `node scripts/epic30-31-qa/seed.mjs` again. It rebuilds that whole world, so every persona, plan state, colour, booking and notification you had set (phone B's too) starts again, and "Awaiting Mobile" is gone. Do the MA-31 row first or last in a sitting. The Epic 23 seed does **not** use the phone numbers (its gyms have staff accounts only; checked in `scripts/epic23-qa/seed.mjs`), so the review does not need it: the suspended gate comes from `states.mjs suspended` below.

Run them in this order for a walk:

| Step | Command | For which part of the walk |
|---|---|---|
| 1 | `node scripts/epic18-qa/seed.mjs` | only the awaiting-registration gate (MA-31); it takes phone A away from any other gym (above). Sign in on the phone as `+237 699000001` ("Awaiting Mobile"); staff for the fee: `owner@epic18qa.test`, password `Epic18Pass!`, dashboard Members. Collect or waive the fee, then tap Check again. Do not run the state commands for A until step 2. |
| 2 | `node scripts/epic30-31-qa/seed.mjs` | everything else. It builds the Epic 19 world (staff, plans, the fake Tara account, one class that starts an hour after the seed) and turns the engagement epoch on, so it covers the Epic 19 session states, the payment states and the streak states in one seed. Both phones start as persona `new`, not onboarded. About 30 s. |
| 3 | `node scripts/epic38-qa/states.mjs ...`, `gym.mjs ...`, `notifications.mjs ...` | the states below, in the order of the walk. Re-run any of them at any time. |
| end | `node scripts/epic30-31-qa/teardown.mjs` | **after every sitting and always before `scripts/ci-local.sh` or any pgTAP run.** It deletes the QA gym, the second gym `states.mjs suspended` creates, the QA accounts, and turns the engagement epoch back off. |
| end, if step 1 was run | `docker exec -i supabase_db_gym_os psql -U postgres -v ON_ERROR_STOP=1 -q < scripts/epic18-qa/reset.sql` | **the "Epic18 QA Gym" survives the teardown above**: this removes it and its accounts. Run it after the teardown, before `scripts/ci-local.sh` (harmless when there is nothing to remove). |

Do not run the `epic19-qa/seed.mjs` for the review unless you need its desk members (Blocked Bea, Paid Pat and so on) on the dashboard: the `epic30-31-qa` seed is the same world plus the engagement setup.

## Starting the app and the payment functions

From the repository root, with the local Supabase stack up and after the seed:

```
scripts/epic19-qa/start-edge-functions.sh           # needed for the payment states (rows 6 and 7, MA-17, MA-30); it must print the "paymentId and phoneNumber are required" line
MODE=dev-client scripts/epic19-qa/start-mobile.sh   # Metro and two tunnels; starts the fake Tara on :4010 if it is not running
```

`start-mobile.sh` **refuses to start while `apps/mobile/.env.development.local` exists** (it writes that file itself and removes it on exit). On 2026-12-03 a leftover one dated 2026-11-24, pointing at an old tunnel, was in the checkout: look at it and move it away first (for example `mv apps/mobile/.env.development.local ~/env.development.local.old`).

## The 15 states of Flow 23

Source column: **existing kit** (the path was opened and checked for this story), **new in this story** (`scripts/epic38-qa/...`), or **manual on the phone**.

| # | State to review | Screens | Command | Source |
|---|---|---|---|---|
| 1 | Fresh onboarding (language to plan, body profile) | MA-01 to MA-08, MA-27 | `node scripts/epic38-qa/states.mjs fresh A unnamed` (starts at the profile step MA-05) or `fresh A named` (starts at the goal step MA-06); `states.mjs onboarded A` to get back out | new in this story |
| 2 | Wrong code, resend, lockout | MA-03, MA-04 | any code other than `123456` for the error; request a resend three times for one number for the 5-minute lockout | manual on the phone |
| 3 | Awaiting registration | MA-31 | `node scripts/epic18-qa/seed.mjs`, sign in as "Awaiting Mobile" (`+237 699000001`); it takes phone A from the other QA gym, restore with `node scripts/epic30-31-qa/seed.mjs` (see "Which seed first") | existing kit: `scripts/epic18-qa/seed.mjs` (repaired by the Epic 38 review) |
| 4 | Gym suspended | MA-32 | `node scripts/epic38-qa/states.mjs suspended on A` (back: `suspended off A`) | new in this story |
| 5 | Active, expiring, grace, expired, no plan | MA-09, MA-10, MA-13, MA-30 | active `states.mjs active A`; expiring `states.mjs expiring A`; grace `states.mjs grace A`; expired `node scripts/epic19-qa/state.mjs expired`; no plan `states.mjs noplan A` | new in this story, and existing kit: `scripts/epic19-qa/state.mjs` (expired) |
| 6 | Guest and session states: none, paid, used, lapsed, exempt | MA-09, MA-10, MA-17, MA-14 | `node scripts/epic19-qa/state.mjs none\|paid\|used\|lapsed\|exempt\|expired\|checkout [A\|B]`, then scan the gym QR on the dashboard Settings page | existing kit: `scripts/epic19-qa/state.mjs` |
| 7 | Payment waiting, still waiting, verified, not approved | MA-30, MA-17 | first `scripts/epic19-qa/start-edge-functions.sh` ("Starting the app" above); `node scripts/epic19-qa/fake-tara.mjs` (an Approve and Decline page on `http://localhost:4010`; `start-mobile.sh` starts it) or `node scripts/epic19-qa/tara.mjs success\|failed`; leave a payment unanswered for 45 s for "Still waiting" | existing kit: `scripts/epic19-qa/fake-tara.mjs`, `scripts/epic19-qa/tara.mjs` |
| 8 | Payment unknown, retry blocked, fallback, differentiated failure | MA-30, MA-17 | not reachable, follow-up, mark **deferred** on the checklist and review against the Payments section text; no set-up | not reachable |
| 9 | Check-in results: success, already in, expired, session required, wrong QR | MA-10 | scan the dashboard Settings QR in each member state above (a QR from another gym or any other code gives the wrong-QR overlay); `node scripts/epic30-31-qa/checkin.mjs [A\|B]` records a real check-in without the camera, `... out` checks out | existing kit: `scripts/epic30-31-qa/checkin.mjs`, plus the dashboard Settings QR |
| 10 | Offline: check-in, banners, cached screens | MA-09, MA-10, MA-16, MA-18, MA-19, MA-21, MA-26 | airplane mode on the phone; reopen the app offline for the cold-start face | manual on the phone |
| 11 | Error faces | any list screen | airplane mode, then pull to refresh a screen that has never loaded; or stop the local API | manual on the phone |
| 12 | Empty states | MA-11, MA-15, MA-16, MA-21, MA-25 | a member with no history: `node scripts/epic30-31-qa/state.mjs new A`; no scheduled classes: `node scripts/epic38-qa/gym.mjs classes none A` (back: `classes restore A`); an empty notification list: `node scripts/epic38-qa/notifications.mjs A en clear` | existing kit: `scripts/epic30-31-qa/state.mjs`; new in this story: `gym.mjs`, `notifications.mjs` |
| 13 | Streak, ring, at-risk, Shield, comeback, badges, leaderboard, celebration | MA-09, MA-12, MA-18 to MA-21, MA-24 | `node scripts/epic30-31-qa/state.mjs --list` shows every persona; `node scripts/epic30-31-qa/epoch.mjs off` for the dark gate; `node scripts/epic30-31-qa/board.mjs full\|two\|none` for the leaderboard; `state.mjs milestone6 A` then `checkin.mjs A` for the 7-visit celebration | existing kit: `scripts/epic30-31-qa/{state,epoch,board,checkin}.mjs` |
| 14 | Session expired | MA-01 and the banner | run a seed again so the phone's session goes stale, then act in the app. The redirect does not exist today (the checklist has a deferred row); if it does not appear, record it on the unverified list | manual on the phone |
| 15 | Permission denied | MA-10, MA-05, MA-12, MA-15 | deny camera or photos in the OS settings, reopen the screen | manual on the phone |

## Suspended wording inside the app (MA-10, MA-16, MA-26, MA-17, MA-30)

`states.mjs suspended on` shows the **gate** (MA-32) only: it moves the member to a second gym and the app lands there after sign-in. The neutral "your gym is suspended" wording inside the other screens appears when the gym is suspended while the member is already signed in: `states.mjs suspend-in-place on A` suspends the member's own gym (every account of it) with the database triggers off for that one statement, because a plain status update is silently reverted. The phone keeps its token, so the next action meets the server's refusal.

For each screen: put the member in the state, open the screen, run `suspend-in-place on A`, do the one action, then `suspend-in-place off A`. Do not sign out, force-quit or leave the app in between: at its next session refresh (within the hour at most) the app moves to MA-32, and `off` plus a force-quit and reopen brings it back.

| Screen | Before | Open on the phone, then suspend | Action while suspended | Expect |
|---|---|---|---|---|
| MA-10 | `states.mjs active A` | Check In tab, camera running | scan the gym QR (dashboard Settings) | the neutral gym-suspended overlay with the pause glyph |
| MA-16 | `states.mjs active A`; an upcoming class (the seed's one class starts an hour after the seed: seed again if it has passed) and, for Cancel, a booking made first | Classes tab with the list on screen; do not pull to refresh | tap Book, or Cancel on My Bookings | the neutral toast |
| MA-26 | `states.mjs onboarded A` | Home | open the workout plan | the neutral banner, never "check your connection" |
| MA-17 | `node scripts/epic19-qa/state.mjs none` | Pay for session, price shown, number typed | press Pay | one neutral banner; no payment is created |
| MA-30 | `states.mjs expiring A` | Renew, plan shown, number typed | press Pay | one neutral banner; no payment is created |

Checked on 2026-12-03 against the local API with a token taken before the suspension: `check_in`, `book_class_session`, `cancel_class_booking`, `initiate_member_payment` and `initiate_session_payment` each refused with the message the app maps to this wording, and the two reads MA-26 depends on (no member row, gym status `suspended`) came back as expected. **Not seen on a phone.**

Extras the walks also use (not among the 15 rows):

| Extra | Command | Source |
|---|---|---|
| A very pale and a very dark gym colour in each theme | `node scripts/epic38-qa/gym.mjs colour pale A` (`#FFF3B0`), `colour dark A` (`#12122E`), `colour reset A` (the colour from before the first change, remembered per gym; a seeded gym has none). **Force-quit and reopen the app after each change: the branding is cached.** | new in this story |
| Notification history to scroll (MA-25) | `node scripts/epic38-qa/notifications.mjs A en` or `... A fr`, with `50` after the language for the 50-row cap: 12 rows by default, types N-01 to N-08, 5 unread, spread over 9 days. Replaces that member's whole history each time. | new in this story |
| Skip onboarding after a seed | `node scripts/epic38-qa/states.mjs onboarded A` | new in this story |

## What each new script does, and the one thing to confirm on the phone

All print the local-only line first, then what they changed (a before and an after).

| Script | Does | Device check (the one thing to confirm) |
|---|---|---|
| `states.mjs expiring [A\|B]` | latest subscription to `expiring_soon`, a dated plan ("Monthly Standard"), expiry in 3 days | after `states.mjs expiring A`, Home shows the expiring chip and Renew as the hero action (Renew needs Mobile Money connected: the QA gym has the fake Tara account) |
| `states.mjs grace [A\|B]` | `grace_period`, expiry yesterday, inside the gym's `grace_period_days` (3 by default; refuses a gym with 0) | after `states.mjs grace A`, Home shows the grace chip and the quieter Check in |
| `states.mjs active [A\|B]` | `active`, 30 days left | Home shows the active status and the plan line again |
| `states.mjs noplan [A\|B]` | deletes the member's subscription (a payment of theirs keeps its row, with no subscription link) | Home shows the no-plan face (compare with the MA-09 and MA-13 rows) |
| `states.mjs onboarded [A\|B]` | `onboarding_completed_at` set, goal and experience filled, display name set | signing in lands on Home, not on onboarding |
| `states.mjs fresh [A\|B] named\|unnamed` | `onboarding_completed_at`, `goal`, `experience_level` cleared; `unnamed` also clears `users.display_name`. `apps/mobile/src/app/onboarding/otp.tsx` sends a user with no display name to MA-05 and a named user to MA-06 | after `fresh A unnamed`, the code screen goes to the profile step (MA-05); after `fresh A named`, to the goal step (MA-06) |
| `states.mjs suspended on\|off [A\|B]` | inserts a second gym (`Epic38 QA Suspended Gym`) **already suspended**, gives it the home gym's current logo (if any), adds the member to it and makes it their active gym; `off` puts them back in the QA gym and removes the second gym once nobody is left in it. The gym is also removed by any seed and by `teardown.mjs`. A later `gyms.status` update is silently reverted by a trigger, which is why the gym is suspended at insert (proved in a rolled-back transaction). | after sign-in, the MA-32 gate: the pause glyph, the statement and a single Log out; the other phone, if you did not suspend it, still signs in to Home |
| `states.mjs suspend-in-place on\|off [A\|B]` | sets the member's own gym to `suspended` and back, triggers off for that statement; the sign-in token is unchanged (see "Suspended wording inside the app") | the action on the open screen shows the neutral wording |
| `gym.mjs colour pale\|dark\|reset [A\|B]` | `gyms.primary_color` to `#FFF3B0`, `#12122E` or the original | after force-quit and reopen, the Check in button and the selected tab take the new colour, and the label on the pale colour is still legible |
| `gym.mjs classes none\|restore [A\|B]` | marks the gym's upcoming class sessions cancelled with a fixed old timestamp (so they leave the Classes list and `restore` brings back exactly those, with bookings intact), instead of deleting them | after `classes none A` and a pull to refresh, the Classes tab shows its empty state |
| `notifications.mjs [A\|B] en\|fr [count] [clear]` | replaces the member's notification history with 12 rows (or `count`, 1 to 60: `A en 50` is the screen's cap of 50, where it shows its cap note), types N-01 to N-08, titles and bodies in the chosen language as the real senders write them | the Home bell badge reads 5 and the Notifications list scrolls, with eight different type icons and the unread rows marked |

## Things that bite

- `states.mjs suspended on A` changes who the member is in the token: sign out and in again, or the app keeps the old gym. A member of a suspended gym receives no expiry notification (migration 0194).
- A logo uploaded in the dashboard keeps the dashboard's Supabase address: start the dashboard with `NEXT_PUBLIC_SUPABASE_URL=<the API tunnel start-mobile.sh prints> pnpm dev` before uploading, or the phone cannot load it [not tried on a phone]. The tunnel address changes on every run.
- The local database upper-cases names (`AMINA NJOYA`, `EPIC19 QA GYM`): not a bug in the app.
- A seed deletes the QA gym and the phone users: the phone's session is stale after every seed.
- `gym.mjs colour` reads the colour from the gym of the phone member (the home gym, never the suspended one).
- The kit scripts print and exit with code 1 when the dashboard `.env.local`, `SUPABASE_URL`, `DATABASE_URL`, `POSTGRES_URL`, `NEXT_PUBLIC_SUPABASE_URL` or `EXPO_PUBLIC_SUPABASE_URL` in the environment names any host that is not `127.0.0.1` or `localhost`, or when `DOCKER_HOST`, `DOCKER_CONTEXT` or the current Docker context points at a daemon that is not on this machine.
- The Epic 18 seed removes phone A from the suspended gym too: run `states.mjs suspended off A` (and `B`), or `node scripts/epic30-31-qa/teardown.mjs`, before it, or that gym stays behind until the next teardown.
- "Number isn't registered at a gym" for a seeded member means `members.phone` has no leading `+`: the app looks the number up as `+237...` (`phone_has_membership`). The Epic 18 seed wrote it without the plus until 2026-12-15 (fixed in `scripts/epic18-qa/seed.mjs`: `members.phone` carries the plus, the auth user's phone stays bare as GoTrue stores it). A row from an older run can be repaired with `update members set phone = '+' || phone where phone not like '+%'` on the local database only.
- Run `node scripts/epic30-31-qa/teardown.mjs` at the end of every sitting, and the Epic 18 reset after it if you ran that seed, before `scripts/ci-local.sh`.
