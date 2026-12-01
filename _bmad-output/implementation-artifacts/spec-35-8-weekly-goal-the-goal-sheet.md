---
title: '35-8 Weekly goal: the goal sheet (MA-23)'
type: 'feature'
created: '2026-12-01'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: 'd699e7648755a3c4f5a08727a1b532d46cbb1492'
context:
  - '{project-root}/_bmad-output/planning-artifacts/epics-mobile-revamp.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-35-context.md'
  - '{project-root}/apps/mobile/AGENTS.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The goal sheet draws its seven pills in the legacy style (a solid accent fill with a contrast-picked label, a 1 pt hairline), uses `ThemedText` and `ThemedView`, a bare `ActivityIndicator` for loading, a text link for retry, a hard-coded `#F87171` for the failed-save line, no visible Close, and no grabber label or announced group for assistive technology.

**Approach:** Story 35.8 of `epics-mobile-revamp.md` (with the Epic 35 intro and DoD-S1 to DoD-S6) is the source of truth for every acceptance criterion. Presentation only: the shared `SheetHeader` (reused inside the expo-router form sheet, not `BottomSheet`), a new prop-only `GoalOption` pill taking the existing `PillView`, `Skeleton`, `ErrorFace`, plain warning and offline text lines, and tokens only. Goal logic is frozen: `lib/weeklyGoalSheet.ts` (view model, `pillRows`, `ONE_ROW_MIN_WIDTH`, `isSaveEnabled`, `initialChoice`, `savedToastMessage`, `PILL_GAP`, `SHEET_HORIZONTAL_PADDING`), `services/weeklyGoal.ts`, what is saved, the pending toast, the light haptic and the `markGoalHintSeen` flag keep their text and behaviour, and `weeklyGoalSheet.test.ts`, `services/weeklyGoal.test.ts` and the goal-hint test in `weeklyRing.source.test.ts` stay green and unedited.

## Boundaries & Constraints

**Always:** `app/goal.tsx` keeps `GymAccentColorProvider`, `getMyWeeklyGoal`, `loadGoal`, `buildSheetViewModel` (same inputs), `handleSave` (same order: `setWeeklyGoal`, light haptic, `setPendingToast(savedToastMessage(...))`, `router.back()`; a failure sets `saveFailed` and keeps `choice`), the `markGoalHintSeen(userId)` effect on `[loadGoal]` (pinned by regex), the one `Haptics.impactAsync(Light)` (pinned in `accessibility.source.test.ts`) and the `useOfflineSync` read. A goal change is never queued offline. Layout: a root `View` on `surface-raised` (`theme.colors.surfaceRaised`); `SheetHeader` pinned above the scroll (title `vm?.title` is the same key as the static `t('engage.goal.title')`, so the header always shows the real title, loading included: a title never loads, so it gets no skeleton, a recorded change from the epic text; Close stays available in every state), `closeDisabled={saving}`, `onClose={router.back}`, `titleRef` passed to `focusElement` in a mount effect (focus on the title on open); focus returning on close is the platform's presenting screen, which the owner checks (no opener ref crosses routes). The sheet body is a `ScrollView` with 24 pt start and end padding (`SHEET_HORIZONTAL_PADDING`, which the 404 maths needs, not `screen-margin`), 16 pt gaps, so Save stays reachable at the 60% detent. The grabber: `_layout.tsx` sets `sheetGrabberVisible: false` for `goal` (the only edit there, `sheetAllowedDetents: [0.6]` and `presentation` stay) and `SheetHeader` draws its own grabber, which gains one additive optional prop `grabberLabel` (default `t('sheet.dragHandle')`, so `BottomSheet` and its pins hold) and `goal.tsx` passes new `engage.goal.grabber` ("Close, drag handle" / "Fermer, poignée de déplacement"); native swipe-down still dismisses. Order: header, `vm.prompt` (`body`, the radiogroup's label), `vm.hint` when set (`body-small`, `text-secondary`), pills, `vm.effectLine` (`body`, `accessibilityLiveRegion="polite"`, as today, no new `announce`), `vm.why` (`body-small`, `text-secondary`), `vm.errorLine` (`body-small`, `status-warning-text`, role alert; warning, never red; suspended is the same line), `vm.offlineLine` (`body-small`, `text-secondary`), `Button` Save (`vm.saveLabel`, `disabled={!vm.saveEnabled}`, `loading={saving}`, width locked by the shared Button). Offline: pills stay selectable, Save disabled, no queue.

`components/GoalOption.tsx` (prop-only: `{ pill: PillView; onSelect(value: number): void }`, memo, no service, router or Supabase import): a `Pressable` `accessibilityRole="radio"`, `accessibilityLabel={pill.accessibilityLabel}` unchanged ("3 days a week, current"), `accessibilityState={{ selected: pill.selected, checked: pill.selected }}`; visual 44 by 44 minimum, `flex: 1` in its row, `radiusTokens.full`, hit area `hitSlopFor(44, 44, Platform.OS)` (48 on Android; neighbours in the one-row layout overlap by 2 pt, the stated exception as in 35.3). Unselected: `surface` fill, 1 pt `border-strong` outline. Selected: `accent.muted` fill and 2 pt `accent.fill` border. The numeral in `body-strong` and the 16 pt `check` `Icon` (when `pill.showCheck`: selected and the goal in force) are `text-primary` always, never accent text (UX-DR19), numeral `maxFontSizeMultiplier` 1.3. The group is a `View accessibilityRole="radiogroup" accessibilityLabel={vm.prompt}` (the question labels it; the epic's optional "Weekly goal, 1 of 7" key is not added, one fewer string). Rows come from new pure `lib/goalSheetLayout.ts` `goalPillRows(vm, fontScale)`: `vm.pillRows` unchanged when `fontScale <= FONT_SCALE_STACK` (1.3, `lib/a11y.ts`), else `[pills.slice(0, 4), pills.slice(4)]` filtered non-empty (the two-row split `pillRows` itself uses); gap `PILL_GAP`, rows 8 apart; the font scale is `useWindowDimensions().fontScale`, read in the screen and never in the lib.

States: loading is one `SkeletonGroup` (one shared pulse) of a prompt line, a row of seven 44 pt `block` pills, an effect line and a 48 pt Save block, no spinner-only screen. Failed load: `ErrorFace` with new `engage.goal.loadError.title` ("Couldn't load" / "Chargement impossible"), body the existing `profile.errorLoadFailed` (copy as today, though it names the profile; the wrong noun is recorded in `deferred-work.md` for the owner), `onRetry={() => void loadGoal()}`, inside `View accessibilityRole="alert"`. Offline load failure is the same face. All new keys are in `en.json` and `fr.json`, parity passes, French flagged for a native read. No hex literal (`src/app/goal.tsx` leaves `eslint/hex-allowlist.json`, which only shrinks; `lib/hexLiterals.test.ts` fails if it stays), no left or right, no literal sentence, no `ThemedText`, `ThemedView`, `ActivityIndicator` or `MaterialIcons` in `goal.tsx` and `GoalOption.tsx`. "Next Monday" copy keeps Monday (catalogue untouched).

**Never:** Edit `lib/weeklyGoalSheet.ts`, `services/weeklyGoal.ts`, `weeklyGoalSheet.test.ts` or `services/weeklyGoal.test.ts` (not even added cases; new cases go in `goalSheetLayout.test.ts`). Change the saved value, the effective Monday, the toast text, the haptic, the pending or noChange wording, `isSaveEnabled` or the pill range. Queue a goal change offline, add a request, state, route or Profile or Streak edit (`app/(tabs)/profile.tsx` and the Streak opener stay). Use `BottomSheet` for this screen. Show red or a hex. Weaken a test, add to the hex allowlist or raise a date-call ceiling. Push. Start another story.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Current goal chosen | choice equals `currentGoal`, no pending | wash, 2 pt accent border and check; "This is your current goal."; Save disabled | N/A |
| New goal | choice 4, current 3 | selected pill 4 washed with check, pill 3 keeps its check; "Starts Monday {date}. This week stays at 3."; Save on | N/A |
| Pending change | pending 5, choice 5 / choice 2 | opens on 5; choice 5 Save off; choice 2 "Your goal changes to 2 on {date}." Save on | N/A |
| Width | 404 and over / 360 / 360 at 200% | one row of 7 / rows 1 to 4 and 5 to 7 / same two rows | N/A |
| Large font | `fontScale` 1.3 / 1.31 | `vm.pillRows` / two rows 4 and 3 | N/A |
| Save ok | online, Save | spinner, light haptic, toast "Goal saved. Starts {date}.", sheet closes | N/A |
| Save fails | server error or suspended | warning line "Couldn't save your goal. Try again.", choice kept, Save on again | existing copy |
| Offline | `isConnected` false | pills selectable, offline line, Save disabled, nothing queued | N/A |
| Loading / load failed | before / after a rejected load | skeleton group / `ErrorFace`, Try again runs `loadGoal` | warning tone |
| Dismiss | Close, grabber, swipe, scrim, Android back | closes, nothing saved; Close inert while saving | N/A |

</frozen-after-approval>

## Code Map

- `apps/mobile/src/app/goal.tsx` (222 lines) -- restyle in place; keep the logic listed under Always.
- `components/GoalOption.tsx` (new), `lib/goalSheetLayout.ts` and `.test.ts` (new), `components/ui/SheetHeader.tsx` (add `grabberLabel`, nothing else), `app/_layout.tsx` (`goal` option `sheetGrabberVisible: false`, only that).
- Reuse: `components/ui/SheetHeader`, `Text`, `Icon`, `Button`, `ErrorFace`, `Skeleton` and `SkeletonGroup`, `hooks/use-gym-accent-color` (`useAccent`), `hooks/use-theme`, `lib/a11y.ts` (`focusElement`, `hitSlopFor`, `FONT_SCALE_STACK`), `lib/pendingToast`. Read only: `lib/weeklyGoalSheet.ts` (`PillView`, `PILL_GAP`, `SHEET_HORIZONTAL_PADDING`, `ONE_ROW_MIN_WIDTH`), `services/weeklyGoal.ts`, `lib/offline-sync-context`.
- Tests retargeted, never weakened: `lib/epic35Screens.source.test.ts` (add `app/goal.tsx`, `components/GoalOption.tsx`, `lib/goalSheetLayout.ts`, plus goal structure pins), `lib/ui/structure.source.test.ts` (a `SHEET_HEADER_ADOPTERS` entry for `app/goal.tsx` and `BACK_CONTROL_ADOPTERS` untouched since `SheetHeader` holds the control; the grabber-label pin still sees `t('sheet.dragHandle')`), `lib/ui/feedback.source.test.ts` (`ADOPTERS` gains `app/goal.tsx`, sorted), `lib/weeklyRing.source.test.ts` (goal-hint pin stays green; `lib/goalSheetLayout.ts` joins any no-date or no-sentence list it keeps for engagement lib files), `lib/accessibility.source.test.ts` (haptics pin holds), `eslint/hex-allowlist.json` (drop `src/app/goal.tsx`), `weeklyGoalSheet.test.ts`, `services/weeklyGoal.test.ts` green and unedited.

## Tasks & Acceptance

**Execution:**
- [ ] `lib/goalSheetLayout.ts`, `.test.ts` -- `goalPillRows`; cases 1.3 and 1.31, 4 and 3 split, equality with `buildSheetViewModel(...).pillRows` at widths 360 and 404; one run with a wrong threshold to show a test can fail
- [ ] `components/ui/SheetHeader.tsx`, `app/_layout.tsx` -- `grabberLabel` and `sheetGrabberVisible: false`
- [ ] `components/GoalOption.tsx`, `app/goal.tsx` -- build and wire; `locales/en.json`, `fr.json` -- `engage.goal.grabber`, `engage.goal.loadError.title`
- [ ] source tests above -- retarget; add goal pins (radio roles and group label, no hex, `markGoalHintSeen`, `router.back`, `setPendingToast(savedToastMessage`, the frozen files byte-identical to `HEAD` by `git diff --quiet`)
- [ ] `docs/decisions.md` (dated entry at the top, newest first; recheck line citations), `sprint-status.yaml` (`35-8-weekly-goal-the-goal-sheet` to `review`, one `# last_updated` line), one local commit with "35-8" in the subject

**Acceptance Criteria:**
- Given the goal sheet opens from the Streak goal row or Profile, when the goal loads, then the header (labelled grabber, title, Close), prompt, hint, pills, effect line, why line, error and offline lines and Save show in that order in Light, Dark, English and French; hit areas, roles and the live effect line hold; pills, selection, current marks, effect line, Save state, effective date, toast and haptic equal today's.
- Given the frozen logic, then `git diff` shows no change to `lib/weeklyGoalSheet.ts`, `services/weeklyGoal.ts` or their tests.
- Given the commands under Verification, then they pass, lint warnings not up; `scripts/ci-local.sh --only static` may fail only on the known load-sensitive `scripts/landing-gate` timing tests.

## Implementation Notes

Orchestrator read: report checked against git (commit f1a2eeb3); spec written by one subagent and built by a fresh one; lib/weeklyGoalSheet.ts and services/weeklyGoal.ts are untouched (empty git diff since the baseline), so the goal logic stays frozen. For the owner: the goal sheet is the expo-router form sheet with SheetHeader reused inside it and the native grabber hidden (sheetGrabberVisible false for goal) in favour of the labelled JS grabber, so the grabber position and swipe-down dismissal need the device pass; goalPillRows gives two rows (4 and 3) above font scale 1.3; GoalOption is a radio pill in a radiogroup labelled by the prompt; no title skeleton (the title never loads); the failed-load body is profile.errorLoadFailed, which names the wrong noun (owner copy call); SheetHeader gained an optional grabberLabel; test-node-shims.d.ts gained a child_process declaration for the byte-identical pin. French strings need a native read. Per-story review skipped (lighter revamp cadence). Device checks to Story 38.1.

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile test` -- expected: all pass, incl. `goalSheetLayout`, `weeklyGoalSheet`, `services/weeklyGoal` and the retargeted source tests
- `pnpm run typecheck`, `pnpm run check:i18n`, `pnpm --filter @gymos/mobile lint` -- expected: pass
- `bash scripts/ci-local.sh --only static` then `--only unit` -- expected: PASS per stage (no edits while it runs)

**Manual checks (owner, Story 38.1):**
- The sheet in Light and Dark, English and French, on a 360 wide phone (two rows) and a 412 wide phone (one row), at 100% and 200% font: current goal chosen, a new goal, a change pending, offline, a failed save; the JS grabber over the native sheet (position, drag still dismisses), focus on the title on open and back on the opener after close, Save reachable at the 60% detent with French copy and two rows. Pale and dark gym colour on the selected pill.
