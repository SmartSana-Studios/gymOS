---
title: '37-9 Gate identity: the gym''s name and logo on the gates (MA-31 and MA-32, identity block only)'
type: 'feature'
created: '2026-12-02'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: 'fe18d2c7'
context:
  - '{project-root}/_bmad-output/planning-artifacts/epics-mobile-revamp.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-37-context.md'
  - '{project-root}/apps/mobile/AGENTS.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** the two gate screens (`app/awaiting-registration.tsx`, 101 lines, and `app/suspended.tsx`, 82) say nothing about WHICH gym is blocking the member: a member of a suspended gym, or whose registration fee is not settled, sees a centred block of words and a button, and cannot tell the app is not broken or where to go. Neither screen reads any gym data (`getGymBranding` in `services/milestones.ts` is used only by the celebration and the share image; Home reads `gyms` itself). The gym accent provider is deliberately off at the gates (`GymAccentColorProvider enabled={isFullyOnboarded}` in `_layout.tsx`), so `useGymBranding()` there returns the platform branding with no name and no logo.

**Approach:** Story 37.9 of `epics-mobile-revamp.md` (with the Epic 37 intro and rules, DoD-S1 to DoD-S6, EXPERIENCE "Gate screens show logo and name only once they read gym data" and DESIGN "Gate screens: Logo and name, where the gym's data is available; platform accent") is the source of truth. This is the epic's one logic change (FR-261, UX-DR207), and only that: a read of the member's own gym row through the member's own signed-in session, the same row and columns (`name`, `logo_url`) Home and the celebration already read. Four pieces.

1. **Checked first and recorded (the story's first AC), from the code and the pgTAP file; nothing is run against production.** Both gates render only when `!!session` is true (`showSuspended = !!session && isSuspended`, `showAwaiting = !!session && isAwaitingRegistration && !isSuspended`, `_layout.tsx`), so a signed-out viewer cannot reach them. `useSession().gymId` is set in both states: for a suspended gym from the JWT `gym_id` claim (`setGymId(claimGymId)`), for an awaiting member from the current `members` row (`setGymId(data?.gym_id ?? null)`). The `gyms` table has the "read own gym" policy (`id = private.gym_id()`, migration 0009), which migration 0073 leaves open for a suspended gym, pinned by `supabase/tests/tenant_suspension_enforcement.test.sql` (its two assertions that `gyms` stays readable for a suspended and a deactivated gym), and `useSession` itself already reads `gyms.status` for the suspended gym on every refresh. `gym-logos` is a public bucket by design (migration 0014). Neither gate screen reads gym data today. These findings, and the cache finding below, go to `docs/decisions.md`. If a device shows the read denied for a member of a suspended gym, the story stops and the owner is asked (the smallest safe change would be an RLS or RPC change); nothing is built around it in the app.

2. **`hooks/use-gate-branding.ts`** (new, the only data read): `useGateBranding()` takes `useSession().gymId` and calls `getGymBranding(gymId)` (read and reused, `services/milestones.ts` is not edited) once per gym id, ignoring a result that arrives for another gym or after unmount, and returns the pure decision of `lib/gateIdentity.ts`. There is no cache of its own: the 24-hour-style branding cache Epics 32 to 34 built lives inside `GymAccentColorProvider`, which is disabled at the gates and which the epic forbids mounting there (a gym's colour never shows on a gate, UX-DR183), so it is not reachable here, and `getGymBranding` already remembers the last good name per gym for the app session. A read that returned nothing (offline cold start) is tried again when the app returns to the foreground (`useOnForeground`, as the accent provider does), and only while nothing is shown, so a good result is never replaced by a flaky one. No migration, no RLS change, no RPC, no anonymous read and no Edge Function.

3. **`lib/gateIdentity.ts`** (new, pure, tested) and **`components/GateIdentity.tsx`** (new, prop-only, memoised): `gateIdentity(branding)` returns `{ name, logoUri }` with each part `null` unless it was read (a missing, non-string, empty or blank-after-trim string is `null`, the kept values are trimmed) and `shown` when either is present; `GATE_LOGO_SIZE` is 40 `[ASSUMPTION: the spine fixes no gate logo size, the Home header's 40; the owner confirms on a device]`; `gateIdentityStacks(fontScale)` is the shared rule (above `FONT_SCALE_STACK`). `GateIdentity` is the identity block at the top of the screen: `{spacing.hero-top}` of space above, start-aligned, the shared `GymLogo` at 40 (unclipped on `surface-raised` with the small radius, never recoloured, hidden from assistive technology, nothing at all when the logo is missing or fails to load) at the start and the gym name at `body-strong` in `text-primary` beside it, wrapping, never ellipsised (`truncate` none), read once by a screen reader (the logo is hidden). Above 130% font scale the name moves under the logo (stacked, start-aligned) so it keeps the full width. The slot has a minimum height of the logo size from the first frame `[ASSUMPTION]`, so the content below does not move when the read finishes. Nothing is read (offline with no cache, a failed read, a gym with neither): the block is empty, with no skeleton, no spinner, no error and no placeholder box (gates load nothing, UX-DR140). Platform accent only: neither the component nor the gates import `GymAccentColorProvider`.

4. **The two gates** each gain only the identity block above their existing content: the safe area now holds a `ScrollView` (so a long gym name at 200% font scale still scrolls) whose content is the identity block, then the existing content in the same centring column with the same texts, order, styles and handlers. Their restyle is Story 37.10: they keep `ThemedText`, `ThemedView`, the old buttons and the raw glyph for now. `awaiting-registration.tsx` and `suspended.tsx` are otherwise the same text: `handleCheckAgain`, `refresh()` semantics, `handleLogOut` and its five cache clears, `signOut` and the gate precedence are untouched, pinned. `_layout.tsx` and `hooks/use-session.tsx` are not edited. Copy: no new key (the name and the logo are data, not catalog text); en and fr parity unchanged.

**Closures.** No `deferred-work.md` entry names Story 37.9 (searched `closes_in`, "37.9", "MA-31", "MA-32" and "gate identity"; the Epic 37 context lists none), and no earlier story of the epic handed anything to it. The 36.11 `Timeline` neutral variant is not used here (Story 37.10). The device check of the epic is recorded in `deferred-work.md` for Story 38.1 (set up as EXPERIENCE Flow 23: `scripts/epic18-qa/seed.mjs` with the member "Awaiting Mobile" (`+237 699000001`); a member added to the gym that `scripts/epic23-qa/seed.mjs` inserts as suspended, any kit change belonging to Story 38.2), with the weakest phone to 38.6.

## Boundaries & Constraints

**Always (frozen logic, NFR-030):** gate precedence (suspended over awaiting registration over onboarding over tabs), `refresh()` semantics, the Check again flow (`handleCheckAgain` and its three notes), the five cache clears before `signOut` in each Log out, the confirm alert and the failure alert are the same text after this story, pinned for both files (comments aside). The only data read added is `getGymBranding(gymId)` and `use-gate-branding.ts` calls it with `gymId` and nothing else (no second `gyms` read, no `supabase` import in the hook, the component or the pure file). `services/milestones.ts`, `hooks/use-session.tsx`, `app/_layout.tsx`, `hooks/use-gym-accent-color.tsx`, `lib/gymAccentCache.ts`, `components/ui/GymLogo.tsx`, `lib/ui/structureSpec.ts`, `lib/logOut.ts`, `components/ui/Timeline.tsx`, the onboarding screens and `supabase/` are read, not edited (byte-identical to HEAD, pinned by `git diff --quiet`).

**Screen rules:** tokens only: no hex literal, no physical left or right (`start` and `end`), no literal sentence, copy through locale keys (none here), no `MaterialIcons`, no `ThemedText` or `ThemedView` in the three new files (the two gate files keep theirs until 37.10, and they keep their existing literal glyph), the bottom inset is applied once (the safe area takes the edges once; no second inset inside the scroll content), the logo is hidden from assistive technology and the name is read once, the block stacks above 130% font scale, a long name wraps and is never ellipsised, the screens scroll at 200% font scale. A branded block works with and without a logo and with and without a name, with no network: with nothing read the block is empty. `[ASSUMPTION]` the reserved slot (minimum height 40, plus `hero-top` above it) is always drawn, so with nothing read the centred content sits a little lower than today; no placeholder is ever drawn.

**Weakest phone:** one read per gym id per mount (plus one retry per foreground return while nothing is shown), no per-frame work, the component is prop-only and memoised, the style objects are built once.

**Never:** mount `GymAccentColorProvider` or call `useGymAccentColor` at a gate; add a migration, an RLS policy, an RPC, an anonymous read, an Edge Function or a second `gyms` query; build a cache of its own; edit the gate precedence, `refresh()`, Log out, the root layout or the session hook; restyle the gates (Story 37.10: the timeline, the 48-pt `pause` glyph, the `headline` statement, the buttons, the tone); show a skeleton, spinner or error for the read; run anything against production; edit the expected value of an existing test or drop or loosen an assertion (a pin whose subject this story deliberately changes is retargeted to a stricter or equal pin, each listed in the notes); push; start another story; close the epic.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Name and logo read | both present | the logo (40) at the start and the name beside it, under `hero-top` of space; the existing content below | N/A |
| Name only | gym has no logo | the name alone at the start; no box, no placeholder | N/A |
| Logo only | name blank | the logo alone | N/A |
| Neither | offline cold start, a failed read, a gym with no logo and no name | an empty block (the reserved height only); the screen reads as it does today; no skeleton, spinner or error | the read is tried again on the next foreground return while nothing is shown |
| Blank strings | name `"  "` or logo `""` | treated as none | N/A |
| Logo fails to load | broken address | the shared `GymLogo` drops it; the name stays | a later foreground return tries the address again (the shared logo's own rule) |
| Read arrives late | first frame empty, then the read finishes | the content below does not move (slot reserved from the first frame) | N/A |
| Another gym id | gym id changes, or a result for a previous gym arrives | the stale result is ignored; nothing of the previous gym shows | N/A |
| Gym with no `gymId` | session not yet resolved | nothing is read; the block is empty | N/A |
| Suspended gym | member of a suspended gym | the same read through the member's own session (the policy stays open for a suspended gym); the neutral statement and Log out below | a denied read would show an empty block; on a device that stops the story and asks the owner |
| 200% font scale | long gym name | the name stacks under the logo, wraps, is not ellipsised; the screen scrolls | N/A |
| Screen reader | a gate opens | the logo is hidden; the name is read once as text; nothing announces the read finishing | N/A |
| Light and dark, very pale and very dark logo | any | tokens only; the logo sits unclipped on `surface-raised`, never recoloured | N/A |

</frozen-after-approval>

## Code Map

- `apps/mobile/src/lib/gateIdentity.ts` and `gateIdentity.test.ts` (new, pure) -- what to show from a branding record; the logo size; the stacking rule.
- `apps/mobile/src/hooks/use-gate-branding.ts` (new) -- the one read.
- `apps/mobile/src/components/GateIdentity.tsx` (new, prop-only) -- the block.
- `apps/mobile/src/app/awaiting-registration.tsx`, `apps/mobile/src/app/suspended.tsx` -- gain the block and the scroll; everything else the same text.
- `apps/mobile/src/lib/epic37Screens.source.test.ts` -- `EPIC_37_FILES` gains the three new files; a `Gate identity (Story 37.9)` block (the hook calls `getGymBranding(gymId)` and nothing else, neither gate nor any new file imports the provider or the accent hook, both gates call the hook and use `GateIdentity`, the frozen gate logic is the same text, the byte-identical list); the byte-identical list of the 37.7 and 37.8 blocks loses the two gate files (this story edits them; the new block pins what they must keep as text) -- retargeted, listed in the notes.
- `docs/decisions.md`, `_bmad-output/implementation-artifacts/deferred-work.md` (device walk to 38.1, weakest phone to 38.6, judgment calls), `sprint-status.yaml`.
- Read only, must pass unchanged: `lib/weeklyRing.source.test.ts` (the sign-out sequence at the three sites), the 36 and 37 pins, `lib/hexLiterals.test.ts`.

## Tasks & Acceptance

**Execution:**
- [x] baseline: the mobile suite is green before any edit (count recorded)
- [x] pure first: `lib/gateIdentity.ts` and its test (name and logo, name only, logo only, neither, blank name, blank logo, non-string, trimming, the stacking rule at 1.3 and 1.31)
- [x] `hooks/use-gate-branding.ts`, `components/GateIdentity.tsx`; the two gates gain the block and the scroll
- [x] tests: the `Gate identity (Story 37.9)` block, the retargets; stage first, then show a new pin fail against the old gates and against mutations (a second `gyms` read, the provider at a gate, the hook reading another argument, a dropped hide on the logo, `numberOfLines` on the name, a hex literal, a dropped cache clear in a gate, the block removed from one gate)
- [x] diff the frozen logic of both gates against HEAD
- [x] `docs/decisions.md` (dated, newest first, no line citations), `deferred-work.md`, `sprint-status.yaml` (`37-9` to `review`, one `last_updated` line, the epic stays in-progress), the story notes, one local commit with "37-9" in the subject

**Acceptance Criteria:**
- Given how the gates are reached, then the findings of piece 1 are recorded in `docs/decisions.md`, and no migration, RLS change, RPC, anonymous read or Edge Function exists in the diff.
- Given a gate mounts with a `gymId`, then the name and logo come from `getGymBranding(gymId)` through `useGateBranding` and nothing else, once per gym, and a stale or late result for another gym is ignored.
- Given the name and logo are read, partly read or not read, then `GateIdentity` shows each only when read, at `hero-top` from the top, start-aligned, the logo through the shared `GymLogo` (hidden from assistive technology), the name wrapping and never ellipsised, and an empty block with no skeleton, spinner or error when nothing is read; the pure decision is tested for name and logo, name only, logo only, neither, blank name and blank logo.
- Given a source test, then both gates call the hook and the component, neither gate nor any new file imports `GymAccentColorProvider` or `useGymAccentColor`, and `use-gate-branding.ts` calls `getGymBranding` with `gymId` and nothing else.
- Given the frozen logic, then the gate precedence, `refresh()`, Check again, the five cache clears and the Log out alerts are the same text, pinned; `_layout.tsx`, `use-session.tsx` and `milestones.ts` are byte-identical to HEAD.
- Given the shared screen checks, then the three new files hold no hex literal, physical side, literal sentence, `ThemedText` or Material icon; the identity block stacks above 130% font scale; the screens scroll; and the device checks (each gate in light and dark, English and French, with a gym that has a logo and a name, a gym with a name only, and airplane mode on a cold start; a very pale and a very dark logo; 200% font scale) are recorded in `deferred-work.md`.
- Given `pnpm --filter @gymos/mobile test`, `pnpm run typecheck`, `pnpm run check:i18n`, mobile lint (warnings not above 73), `scripts/ci-local.sh --only static` and `--only unit` and the sprint-status validator, then they pass (static may fail only on the known load-sensitive `scripts/landing-gate` timing tests; rerun once and say so).

## Implementation Notes

Built in the right order: the spec and the sprint-status line were committed (`93693369`) before any code. Baseline: 4762 tests in 148 files, green before the first edit. After: 4794 tests in 149 files (32 new: `lib/gateIdentity.test.ts` 10, the `Gate identity (Story 37.9)` block 10 and the scans of the three new files added to `EPIC_37_FILES` 12). Typecheck, `check:i18n` (799 keys, no key added) and lint (72 warnings, limit 73) pass. New files: `lib/gateIdentity.ts` and its test, `hooks/use-gate-branding.ts`, `components/GateIdentity.tsx`; edited: `app/awaiting-registration.tsx` and `app/suspended.tsx` (the block, the hook call and a `ScrollView` under the one safe area; everything else the same text). The findings of piece 1 (both gates need a session, `gymId` is set in both states, the "read own gym" policy stays open for a suspended gym, the branding cache sits inside the accent provider and is off at the gates) are in `docs/decisions.md`.

Test edits beyond new tests: the byte-identical list of the `Plan step (Story 37.7)` block lost the two gate files (this story edits them; the new block pins what they must keep as text and pins everything else byte-identical, stricter), and `EPIC_37_FILES` gained the three new files. New pins shown failing (edits staged first): the old gates from HEAD fail both per-gate pins; nine mutations each fail at least one pin (a second `gyms` read, the provider at a gate, a changed hook argument, `numberOfLines` on the name, a hex literal, a dropped cache clear in a gate, the block removed from one gate, the scroll view dropped, a stale result shown, a dropped Check again note). One first attempt at the changed-argument mutation hit the doc comment and passed vacuously; redone on the call itself, it fails. All restored.

Not proved here: nothing is rendered in a test, so the layout (the block at `hero-top`, the reserved slot not moving the content, the stack above 130%, the scroll at 200%, the logo on both themes with a very pale and a very dark logo), the real read for a member of an awaiting and of a suspended gym (in particular that the read of the member own gym row succeeds under a suspended gym on a device) and the airplane-mode cold start are device checks (Story 38.1); the weakest phone is 38.6, both in `deferred-work.md`. No `src/dev` or `__DEV__` file was touched, so no DEV bundle request was needed. No `deferred-work.md` entry named 37.9 and none was closed.

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile test` -- expected: all pass, the baseline count plus the new tests
- `pnpm run typecheck`, `pnpm run check:i18n`, `pnpm --filter @gymos/mobile lint` -- expected: pass, warnings not above 73
- `bash scripts/ci-local.sh --only static` then `--only unit` -- expected: PASS per stage (no edits while it runs)
- `uv run .claude/skills/bmad-sprint-planning/scripts/sprint_plan.py validate --status-file _bmad-output/implementation-artifacts/sprint-status.yaml` -- expected: valid

**Manual checks (owner, Story 38.1):** awaiting registration (`scripts/epic18-qa/seed.mjs`, member "Awaiting Mobile", `+237 699000001`) and suspended (a member added to the gym `scripts/epic23-qa/seed.mjs` inserts as suspended), each in light and dark, English and French, with a gym that has a logo and a name, a gym with a name only, and airplane mode on a cold start (identity absent, screen otherwise the same); a very pale and a very dark logo; 200% font scale; weakest phone (38.6).
