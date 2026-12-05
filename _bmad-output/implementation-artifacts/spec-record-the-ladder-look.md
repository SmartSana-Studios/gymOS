---
title: 'Record the approved Ladder look: tests, design documents and the gaps they caught'
type: 'chore'
created: '2026-12-04'
status: 'done'
baseline_commit: 'e3ff9f4840ad7ba79840f310b53b6102223f332f'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/_bmad-output/implementation-artifacts/ladder-look-triage-112.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-38-expo-go-pass.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The owner approved the Ladder look, but 112 mobile tests and the two design documents still describe the old one, so CI cannot go green and real faults hide among stale failures.

**Approach:** Make the approved look the recorded design: fix the faults the triage found, delete what the redesign left unused, then update the tests and `DESIGN.md` / `EXPERIENCE.md` to match until the mobile suite passes.

## Boundaries & Constraints

**Always:**
- The approved look stays as the owner saw it, apart from the fixes in this spec.
- A test of logic or accessibility is rewritten to the new look, never dropped to go green. A test goes only with the dead code it pins, or as a "byte-identical to HEAD" guard, which guards nothing once committed.
- Fixed under the existing rules: a focus ring on every control listed in B2; the language buttons' spoken label contains the visible text (B3); readable error colours on the phone and code screens on the Light setting; `accent-muted-dark` takes its computed value; splash colour and splash image match the dark background (B7); money-numeral width measured for Poppins; the Streak loading placeholder draws the bars; photo cards do not clip at the largest text.
- Decided 2026-12-04: the gym logo (40, as the design documents place it) returns to Home's bar beside the gym's name, with the same fallback the app already uses when a gym has none; the rest of the bar stays.
- Decided 2026-12-04: faint shapes are strengthened to the 3:1 floor: a visible outline on empty week bars and a dashed one on waiting bars, stronger unselected tile outlines and unfilled progress segments, and a fainter stat-circle wave only for the gym colours that need it.
- Recorded as owner decisions: headlines capped at 140% on lockout and sign-up (passed on the phone); the smaller sizes and four-step text size; "flamme" in French; always-dark sign-in and sign-up. Where this breaks a PRD rule (14-point floor at default size, FR-253 headline ratio), the documents say so and `deferred-work.md` gets an entry to amend the PRD.
- The design documents keep the formats the tests parse, and say that Poppins is loaded under the Barlow family names.
- English and French; no hex literals outside tokens; proper margins.

**Never:**
- No change to services, schemas, migrations or screen logic.
- No font-family rename, photo replacement, native or EAS build.
- No push; commit only on the owner's word.

</frozen-after-approval>

## Code Map

- `ladder-look-triage-112.md` (context) -- every failing test by number and cause, the defects, dead code, guards, document sections and undocumented values. Check its claims against the code before relying on them.
- `apps/mobile/src/constants/{tokens,typography,motion}.ts`, `lib/typography.ts`, `lib/accent*` -- values the tests compare with the documents; resolved text sizes live in `lib/typography.ts`.
- `apps/mobile/src/lib/designSpine.testsupport.ts`, `designSpineTypography.testsupport.ts` -- how DESIGN.md is parsed.
- `_bmad-output/planning-artifacts/ux-designs/ux-gym_os-2026-11-28/{DESIGN,EXPERIENCE}.md` -- the documents to update.
- `apps/mobile/src/components/ladder/`, `components/ui/FocusRing.tsx` -- the new parts and the ring to reuse.

## Tasks & Acceptance

**Execution:**
- [x] `apps/mobile/src` -- fix B2, B3, B7, the Light error colours, the muted accent, the money width, the Streak placeholder, any clipping at the largest text, and what the two decisions require.
- [x] `apps/mobile/src` -- delete the dead code of triage D and its tests; resolve C and E as listed.
- [x] `DESIGN.md`, `EXPERIENCE.md` -- rewrite the contradicted sections, record the undocumented values, recompute the contrast figures they quote.
- [x] `apps/mobile/src` tests -- update class A pins to the new look; point the type-size guards at the resolved sizes.
- [x] `docs/decisions.md` (newest first), `deferred-work.md`, `epic-38-expo-go-pass.md`, `sprint-status.yaml` -- record the adoption and what is still owed (photo releases, font rename, native build for the splash).

**Acceptance Criteria:**
- Given the finished work, when the mobile tests run, then none fails, before and after a commit.
- Given each defect fixed, when its test runs against the old code, then it fails.
- Given every changed screen, when screenshotted on the web build at 390x844 and 360x640 in English and French, dark and light, then margins hold and nothing is clipped.

## Implementation Notes

- The owner's phone test server (Metro on port 8083, started from a scratchpad script) serves this working tree: leave it running and do not edit `apps/mobile/.env.development.local`. Local logins and the web screenshot method: `/home/vscode/.claude/projects/-workspaces-gym-os/memory/project_expo_go_phone_qa_2026_12_04.md`; working web scripts are in `/tmp/claude-1000/s/131361426864/scratchpad/bpqa/`. Restore any local test data you change.
- Every failing assertion per triage number: `/tmp/claude-1000/s/131361426864/scratchpad/triage112/dump.txt`. Tests that compare the working tree with HEAD fail until a commit; to count failures as after a commit, copy `.git` to the scratchpad and run with `GIT_DIR` set to the copy after committing there. Never commit in the real repository.

## Spec Change Log

## Review Triage Log

Pass 1 (2026-12-05). V = verification gap, B = blind hunter, E = edge case hunter.

| # | Finding | Verdict | Route | Evidence |
|---|---|---|---|---|
| V1 | Nothing pins the room Home's class scroller leaves for the card focus ring | low | patch | Filed pre-verified: no test reads `styles.scroll` or its padding. |
| V2 | Focus-ring test counts rings but not where `PhotoCard` and `ProfileIdentity` draw them | low | patch | Filed pre-verified: moving the ring inside the clipping view, or dropping `inside`, keeps tests green. |
| V3 | Stat-wave fade tested as a function, not that the drawn waves use it | low | patch | Filed pre-verified: fixed 0.25 / 0.5 on the paths would pass. |
| V4 | Goal row, goal hint and Streak block button have no focus ring | medium | defer | Confirmed in `WeeklyRingCard.tsx`; no ring there at 7be05896 either, so it predates the look. |
| V5 | Test block titled "badge circle on Home"; `StatRing` is on Profile | low | patch | `StatRing` is imported by `ProfileStatStrip` only. |
| B1 | Occupancy meter paragraph in DESIGN still says `text-primary` / `border-strong` | medium | patch | Line 1380 against `homeStackSpec.ts` (`textSecondary`, `border`). |
| B2 | Do's and Don'ts forbid the approved avatar ring, menu tiles and ring exceptions | medium | patch | Rows read as the reviewer says; the Colors section allows them. |
| B3 | `on-accent` lowest still quoted as 4.74 | low | patch | The table in the same document has 4.95 as its lowest. |
| B4 | Streak controls lack a ring and the records understate it | medium | patch (records), defer (rings) | Three `Pressable`s, `deferred-work.md` says two, `decisions.md` says every Ladder control. Rings as V4; the entry is corrected in place because this change wrote it. |
| B5 | Old ring and "Série" wording left in the documents | low | patch | `fr.json` streak tab is "Flamme"; no ring sweep exists. |
| B6 | "Dates and times follow..." moved onto the header-bar bullet | low | patch | At the baseline it ended the offline and suspended bullet. |
| B7 | Code still labels the recorded design "PREVIEW" | low | patch | 14 comments and `PREVIEW_SIZES` confirmed by search. |
| B8 | Weakened Home fold rule is not tracked and cites an owner approval of the rule | medium | patch | The owner passed the look, not this rule; it is on no owed list. Raised with the owner at presentation. |
| B9 | Same mislabelled test block as V5 | low | patch | As V5. |
| B10 | Last new `deferred-work.md` item breaks the entry format | low | patch | A bare "see also" line with no `source_spec`. |
| B11 | Spec points at scratchpad files; no record that defect tests ran on old code | low | patch (pass record only) | The spec half is rejected (fix edits this spec). The run was done by the implementer and is not in `epic-38-expo-go-pass.md`. |
| E1 | No focus ring on three Streak controls | medium | patch (records), defer (rings) | As B4. |
| E2 | Occupancy prose contradiction | medium | patch | As B1. |
| E3 | DESIGN says MA-27 from Profile keeps `button-primary` | low | patch | `body-profile.tsx:339` draws `PillButton` in both branches. |
| E4 | Do's accent row contradicts the built look | medium | patch | As B2. |
| E5 | Reduce-motion lines still name a ring sweep | low | patch | As B5. |
| E6 | Unused Profile styles left behind and not listed | low | patch | `title`, `avatarSlot`, `avatarMark`, `edit`, `editActions` have no use. |

## Design Notes

The 112 failures are one job with the documents, because several tests read DESIGN.md: updating one without the other leaves the suite red.

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile test` -- expected: 0 failures
- `pnpm --filter @gymos/mobile typecheck` and `lint` -- expected: clean, 0 errors
- `pnpm check:i18n` -- expected: pass

**Manual checks (if no CLI):**
- Web screenshots of changed screens; focus rings with the keyboard on the web build. Phone and splash are the owner's.
