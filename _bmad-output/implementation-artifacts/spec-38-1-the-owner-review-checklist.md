---
title: '38-1 The owner review checklist (31 routes, four walks, one source test)'
type: 'feature'
created: '2026-12-03'
status: 'in-progress'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: 'c9849f01'
context:
  - '{project-root}/_bmad-output/planning-artifacts/epics-mobile-revamp.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-38-context.md'
  - '{project-root}/apps/mobile/AGENTS.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** the revamp is accepted only when the owner has gone through every screen of the member app on a real phone, in Light and Dark and in English and French. Today there is no single list to do that with: the 31 routes are in EXPERIENCE.md, the hard states are in Flow 23, and about eighty device checks (one per story of Epics 33 to 37, plus Epic 32 phone-pass rows and the Epic 33 Hermes checks) sit as entries in `deferred-work.md` with `closes_in` 38.1, each written by the story that made the screen. Nothing proves a checklist is complete, so a route could be missing from a walk without anyone noticing.

**Approach:** Story 38.1 of `epics-mobile-revamp.md` (with the Epic 38 intro, `epic-38-context.md`, EXPERIENCE "Information Architecture", "Accessibility Floor", Flow 23 and "Needs a logic change", and the precedent `epic-22-browser-qa-checklist.md`) is the source of truth. Documentation plus one source test; no screen, no app code, no logic. Three pieces.

1. **The checklist** `_bmad-output/implementation-artifacts/epic-38-owner-review-checklist.md`: the header (what the file is, the build id field, the fail rule of FR-269 and UX-DR195, the three-round limit, how to fill a row); the route table (exactly 31 rows in IA order with MA id, route path, the file under `apps/mobile/src/app` that serves it, "reached from"; MA-22 once in a note as "reserved, no route, not reviewed"); four walk sections (Light English, Light French, Dark English, Dark French), each a 31-row table with Result (empty, pass, fail or deferred), Round (empty or 1 to 3), Note, plus a "Look for" column that points at the consolidated device checks of that route; an "Extra checks" table per walk (pale and dark gym colour fixtures `#FFF3B0` and `#12122E`, bright-sun contrast, the font-scale matrix, Reduce Motion and Increase Contrast, the VoiceOver and TalkBack passes of Check In and of the OTP field in the English and French walks of one theme, and the two French lines: decimal comma and long French strings); a "Deferred and verified-in-code" table whose statuses are READ from the decisions entries and sprint-status lines of the stories that touched each item; the Epic 32 phone-pass rows and the Epic 33 real-app rows; the consolidated device checks of `deferred-work.md` grouped by route (each entry becomes one or more rows with a stable id, kind, what to check and the source spec), with the French native read list in one table; the open-decisions table (decision column empty); the "Failing routes" table (route, theme, language, round, what failed).

2. **The source test** `apps/mobile/src/lib/reviewChecklist.source.test.ts`: pure helpers that parse the file and assert 31 distinct route ids with MA-22 absent as a row, every route's file path exists under `apps/mobile/src/app`, four walk sections each with 31 rows in IA order, every Result cell empty or pass, fail or deferred, every Round cell empty or 1 to 3, the extras tables, the open-decision named items, the failing-routes header, the build id field, the unique and resolvable device-check ids. Its header says it proves the checklist is complete and well formed, not that any screen passes. No existing test is edited.

3. **Bookkeeping:** every `deferred-work.md` entry whose `closes_in` or text names Story 38.1 is marked as moved to the checklist, following the "MOVED by" convention of earlier closures (it is not marked CLOSED: the check itself is the owner's, run in Story 38.7); a dated `docs/decisions.md` entry; sprint-status `38-1` to `review` with one `last_updated` line; this spec's closure.

## Boundaries & Constraints

**Always:** the 31 rows are the IA table of EXPERIENCE.md (MA-01 to MA-32 except MA-22), in IA order: onboarding MA-01 to MA-04, MA-05 to MA-08 and MA-27; gates MA-32 and MA-31; the five tabs MA-09, MA-10, MA-16, MA-24, MA-12; then MA-11, MA-14, MA-13, MA-30, MA-17, MA-25, MA-23, MA-26, MA-18, MA-19, MA-21, MA-20, MA-15, MA-28, MA-29. Statuses in the deferred table are read from the entries, never assumed. No device-check entry of `deferred-work.md` naming 38.1 is dropped: each is carried into the checklist (condensed, with its source named) so the owner has one list. The four payment states (unknown, retry blocked, fallback, differentiated failure) are marked "deferred: follow-up, reviewed against the Payments section text only". All Result and Round cells ship empty. The text of the file is plain markdown tables and stays readable on a phone.

**Never:** design or build any payment state; change a screen, hook, service, catalogue key or any file under `apps/mobile/src` other than the new test file; edit an existing test; decide an open decision for the owner (the decision column ships empty, including the Apple duplicate-app fields); mark a device check as passed; close the epic; push; start another story.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Checklist complete | the file as shipped | 31 route rows; four walks of 31 rows; every route file exists; all Result and Round cells empty | the test names the missing or extra id |
| A Result cell filled by the owner | `pass`, `fail` or `deferred` | accepted | any other word fails the test with the row |
| A Round cell filled | `1`, `2` or `3` | accepted | `4` or text fails |
| A route renamed or moved | file path no longer exists | the path test fails and names the route | N/A |
| MA-22 | reserved | present once in a note, absent as a row in every table | a row for MA-22 fails the test |
| A new device check added by a later story | unique id, any route group | accepted if the id is unique and its walk references resolve | a dangling reference fails |

</frozen-after-approval>

## Code Map

- `_bmad-output/implementation-artifacts/epic-38-owner-review-checklist.md` (new) -- the checklist.
- `apps/mobile/src/lib/reviewChecklist.source.test.ts` (new) -- the form test.
- `_bmad-output/implementation-artifacts/epic-38-context.md` (new, Phase 0), `spec-38-1-the-owner-review-checklist.md` (this file).
- `_bmad-output/implementation-artifacts/deferred-work.md` -- the moved markers and the follow-ups of this story.
- `docs/decisions.md`, `_bmad-output/implementation-artifacts/sprint-status.yaml`.
- Read only: `_bmad-output/planning-artifacts/ux-designs/ux-gym_os-2026-11-28/EXPERIENCE.md`, `epic-32-device-test.md`, `epic-22-browser-qa-checklist.md`, `apps/mobile/src/app/**`.

## Tasks & Acceptance

**Execution:**
- [ ] baseline: the mobile suite is green before the first edit (count recorded)
- [ ] read the statuses of the unverified behaviours and the payment states from the decisions entries and sprint-status lines
- [ ] extract and read every `deferred-work.md` entry that names 38.1; group by route
- [ ] write the checklist (generated rows verified against the route files)
- [ ] write the source test; show it fail against a broken copy of the checklist (a dropped row, a duplicate id, a wrong path, a bad Result word, a bad Round)
- [ ] mark the entries in `deferred-work.md`; add the follow-ups of this story
- [ ] `docs/decisions.md` entry, sprint-status `review` line, spec closure; one local commit with "38-1" in the subject

**Acceptance Criteria:**
- Given the IA table, then the checklist has exactly 31 route rows in IA order, each with the route path, the file under `apps/mobile/src/app` and "reached from", MA-22 appears once in a note, and the test proves every file exists.
- Given the four walks of Flow 23, then there is one section per walk with a 31-row table (Result, Round, Note), and the top of the file states the fail rule of FR-269 and UX-DR195, the three-round limit and "returns to design".
- Given the extra checks of Flow 23 step 4 and UX-DR197, then each walk has an Extra checks table (pale and dark gym colour, bright sun, the font-scale matrix, Reduce Motion and Increase Contrast), the English and French walks of one theme carry the VoiceOver and TalkBack passes of Check In and of the OTP field, and the French walks add the decimal comma and long French strings.
- Given the deferred and unverified items, then a table lists each with the status the touching story recorded, the four payment states are marked deferred, and nothing is designed or built.
- Given the open items of EXPERIENCE and UX-DR198, then the file ends with the decision table (empty decision column) naming action-required violet and the widened red rule, `headline` for FR-253, the 14 floor against the 12-pt tab labels and the thin contrast headroom, the selected-tab treatments and the opaque bar against iOS 26 glass, calendar cells under 44, portrait only against WCAG 1.3.4, the celebration with no card, the three stock images, the front-desk sheet title, plus the Apple duplicate-app risk, the French native read list and the Epic 35 to 37 "owner to confirm" items; a "Failing routes" table and the build id field are in the file.
- Given the Epic 32 phone pass and the Epic 33 Hermes checks, then their rows are in the file (A11, A12, D, E3, E5c and E5d; French and English decimals, the minus and plus signs, the date and time patterns, the "v1.9" labels).
- Given `deferred-work.md`, then every entry that names 38.1 is carried into the checklist and marked as moved, the count is recorded.
- Given `pnpm --filter @gymos/mobile test`, `pnpm run typecheck`, `pnpm run check:i18n`, mobile lint (warnings not above 73), `scripts/ci-local.sh --only static` and the sprint-status validator, then they pass (static may fail only on the known load-sensitive `scripts/landing-gate` timing tests; rerun once and say so). No file under `apps/mobile/src` other than the new test changes; no existing test is edited.

## Implementation Notes

(filled at closure)

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile test` -- expected: all pass, the baseline count plus the new tests
- `pnpm run typecheck`, `pnpm run check:i18n`, `pnpm --filter @gymos/mobile lint` -- expected: pass, warnings not above 73
- `bash scripts/ci-local.sh --only static` -- expected: PASS (known landing-gate timing flake aside)
- `uv run .claude/skills/bmad-sprint-planning/scripts/sprint_plan.py validate --status-file _bmad-output/implementation-artifacts/sprint-status.yaml` -- expected: valid

**Manual check (owner):** open the checklist once and confirm the 31 rows match the app's screens in any one walk.
