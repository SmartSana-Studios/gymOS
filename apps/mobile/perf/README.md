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
pnpm --filter @gymos/mobile run perf:bundle -- --check               # exit 1 when JS + assets grew by more than the budget
```

It runs `expo export --platform android` into a temporary directory outside the repo (about one to three minutes) and sums the Hermes bundle and the assets by file type. `--check` compares with `baseline.bundle` and fails when the total grew by more than `budget.installedBytesOverBaselineMax`, naming the component that grew most. Paste a fresh block into `baseline.json` only when the baseline is meant to change; later stories append to `plannedDeltas` instead.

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

Each story that adds or removes weight (32.7, 32.12, 34.1) fills `measuredDelta` in its `plannedDeltas` entry (and adds entries for anything new), measured with `perf:bundle -- --check` before and after. Story 38.6 adds up `measuredDelta` over the entries with `summable: true` (`sumPlannedDeltas` in `scripts/perf/budget.mjs`, tested against this file); an entry with `summable: false` is a breakdown of the entry named in `breakdownOf` and is never added, so one change is never counted twice.
