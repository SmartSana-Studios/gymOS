# Performance and install-size baseline

Story 32.1 of the mobile revamp (NFR-032): the app must not get slower or bigger. This folder holds the numbers it is measured against and the steps to measure again. Final gate: Story 38.6.

- `baseline.json` -- the recorded numbers. Fields that say `awaiting owner` have not been measured yet.
- `../scripts/perf/measure-bundle.mjs` and `budget.mjs` -- the machine-readable part.
- `../src/lib/perfMarks.ts` -- the timing marks used for the screen times.

Sizes are decimal bytes (1.5 MB = 1,500,000 B).

## 1. Bundle and asset sizes (a machine can do this)

```
pnpm --filter @gymos/mobile run perf:bundle                          # print the numbers
pnpm --filter @gymos/mobile run perf:bundle -- --out bundle.json     # also write the `bundle` block
pnpm --filter @gymos/mobile run perf:bundle -- --check               # exit 1 when JS + assets grew by more than the budget, or the dev page is bundled
```

It runs `expo export --platform android` into a temporary directory outside the repo (about one to three minutes) and sums the Hermes bundle and the assets by file type. `--check` compares with `baseline.bundle` and fails when the total grew by more than `budget.installedBytesOverBaselineMax`, naming the component that grew most. Paste a fresh block into `baseline.json` only when the baseline is meant to change; later stories append to `plannedDeltas` instead.

`--check` also searches the exported Hermes bundle for the sentinel string that only `src/dev/DesignCheck.tsx` holds (Story 38.6) and fails when it is there: the dev-only design check page must never reach a release build. It first looks for a string every release bundle holds, so a bundle it cannot search fails instead of passing.

This is not the installed size: the APK also holds native code and is compressed. Use it as a fast proxy, and read the installed size on the phone (step 2).

## 2. Installed size and screen times (on the reference phone)

The reference phone is the weakest phone the app supports (owner decision, 2026-11-28: "performant on the least phone possible"). The Android floor is 7.0 (API 24, the React Native 0.88 minimum). Use the oldest, slowest phone you have: target class 2 GB RAM, entry-level quad-core, Android Go-class, Android 9 to 11. Write its model, Android version and RAM into `baseline.json` (`referenceDevice`). If only a faster phone is at hand, record it and say so; the budget is then checked again on the weakest phone before Story 38.6. If a screen or animation is slow on this phone, fix it; do not raise the budget.

1. Build the baseline commit named in `baseline.json` (`commit`: the Story 32.1 commit, the first one that holds the timing marks and the last with no UI change) with the EAS `preview` profile for Android, with the timing marks on. Retry once if the build service fails; add `--clear-cache` after any dependency change:
   ```
   EXPO_PUBLIC_PERF_MARKS=1 eas build --platform android --profile preview
   ```
   If the marks do not appear in step 5, set `EXPO_PUBLIC_PERF_MARKS` to `1` in the `preview` environment on EAS (or in `env` of the profile for this one build) instead, because EAS may not pass your shell variable through.
2. Install the APK on the phone.
3. Set the network to 4G (mobile data, Wi-Fi off) and record how you confirmed it (status bar, or `adb shell dumpsys telephony.registry`) in `network`.
4. Installed size: with USB debugging on,
   ```
   adb shell pm path com.smartsana.gymos
   adb shell stat -c %s <each path printed, without "package:">
   ```
   Add the file sizes; write each into `installed.android.apkFiles` and the sum into `installed.android.totalBytes`.
5. Screen times, 10 cold starts per screen. For each run force-stop the app, clear the log, open the app, and let the screen settle:
   ```
   adb shell am force-stop com.smartsana.gymos
   adb logcat -c
   adb logcat -s ReactNativeJS        # leave running, then open the app
   ```
   - Home: open the app signed in; the mark fires when Home's first load of the member, the gym and the profile finishes (the subscription and engagement reads settle a moment later and are not in the number). Read `PERF screen=home ms=<n>`.
   - Check In: open the app and tap Check In; the line `PERF screen=checkIn ms=<n>` appears once the camera is allowed to mount (about 0.4 s after the tab settles, a fixed timer in the screen; the camera itself may still be starting). The number includes the time you take to tap the tab: tap it the moment Home is ready, and discard and repeat a run where you took more than about 2 seconds, so that the baseline run and the Story 38.6 run are taken the same way.
   Each cold start logs each line once. `ms` is `performance.now()` at the mark: time since the app's JavaScript started, not since the OS created the process, so it leaves out native start-up. It is the same on every build, which is what a comparison needs.
6. Throw away the first launch after the install (it compiles and caches) and take 10 more. Write the median and the 90th percentile (the 9th of the 10 numbers sorted, no interpolation) per screen into `screens.home` and `screens.checkIn`, with `runs`. Write the run count into `coldRuns`.
7. iOS: if a build was uploaded, write the app size App Store Connect shows and the build number into `installed.ios`; otherwise keep `null` and the reason.
8. Confirm or change `budget` (installed size at most 1,500,000 B above baseline after removals; Home and Check In time to ready at most 1.10 times baseline) and set `budget.status` to `confirmed`.

Nothing is logged in a normal build: the marks only run when `EXPO_PUBLIC_PERF_MARKS` is `1`.

## 3. Later stories

Each story that adds or removes weight (32.7, 32.12, 34.1) fills `measuredDelta` in its `plannedDeltas` entry (and adds entries for anything new), measured with `perf:bundle -- --check` before and after. An entry measured after the fact (34.1, 34.2) was measured by exporting the commit before and the commit after it in one temporary worktree outside the repo, with no `.env` file in it. Story 38.6 adds up `measuredDelta` over the entries with `summable: true` (`sumPlannedDeltas` in `scripts/perf/budget.mjs`, tested against this file); an entry with `summable: false` is a breakdown of the entry named in `breakdownOf` and is never added, so one change is never counted twice.

## 4. Story 38.6: the final gate (owner, on the phone)

Only the owner can do this section. Fill the table in `docs/decisions.md` (entry "Performance and install-size gate", Story 38.6) with what you read; `perf/baseline.json` takes the 1.8 reference numbers. Nothing here is submitted to a store. Expect about half a day: two builds, three installs, forty cold starts and forty check-in recordings.

### 4.1 Before you start

- The phone: the reference phone of section 2 (the weakest you have). Write model, Android version and RAM.
- The network: mobile data on 4G, Wi-Fi off, the same place and about the same hour for both builds. Confirm with the status bar or `adb shell dumpsys telephony.registry` and write how.
- Budget as it stands (`baseline.json`, still awaiting your confirmation). Confirm or change it before you see the candidate's numbers: installed size at most 1,500,000 B above the 1.8 reference; Home and Check In median time to ready at most 1.10 times the reference. A result over budget is not fixed by editing the budget: choose a fix, accept the overage with a written reason, or hold the release.
- Backend: both builds use the Supabase URL of the EAS `preview` environment. Write which project it is next to every number. A check-in made while measuring is a real row in that project. The `preview` environment has no Sentry DSN.

### 4.2 The two builds

The reference build comes from the tag `perf-baseline-32-1` (`7d0dc274`, the last commit with no revamp change to a screen; local only until the branch is pushed). The candidate comes from the head of `feat/mobile-revamp` at the time you build: write its hash. If the Story 38.7 walks cause rework, or master is merged in again, build and measure the candidate again.

```
# from the repository root
REPO=$(git rev-parse --show-toplevel)
git rev-parse --short 'perf-baseline-32-1^{commit}'   # must print 7d0dc274
git worktree add "$HOME/gym_os-perf" perf-baseline-32-1     # /workspaces itself is not writable in the dev container
cd "$HOME/gym_os-perf" && pnpm install --frozen-lockfile
cp "$REPO/apps/mobile/google-services.json" apps/mobile/
cd apps/mobile && EXPO_PUBLIC_PERF_MARKS=1 npx eas-cli build --platform android --profile preview --clear-cache

# the candidate, from your normal checkout, tree clean
cd "$REPO/apps/mobile"
git -C ../.. status --short                           # must print nothing
git -C ../.. rev-parse --short HEAD                   # write it down
EXPO_PUBLIC_PERF_MARKS=1 npx eas-cli build --platform android --profile preview --clear-cache
npx eas-cli build:list --platform android --limit 3   # write both build ids and build numbers
```

A shell variable may not reach the EAS builder. If no `PERF screen=` line appears on the first launch, set `EXPO_PUBLIC_PERF_MARKS=1` in the EAS `preview` environment (or in the profile's `env`), rebuild, and remove it afterwards. `preview` auto-increments the remote build number. Retry once on a network failure, after looking at `build:list`.

### 4.3 For each build (reference first, then candidate)

All builds and the store app share one application id: uninstall, install one APK, measure it, uninstall.

1. Installed size:
   ```
   adb shell pm path com.smartsana.gymos
   adb shell stat -c %s <each path printed, without "package:">
   ```
   Add the sizes. This is the APK on disk, not the bundle bytes.
2. Sign in as the same member, with the same data, on both builds. Close the app. Open it once and throw that launch away.
3. Home, 10 cold starts: `adb shell am force-stop com.smartsana.gymos`, `adb logcat -c`, `adb logcat -s ReactNativeJS`, open the app, wait, copy the `PERF screen=home ms=` value.
4. Check In, 10 cold starts: the same, tapping the Check In tab the moment Home is ready; copy `PERF screen=checkIn ms=`. Discard and repeat a run where the tap took more than about 2 seconds.
5. Median = the mean of the 5th and 6th of the 10 sorted numbers. 90th percentile = the 9th. Write both for each screen.

If your phone or network differ from those of an earlier reference number, take the reference again on the same day.

### 4.4 Check-in time, by screen recording

**The 1.8 store build talks to production: every scan with it, online or queued offline and synced later, creates a real attendance row in a live gym.** Do these recordings only with a test member you choose, at a gym you choose, and tell that gym. Test member and gym: ____

On the **1.8 store build** and on the candidate: 10 scans online and 10 in airplane mode on each (40 recordings). No code change and no mark: record the screen (`adb shell screenrecord /sdcard/scan.mp4`, or the phone's recorder) and step through the frames.

- Start: the first frame in which the whole QR code is inside the camera preview. Online, you may also note the first frame with the spinner (the app accepted the code).
- End: the first frame in which the result overlay is visible at all.
- Use the same start, the same gym QR, the same distance and light, the same member and the same kind of result on both builds, and write which result it was (a second scan on the same day may show another overlay). A session-pack member spends sessions: use a member for whom repeated scans cost nothing.
- Airplane mode: open Check In while online, then switch airplane mode on and wait for the offline state. Offline check-ins queue on the phone: switch the network back on and let them sync before you uninstall.
- Write backend, build id and the median and 90th percentile for each of the four cells. The 1.8 store build talks to production. If the candidate `preview` build does not, say so next to the numbers: the online pair then compares two servers (the airplane pair does not).

The check-in code is logic-frozen: a slowdown is render or overlay cost and is reported as such.

### 4.5 Screens other than Home and Check In

Only Home and Check In have a timing mark and a baseline field. The ring, the calendar and the leaderboard have no mark in either build. If you want a number for them against the 2 s target (master NFR-029), time them by screen recording on the candidate, from the tap to the content, 10 runs each; that is a check against 2 s, not a comparison with 1.8. Every other screen is judged only by your walks, where "feels slower than 1.8" is a fail.

### 4.6 Weakest-phone checks (carried from the stories)

On the candidate. Write smooth or stutter and a note; a stutter goes back to the epic that owns the screen. The details of each row are in `deferred-work.md` (search the row id).

| Row | Screen | Do and watch | Result |
|---|---|---|---|
| WP-01 | Profile | Type in the edit-in-place name field; flip a notification switch (the whole screen re-renders) | |
| WP-02 | Log entry sheet | Type in the seven fields; the keyboard opening | |
| WP-03 | Progress | Long history: scroll, tap the chart; a grid of many photos; the first-load skeleton | |
| WP-04 | Progress entries and photo viewer | A few hundred entries: scroll, open the Delete confirm; open a large photo, watch first paint and memory | |
| WP-05 | Workout plan | 30 or more exercises: first paint, scroll, Mark several rows | |
| WP-06 | Membership plan and receipt | First paint after the skeleton | |
| WP-07 | History | Several hundred payments, load to the end: month headers, next page; first open of Payments | |
| WP-08 | Renew and Pay for session | Type in the phone field; start a payment; the phase change and the pulse | |
| WP-09 | Notifications | 50 rows: scroll, tap a row | |
| WP-10 | Language and phone | Choose a language; type a phone number | |
| WP-11 | Country picker | Scroll the list; type in the search; the list is not clipped at the rounded top or the bottom inset | |
| WP-12 | Verification code | Type and paste a code; watch the resend countdown tick | |
| WP-13 | Lockout | No jump on first paint; the once-a-second tick | |
| WP-14 | Profile step (onboarding) | Type the name (no dropped keys); time from the photo picker closing to the filled circle | |
| WP-15 | Goal and experience | Tap the tiles and rungs (no late wash or check); the goal step at 200% font | |
| WP-16 | Onboarding plan step | First paint after the skeleton; a 6-digit French price at 130% and 200% font | |
| WP-17 | Body profile and end of onboarding | Input lag; Save and Skip with the keyboard; Skip to the dark wait, then to Home | |
| WP-18 | Gym name and logo on the gates | First paint of each gate; time to the logo on a slow connection | |
| WP-19 | Awaiting registration and suspended | First paint; the Check again spinner | |
| WP-20 | Classes | Scroll the list while the day strip moves | |
| WP-21 | Badge detail sheet | Slide and swipe | |
| WP-22 | Milestone celebration | Count-up and fade | |

Also watch, on any screen that loads: Streak, the calendar and the leaderboard draw more than one skeleton group at once, each with its own pulse (Story 38.6 finding).

### 4.7 Sentry reference for 1.8 (read only)

Needs a read-only token (scopes `org:read`, `project:read`, `event:read`) in `~/.sentry-token`. EU region. These calls only read. `[unverified]`: they were not run when this was written (there was no token in the build environment), so a parameter may need correcting.

```
T=$(cat ~/.sentry-token); API=https://de.sentry.io/api/0; ORG=smartsana-technologies-os
PROJECT=4512014294319184                              # gymos-mobile
START=2026-11-25T00:00:00; END=$(date -u +%Y-%m-%dT%H:%M:%S)
# 1. release names (expect the two 1.8 pairs: iOS 22 with Android 23, and iOS 23 with Android 24)
curl -s -H "Authorization: Bearer $T" "$API/organizations/$ORG/releases/?project=$PROJECT"
# 2. per release over the window: events, distinct issues, affected users
curl -sG -H "Authorization: Bearer $T" "$API/organizations/$ORG/events/" \
  --data-urlencode "project=$PROJECT" --data-urlencode "dataset=errors" --data-urlencode "field=release" \
  --data-urlencode "field=count()" --data-urlencode "field=count_unique(issue)" --data-urlencode "field=count_unique(user)" \
  --data-urlencode "start=$START" --data-urlencode "end=$END"
# 3. the same, unhandled only: add  --data-urlencode "query=error.unhandled:1"
# 4. the issues of one release (the types 1.9 is compared against)
curl -sG -H "Authorization: Bearer $T" "$API/organizations/$ORG/issues/" \
  --data-urlencode "project=$PROJECT" --data-urlencode 'query=release:"<release name>"' \
  --data-urlencode "start=$START" --data-urlencode "end=$END"
```

Write the window and, for each release: issue count, event count, affected users and the issue titles. Take a second window that starts on the day 1.8 became public in both stores. Read soon: how long the plan keeps events is `[unverified]`. Limits to write beside the numbers: two gyms in production on 2026-11-25, so rates are noisy; the app sets no Sentry user, so "affected users" is at best installs `[unverified]`; mobile source maps are not uploaded as far as recorded, so issues are read from breadcrumbs and tags (if a 1.8 event shows readable frames, say so); Sentry holds no screen-load time, because the app sends no performance data.
