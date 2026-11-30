---
title: '32-5 Theme preference store and the Appearance control'
type: 'feature'
created: '2026-11-28'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '2e3f8027111c77f3f71d43f3398e47b65355e9c2'
context:
  - '{project-root}/_bmad-output/planning-artifacts/epics-mobile-revamp.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-32-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Light is live (Story 32.4) but the scheme is only the device's: a member cannot choose Light, Dark or System, and nothing is remembered.

**Approach:** Story 32.5 of `epics-mobile-revamp.md` is the source of truth for the acceptance criteria. This session adds a device-wide stored preference (pure, injectable store, the `languageSync.ts` pattern), makes the scheme provider resolve from it, makes the root gate wait for the read, calls `Appearance.setColorScheme` on change, cross-fades the change without a remount, and adds the Appearance row (existing `SegmentedControl`) to Profile by one line and to the design check page. English and French only. The owner's device look is left to the owner.

## Boundaries & Constraints

**Always:** This is one of the two accepted logic changes of Epic 32; nothing else in check-in, payments, auth or streaks changes. The read must not delay the first frame beyond the gate that already exists, and must avoid a wrong-theme flash. The store causes no extra re-render (the performance reference phone is the weakest supported one, owner decision 2026-11-28). No new hex outside `tokens.ts`. No new dependency (AsyncStorage was already used). New strings in both `en.json` and `fr.json`.

**Never:** Start another story; change gym accent adjustment (32.6); restyle `SegmentedControl` (32.9) beyond the hit area and wrapping noted below; redesign Profile (36.1, 36.2); push.

</frozen-after-approval>

## Spec Approval

Owner pre-approved the fast path (no taste questions, owner not available). Treated as approved at planning time. Per-story review subagents (step-04) are skipped under the revamp's lighter working cadence; the proof is the story's own tests, mobile test, typecheck, i18n check, mobile lint, `ci-local --only static` and `--only unit`.

## Code Map

- `apps/mobile/src/lib/themePreference.ts` -- new, pure. Type, `parseThemePreference`, `resolveScheme`, `nativeSchemeFor`, `loadThemePreference`, `saveThemePreference`, `createThemePreferenceStore` (injected storage and native call), `THEME_PREFERENCE_KEY`, `THEME_CROSSFADE_MS`.
- `apps/mobile/src/lib/themePreferenceDefaults.ts` -- new. The production store (AsyncStorage, `Appearance.setColorScheme`); starts the one read at module load.
- `apps/mobile/src/lib/theme-context.tsx` -- `SchemeProvider` resolves from the store plus the device scheme; new `useThemePreference`, `useThemePreferenceReady`, `setThemePreference`. Still no `useMemo` or `useState`.
- `apps/mobile/src/app/_layout.tsx` -- the null gate also waits for the stored choice; `ThemeCrossFade` mounted after the navigator.
- `apps/mobile/src/components/ThemeCrossFade.tsx` -- new. 180 ms veil in the old background colour on the native driver; none under Reduce Motion.
- `apps/mobile/src/components/AppearanceControl.tsx` -- new. Title plus `SegmentedControl` (System, Light, Dark).
- `apps/mobile/src/components/ui/SegmentedControl.tsx` -- option `minHeight` 44 iOS and 48 Android; `numberOfLines={1}` removed so labels wrap. Props unchanged.
- `apps/mobile/src/app/(tabs)/profile.tsx` -- one render line plus its import.
- `apps/mobile/src/app/dev/design-check.tsx` -- Appearance section: the real control, stored and resolved text, a text field and a counter.
- `apps/mobile/src/locales/en.json`, `fr.json` -- `profile.appearance.{title,system,light,dark}`.
- `docs/decisions.md` -- dated entry (RN 0.88 typing, cross-fade, Android fallback).
- Tests: `lib/themePreference.test.ts` (new, 30); two assertions edited in `lib/scheme.test.ts` and `lib/designCheck.source.test.ts`.

## Tasks & Acceptance

**Execution:**
- [x] Store: parse, resolve, load, save, injected storage, one device-wide key, never throws -- AC 1
- [x] Key-filter test: the three sign-out clearers run over `gymos.themePreference` and leave it -- AC 1
- [x] Provider reads the store; root gate waits for the read; `Appearance.setColorScheme` on change and at launch for a non-System choice -- AC 2
- [x] Cross-fade of `duration-quick`, instant under Reduce Motion, no remount -- AC 2
- [x] `AppearanceControl`, Profile line, keys in en and fr -- AC 3
- [x] Design check: real control, stored and resolved scheme as text, text field and counter -- AC 4
- [x] Proof commands -- AC 5

**Acceptance Criteria:**
- Given null, empty, unknown or corrupted stored text or a rejected read, then the preference is System; `resolveScheme('system','light')` is light, `('system', null)` dark, `('dark','light')` dark; a rejected write never throws and the choice stays applied (shown by changing the parse fallback to dark: four tests failed, reverted).
- Given sign-out, then the three clearers leave `gymos.themePreference` in place (their real key filters run over it).
- Given launch, then the first frame waits for the read (source test on the gate); a dark choice reaches the native scheme before the gate opens.

## Implementation Notes

**What changed.** New: `lib/themePreference.ts`, `lib/themePreferenceDefaults.ts`, `components/ThemeCrossFade.tsx`, `components/AppearanceControl.tsx`, `lib/themePreference.test.ts`. Changed: the files in the Code Map. No asset, font or dependency added, so install size is unchanged.

**Counts found at story time (code, not story text).** Mobile suite 54 files and 1465 tests before; 55 files and 1495 after (30 new). Mobile lint 75 warnings and 0 errors before and after. Hex allowlist unchanged at 26 files (no touched file lost or gained a literal; `profile.tsx` stays on it for its own literals).

**Differences from the story text.**
- `Appearance.setColorScheme` in React Native 0.88 takes `'light' | 'dark' | 'auto' | 'unspecified'`, not `null`; System is `'auto'` (recorded in `docs/decisions.md`).
- The design check page had no text field or counter (the story assumed it did); a text field and a counter were added so "no remount" can be seen.
- `SegmentedControl.tsx` is edited (not named in the story's file list): `minHeight` 44 iOS and 48 Android and no `numberOfLines`, because the story requires the Appearance options to meet the hit area and not clip while saying the control is restyled later in 32.9. History, Classes and Leaderboard use the same control, so their toggle is up to 8 taller and labels wrap instead of truncating. Props unchanged.
- Two Story 32.4 assertions changed (the scheme is now the stored choice resolved against the device, and the design check page may read but never writes a stored choice); nothing loosened that guarded behaviour.
- Cross-fade is a veil in the old background colour fading out, not a snapshot cross-dissolve; a native iOS modal presented over the app changes without the fade.
- The root gate has no timeout on the read; AsyncStorage rejects or resolves, and a rejection is System. (Superseded by the first Epic 32 review fix: the read is raced against a 1,500 ms timeout and a late result applies unless the member has chosen meanwhile; see docs/decisions.md, 2026-11-30.)
- "1 of 3" for screen readers relies on the existing `tablist`/`tab` roles with `selected` state; not changed here (radio rows come with 32.9).

**New French strings (need a native read).** `profile.appearance.title` "Apparence", `.system` "Système", `.light` "Clair", `.dark` "Sombre".

**Not verified.** No device: whether Android's `setDefaultNightMode` recreates the Activity or drops the current screen (fallback written in `docs/decisions.md`); the cross-fade look and Reduce Motion; no wrong-theme flash on a cold start with a dark choice on a light phone; the iOS return to System reading the device scheme; screen reader announcement "1 of 3"; the French labels at 130% and 200% font scale; that the control reads in both themes. `ThemeCrossFade` and `AppearanceControl` render paths have no component test (no renderer). A light device shows part-converted screens until Story 38.3.

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile test`, `pnpm run typecheck`, `pnpm run check:i18n`, `pnpm --filter @gymos/mobile lint` -- expected: pass
- `bash scripts/ci-local.sh --only static`, `--only unit` -- expected: pass

**Manual checks:**
- Owner, iOS and Android, English then French: Profile, pick Dark, Light, System, killing and reopening the app each time (the choice is still there, no flash); while on System switch the phone's theme (the app follows); on the design check page type text and tap the counter, change Appearance, the text and count remain; log out and in, the choice is kept.

## Closure review (2026-11-30)

Reviewed with the whole epic. Fixed: the cold-start light flash on a dark choice (ThemeCrossFade sat outside the ready gate and veiled the first frame in the device colour); the rule is now lib/themeCrossFade.ts, tested, and Reduce Motion is read synchronously. The spec line "the root gate has no timeout on the read" was already false after the first review fix: the read is raced against a 1,500 ms timeout (decisions.md, 2026-11-30). Deferred: an accessible name tying the Appearance control to its heading (Story 36.2). Deferrals are in deferred-work.md under "epic 32 closure code review (2026-11-30)", each naming the story that closes it. The owner device check listed above is taken once, in the epic's real-phone pass (docs/decisions.md, 2026-11-30); it is not a condition for this status.
