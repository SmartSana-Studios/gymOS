---
title: '33-3 One version, 1.9, shown in the mobile app and the web apps'
type: 'feature'
created: '2026-11-30'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: 'deb559a9f84730f18823d7890e0ac00859e69843'
context:
  - '{project-root}/_bmad-output/planning-artifacts/epics-mobile-revamp.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-33-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The mobile app says 1.8 in two files, the dashboard and super-admin say nothing, and no code reads a version at runtime. The owner wants every GymOS app to say 1.9 together, from one source.

**Approach:** Story 33.3 of `epics-mobile-revamp.md` is the source of truth for the acceptance criteria. The root `package.json` `version` ("1.9.0") is the one place. The mobile config, the mobile package version and a build-time `NEXT_PUBLIC_APP_VERSION` for each Next app read from it or are pinned to it by a test. The dashboard and super-admin show a quiet "v1.9"; mobile gets a tested helper that Story 36.2 places in Profile.

## Boundaries & Constraints

**Always:** The displayed version is the first two segments of the root version ("1.9.0" shows "1.9"); the store version string is the same two segments, as "1.8" was. Build numbers stay with EAS (`autoIncrement`); `eas.json` is not touched. The label is small, in the app's existing text styles, readable in every theme the app has, not clickable, and absent (renders nothing) when the variable is empty, so every existing test and a build that cannot read the file stay unchanged. Web behaviour other than the label does not change.

**Never:** Add a label to `apps/landing` or any public gym page. Add a dependency, a native module or a catalogue key (Story 36.2 owns the Profile line and its key). Edit `perf/baseline.json` (its `appVersion` records the build it measured). Build for a store, deploy or push. Start another story.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Shorten | "1.9.0", "1.9", "10.12.3" | "1.9", "1.9", "10.12" | N/A |
| Unreadable | "", "abc", "1", undefined | "" (no label; the store version test fails the gate instead) | N/A |
| Web label | `NEXT_PUBLIC_APP_VERSION` is "1.9" | one text "v1.9", no link or button role | N/A |
| Web, no variable | variable empty or unset | nothing rendered | N/A |
| Agreement | root, mobile package, mobile config | all say 1.9 (root and package "1.9.0", config "1.9") | a test fails if one drifts |
| Public pages | `apps/landing` | no label, no read of the variable | a test fails if one appears |

</frozen-after-approval>

## Code Map

- `package.json` (root) -- add `"version": "1.9.0"`; today it has none.
- `apps/mobile/package.json` `1.8.0` to `1.9.0`; `apps/mobile/app.json` `"version": "1.8"` is removed so `app.config.js` is its only source.
- `apps/mobile/app.config.js` -- read the root version, set `version` to its first two segments.
- `apps/mobile/src/lib/appVersion.ts` (pure `shortVersion`) and `appVersionDefaults.ts` (`appVersion()` from `Constants.expoConfig?.version`, as `services/pushTokens.ts` already imports `expo-constants`) -- the helper Story 36.2 uses.
- `apps/dashboard/lib/app-version.ts`, `apps/super-admin/lib/app-version.ts` -- dependency-free, imported by `next.config.ts` by relative path like `lib/app-env.ts`: read the root `package.json` from `process.cwd()/../../`, return its short version or "".
- `apps/dashboard/next.config.ts`, `apps/super-admin/next.config.ts` -- add `NEXT_PUBLIC_APP_VERSION` to `env` beside `NEXT_PUBLIC_BUILD_ID`.
- `apps/dashboard/components/shared/Sidebar.tsx` `SidebarFooter` (hidden in the 64 px rail, shown in the full sidebar) and `apps/super-admin/app/(admin)/layout.tsx` (a small footer line under `main`) -- one `VersionLabel` in each app.

## Tasks & Acceptance

**Execution:**
- [x] Root, mobile `package.json`, `app.json`, `app.config.js` -- one source, 1.9
- [x] `apps/mobile/src/lib/appVersion.ts`, `appVersionDefaults.ts`, `appVersion.test.ts` -- the helper, the matrix rows, and the agreement test (root, mobile package, `app.config.js` evaluated, `app.json` has no `version`)
- [x] Both Next apps: `lib/app-version.ts`, `next.config.ts`, `VersionLabel` and its placement, a component test (label, no variable) and a source-reading test that `next.config.ts` reads the root version
- [x] A test that enumerates the apps (mobile, dashboard, super-admin read the one source; landing does not) so a fourth app cannot skip it
- [x] `_bmad-output/planning-artifacts/epics-mobile-revamp.md` Story 36.2 -- add that it places "Version {{version}}" from `appVersion()` as a quiet line (not a row) with a new key in both languages
- [x] `docs/decisions.md` (dated entry), `sprint-status.yaml` (`33-3` to `review`, `last_updated`), one local commit with "33-3" in the subject

**Acceptance Criteria:**
- Given the repo, when the root version is changed to 1.10.0, then the mobile config, the dashboard build variable and the super-admin build variable follow with no other edit, and the agreement test names the mobile package version as the one file to bump by hand.
- Given the dashboard and super-admin unit tests and lint, when this story is done, then they pass and no existing test changed.
- Given `scripts/ci-local.sh --only static` and `--only unit`, then both pass.

## Implementation Notes

Built by a fresh subagent from this spec, then read against the diff by the orchestrator. As specified: root `package.json` `1.9.0` is the one source; `apps/mobile/app.config.js` sets the store version to its first two segments and `app.json` holds none; mobile package version pinned by the agreement test; each Next app inlines `NEXT_PUBLIC_APP_VERSION` from `lib/app-version.ts`; a `VersionLabel` in the dashboard sidebar footer (hidden in the 64 px rail) and under `main` in the super-admin layout; landing untouched, enforced by a test that lists every app. Differences and additions: `app.config.js` and the web `appVersion()` repeat the shortening regex (the config cannot import TypeScript); `appVersionDefaults.ts` has no consumer until Story 36.2. Closure review fixes (2026-11-30, see docs/decisions.md): `app.config.js` throws when the root version cannot be read; the web `appVersion()` is tested with no argument from the app directory and from the repo root; the dashboard Sidebar test asserts the label (and its absence without a version); the label is `/70` like its neighbours. Not verified: how the label looks in a browser, and whether the host builds with the root file reachable (Stories 38.5 to 38.7 must look for "v1.9" in both web apps).

## Spec Change Log

## Review Triage Log

## Design Notes

`mobile package.json` cannot read another file, so it is pinned by the agreement test instead of read. The root file is read from `process.cwd()`: on the host's build the app directory is the working directory and its workspace dependencies already live outside it, so the root file is reachable. If it is not, the label simply does not appear, and the owner's review of the release build (Stories 38.5 to 38.7) must look for it in both web apps.

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile test`, `pnpm --filter @gymos/dashboard test`, `pnpm --filter @gymos/super-admin test` -- expected: pass
- `pnpm run typecheck`, `pnpm run check:i18n`, `pnpm --filter @gymos/mobile lint` and the two web lints -- expected: pass
- `bash scripts/ci-local.sh --only static` and `--only unit` -- expected: PASS per stage
- `cd apps/mobile && node -e "console.log(require('./app.config.js').version)"` -- expected: 1.9

**Manual checks (owner, at the release review):**
- Dashboard sidebar footer and super-admin footer read "v1.9"; Expo Go shows version 1.9 in its project details; the landing app shows none.
