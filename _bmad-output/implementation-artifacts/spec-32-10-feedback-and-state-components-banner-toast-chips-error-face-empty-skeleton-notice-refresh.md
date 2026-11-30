---
title: '32-10 Feedback and state components: banner, toast, chips, error face, empty state, skeleton, notice card, refresh row'
type: 'feature'
created: '2026-11-28'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '89770597398ed1919fb23d9847fd9819f53d998e'
context:
  - '{project-root}/_bmad-output/planning-artifacts/epics-mobile-revamp.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-32-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** There is no shared way to say that a screen is loading, empty, failed, offline or pending, so each screen hand-rolls its own (a red error, a blank wait, a `#1F2937` toast with a 3 s timer), and no test guards the voice rules (FR-254, NFR-031, UX-DR56, UX-DR57, UX-DR74, UX-DR75, UX-DR78 to UX-DR80, UX-DR90, UX-DR91, UX-DR140 to UX-DR146, UX-DR148, UX-DR153, UX-DR163, UX-DR164, UX-DR190).

**Approach:** Story 32.10 of `epics-mobile-revamp.md` is the source of truth for the acceptance criteria. Each look is a pure spec function tested over both themes; the nine components only draw it. The screen-state rule, the toast timing and queue, and the voice rules are pure files with tests. No screen adopts any of it (the screen stories do). English and French only (Arabic and RTL deferred; start/end layout properties).

## Boundaries & Constraints

**Always:** Presentation only: no behaviour change in data loading, auth, payments or check-in; retry callbacks stay each screen's own. The danger-red rule is binding: a recoverable load error, offline, pending and a suspended gym are never red. The reference phone is the weakest supported one: finite opacity pulse on the native driver, one animated value per skeleton group, one timer per toast, memoised components with module-level styles, no per-render style allocation in hot paths, no dependency added. No new hex or `rgba` outside `tokens.ts`. New strings in `en.json` and `fr.json` with `check:i18n` passing. Existing tests pass unchanged.

**Never:** Start another story; adopt any component in a screen or mount `ToastHost` in the root layout (the screen stories do that); touch the four hand-rolled toasts or `hooks/use-focus-toast.ts`; add a global offline signal; push.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| First load | loading, nothing loaded, no data | `skeleton` | n/a |
| Later load | loading, loaded once, data | `content` (silent) | n/a |
| Error, nothing to show | error, never loaded, no data | `error` (error face, warning tone) | n/a |
| Error after first load | error, loaded once | `content`; `error` if trust-critical | n/a |
| No data, no error | loaded, no data | `empty` | n/a |
| Offline | any state plus offline | same state, banner flag raised | never replaces content |
| Toast 3 words | 3 words | 5000 ms | n/a |
| Toast 30 words | 30 words | 12000 ms | n/a |
| Toast, Android recommended 12 s | 3 words, recommended 12000 | 12000 ms | an invalid recommended value is ignored |
| Second toast | one showing | waits, shows after the first is dismissed | stale dismiss id changes nothing |
| Voice rule | a string with "!", a loss, game or billing word, or a `...Prefix`/`...Suffix` key | fails unless on the shrinking allowlist | a stale allowlist entry fails too |

</frozen-after-approval>

## Spec Approval

Owner pre-approved the fast path (no taste questions, owner not available). Treated as approved at planning time. Per-story review subagents (step-04) are skipped under the revamp's lighter working cadence; the proof is the story's own tests, mobile test, typecheck, i18n check, mobile lint, `ci-local --only static` and `--only unit`.

## Code Map

- `apps/mobile/src/lib/ui/feedbackSpec.ts` -- new, pure: `bannerSpec`, `bannerToneOf` (tone read from `STATE_ROLE`), `ERROR_FACE_ROLE`, `statusChipSpec`, `toastSpec`, `errorFaceSpec`, `emptyStateSpec`, `noticeCardSpec`, `skeletonSpec`, `SKELETON_PLAN`, `SKELETON_KEYFRAMES`. Cached per colour set. Reuses `STATE_ROLE` (`constants/status-roles.ts`), `pulsePlan` and `pulseKeyframes` (`lib/motion.ts`), `PULSES` and `PULSE_LIMIT` (`constants/motion.ts`).
- `apps/mobile/src/lib/toastTiming.ts` -- new, pure: `toastDurationMs`, `wordCount`, `remainingAfterPause`, `toastReducer` (one at a time).
- `apps/mobile/src/lib/screenState.ts` -- new, pure: `screenStateOf`.
- `apps/mobile/src/lib/voiceRules.test.ts` -- new: the voice rules over `en.json` and `fr.json`, with the shrinking allowlist.
- `apps/mobile/src/components/ui/{Banner,Toast,StatusChip,ErrorFace,EmptyState,Skeleton,NoticeCard,PermissionNotice,RefreshRow}.tsx` -- new (`Toast.tsx` also holds `ToastHost`, `useToast`; `Skeleton.tsx` also holds `SkeletonGroup`).
- Reused, unchanged: `components/ui/{Text,Icon,Button,FocusRing}.tsx`, `hooks/use-theme.ts`, `hooks/use-reduce-motion.ts`, `lib/a11y.ts` (`announce`, `liveRegionProps`, `hitSlopFor`, `TOUCH_MIN`), `lib/clockTime.ts` (`formatClockTime`), `constants/theme.ts` (`BottomTabInset`), `common.tryAgain`, `checkin.openSettings`, `engage.updatedAt`. Not reused: `hooks/use-finite-pulse.ts` (it fixes the cycle at 1600 ms and its source is pinned).
- `apps/mobile/src/app/dev/design-check.tsx` -- "Feedback" section and a `ToastHost` around the page. `apps/mobile/src/locales/en.json`, `fr.json` -- `common.gotIt`, `common.refresh`. `docs/decisions.md` -- entry.
- Tests (new): `lib/toastTiming.test.ts`, `lib/screenState.test.ts`, `lib/voiceRules.test.ts`, `lib/ui/feedbackSpec.test.ts`, `lib/ui/feedback.source.test.ts`.
- Not changed: any screen file, the four hand-rolled toasts, `use-focus-toast.ts`, `use-finite-pulse.ts`, the hex allowlist (no hex added, none removed).

## Tasks & Acceptance

**Execution:**
- [x] `lib/ui/feedbackSpec.ts` and its tests over 2 themes -- AC 1 to 4
- [x] `lib/toastTiming.ts`, `lib/screenState.ts` and their tests -- AC 2, 5
- [x] `lib/voiceRules.test.ts` -- AC 5
- [x] Banner, StatusChip, ErrorFace, EmptyState, PermissionNotice, NoticeCard, RefreshRow, Skeleton, Toast -- AC 1 to 4
- [x] Strings, `docs/decisions.md`, design check section, source tests -- AC 6
- [x] Proof commands, sprint status -- AC 6

**Acceptance Criteria:**
- Given the story's six acceptance groups in `epics-mobile-revamp.md`, then each holds as written, apart from the deviations recorded under Implementation Notes.

## Implementation Notes

**What changed.** New: `lib/ui/feedbackSpec.ts` (banner, status chip, toast, error face, empty state, notice card, skeleton and the skeleton pulse plan, cached per colour set), `lib/toastTiming.ts` (duration, one-at-a-time reducer, pause remainder), `lib/screenState.ts`, `lib/voiceRules.test.ts`, nine components in `components/ui/` (`Banner`, `Toast` with `ToastHost` and `useToast`, `StatusChip`, `ErrorFace`, `EmptyState`, `Skeleton` with `SkeletonGroup`, `NoticeCard`, `PermissionNotice`, `RefreshRow`), five test files (116 new tests). Edited: `app/dev/design-check.tsx` (a "Feedback" section, the whole page wrapped in a `ToastHost`, `Page` content re-indented one level), `locales/en.json` and `fr.json` (`common.gotIt`, `common.refresh`), `docs/decisions.md` (dated entry). No dependency, asset or hex added; hex allowlist unchanged. No screen file edited and no Story 32.1 to 32.9 file edited (a source test fails if a screen imports any of the nine components or `screenState`).

**Counts found (code, not story text).** Hand-rolled toasts with `#1F2937`: four files (`(tabs)/index.tsx`, `(tabs)/classes/index.tsx`, `(tabs)/streak/index.tsx`, `(tabs)/profile.tsx`), as the story said; `use-focus-toast.ts` is used by Home and Profile and still has 3000 ms. The voice test finds exactly the story's allowlist and nothing else, in both catalogues (English: `home.recentActivityEmpty`, `renew.success.title`, `engage.badges.grantsNothing`, `plan.billingLabel`, the five `home.expiresInDays*` and `home.gracePeriodDaysSuffix_*` keys; French: the same keys; the French billing pattern first matched "doit" in two onboarding errors, so the pattern names billing words only). Mobile suite 74 files and 1833 tests -> 79 and 1949; mobile lint 75 warnings and 0 errors before and after (none in the new files); `check:i18n` 623 -> 625 keys.

**Differences from the story text.**
- `lib/ui/feedbackSpec.ts` is an extra file (the looks as pure data, as 32.9 did), so the tone choice per error kind, the contrast of every pair and the skeleton plan are testable without react-native.
- The skeleton does not use `useFinitePulse`: that hook fixes its cycle at the 1600 ms of the other pulses and a test pins its source. `SkeletonGroup` builds the same plan with `pulsePlan(PULSE_LIMIT, 1200)` and `pulseKeyframes`: three cycles (3.6 s), then full opacity. The story says the pulse runs 1200 ms per cycle; the spine's pulse limit makes it finite, which the owner asked for. Story 32.8 files are untouched.
- The banner "Got it" is the tertiary look but takes the tone's text colour, not the gym accent (accent text measured 4.26:1 on the light neutral tint and 4.35:1 on the light info tint). It is a local `Pressable`, not `Button`.
- The refresh row is "Updated {time}" (`engage.updatedAt`) beside a "Refresh" tertiary `Button` (new `common.refresh`) that carries a "Refresh" accessibility action, not one button labelled "Updated {time}. Refresh" (that would join two catalogue strings, which the voice rule forbids).
- `ToastHost` is mounted on the design check page only; mounting it in the root layout is left to the first screen story that swaps a toast (the story says no screen adopts).
- `screenStateOf` returns `{ state, banner }`; it shows `content` when a first load is in flight but data is already in hand, and treats data in hand as a first load having happened for the error rule. The story's cases (first load, later load, error with no data, error after first load, trust-critical, empty, offline) all hold as written.
- The permission notice reuses `checkin.openSettings` ("Open Settings", capital S, as in code) and defaults to `Linking.openSettings()`.

**Proof run.** `pnpm --filter @gymos/mobile test` 79 files, 1949 tests pass; `pnpm run typecheck` 6 of 6 packages; `pnpm run check:i18n` pass (625 keys); mobile lint 0 errors, 75 warnings (unchanged). `bash scripts/ci-local.sh --only unit` PASS on the second run (the first run timed out the existing 32.6 `accent.test.ts` property test at 5000 ms, host load about 25). `bash scripts/ci-local.sh --only static`: typecheck 6 of 6, lint 5 of 5 (mobile 0 errors), `check:i18n`, `check:migrations`, `check:credentials-id`, `check:reserved-labels`, `check:host-neutral-env`, `check:landing-no-supabase`, `check:client-boundary` and `check:attendance-readers` all passed; `test:guardrails` failed 5 of 247 tests, all landing-gate removal CLI timing tests (228 "CLI: a gym that drops while it polls is timed from --since", 229 to 232 "CLI known bad: a server that keeps the removed gym in ...": www /llms.txt, www sitemap, gym-host /sitemap.xml, city listing row), the known environmental flake (host load average 25 on 4 cores, the same tests fail on a clean HEAD); the other 242 pass. `require-db-backup.test.sh` and `ci-local.selftest.sh` (the two steps after `test:guardrails`) were run by hand and pass. `ci-local.sh` itself was not touched. Per-story review subagents skipped under the revamp's lighter cadence.

**Not verified.** No device and no renderer: the banner and toast reading by VoiceOver and TalkBack (a polite live region on Android, `announce()` on iOS; the first-mount announcement of an Android live region is not guaranteed), the toast above the tab bar on both platforms and its Android recommended timeout, the pause while held, the enter and exit animation, the skeleton pulse and that it stops after three cycles and never starts under Reduce Motion, the stacked layouts at 200% font scale (banner with "Got it", refresh row wrapping), the screen-reader reading of the status chip (one element) and the refresh row's "Refresh" custom action, and the French copy of the page samples (the page is English by design; only "Try again", "Got it" and "Refresh" follow the language).

**French strings needing a native read.** `common.gotIt` "Compris" (English "Got it"; the same word the existing `engage.shield.gotIt` uses) and `common.refresh` "Actualiser" (English "Refresh").

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile test`, `pnpm run typecheck`, `pnpm run check:i18n`, `pnpm --filter @gymos/mobile lint` -- expected: pass
- `bash scripts/ci-local.sh --only static`, `--only unit` -- expected: pass

**Manual checks:**
- Owner, iOS and Android, both themes, English then French, default font scale and 200%: `gymos://dev/design-check` "Feedback" shows each banner tone, the status chips, an error face, an empty state, a permission notice, a notice card, a skeleton group (Replay) and a refresh row; the three toast buttons; nothing is red; the toast stays long enough to read and pauses while held; the skeleton pulses calmly three times and stops, and does not pulse with Reduce Motion on.

## Closure review (2026-11-30)

Reviewed with the whole epic. No defect. Deferred: the toast timer state machine into toastTiming.ts with tests, useToast outside a host, the queue's drop of identical messages (Story 34.5, the first story that mounts ToastHost); a toast raised under an open sheet (Story 36.3); screenStateOf has no signal for a failed refresh and a reload of an empty list returns content, and the ErrorFace retry spinner is not reachable through it (Story 34.6); Banner "Got it" re-implements a tertiary button and is always underlined (Story 34.5); Skeleton hidden from assistive technology without a label and no slow-load stage (Story 34.6); PermissionNotice leaves Linking.openSettings() unhandled (Story 34.8). Deferrals are in deferred-work.md under "epic 32 closure code review (2026-11-30)", each naming the story that closes it. The owner device check listed above is taken once, in the epic's real-phone pass (docs/decisions.md, 2026-11-30); it is not a condition for this status.
