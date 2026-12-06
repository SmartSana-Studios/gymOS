---
title: 'Harmonise the older screens with the Ladder look: audit defects, margins and the pill button'
type: 'refactor'
created: '2026-12-06'
status: 'draft'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/_bmad-output/implementation-artifacts/ladder-screen-audit-2026-12-06.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Only Home, Streak, Profile and Body profile have the Ladder body. The audit found defects and slips on the other screens (a doubled "You", clipped French workout button, shifted link buttons, a 16 margin) and two kinds of primary button across the app.

**Approach:** Fix those defects and slips, and use the Ladder pill for the one full-width primary action of each older screen. No screen body is redesigned: cards, photos and row layouts are a later stage that needs the owner's choices.

## Boundaries & Constraints

**Always:**
- Every handler, label key, loading and disabled state, accessibility label and hint, and focus return stays as it is. A pill keeps a 48 touch target and a spoken label that contains its visible words. If a call site passes a `ref`, a hint or a separate spoken label, `PillButton` gains the matching optional prop (additive).
- Decided for the pill: it replaces the primary `Button` on Leaderboard notice ("Show my name"), Renew, Pay session, Weekly goal ("Save goal"), Celebration (the primary of its buttons), Awaiting registration ("Check again") and Suspended (its only action, Log out). A secondary `Button` that sits beside a new pill becomes a tertiary text action, as Cancel does under Save on Body profile. Pinned footers copy Body profile's (`flush` pill).
- Defects fixed: the own row of the Leaderboard says "You" once (spoken label too); the French workout row at 360 wide has no three-line button and the note keeps its two lines; French gives waist its own word (not "Taille", which stays height) and the change is listed for the native French read; My visits uses the 20 screen margin like its header; Leaderboard rows start at the 20 margin; a start-aligned tertiary text button lines its text up with the 20 margin while its touch target stays 44 high and centred ones (Cancel under a pill) do not move.
- Check, and fix only if it is real: the receipt printing the raw method word (`mobile_money` is not a value any flow writes; search `supabase/functions` for the Tara flow's value first) and the "different" switches (both screens use `SwitchRow`; Profile's was ON and Leaderboard's OFF, so fix only if the OFF state fails 3:1).
- After any shared-component change, screenshot Home, Profile and Body profile again. English and French, no hex literals, tests of logic or accessibility rewritten never dropped.

**Never:**
- No change to services, schemas, migrations or screen logic; no new screen body (card, photo, row layout), no new image.
- Out of scope, recorded in `deferred-work.md`: per-row and inline actions (Classes Book and Cancel, Workout Mark complete, Progress Log, Entries Delete), buttons inside bottom sheets and the Profile edit drawer, Check In's scanner buttons, divider lines running to the right edge, Home's two ambers, the English text of server notifications.
- No push, no PR, no commit to master; commit on this branch only on the owner's word.

</frozen-after-approval>

## Code Map

- `apps/mobile/src/components/ladder/PillButton.tsx` -- the pill: props label, onPress, disabled, loading, flush; add optional `accessibilityHint`, `accessibilityLabel`, `ref` only where a call site needs them.
- `components/ui/Button.tsx` (line ~161) and `lib/ui/buttonSpec.ts` -- tertiary padding 16 (`spacingTokens['4']`) is what shifts link text; `lib/ui/buttonSpec` tests pin it.
- `app/leaderboard.tsx`, `components/LeaderboardNotice.tsx`, `components/LeaderboardRow.tsx`, `components/OwnRankBlock.tsx`, `lib/leaderboardView.ts` (~499 and ~512: `engage.leaderboard.row.you` is both the label and `selfTag`).
- `app/renew.tsx`, `app/pay-session.tsx`, `components/payment/PaymentErrorFace.tsx`, `app/goal.tsx`, `app/celebration/[milestoneId].tsx` (`buttons.continueVariant`), `app/awaiting-registration.tsx`, `app/suspended.tsx`.
- `components/workout/WorkoutExerciseRow.tsx` (`stacked` layout), `app/calendar.tsx` (line ~67, `calendar-grid-inset` 16), `lib/calendarLayout.ts` and the Streak calendar call that passes 20.
- `locales/fr.json` (`waistLabel` ~542, `fieldWaist` ~576 say "Taille"; `heightLabel` ~501 "Taille (cm)" stays).
- `lib/paymentReceiptView.ts` ~97, `lib/historyView.ts` ~165, `constants/payment-status.ts` (known methods: mtn_momo, orange_money, cash, bank_transfer, manual_momo).
- `components/ui/SwitchRow.tsx`, `lib/ui/switchSpec*` (OFF thumb and track colours).
- Reference screens: `onboarding/body-profile.tsx` (pill, tertiary Cancel, pinned footer).

## Tasks & Acceptance

**Execution:**
- [ ] `PillButton.tsx` and the call sites listed under Always -- primary actions become pills; neighbouring secondary actions become tertiary -- one kind of primary button on full screens.
- [ ] `LeaderboardRow` / `OwnRankBlock` / `leaderboardView.ts` -- one "You" in the own row (label and spoken text) -- remove the duplicate.
- [ ] `WorkoutExerciseRow.tsx` -- the smallest layout change so the French label at 360 does not wrap to three lines -- no copy change.
- [ ] `fr.json` -- own word for waist; `deferred-work.md` entry for the native read.
- [ ] `calendar.tsx`, Leaderboard rows, tertiary text alignment -- margin 20 -- then recheck Home, Profile, Body profile.
- [ ] Receipt method word and switch OFF look -- verify, fix only if real; record the finding either way.
- [ ] Tests, `DESIGN.md` and `EXPERIENCE.md` only where they would now be wrong, `docs/decisions.md` (newest first), `deferred-work.md`, `sprint-status.yaml` (`last_updated` line).

**Acceptance Criteria:**
- Given the Leaderboard own row, when it is drawn or read aloud, then "You" appears once.
- Given the French workout plan at 360 wide, when a row is shown, then its action is at most two lines and the note keeps two lines.
- Given any listed screen, when it shows its primary action, then that action is a pill and every earlier behaviour (loading, disabled, hint, focus return) is unchanged.
- Given a start-aligned link button, when drawn, then its text starts at x=20; a centred one is unchanged.
- Given the finished work, when the mobile tests run, then none fails, before and after a commit; typecheck, lint, `pnpm check:i18n` pass and the Android dev bundle builds from the running Metro.
- Given every touched screen, when screenshotted on the web build at 390x844 and 360x640, English and French, dark and light, then margins hold and nothing is clipped.

## Implementation Notes

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile test` -- expected: 0 failures
- `pnpm --filter @gymos/mobile typecheck` and `lint` -- expected: clean, 0 errors
- `pnpm check:i18n` -- expected: pass

**Manual checks (if no CLI):**
- Web screenshots as above (method in the audit and in `memory/project_expo_go_phone_qa_2026_12_04.md`); Metro on port 8083 stays running and `apps/mobile/.env.development.local` is not edited (the owner's phone uses it). Phone and splash are the owner's.
