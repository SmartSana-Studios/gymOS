# Release the mobile revamp (member app 1.9)

Story 38.5 (NFR-035, UX-DR191). This is the plan for building, submitting, rolling out and, if needed, rolling back the revamp. Written 2026-12-03.
**Nothing in it has been run:** no push, no pull request, no EAS build, no submission, no store action, no production change.

Marks used: `[ASSUMPTION]` a default the owner may change; `[unverified]` not checked from this repository or a read-only call; `____` a field only the owner fills.
Precedents: `docs/deploy-runbook.md` sections 5 and 6, `docs/runbooks/deploy-epic-24.md`.

## 0. Status on 2026-12-15 (read this before the rest)

The rest of this document was written on 2026-12-03, before the revamp reached master. What has changed:

- **The revamp is already on master.** Pull request #148 (`feat/mobile-revamp`) was merged on 2026-12-05, merge commit `3eb58415a8aba04ca5218d7a97b98151201183dc`, and the branch was deleted. So Step 2 (the pull request) is done, the `gh pr view feat/mobile-revamp` line in Step 3 no longer applies, and section 1's "Branch" row is history. The web apps (dashboard, super-admin, landing, the quiet `v1.9` label) deployed with that merge. No mobile build was made from it: `eas build:list` still shows the 1.8 pairs of section 5.1 as the latest finished builds that were read.
- **Build from master, not from a branch.** Step 3 starts from `git checkout master` and a clean tree; master's head on this date is `efba35b2` (documents only above the merge), and it holds the revamp. `git fetch` first and write the commit down.
- **Work not on master yet.** The branch `fix/ladder-stage3b-more-screens` is 16 commits ahead of master: the Ladder card bodies, the 2026-12-15 phone-QA fix pass, the Epic 38 review fixes and the review of 38.1 to 38.4. It is local, unpushed, and goes to master in one pull request at the end of the epic. A build cut from master before that does not contain it.
- **Dependencies since section 8.** Story 38.3 removed `@expo/ui`, `expo-symbols`, `expo-glass-effect` and `react-native-gesture-handler` from `package.json`. The last one stays natively linked as a peer of `react-native-drawer-layout` (its JavaScript is blocked in Metro); the decisions entry of 2026-12-04 has the correction. Re-read section 8 against `package.json` at the build commit.
- **The gate.** The last full `ci-local` on the Ladder branch (2026-12-15, `5c7be780`) passed `static`, `deno`, `unit`, `layout` and `e2e`; `pgtap` failed on two timing-dependent tests (`class_slot_editor` 115 after 18:00 gym-local on a Tuesday, `support_payment_connection` 105 once). Precondition P6 is therefore still open.
- **What only the owner can do, unchanged:** confirm the version (`package.json` still says `1.9.0`), read the live 1.8 build numbers in App Store Connect and Play Console and run the matching tag line of section 5.1, the `development` build and its id (11.2), the Apple duplicate-app decision (section 6), the rollout percentage and thresholds (section 4), confirm the review login on production (P5), and every store click. Claude never runs `eas build`, `eas submit`, a push or a store action on its own.

### 0.1 Owner decision, 2026-12-15: 1.8 is never released to the public; the next public release is 1.9

The owner: "we shall not release 1.8 to the public, but directly 1.9." What that changes in the rest of this document (read the tables below with these overrides):

- **P1 is replaced.** The precondition "1.8 is public in both stores" no longer exists. The reason it existed still does: the engagement start in production is Monday 2026-12-21, and members only count from the day their app can record it, so **1.9 is now the build that has to be public before that date** or the first week is lost for the members who update later. That is a date for the owner to weigh against store review time (days); it is not a gate of this runbook.
- **The 1.8 builds in the stores are never released.** The two 1.8 production builds listed in section 5.1 (iOS 23, Android 24, submitted 2026-11-25) stay unreleased. EAS build numbers keep counting from them: the 1.9 production build takes the next numbers (24 on iOS, 25 on Android) because `appVersionSource` is remote.
- **The rollback target changes (section 5, P7).** "A rollback is a new build of the 1.8 code" was written for a public 1.8. With no public 1.8, the rollback target is **the last build members actually have**, which this document does not record (the `v1.7.0` tag is the last release tag in the repository; whether that is what the stores hold is `[unverified]`). The owner names it (build number and commit) in the first row of 5.1 instead of the 1.8 pair, and the rollback lines of 5.2 then use that tag. The unreleased 1.8 commit (`4644cb52`) is not a rollback target unless the owner says it was tested on a phone.
- **Comparisons "against 1.8" (section 4 thresholds, 38.6, section 8, 5.3) become comparisons against the last public build.** The reference numbers were never captured either way (section 4, last paragraph).
- **Unchanged:** the version (`1.9.0`, store string 1.9), the build order of section 3, the TestFlight and Play-internal step, and every owner-only click.

## 1. What ships

| Item | State on 2026-12-03 |
|---|---|
| Branch | `feat/mobile-revamp`, local only. Master merged in as `99c78bd0` (local master `0da864e3`, one unpushed docs-only commit ahead of `origin/master` `b133dc0`, the fork). Record the branch HEAD you build from. |
| Version | The product version is the root `package.json` `version`, `1.9.0` today, so the store string is `1.9` (`apps/mobile/app.config.js`; `app.json` holds no version since Story 33.3). The record shows the owner chose 1.9 on 2026-11-28 (`sprint-status.yaml`; epics decision table row 22). Story 38.5 edited no version field. **Confirm before the first build:** ____ |
| Build numbers | Remote (`appVersionSource: remote`), not edited. `preview` and `production` auto-increment, `development` does not. Last 1.8 production builds: iOS 23, Android 24 (`eas build:list`, 2026-12-03). |
| Database and edge functions | None. `git diff b133dc0..HEAD -- supabase` is empty. The production ledger head was last recorded as `0195` (2026-11-25); it was not re-read for this story. |
| Web apps | The branch also changes the dashboard and super-admin (the quiet `v1.9` label, Story 33.3), the root `package.json`, the lockfile, `ci.yml` and `scripts/ci-local.sh`. **Merging to master deploys the web apps through Vercel, so `v1.9` appears on the web at the merge, before any member has the 1.9 app.** |
| Native config | `eas.json` unchanged. Splash mark 76 to 96 pt (`app.json` `imageWidth`, `splash-icon.png`) and ten new tab-icon template pairs (Stories 34.1, 34.2). The app icon was checked by Story 34.2 and not changed; the owner approves it on a device. |
| SDK | Expo 58 (`expo` 58.0.26 installed), React Native 0.88.1, the same as the 1.8 builds. |
| Migration replay | All 195 migrations applied from scratch on 2026-12-03 in a throwaway local stack (separate project id, ports and volume, removed afterwards); public tables and functions counted the same as in the working local database (59 and 225). The working database was not reset. |
| Local gate | On `99c78bd0`, 2026-12-03: **not green as one run**. `static`, `deno`, `unit`, `layout` and `e2e` passed (`static` and `unit` replayed from the Turbo cache; `e2e` 64 passed, 1 skipped); `pgtap` failed in its runner (result files copied out of the container failed their checksums, no test verdict) and passed, 244 of 244 files, on one `--only pgtap` rerun. No `.git/ci-local-pass` stamp. |

## 2. Preconditions (stop and name the missing one)

Nothing from the revamp is released before all of these.

| # | Precondition | State on 2026-12-03 | Done (date) |
|---|---|---|---|
| P1 | ~~1.8 is public in both stores~~ **Replaced 2026-12-15 (section 0.1):** 1.8 is never released; the owner names the build members hold today, for the rollback (P7) | Was: not recorded as public. On 2026-11-28 it was not. The engagement start in production is Monday 2026-12-21; 1.8 must be public before it or the first week is lost for later updaters. | ____ |
| P2 | Story 38.6 comparison done; every over-budget item decided by the owner | bundle bytes measured (1,386,825 B below the 32.1 bundle: `docs/decisions.md` 38.6); no device number, no Sentry reference; **accepted by the owner 2026-12-16 without device numbers** (docs/decisions.md), done | 2026-12-16 |
| P3 | Story 38.7: the owner's written acceptance in the review checklist | done: the owner accepted in writing in the session, recorded in the review checklist, "Acceptance" | 2026-12-16 |
| P4 | Section 6 (Apple duplicate-app risk): all four fields filled | done: all four fields filled | 2026-12-16 |
| P5 | The review login confirmed on production (section 7 table; signing in with the 1.9 build itself is checked at step 4, when that build exists) | done on the owner's word: the owner states the review account is already present on production. A read-only check by Claude (2026-12-16) confirmed the secret name, the deployed hook and the Auth test OTP, but found no user for the first test-OTP phone, so the account probably uses another number; not verified by Claude | 2026-12-16 |
| P6 | A full green `scripts/ci-local.sh` on the exact HEAD that will be merged | not met: see "Local gate" in section 1; owed on `feat/mobile-revamp` and run again by Story 38.7 | ____ |
| P7 | The rollback tag, or the two per-platform tags, exist (section 5.1) and `perf-baseline-32-1` is ready to push | done 2026-12-16: the rollback target is mobile 1.7 (section 5.1a), tag `mobile-v1.7.0` created and pushed; `perf-baseline-32-1` was already on origin | 2026-12-16 |

## 3. Order of release steps

Each store-facing or production step needs the owner's go-ahead at that moment. A step the permission system refuses is handed to the owner as the exact `!` line.

### Step 1: any migration first (the revamp has none)

Fetch first, then compare what the branch and both masters hold with the production ledger. A `git diff origin/master...HEAD` (three dots) cannot see a migration that only master gained.

```
git fetch origin
bash scripts/deploy-readiness.sh      # read-only; read "production ledger readable, head is ____" (last recorded 0195, 2026-11-25)
HEAD_ON_PROD=0195                     # replace with the head it printed
for ref in HEAD origin/master master; do
  echo "== $ref"
  git ls-tree --name-only "$ref" supabase/migrations/ | awk -F'[/_]' -v head="$HEAD_ON_PROD" '$3+0 > head+0'
done
git diff --stat HEAD origin/master -- supabase     # two trees: any difference under supabase/, in either direction (edge functions too)
git diff --stat HEAD master -- supabase
```

Skip the rest of this step only when the three lists and both diffs print nothing (2026-12-03, without a new fetch or ledger read: nothing above 0195 on any of the three, no difference). A difference under `supabase/functions/` is an edge function to deploy (`docs/deploy-runbook.md`). For a migration above the production head:

1. The owner's go-ahead.
2. R2 dump: `deploy-migration.sh` does this itself. It reuses a green `db-backup` run started in the last 30 minutes, otherwise triggers one and waits, and applies nothing if that run does not end green (`scripts/lib/require-db-backup.py`). `gh workflow run db-backup.yaml` triggers one by hand.
3. `bash scripts/deploy-readiness.sh <NNNN>` (read-only; every FAIL must be gone).
4. `bash scripts/deploy-migration.sh <NNNN>`, one migration at a time, then `bash scripts/deploy-migration.sh <NNNN> --verify`.

Items 3 and 4 need a checkout that holds the migration file. For a file that is only on master, do the `git merge` of step 2 first (without pushing) and run them after it.

### Step 2: pull request to master (Story 38.7, after acceptance only)

```
git fetch origin
git merge master                      # and origin/master, if either moved; merge, never rebase
node scripts/epic30-31-qa/teardown.mjs
docker exec -i supabase_db_gym_os psql -U postgres -v ON_ERROR_STOP=1 -q < scripts/epic18-qa/reset.sql   # the Epic 18 QA gym survives the teardown; harmless if it was never seeded
bash scripts/ci-local.sh              # 13 to 20 minutes; E2E_LANDING_PORT=3240 if 3200 will not bind; no edits during the run
git push -u origin feat/mobile-revamp
git push origin perf-baseline-32-1 mobile-v1.8.0          # two stores differ: mobile-v1.8.0-ios mobile-v1.8.0-android in place of mobile-v1.8.0
gh pr create --base master --head feat/mobile-revamp
```

Wait for `ci.yml` (it runs the from-scratch migration replay) and the Vercel checks for `gymos_dashboard`, `gymos-super-admin` and the landing project to be green or skipped by `turbo-ignore`. The owner merges, with a merge commit (step 3 fast-forwards the local master onto it). Check `v1.9` on both web apps (the label is empty, silently, if the host build cannot read the root `package.json`).

### Step 3: production build, from the master merge commit

Get onto the merge commit first, from the repository root:

```
git status --short                    # must print nothing
git checkout master
git pull --ff-only origin master      # if this refuses, stop: the local master holds something origin/master does not
gh pr view feat/mobile-revamp --json state,mergeCommit -q '.state + " " + .mergeCommit.oid'   # MERGED and the merge commit
git rev-parse HEAD                    # must be that merge commit; a later master commit only if you know what it adds. Write it down: ____
git status --short                    # must print nothing
pnpm install --frozen-lockfile        # the dependencies of this commit, nothing rewritten
```

Then build:

```
cd apps/mobile
npx eas-cli whoami                    # a device login in a browser may be needed
npx eas-cli build --profile production --platform all --clear-cache
npx eas-cli build:list --platform all --limit 4
```

`--clear-cache` because dependencies changed since 1.8. If the command fails on the network, look at `build:list` **before** retrying, so a build that was in fact created is not created twice. Record both build ids and build numbers.

Android needs `google-services.json`: the EAS `production` environment has a `GOOGLE_SERVICES_JSON` variable (name seen 2026-12-03, value not read). The submit needs the local, gitignored `apps/mobile/google-play-service-account.json` (present in this checkout on 2026-12-03).

### Step 4: upload, then the test channels (build, then verify launch, then submit for review)

```
npx eas-cli submit --profile production --platform all     # iOS to App Store Connect and TestFlight, Android to the Play internal track
npx eas-cli submit:list --limit 4                          # poll to a terminal state: a zero exit is not proof of upload
```

The owner installs from TestFlight **and** from the Play internal track and confirms on each: the app opens; sign-in with the review login works; Home loads; one check-in scan works; the theme switch works; the language switch works; no crash. If either channel fails, stop.

Step 5 does not start before this row is filled:

| Confirm after the upload | Done |
|---|---|
| The 1.9 TestFlight build signs in with the review login (section 7) and lands on Home | 2026-12-16, on the owner's word ("TestFlight build is installed, runbook checks passed"); Android build 25 also passed ("android is ok") |

### Step 5: the owner's store clicks (Story 38.8)

Claude prepares the text and the click path; it does not click and does not choose a percentage. Click paths are from general knowledge of the consoles `[unverified]`.

- App Store Connect: new version 1.9, select the build, paste "What's new" (section 9) and the review notes (section 7), choose **phased release for automatic updates**, Submit for Review.
- Play Console: promote the internal release to production, set the staged rollout percentage, paste "What's new", send for review.

`eas submit` alone never reaches the public Play track: `eas.json` `submit.production.android.track` is `internal`.

## 4. Staged rollout `[ASSUMPTION: default, owner may change]`

- **App Store:** phased release, about seven days, pausable within the first seven days. A member can still update by hand from the store during a phased release `[unverified]`.
- **Google Play:** a staged rollout set by hand in Play Console, starting percentage chosen by the owner.
- **Stop rule:** the owner pauses (App Store) or halts (Play) when the Story 38.6 comparison crosses the owner's thresholds below. Claude reports the numbers and does not continue or halt on its own.
- Read at the start, after each percentage step and at 100%: Sentry project `gymos-mobile` by release (read-only token), new issue types on 1.9 that 1.8 does not have, event and affected-user counts over the same window, crash breadcrumbs, and support or owner reports of unexpected sign-ins or a slow Home or Check In. Mobile source maps are not uploaded as far as recorded, so triage is from breadcrumbs and tags. Story 38.6 read the installed Sentry SDK: its Android and Xcode upload steps are skipped when `SENTRY_DISABLE_AUTO_UPLOAD` is `true`, token or not; the values of the two EAS `production` variables of those names were not read, and no 1.8 event was read to see whether its frames are readable `[unverified]`. Production has few gyms, so rates are noisy. The commands are in `apps/mobile/perf/README.md` section 4.7. **The 1.8 reference numbers are not captured yet** (Story 38.6 had no Sentry token): capture them before the first rollout step.

| Decision | Owner's value |
|---|---|
| App Store: phased release yes or no | ____ |
| Play: starting percentage | ____ |
| Play: later steps and the wait between them | ____ |
| Who reads the numbers, and when | ____ |

| Pause or halt threshold (Story 38.6 proposes, the owner sets) | Proposal `[ASSUMPTION]`, not decided | Owner's value |
|---|---|---|
| New issue types on 1.9 absent from 1.8 | Pause on any new fatal type that reaches 2 members, or any new fatal type at launch, sign-in or check-in; read every other new type the same day | ____ |
| Crash events per release over the same window | Pause when 1.9 has at least 3 fatal events and more than 1.8 over the same window (fewer phones run 1.9 during a rollout, so more is a strong signal) | ____ |
| Affected users per release over the same window | Pause when 2 or more members hit the same crash on 1.9 that 1.8 does not have | ____ |
| Home time to ready against 1.8 | Before release only (Sentry holds no screen time): do not start the rollout when the median is over 1.10 times the 1.8 median (the budget as it stands) | ____ |
| Check In time to ready against 1.8 | The same, 1.10 times | ____ |
| Check-in time (scan decoded to result overlay) | Before release only: do not start the rollout when the median is more than 10% slower than the 1.8 store build, online or in airplane mode | ____ |
| Reports of unexpected sign-ins or of slowness | Pause on 2 members reporting the same thing in one stage, or on one the owner reproduces | ____ |

The proposals rest on no measured rate: the 1.8 reference is not captured, and with two gyms a threshold of a few events is about the smallest that is not noise. The owner replaces or accepts each one in the last column.

## 5. Rollback

**What does not exist.** There is no over-the-air path: `apps/mobile` has no `expo-updates`, `runtimeVersion` or `channel` in `app.json`, `app.config.js`, `package.json` or `eas.json` (grep, 2026-12-03). Play can halt a staged rollout but cannot recall an install. Apple cannot revert a release: the owner can pause the phased release or remove the app from sale. **A rollback is a new build of the 1.8 code, under a higher version string, through store review** (days, not minutes; an expedited review can be asked of Apple). Until it is approved, members who updated stay on 1.9. `[ASSUMPTION: confirm in each console that the higher version string is accepted]`

### 5.1 The 1.8 commit and its tag (owner)

Read with `eas build:list` and `eas submit:list` on 2026-12-03:

| 1.8 build pair | Commit | EAS build ids | Submitted 2026-11-25 |
|---|---|---|---|
| iOS 23, Android 24 (the pair the story names) | `4644cb52552908cc1e548cee7f768193cf618852` | iOS `1c8de34b-2c94-44c4-820e-8abd63363c30`, Android `433e9b51-a8ef-4ecc-8edd-c532e9f11ecf` | yes: App Store Connect, Play internal |
| iOS 22, Android 23 (earlier the same day) | `19adb39aa28bcae6ab42286913f0868ffe9e4839` | iOS `bcf7534a-3216-4189-9c25-b4095ec5986c`, Android `608bc8da-d915-40d0-9a2b-080c2cec1b4c` | yes: App Store Connect, Play internal |

The commit behind each build is verified. **Which build is public is not**: EAS does not know what was released in the consoles, and the last note on the subject (2026-11-28) names 22 and 23 as not yet public. So no tag was created. Read the build number in App Store Connect and the version code in Play Console, then run the matching line:

```
# live builds are iOS 23 and Android 24:
git tag -a mobile-v1.8.0 4644cb52552908cc1e548cee7f768193cf618852 -m "Member app 1.8: iOS build 23, Android build 24"
# live builds are iOS 22 and Android 23:
git tag -a mobile-v1.8.0 19adb39aa28bcae6ab42286913f0868ffe9e4839 -m "Member app 1.8: iOS build 22, Android build 23"
# the two stores differ (one store on the 23/24 pair, the other on 22/23): one tag per platform, each on the commit of ITS live build:
#   live iOS 23, live Android 23:
git tag -a mobile-v1.8.0-ios 4644cb52552908cc1e548cee7f768193cf618852 -m "Member app 1.8: iOS build 23"
git tag -a mobile-v1.8.0-android 19adb39aa28bcae6ab42286913f0868ffe9e4839 -m "Member app 1.8: Android build 23"
#   live iOS 22, live Android 24:
git tag -a mobile-v1.8.0-ios 19adb39aa28bcae6ab42286913f0868ffe9e4839 -m "Member app 1.8: iOS build 22"
git tag -a mobile-v1.8.0-android 4644cb52552908cc1e548cee7f768193cf618852 -m "Member app 1.8: Android build 24"
```

Live iOS build: ____  Live Android version code: ____

### 5.1a The rollback target for 1.9 (2026-12-16)

1.8 is never released (section 0.1), so the rollback target is the last mobile build promoted to production: **mobile 1.7, iOS build 21 and Android build 22**, built from `0ba453c4d6b51a3c38c4714682982761274f6e27` (EAS ids iOS `c0af4be8-9930-49dc-b8b0-cef691500028`, Android `08c855a5-050d-44ab-9afd-e3ed3e7faea5`). Source: sprint-status 2026-10-14, "owner reports V1.7 done ... mobile 1.7 (iOS build 21, Android build 22) promoted"; no later mobile build was ever released. Claude did not see the store consoles, so this rests on that record; the owner may change it. Tag: `mobile-v1.7.0` (annotated, on that commit, pushed to origin). The existing `v1.7.0` tag is a web release of 2026-11-13 (the epic 25 merge), not this build. In 5.2 use `TAG=mobile-v1.7.0 PLATFORM=all` and the branch name `rollback/mobile-1.7-$PLATFORM`. **5.3 below was read for the 1.8 code, not for 1.7**: a 1.7 rollback over 1.9 has not been compared (storage keys, the onboarding state, migrations 0193 to 0195 and later web changes) and is `[unverified]`.

`4644cb52` and the fork `b133dc0` hold the same `apps/mobile`, `packages/types` and `supabase`. `19adb39a` lacks the later phone-code lists, the language sync (PR #147) and migrations 0193 to 0195 in the tree (those are already on production).

### 5.2 Building the rollback (not rehearsed)

One pass of the block per tag of 5.1:

| Tags made in 5.1 | Passes | First line of the pass |
|---|---|---|
| `mobile-v1.8.0` (both stores on the same pair) | one | `TAG=mobile-v1.8.0 PLATFORM=all` |
| `mobile-v1.8.0-ios` and `mobile-v1.8.0-android` | two | `TAG=mobile-v1.8.0-ios PLATFORM=ios`, then `TAG=mobile-v1.8.0-android PLATFORM=android` |

```
# from your normal checkout
TAG=mobile-v1.8.0 PLATFORM=all                # the line of the table above
REPO=$(git rev-parse --show-toplevel)
DIR="$HOME/gym_os-rollback-$PLATFORM"         # outside the checkout; /workspaces itself is not writable in the dev container
git worktree add "$DIR" "$TAG"
cd "$DIR"
git switch -c "rollback/mobile-1.8-$PLATFORM"
# in this old tree the version lives in apps/mobile/app.json "version" and apps/mobile/package.json "version":
# set both to a string higher than the released 1.9, the same string in both passes (the owner chooses it): ____
cp "$REPO/apps/mobile/google-services.json" "$REPO/apps/mobile/google-play-service-account.json" apps/mobile/
pnpm install --frozen-lockfile
git commit -am "chore(mobile): rollback build of the 1.8 code ($PLATFORM)"
cd apps/mobile
npx eas-cli build --profile production --platform "$PLATFORM" --clear-cache
npx eas-cli submit --profile production --platform "$PLATFORM"
cd "$REPO"
```

Then steps 4 and 5 again. Build numbers come from EAS and are already higher than 1.9's. The first rollout step of 1.9 does not start until the tag exists and this section has been read.

### 5.3 What the 1.8 code finds after 1.9 (read in code, not tried on a phone)

Compared `4644cb52` with the candidate:

- `supabase/`, `apps/mobile/src/services/`, `lib/sqlite.ts` (the offline check-in queue) and `lib/i18n.ts` are identical, so no schema, service call or queued row differs.
- The one new device key is `gymos.themePreference` (Story 32.5). No 1.8 file names it, so 1.8 ignores it without error and follows the device theme.
- Onboarding state: the facts are server columns, unchanged; the onboarding context is in memory only (1.9 adds a `reset`); the lockout hint keeps its key and shape.
- The engagement caches keep their keys; `badgesView`, `calendarView` and `leaderboardView` changed view fields, not what is stored.
- `[unverified]` installing the rollback build over 1.9 on a phone; that the native light or dark override 1.9 sets does not outlive the process.

If the live build is 22/23 (`19adb39a`), also expect the missing language sync and phone-code lists back.

## 6. Apple duplicate-app risk

Apple may reject apps it judges near-identical, and one shared white-label app serves every gym. The risk is unverified for gym apps (PRD open question 3, NFR-035, UX-DR191). The mitigation built is identity beyond colour (FR-261, section 7). The PRD's fallback after a rejection is deeper per-gym identity, not a revert. Story 38.5 does not decide this.

| Field | Owner's entry |
|---|---|
| Decision | One shared GymOS app, listed once under the GymOS account (FR-011). There is never a per-gym store listing; the marketplace (V3.0) lives inside this same app. If Apple rejects it as near-identical, the response is deeper gym identity inside the same app (FR-261, PRD open question 3), never separate listings and never a revert. |
| Rationale | The store listing, the app name and the sign-in screen are all GymOS; a gym appears only after sign-in. The Apple risk is an unverified assumption from a Trainerize notice (NFR-035). One app is the standing design (FR-011) and the marketplace depends on it. |
| Date | 2026-12-16 |
| Decided by | the owner (in the session; recorded in docs/decisions.md 2026-12-16) |

**Story 38.8 submission is blocked until all four fields are filled.**

## 7. Store review notes (draft) and the review login

### What a reviewer sees of a gym's identity beyond colour (UX-DR184)

- Home: the gym's logo and name in the header.
- Profile: the gym mark on the member's avatar and the gym name beside the plan.
- Payment receipt: the gym's logo and name above the rows.
- Milestone celebration, and the image shared from it: the gym's logo and name.
- The two gate screens (awaiting registration, gym suspended): the gym's name and logo where the data is available.
- The gym's colour, adjusted per theme so text and controls stay legible; text written by the gym (names, plans, classes, notes) shown as written.
- Sign-in and onboarding are the same platform shell for every gym.

### Review login (owner confirms on production before the first build; precondition P5)

`supabase/functions/send-sms-hook/index.ts`: when the phone asking for a code equals the `REVIEW_TEST_PHONE` function secret, no message is sent; the fixed code must be set in Supabase Dashboard, Authentication, Phone, Test OTPs. The number and code are not written in this file: enter them in App Store Connect (App Review Information) and Play Console (App access).

| Confirm on production | Done |
|---|---|
| `REVIEW_TEST_PHONE` is set on the project (names only: `supabase secrets list`) and `send-sms-hook` is deployed | ____ |
| The test OTP for that number is configured and not expired | ____ |
| That member belongs to an active gym with a logo, a name and a colour, and has an active plan | ____ |
| How a reviewer tries check-in without being at a gym (for example the gym's check-in QR as an attachment) | ____ |

### Draft text to paste (English; rewritten 2026-12-16 for the build as it ships; fill the brackets in the console, not here)

> GymOS is the member app for gyms that use the GymOS platform. It is one app, published once by GymOS. After sign-in, each member sees their own gym's name, logo and colour.
> Sign in: enter the phone number [review phone], then the code [review code]. No SMS is sent for this test number. The account belongs to a gym with a logo, a name and an active plan.
> The camera is used to scan the gym's check-in QR code and, if the member chooses, to take a profile or progress photo. To try check-in without being at a gym, scan the attached QR code. [attach the gym's check-in QR]
> What changed in this version: every screen is redesigned, a light theme and a theme setting are added, and the gym's logo and name appear in more places. The permissions are the same as the previous version: camera only.

**Play Console App access takes at most 500 characters (2026-12-16, the owner hit the limit), and has no file attachment as far as the owner saw.** The 434-character version used there: "GymOS is one member app for gyms on the GymOS platform; after sign-in each member sees their own gym's name, logo and colour. / Sign in with the phone and code entered in the fields above. No SMS is sent for this test number. The account has an active plan. / The camera is used only to scan a gym check-in QR code and for optional profile or progress photos. Check-in needs the gym's QR code on site; every other screen works without it." The full notes above go to Apple, with `gym-qr-code.png` (dashboard, Settings, QR card, Download; never Regenerate) as the attachment.

Brackets still open: the review phone and code (enter them in the console only), and the check-in QR to attach (the fourth row of the table above is not decided yet). Compared with `app.json` of the 1.7 commit `0ba453c4`: the permissions list is unchanged (CAMERA); only the version and the splash image size differ.

## 8. Dependencies and permissions since the 1.8 build

Compared the 1.8 commit `4644cb52` with the candidate (`19adb39a` has the same `apps/mobile/package.json` and `app.json`).

| Dependency of `apps/mobile` | 1.8 | 1.9 |
|---|---|---|
| `@expo/ui` | ~58.0.29 | removed, blocked in Metro |
| `expo-symbols` | ~58.0.5 | removed, blocked in Metro |
| `react-native-gesture-handler` | ~3.3.0 | removed from the app's list, its JavaScript blocked in Metro; **still installed (3.3.0, unchanged) and linked natively on Android and iOS**: `react-native-drawer-layout`, a dependency of `expo-router`, requires it |
| `expo-glass-effect` | ~58.0.5 | removed from the app's list; still linked through `expo-router` |
| `@react-native-vector-icons/material-icons` | ^13.1.2 | removed |
| `@phosphor-icons/core` (development only, icon generator) | none | 2.1.1 |

Every other direct dependency resolves to the same version in `pnpm-lock.yaml`. No dependency was added to the shipped app.

**Permissions: no change since 1.8 build.** `expo config --type introspect` on both configs differs only in the version (1.8, 1.9) and the splash image size. Both declare `CAMERA`, `INTERNET`, `READ_EXTERNAL_STORAGE` and `WRITE_EXTERNAL_STORAGE` (both up to API 32), `VIBRATE` and `SYSTEM_ALERT_WINDOW` from the template, with `RECORD_AUDIO` removed; the iOS usage sentences are identical. The removed packages declare no permission of their own. Not covered: permissions that libraries merge in at Gradle time; compare the 1.8 and 1.9 bundles in Play Console's App bundle explorer after step 3 `[unverified]`.

**SDKs:** UI libraries were removed; no SDK that collects or sends data was added, removed or re-versioned (Sentry, PostHog, Supabase, the Expo push client). `docs/play-store-data-safety.md` was re-checked for its permission and third-party sections (note dated 2026-12-03 there). Its data-type tables date from migrations 0001 to 0084 and were not re-derived here.

## 9. "What's new" (rewritten 2026-12-16 against 1.7, what members hold; French needs the native read)

Both are under 500 characters (EN 396, FR 461), the Play release-notes limit `[unverified]`. Apple allows far more.

**English**

```
A new look for GymOS.
- Every screen redesigned: bold numbers, clear cards, your streak first
- Light theme added: follow your phone, or pick Light or Dark in Profile
- New sign-in screens, and a cleaner month calendar of your visits
- Your gym's name and logo shown more, its colour kept readable
- Weight and measurements accept a decimal comma
- Long workout plans and notifications now scroll
```

**Français**

```
GymOS fait peau neuve.
- Tous les écrans repensés : grands chiffres, cartes claires, votre série en premier
- Thème clair ajouté : suivez votre téléphone ou choisissez Clair ou Sombre dans Profil
- Nouveaux écrans de connexion et calendrier mensuel de vos visites plus lisible
- Le nom et le logo de votre salle plus présents, sa couleur toujours lisible
- Poids et mensurations acceptent la virgule décimale
- Les longs programmes et les notifications défilent
```

## 10. Arabic and right-to-left

Not in this release. Arabic with right-to-left layout needs a **second native build** (the supported locales declared) and a **second store release** later, with the same staged rollout and rollback steps as above, and it has its own list of logic changes (the follow-up section of Epic 33 in `epics-mobile-revamp.md`).

## 11. Owner commands: version and the review build

### 11.1 Version

Nothing to do for 1.9. To release under another string instead, set `version` in the root `package.json` and in `apps/mobile/package.json` (the same value, `X.Y.0`), **and edit `apps/mobile/src/lib/appVersion.test.ts`**: its test "the root package.json holds 1.9.0 and the store version is 1.9" hard-codes `1.9.0` and `1.9` (change the test name and both expected values), then:

```
pnpm --filter @gymos/mobile test      # lib/appVersion.test.ts fails if the two packages differ or if its two expected values were not updated
git commit -am "chore(mobile): version <X.Y>"
```

Do not add `version` to `app.json`; do not edit build numbers.

### 11.2 The development build for the review (Story 38.5, still owed)

Ask first: **do you review on an iPhone?** An iOS internal build installs only on devices registered with EAS (not checked here).

```
cd apps/mobile
git -C ../.. status --short           # must print nothing
git -C ../.. rev-parse --short HEAD   # write it down: it is the commit being built
npx eas-cli whoami                    # was logged in on 2026-12-03
npx eas-cli build --profile development --platform android --clear-cache

# iPhone only:
npx eas-cli device:create             # open the link on the iPhone and install the profile
npx eas-cli device:list
npx eas-cli build --profile development --platform ios --clear-cache

npx eas-cli build:list --limit 3
```

- Retry once on a network failure, after looking at `build:list`.
- The EAS `development` environment has `GOOGLE_SERVICES_JSON`, `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` (names seen 2026-12-03, values not read). The JavaScript comes from your Metro, so open the development build **only** against the local stack below, never another server.
- The build has the same application id as the store app. Android will likely refuse to install it over the Play version (different signing key): uninstall first, which deletes the app's local data, so let any queued offline check-in sync before `[unverified]`.
- Write the EAS build id, build number and commit into `sprint-status.yaml` and the "Build id" line of the review checklist.

Then, from the repository root, with the local Supabase stack up (order and states: `scripts/epic38-qa/README.md`). `start-mobile.sh` refuses to start while `apps/mobile/.env.development.local` exists; on 2026-12-03 a leftover one dated 2026-11-24, pointing at an old tunnel, was in this checkout, so move it away first:

```
node scripts/epic30-31-qa/seed.mjs
scripts/epic19-qa/start-edge-functions.sh              # in its own terminal
MODE=dev-client scripts/epic19-qa/start-mobile.sh      # check the "Supabase API tunnel" line; sign in +237 699000001, OTP 123456
node scripts/epic30-31-qa/teardown.mjs                 # after the sitting, always before ci-local
docker exec -i supabase_db_gym_os psql -U postgres -v ON_ERROR_STOP=1 -q < scripts/epic18-qa/reset.sql   # too, if you ran the Epic 18 seed (MA-31): its gym survives the teardown
```

First checks on that build (carried device checks of Stories 38.2 and 38.3): it builds and starts without `@expo/ui` (unlinked on Android and iOS) and `expo-symbols` (unlinked on iOS) (restore the named package if a build fails on a missing module); gesture handler is still linked on both, with none of its JavaScript in the app, so check that the app starts and no red "missing module" screen names it; the five tabs and their icons, a pushed screen with a header and every segmented control look right; with `MODE=dev-client` push registration reaches the real module (no "stub" line in Metro's log; the Profile notification toggles behave as in the real app).

## 12. Hand-off to Story 38.6 (measurements)

A development build is **not** a measurement build. Method, reference phone and fields: `apps/mobile/perf/README.md`.

1. Baseline build, from the tag `perf-baseline-32-1` (`7d0dc274`, local only until step 2 of section 3):
   ```
   REPO=$(git rev-parse --show-toplevel)            # your normal checkout
   git worktree add "$HOME/gym_os-perf" perf-baseline-32-1     # /workspaces itself is not writable in the dev container
   cd "$HOME/gym_os-perf" && pnpm install --frozen-lockfile
   cp "$REPO/apps/mobile/google-services.json" apps/mobile/
   cd apps/mobile && EXPO_PUBLIC_PERF_MARKS=1 npx eas-cli build --platform android --profile preview --clear-cache
   cd "$REPO"
   ```
2. Candidate build: the same command from the head of `feat/mobile-revamp` at the time you build (clean tree; write the hash). If the Story 38.7 walks cause rework, or master is merged in again, build and measure the candidate again.
3. A shell variable may not reach the EAS builder. If no `PERF screen=` line appears, set `EXPO_PUBLIC_PERF_MARKS=1` in the EAS `preview` environment (or the profile's `env` for those two builds) and remove it afterwards. `preview` auto-increments the remote build number.
4. Write the backend next to every number: the EAS `preview` environment holds a Supabase URL and key (values not read here) and no Sentry DSN. Use the same backend for both builds.
5. Both builds and the store app share one application id: install one, measure, uninstall, install the next. If the phone or network differ from the Story 32.1 setup, measure the 1.8 store build the same day.
6. Ten cold starts per screen (Home, Check In), installed size by `adb`, check-in time by screen recording, same count online and in airplane mode.
7. Story 38.6 (2026-12-03) did the parts that need no phone: the bundle check with the design check page sentinel, the planned size deltas, the proposed thresholds of section 4 and the exact owner steps, which now live in `apps/mobile/perf/README.md` section 4 (use those; this list is the short form). Still the owner's: the two builds, every device number, the Sentry 1.8 reference, the logout-signal choice and the thresholds.
