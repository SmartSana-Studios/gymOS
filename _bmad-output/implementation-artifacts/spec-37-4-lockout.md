---
title: '37-4 Lockout (MA-04, presentation only)'
type: 'feature'
created: '2026-12-02'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: 'bc48dc8c'
context:
  - '{project-root}/_bmad-output/planning-artifacts/epics-mobile-revamp.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-37-context.md'
  - '{project-root}/apps/mobile/AGENTS.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** the lockout screen (`app/onboarding/lockout.tsx`, 184 lines) is the last old-style screen of the OTP flow. It is a `ThemedView` and `ThemedText` page with a lock emoji (a text character, "🔒", at 48 in `ThemedText`), a `subtitle` title, the sentence, the countdown as a sentence "Try again in 04:59" in `default` text (the number is not the dominant element and its digits are not tabular), a "Try again" button, and a block centred in the exact middle of the screen with no scroll (at 200% font scale the button falls off the screen). The countdown is read by a screen reader as "04 colon 59", nothing is announced when the lockout starts or ends, and the "Try again" button flips to enabled with no word said. The padded countdown reads as a time of day.

**Approach:** Story 37.4 of `epics-mobile-revamp.md` (with the Epic 37 intro and rules, DoD-S1 to DoD-S6, EXPERIENCE MA-04 and "Spoken forms", DESIGN "Numeral hero" and the Gate and numeral rules) is the source of truth. Redraw MA-04 as the Numeral hero: one centred block with its vertical centre at 40% of the free height (the screen height less the top and bottom safe areas), centred horizontally in a column capped at 480, top to bottom: the Phosphor `lock-simple` glyph at 48 (`Icon` size `xl`, decorative, hidden from a screen reader), the title "Too many attempts" at `heading` (header role), the sentence (`body`, `text-secondary`, unchanged words), the countdown "MM:SS" alone at `hero-numeral` (one run, no prefix; the numeral rule: one line, shrinks to fit, capped at 130%; a static spoken label "4 minutes 59 seconds" from one pure function over the catalogue's `spoken.*` ICU messages, never a live region), and the shared primary `Button` "Try again", full column width, disabled until the countdown ends (disabled is never opacity alone: the shared button's raised fill). A short screen or a large font scrolls (a `ScrollView`, never a clipped button). The lockout is announced exactly twice through `announce` from `lib/a11y.ts`: once when it starts ("Too many attempts. Try again in 4 minutes 59 seconds.", one catalogue message with the spoken countdown) and once when it expires ("You can try again now."); the ticking numeral is not a live region, so nothing is spoken second by second. A pure rule decides the moment (start only on the first tick with seconds left, expiry only after a start was announced), so the first frame (where the old state shows zero seconds before the first tick), a resync that finds no lock, and a lock that was already over on arrival announce nothing. The `#`-literal-free file is not on the hex allowlist today, so nothing leaves it; the emoji and the `Themed*` parts go. Nothing the member could do before is lost and no lockout logic changes.

## Boundaries & Constraints

**Always (frozen logic, NFR-030, UX-DR98):** these are the same text after this story, each pinned by a source test (comments aside): `LOCKOUT_STORAGE_KEY = 'gymos.onboarding.lockout'`, `persistLockoutHint` and `readLockoutHint` (the best-effort AsyncStorage hint); the `BackHandler.addEventListener('hardwareBackPress', () => true)` effect with its cleanup `subscription.remove()` (Android back swallowed); `gestureEnabled: false` on the `lockout` screen in `_layout.tsx` (which is read, not edited); the `hintPhone` state and `resolvedPhone = contextPhone ?? hintPhone`; the hint fallback effect (`readLockoutHint`, `setHintPhone`, `setLockedUntil((current) => current ?? new Date(hint.lockedUntil))`); the server resync effect `supabase.rpc('check_otp_resend_allowed', { p_phone: resolvedPhone })` with its `result?.locked_until` branches (set and persist, or `setLockedUntil(null)` and clear the hint) so the server result wins; the wall-clock tick `Math.ceil((lockedUntil.getTime() - Date.now()) / 1000)` with `Math.max(0, seconds)` every 1000 ms, cleared in the cleanup; `const expired = remainingSeconds <= 0 && lockedUntil !== null;`; the hint cleared on expiry (`if (expired && resolvedPhone) { void persistLockoutHint(resolvedPhone, null); }`); "Try again" replaces to `/onboarding/phone` (`router.replace('/onboarding/phone')`) and is `disabled={!expired}`; the countdown is not shown when expired; the dead end when the resync fails (no `lockedUntil`, `expired` false, the button stays disabled with no countdown) is kept and only restyled, with no retry affordance added. The countdown text "MM:SS" is the same arithmetic as the old local `formatCountdown` (two-digit minutes and seconds), moved unchanged into `lib/otpView.ts` as `lockoutCountdownText`, with a test. `app/onboarding/_layout.tsx`, `otp.tsx`, `lib/onboarding-context.tsx`, `lib/supabase.ts`, `hooks/use-session.tsx`, `lib/i18n.ts` and `onboarding/phone.tsx` are read, not edited (byte-identical to HEAD). The existing pins that listed `lockout.tsx` among the byte-identical files are retargeted: its subject is deliberately changed and is now pinned by the `Lockout (Story 37.4)` block, which pins the same frozen text one by one, stricter than "unchanged".

**Screen rules:** no `FormFrame` (there is no input and no pinned action: the block and its button scroll together), a `SafeAreaView` taking all four edges once (the bottom inset is applied exactly once, there is no second inset anywhere), over a `ScrollView` (`contentContainerStyle` with the screen margin at the sides, the column capped at 480 and centred, `keyboardShouldPersistTaps="handled"` is not needed: no input). No back control (back is swallowed by design), no `Card`, `IconChip`, `ThemedText`, `ThemedView` or emoji. The vertical rule is a pure function: the centred block sits in a region as high as 80% of the free height (`lockoutRegionHeight(windowHeight, topInset, bottomInset)`, with the block centred inside, so its centre is at 40%), as a `minHeight` so a tall block (200% font) grows the region and the screen scrolls; the free height is the window height less the two safe-area insets, never below 0. The glyph, the title and the sentence centre their text (`textAlign: 'center'`) and the column centres horizontally (`alignItems: 'center'`). Tokens only: no hex literal, no physical left or right, no literal sentence, copy through locale keys with en and fr parity (French is a first draft for a native read). The platform accent only: no gym accent hook or provider.

**The numeral:** `Text variant="hero-numeral"` alone, with an `accessible` static `accessibilityLabel` set to the spoken form (`lockoutSpokenCountdown(t, remainingSeconds)`, a thin pure wrapper over the shared `spokenCountdown` of `lib/spoken.ts`, so the form exists once), `accessibilityRole="timer"` (a timer role is silent: a screen reader does not read it as the seconds change; no live region and no `accessibilityLiveRegion` anywhere on the screen), hidden when `expired` (the old behaviour: the countdown line is not shown at expiry; the layout keeps the region height, the button stands in the block). A test proves "00:00" in Barlow 800 at 130% fits a 280-wide column at the 0.6 minimum shrink and at its natural size at 320 wide (five characters: four digits and one separator).

**Announcements:** a pure `lockoutAnnouncement(startAnnounced, remainingSeconds, hasLock)` returns `start` (no start yet, a lock exists, seconds left), `expired` (a start was announced, a lock exists, no seconds left) or `none`. The screen keeps one ref for "start announced", resets it to false when the expiry is announced, and calls `announce` with `onboarding.lockout.announceStart` (the spoken countdown inside one ICU message) or `onboarding.lockout.announceExpired`. Never both a live region and `announce`. The expiry is spoken once; a later start (a new lock) is a new lockout and is announced as a start.

**Never:** change what the screen calls, in what order, or what it passes (the list in "Always"); add a retry affordance for the resync dead end or any new logic (follow-up, not built); change the 5-minute lockout, `check_otp_resend_allowed`, the sequencing guard, `otp.tsx` or the lockout redirect; mount `GymAccentColorProvider`; edit a service, `supabase/`, `package.json` or the lockfile; add a dependency; build the Arabic layout beyond start and end properties; edit the expected value of an existing test or drop or loosen an assertion (a pin whose subject this story deliberately changes is retargeted to a stricter or equal pin, each listed in the notes); push; start another story; close the epic.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Arrive from the third resend | `lockedUntil` param 5 minutes ahead | `lock-simple`, "Too many attempts", the sentence, "05:00" at `hero-numeral`, "Try again" disabled; announced once: "Too many attempts. Try again in 5 minutes." | N/A |
| Each second | tick | the numeral text changes (one text node); nothing is announced; the spoken label updates silently | N/A |
| Expiry | seconds reach 0 | the numeral hides, "Try again" enabled, announced once: "You can try again now." | N/A |
| Try again tapped | expired | `router.replace('/onboarding/phone')` | N/A |
| Android back, iOS swipe | during the lockout | swallowed | N/A |
| Cold relaunch mid-lockout | no context phone, hint present | the hint supplies the phone and `lockedUntil`; the server resync then wins | as today |
| Server says not locked | resync returns no `locked_until` | `lockedUntil` null, the hint cleared; the numeral is gone, the button stays disabled (the dead end, restyled only); nothing announced | as today |
| Arrive with a lock already over | `lockedUntil` in the past | the countdown never shows seconds; no start and no expiry announcement; the button enables | N/A |
| Offline | no connection | still counts down from `lockedUntil` (wall clock); no offline line | N/A |
| 200% font scale | font scale 2 | the numeral stays on one line at its capped size (shrinks to fit); the title and sentence wrap; the screen scrolls; the button grows and is never clipped | N/A |
| Short screen (320 by 568) | window 568 high | the region is 80% of the free height, or the content if taller; scrolls | N/A |
| Screen reader | VoiceOver or TalkBack | the title as a header, the sentence, the numeral read as "4 minutes 59 seconds", the button disabled-state read; the glyph is hidden; two announcements in all | N/A |
| Direction | any language | the block is centred; the digits stay left to right | N/A |

</frozen-after-approval>

## Code Map

- `apps/mobile/src/lib/otpView.ts` and `otpView.test.ts` -- gain a Lockout section: `lockoutCountdownText` (the old `formatCountdown` text, moved unchanged: 299 gives "04:59", 0 gives "00:00", negative gives "00:00"), `lockoutSpokenCountdown(t, seconds)` (59 seconds, one minute, zero, five minutes, English and French through the real catalogues), `lockoutAnnouncement`, `lockoutRegionHeight`, `LOCKOUT_REGION_SHARE` (0.8), the numeral fit proof.
- `apps/mobile/src/app/onboarding/lockout.tsx` -- redrawn; the logic of "Always" is the same text; the old local `formatCountdown` leaves the file; `announce`, the spoken label, the region height from `useWindowDimensions` and `useSafeAreaInsets` (read only for the height rule, the `SafeAreaView` applies the insets).
- `apps/mobile/src/locales/en.json`, `fr.json` -- `onboarding.lockout`: `countdown` removed, `announceStart`, `announceExpired` added.
- `apps/mobile/src/lib/epic37Screens.source.test.ts` -- `EPIC_37_FILES` gains `lockout.tsx`; a `Lockout (Story 37.4)` block (the frozen logic as text, the two announcements, no live region, no `FormFrame`, the glyph, the numeral, key parity); `lockout.tsx` leaves the two byte-identical lists (retargeted to the new block) while `_layout.tsx` and the rest stay.
- `docs/decisions.md`, `_bmad-output/implementation-artifacts/deferred-work.md`, `sprint-status.yaml`.
- Read only, must pass unchanged: `lib/spoken.test.ts`, `lib/hexLiterals.test.ts`, `lib/accent.source.test.ts`, the MA-01 to MA-03 pins of `epic37Screens.source.test.ts`.

## Tasks & Acceptance

**Execution:**
- [x] baseline: the mobile suite is green before any edit (count recorded)
- [x] pure first: the Lockout section of `lib/otpView.ts` and its tests
- [x] locale keys in en and fr (French flagged for a native read); `lockout.tsx` redrawn with the frozen logic as the same text
- [x] tests: the `Lockout (Story 37.4)` block in `lib/epic37Screens.source.test.ts`, the retargeted pins; stage first, then show a new pin fail against the old screen and one against a mutation (a raw `accessibilityLiveRegion`, a changed `router.replace` target, a dropped `BackHandler` swallow, a `FormFrame`)
- [x] diff the frozen logic of `lockout.tsx` against HEAD (the same text apart from the draw and the announcements named above)
- [x] `docs/decisions.md` (dated, newest first, no line citations), `deferred-work.md` (follow-ups; the device walk to 38.1, weakest phone to 38.6), `sprint-status.yaml` (`37-4` to `review`, one `last_updated` line, the epic stays in-progress), the story notes, one local commit with "37-4" in the subject

**Acceptance Criteria:**
- Given the lockout screen, then the dominant element is the countdown "MM:SS" alone at `hero-numeral`; the block is centred horizontally with its vertical centre at 40% of the free height; top to bottom: a 48-pt `lock-simple`, "Too many attempts" at `heading`, the sentence, the numeral, and a primary "Try again" disabled until the countdown ends.
- Given the numeral, then its spoken label is a static spoken form ("4 minutes 59 seconds") from a pure function with a test (59 seconds, one minute, zero, five minutes, English and French), and it is not a live region.
- Given the announcements, then the lockout is announced exactly twice through `announce` (start, expiry) by a pure rule with a test, nothing per second, no `accessibilityLiveRegion` on the screen.
- Given the frozen behaviour, then `BackHandler` swallows Android back, `gestureEnabled: false` stays in `_layout.tsx`, the countdown derives from the wall-clock `lockedUntil` on every tick, the server result wins, the hint is cleared on expiry, "Try again" replaces to `/onboarding/phone`, and the resync dead end has no new affordance; all pinned as text.
- Given DoD-S1 to DoD-S6, then `lockout.tsx` has no hex literal, nothing physical, no `ThemedText`, no emoji, key parity, the bottom inset applied once, 200% font scale keeps the numeral on one line and scrolls, the platform accent only, and the device checks (three resends for one number to reach the lockout, light and dark, English and French, TalkBack and VoiceOver reading the two announcements, the 40% position on a short and a tall phone) are recorded in `deferred-work.md`.
- Given NFR-030, then the layout, `otp.tsx`, the onboarding context, `supabase.ts` and `phone.tsx` are not edited (diff against HEAD) and the existing tests pass.
- Given `pnpm --filter @gymos/mobile test`, `pnpm run typecheck`, `pnpm run check:i18n`, mobile lint (warnings not above 73), `scripts/ci-local.sh --only static` and `--only unit` and the sprint-status validator, then they pass (static may fail only on the known load-sensitive `scripts/landing-gate` timing tests; rerun once and say so).

## Implementation Notes

Built in the right order: the spec and the sprint-status line were committed (`500cbf93`) before any code. Baseline before any edit: 4520 tests in 143 files, green. After: 4552 tests in 143 files (32 new: 15 in `lib/otpView.test.ts` for the lockout rules, the `Lockout (Story 37.4)` block of `lib/epic37Screens.source.test.ts` is 13, and the four scans of `lockout.tsx` added to `EPIC_37_FILES`, 4). Typecheck, `check:i18n` (794 keys, parity) and lint (72 warnings, baseline 73, none in a touched file) pass. No new files besides the spec: the rules went into `lib/otpView.ts` (as the epic names) and the tests into the existing two files. Rewritten: `app/onboarding/lockout.tsx`; locale files (`countdown` out, `announceStart` and `announceExpired` in). `lockout.tsx` was never on the hex allowlist, so the allowlist is unchanged.

Judgment calls: see the decisions entry and the three `deferred-work.md` entries of 37.4 (French first draft, the two-digit "MM:SS" kept as the epic writes it, the pre-existing one-frame enabled flash left because the logic is frozen, the resync dead end restyled only, the `timer` role to confirm on a device). Test edits beyond new tests (retargets, each stricter): `lockout.tsx` leaves the two byte-identical lists of `epic37Screens.source.test.ts` (the MA-02 list and the MA-03 list; its subject is deliberately changed and its logic is now pinned text by text, with the layout, `otp.tsx`, `phone.tsx`, the context, `supabase.ts`, `use-session.tsx` and `i18n.ts` in a new byte-identical pin). New pins shown failing (edits staged first): the old screen from HEAD passes every frozen-logic pin and fails six draw pins; a raw `accessibilityLiveRegion`, a changed `router.replace` target, a `BackHandler` that returns false and a third `announce` each fail exactly their own pin; all restored.

Not proved here: nothing is rendered in a test, so the 40% position, the scroll at 200%, the announcements, the `timer` role and the first-paint behaviour are device checks (Story 38.1), the weakest phone is 38.6, both in `deferred-work.md`.

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile test` -- expected: all pass, the baseline count plus the new tests
- `pnpm run typecheck`, `pnpm run check:i18n`, `pnpm --filter @gymos/mobile lint` -- expected: pass, warnings not above 73
- `bash scripts/ci-local.sh --only static` then `--only unit` -- expected: PASS per stage (no edits while it runs)
- `uv run .claude/skills/bmad-sprint-planning/scripts/sprint_plan.py validate --status-file _bmad-output/implementation-artifacts/sprint-status.yaml` -- expected: valid

**Manual checks (owner, Story 38.1):** three resends for one number to reach the five-minute lockout (EXPERIENCE Flow 23), in light and dark, English and French; VoiceOver and TalkBack reading the two announcements and the numeral; the block's vertical position on a short and a tall phone; an Android phone with Display size largest (the numeral on one line, the button reachable by scrolling); weakest phone (38.6).
