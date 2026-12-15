---
title: 'Fix pass after the owner phone QA of 2026-12-15: GymOS mark on the share image, Epic 18 seed phone format, signed-in member enters onboarding at her first missing step'
type: 'bugfix'
created: '2026-12-15'
status: 'in-review'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '7ceb05011d7d88fb72c734495ff0fc8896ebf579'
context:
  - '{project-root}/apps/mobile/DESIGN.md'
  - '{project-root}/apps/mobile/EXPERIENCE.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The owner's phone QA found three things to fix on `fix/ladder-stage3b-more-screens`: (2) the share image shows only the gym's logo, and the owner wants the GymOS brand on it ("people have to see it"); (4) `scripts/epic18-qa/seed.mjs` stores the member phone without `+`, so the app's `phone_has_membership` lookup says "number not registered"; (5) a signed-in member whose awaiting-registration gate clears (or who relaunches before finishing sign-up) lands on language selection, because the onboarding group opens at its first screen and has no session awareness.

**Approach:** (2) A fixed footer on the share image: the app icon at 24 pt with the word "GymOS", dark by construction, its height reserved in the logo-size budget; the 35.11 "no GymOS mark" pin is reversed on purpose. (4) Store the phone with `+` in that seed. (5) A pure helper picks the entry step for a signed-in, not-onboarded member (profile step if `users.display_name` is empty, goal step if named, the same rule as `otp.tsx`); the onboarding layout applies it only on the language and phone steps and treats a live session as a verified code.

## Boundaries & Constraints

**Always:** NFR-030; the share image stays 360 by 640 pt captured at 3x, fixed dark, independent of theme and phone, every text `allowFontScaling={false}`; the logged-out onboarding entry and the OTP and lockout steps behave as today; a member who is finished, suspended or awaiting registration is never sent into onboarding by this change; no new translation key (the brand name is a constant, not a sentence).

**Never:** push; `eas build`; touch production; edit a migration or the `phone_has_membership` function; change `otp.tsx`; change what the share image says for milestones or badges; move the gym's logo or name; mark the Entries Delete pill, the photo rule or the Workout and Progress questions as done (not in this pass).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Gate clears, no name | session, not onboarded, free of gates, path `/onboarding/language`, display_name empty | replace to `/onboarding/profile` | n/a |
| Gate clears, named | same, display_name set | replace to `/onboarding/goal` | n/a |
| Name not read yet | same, name lookup pending | spinner on the sign-up background, no language screen drawn | a failed lookup behaves as "empty": profile step |
| Logged out | no session | no redirect, the language screen as today | n/a |
| Code step in progress | session exists, path `/onboarding/otp` | helper returns none (otp.tsx holds and routes) | n/a |
| Session still loading | `isLoading` true | wait, draw nothing new | n/a |
| Share, milestone and badge, EN and FR | any composition | footer with icon and "GymOS" below the content, inside the padding | n/a |
| Six-week month, two-line French headline | worst-case budget | logo shrinks toward 48, composition still fits 640 | min 48 binds only as before |
| Epic 18 seed | `Awaiting Mobile` | `members.phone = '+237699000001'`, `phone_has_membership('+237699000001')` true | n/a |

</frozen-after-approval>

## Code Map

- `apps/mobile/src/components/ShareImageComposition.tsx` -- add the footer lockup (icon `assets/images/icon.png`, "GymOS" from a constant); canvas becomes content area plus footer; logo settle protocol unchanged.
- `apps/mobile/src/lib/shareImageStyle.ts` -- `SHARE_BRAND_NAME`, `SHARE_BRAND_ICON_SIZE` (24), `SHARE_FOOTER_HEIGHT`; `shareLogoSize` and `shareBudgetedHeight` reserve footer plus one gap.
- `apps/mobile/src/lib/shareImage.ts`, `hooks/use-share-image.ts`, `ShareImageHost.tsx` -- read only; byte-identical (the nodes do not change).
- `apps/mobile/src/lib/epic35Screens.source.test.ts` line ~1250 -- the "no GymOS mark" pin becomes "carries the GymOS mark once, and still no member, phone, email or payment data". `lib/shareImageStyle.test.ts` -- budget cases.
- `apps/mobile/src/lib/signedInEntry.ts` (new, pure) and its test -- `signedInEntryStep`.
- `apps/mobile/src/app/onboarding/_layout.tsx` -- use `useSession`, read `users.display_name` once when needed, `setOtpVerified(true)` while a session exists, replace to the step, spinner while waiting. Existing redirects stay as the same text (`epic37Screens.source.test.ts` pins them).
- `scripts/epic18-qa/seed.mjs`, `free-phone-a.sql`, `reset.sql`, `scripts/epic38-qa/README.md` -- phone with `+`.
- `apps/mobile/DESIGN.md`, `EXPERIENCE.md`, `docs/decisions.md`, `_bmad-output/implementation-artifacts/sprint-status.yaml` -- records.

## Tasks & Acceptance

**Execution:**
- [ ] `lib/signedInEntry.ts` + test -- pure rule table above, shown able to fail
- [ ] `app/onboarding/_layout.tsx` -- apply it; source pin for the new lines
- [ ] `lib/shareImageStyle.ts`, `ShareImageComposition.tsx`, tests -- footer and budget; retarget the 35.11 pin
- [ ] `scripts/epic18-qa/*`, README -- plus sign; prove against the local database
- [ ] DESIGN, EXPERIENCE, decisions, sprint-status; one commit per fix, "fix pass 2026-12-15" in the subjects

**Acceptance Criteria:**
- Given a signed-in, named, not-onboarded member at `/onboarding/language` with no gate, then she is replaced to the goal step; unnamed, to the profile step; logged out, nothing changes.
- Given any share composition, then `shareBudgetedHeight` stays at or under 640 wherever the 48 minimum does not bind, and the footer is drawn once.
- Given the Epic 18 seed on the local database, then `phone_has_membership('+237699000001')` is true.
- Given mobile tests, typecheck, lint, `check:i18n` and the dev bundle check, then all pass; full ci-local green before the close.

## Implementation Notes

Built directly (no implementation subagent), 2026-12-15, on baseline `7ceb0501`. (4) `seed.mjs` writes `members.phone` with the plus; proved on the local database (`phone_has_membership('+237699000001')` true, no member without the plus, reset clean). (5) `lib/signedInEntry.ts` (pure) and the layout; shown able to fail by flipping the profile and goal rule (4 tests failed). (2) The footer in `ShareImageComposition.tsx`, the 32 pt reserve in `shareImageStyle.ts`; shown able to fail (the brand pin failed with the word removed, the budget sweep failed with the reserve removed). Pins retargeted on purpose: `epic35Screens.source.test.ts` (the mark, six Text, useRef), `epic37Screens.source.test.ts` (`verified`, the back control on profile and goal), `signInRoutes.source.test.ts` (`lib/signedInEntry.ts` may name onboarding routes). The footer was not seen as a picture and the entry was not seen on a device.

## Spec Change Log

- 2026-12-15, review (three layers): the frozen block was not edited. Three code-versus-spec deviations are recorded here and in docs/decisions.md. (a) The icon is 20 pt, not 24: at 24 pt the footer takes 40 pt and a six-week month overflows 640 (the budget test failed at 648); 20 pt and a 12 pt gap take 32 and fit exactly. KEEP: the 32 pt reserve and the sweep test. (b) A failed name read leaves the member where today's entry puts her, and does not open the profile step as the matrix row says: `otp.tsx` has kept "a failed lookup must not silently default to new account" since 2026-07-17. KEEP: the failed branch, the timeout and the finished-member read. (c) A signed-in member sees a holding spinner while her name is read, not "nothing new": the language step would otherwise flash. KEEP: the spinner is hidden from assistive tech and covers only the entry paths.

## Review Triage Log

Layers: blind hunter (B), edge-case hunter (E), verification gap (V). Verdict, then evidence.

| # | Finding | Verdict | Evidence and route |
|---|---------|---------|--------------------|
| 1 | B, V, E: progress flag never cleared on sign-out; guard races the redirect | medium | The flag stayed true after a sign-out in the same run; the guard read a stale false on the first commit. patch: `verified`, `setOtpVerified(userId !== null)`, pin. |
| 2 | B, E: name read can hang, spinner forever, no escape | medium | supabase-js has no timeout; `otp.tsx` bounds its refresh. patch: `withTimeout` 6 s, failure path, no unhandled rejection. |
| 3 | E: a finished member whose account state read failed would be opened into goal and plan | medium | `useSession` leaves `isOnboarded` false on a failed read, the root already sends her into onboarding. patch: read `onboarding_completed_at` with the name; finished means no move. |
| 4 | B: overlay does not hide the step from assistive tech | low-medium | the step stays in the accessibility tree during the wait. patch: hidden while holding, modal overlay. |
| 5 | V: layout logic only text-pinned; failure and user-id match unobservable | medium | no render harness. patch: `factsForUser`, `needsEntryRead`, `readFailed` moved to the pure helper with tests; wiring pins whitespace-insensitive (B: brittle pin). |
| 6 | B, V: footer budget test proves nothing | medium | removing the reserve from `shareBudgetedHeight` left every test green. patch: sweep that fails without it (shown). |
| 7 | B: footer height tied to the icon, not the word | low | `label` line is 20 today, equal; patch: `Math.max` with the label line, tested. |
| 8 | E: capture can precede the icon's decode; RTL mirrors the footer | low-medium | patch: the gate waits for the icon (the hook's gate is bounded), `direction: 'ltr'`. |
| 9 | E: a dead back arrow on the first visible step | low-medium | the stack holds only the replaced step. patch: arrow only when `canGoBack()`, pins retargeted. |
| 10 | V: the profile-or-goal rule is written twice | low | patch: a pin that the helper and `otp.tsx` carry the same ternary. |
| 11 | E: stale comment in `epic38-qa/lib.mjs`; B: other docs still say no wordmark | low | patch: comment updated; three lines of `epics-mobile-revamp.md` annotated. |
| 12 | E: the spec says 24 pt, failed read goes to profile, loading draws nothing | spec drift | recorded above, no frozen edit. |
| 13 | B, E: cached name not refreshed; failed read never retried; replace bounced leaves the spinner; log-out race | false or low | the stack after the replace has no language step to return to; the failed read is today's entry; `verified` removes the bounce; `signOut` fires its event before the callback runs. Not fixed, unlikely, and the fix would add state. |
| 14 | B: no sprint-status line; deferred-work overlaps; seed fix may miss other scripts | false or low | the sprint line is written at the close; `lib.mjs` matches both phone forms and the other kit scripts use it; the owner's photo rule is recorded verbatim. |

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile test`, `pnpm run typecheck`, `pnpm --filter @gymos/mobile lint`, `pnpm run check:i18n` -- expected: pass
- `bash scripts/ci-local.sh` (13-35 min, after the QA teardown, no edits while it runs) -- expected: all stages PASS
- `uv run .claude/skills/bmad-sprint-planning/scripts/sprint_plan.py validate --status-file _bmad-output/implementation-artifacts/sprint-status.yaml` -- expected: valid
