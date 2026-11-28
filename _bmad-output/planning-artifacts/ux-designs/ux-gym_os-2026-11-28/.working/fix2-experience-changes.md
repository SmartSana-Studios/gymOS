# EXPERIENCE.md second fix pass: change log (2026-11-28)

Scope: findings in `review-rubric.md`, `review-accessibility.md` and `review-cold-read.md` that concern EXPERIENCE.md, resolved under the binding decisions D1 to D9 in `.working/review-fix-decisions.md`. Only EXPERIENCE.md and this log were edited. Verified app facts are in `.working/verified-facts.md` (one line each with file:line). Status tags: FIXED, DECLINED (with reason), DESIGN (owned by DESIGN.md, EXPERIENCE only refers to it).

File: 845 lines before, 1034 after (132 KB to 174 KB). The growth is the four sheets and the notice (D4), the Sheets and Notices section, the new Component Patterns rows (D3), the date and time table, the per-screen anatomy of the 10 not-buildable screens, the accessibility rules and the third logic list. Duplicated visual text (tab bar, imagery, identity table, status tokens, accent map, icon mirror list) was replaced by references to DESIGN.

## Decisions applied, and where decisions and evidence differed
- D1 one danger rule: FIXED in Foundation (status table), MA-02, MA-03, MA-05, MA-11, MA-14, MA-25 (N-05 danger), Payments (Flagged is danger; Initiate errors stay warning because a request that could not start is not a refusal), Flow 21. Bell badge is neutral (DESIGN `bell-badge`). A suspended gym stays neutral; a suspended membership is danger. `[ASSUMPTION]` D1 lists "unknown payment" among the warning-toned items but DESIGN's timeline keeps the unknown node info blue and both files agreed on that; EXPERIENCE keeps info and says "never red", which satisfies the intent. Decide if you want it amber.
- D2 day strip: FIXED (Component Patterns `day-strip`, MA-16).
- D3 components: FIXED (rows for `switch`, `option-row`, `step-progress`, `button-compact`, `day-strip`, the four overlay components, `timeline`; names identical to DESIGN).
- D4 sheets and notice: FIXED (new section "Sheets and Notices"). Facts verified in code, so the shield rule, notice layout, log fields and front-desk text are the app's own. Two corrections the code forced: the first-open notice is a full-height body, not a sheet; the Log entry has no date field.
  - Own-rank choice: the own rank is its own block above the list at `hero-numeral`; the rank column in list rows widens to 40 so three digits fit (DESIGN agrees). Both options in D4 are therefore satisfied for the row; the 48 pt numeral never has to fit a column.
  - Timeline steps: "Request sent", "Approve on your phone", "Confirmed", per phase table in Payments.
- D5 split: FIXED (11 table untouched; follow-up table has 7 rows, third list added, every inline `needs a logic change` carries `(revamp)` or `(follow-up)`; Flow 21, MA-04, MA-10, MA-25, MA-30, MA-17, Responsive (dot), State Patterns and the Flow 23 table were rewritten to say what ships).
- D6 accessibility: FIXED, see the A-list below. One computed correction to D6: the scanner title scrim at 40% black computes to 2.85:1 against a white wall, so EXPERIENCE (and DESIGN) use the existing 65% `scanner-scrim` (7.00:1).
- D7: FIXED for Home hero order, close position (end edge in LTR), MA-15 dominant, goal pill 404 (the code's own threshold), gates (platform accent; MA-31 primary Check again, MA-32 Log out only), archetype names (DESIGN's), Android calendar hit exception (named), streak unit (weeks, verified), date and time patterns (Voice and Tone), frontmatter (`name`, master PRD, same path form), duplicated specs (one owner each). The "How tokens resolve" note is DESIGN's.
- D8 distinct structure: FIXED for MA-01 (large rows), MA-06 (goal grid) and MA-07 (experience ladder), MA-31 (diagram), MA-32 (glyph, statement, gym anchor), MA-21 (hero tile), MA-24 (hero block, plain blocks, one comeback card), MA-09 (plain blocks, lists named), lists (title plus summary line). Note: the decisions file swaps the IDs of D8's first and third bullets; applied by content (MA-06 is Goal and MA-07 is Experience in the route table).
- D9: the memlog append is not done here (instruction limited edits to EXPERIENCE.md and this log); the parent should append the new decisions. No HTML mocks, status stays draft, 11-item table untouched.

## Rubric findings
- Flow 21 narrates follow-up states (medium): FIXED. Retitled to the phases that exist; Case B is "not approved" (danger), Case C "slow operator" (the 45 s line); a follow-up variant paragraph keeps the proposed narrative.
- Flow 24 vs MA-09 (medium): FIXED (chip inside the hero; accent roles "primary actions, selection, progress").
- Flows 2, 8, 16, 20, 23 lack a failure path (low): FIXED, one Failure line each (Flow 24 also got one).
- UJ-2 "Later" paragraph and "interim guard" (low): FIXED. Steps 7 and 8; "Fallback if it slips".
- Flow titles and PRD UJ titles, Amara/Amina, Flow 23 deviation (low): FIXED for the PRD titles and the English/French versus three-language sentence. DECLINED: Amara and Amina stay (legacy flows are mirrored verbatim from the old spine).
- Theme shorthand and `-ar` resolution (medium): DESIGN.
- Glyphs gift, pause, trash, badge table (medium): DESIGN (EXPERIENCE uses `gift`, `pause`, `trash` in MA-09/MA-32/MA-28 and expects them).
- Switch spec (counted under C1): FIXED on the behaviour side; visuals DESIGN.
- Literals, units, control-height tokens (low): DESIGN. Avatar 96 (low): DESIGN adds `avatar.size-onboarding`; EXPERIENCE uses the onboarding size.
- Option-row and goal-option checks (low): FIXED (check glyph on every selected option, goal pill and the "current goal"); the accent-on-wash colour rule is DESIGN.
- Frontmatter extension keys, tertiary on accent-muted (low): DESIGN.
- C1 components with no spec (high): FIXED on the EXPERIENCE side (rows for switch, option-row, step-progress, button-compact, day-strip; day strip made one thing in both files).
- C2 component names (medium): FIXED. Renamed to DESIGN's (status chip, button set, stat numeral, input, avatar, back-control, scanner-viewfinder with overlays, loyalty-progress); one behaviour row added for every DESIGN-only component; Screen frame and Numeral stay as labelled "behaviour only"; Language row removed.
- C3 Tile versus language row (medium): FIXED (MA-01 option-row; Tile limited to the badge shelf and generic surface; Profile language is a segmented control).
- C4 hero module scope (medium): FIXED (MA-09 only; every other dominant numeral is a type-only block).
- C5 four sheets (medium): FIXED.
- State gaps: permission-denied in MA-12 and MA-15 and the OS push-permission state (low) FIXED; MA-09 empty cases (low) FIXED; the MA-31/MA-32 offline row (low) FIXED by splitting it.
- Dangling "change log" (medium): FIXED (both references replaced; open needs are in `.memlog.md`, logic items in "Needs a logic change").
- Gymnation and Mobbin paths (low): FIXED (sources and Inspiration). Contrast scripts only in `.working/` (low): DESIGN. "Spines win over .working" (low): FIXED in sources.
- Duplicated specs (medium): FIXED (tab bar, imagery, identity table, status tokens, accent map, mirror list now cite DESIGN; process-history phrases removed).
- Migration material in the spine (low): FIXED by labelling the Flow 23 QA table "reference, not contract"; the 30-row hard-coded colours table is DESIGN's.
- "Assumptions at a glance" stale (low): FIXED (regenerated, grouped).
- Archetype vocabulary (medium): FIXED (DESIGN's names; MA-04, MA-13, MA-14, MA-27, MA-23 and MA-29 mapping noted in the preamble; DESIGN's table should add MA-04, MA-13, MA-14, MA-18, MA-23, MA-27, MA-29 explicitly).
- Master PRD IDs not in sources (medium): FIXED.
- MA-15 dominant (medium): FIXED (the line is dominant; numeral is its value).
- Status vocabulary in the PRD glossary (low): DECLINED. It needs a PRD amendment already planned at the epics step; this file does not edit the PRD.
- `{planning_artifacts}` placeholders and missing old DESIGN and audit sources (low): FIXED.
- Logic-change IDs LC-01 to LF-06 (low): DECLINED. D9 forbids altering the 11-item table, and the inline tags cite items by name plus `(revamp)` or `(follow-up)`.
- Red rule contradiction (high): FIXED (see D1).
- Gate accent (medium): FIXED (MA-31 primary in the platform accent).
- Goal pill threshold (low): FIXED (404, the code's value, cited from `lib/weeklyGoalSheet.ts`).
- Calendar Android hit 44 (low): FIXED (named recorded exception on both platforms).
- "Red reserved for an expired membership" at MA-09 (low): FIXED (rewritten to the one rule).
- Line 138 scroll claim (low): FIXED (MA-13, MA-14, MA-17, MA-30 get a plain scroll wrapper as restyle; MA-25 and MA-26 remain the two accepted items).
- Split consistency: payments heading and six mentions (medium) FIXED; Home dot (medium) FIXED ("No dot", DESIGN badge tokens reserved); OTP lockout assumption (low) FIXED; items outside the tables (medium) FIXED by the third list; Flow 19 interim guard (low) FIXED.
- `updated` identical in both files (low): DECLINED. The spine format carries a date, and times are in `.memlog.md`.

## Accessibility findings
- A1-1 zero-margin accent targets: DESIGN. EXPERIENCE adds only that `text-tertiary` never carries an essential fact (FIXED).
- A1-2 focus ring: FIXED (`text-primary` 2 pt ring, 2 pt offset, computed 13.35:1 or better; selection is fill plus check).
- A1-3 celebration scrim: FIXED (75% `background` scrim per DESIGN; 9.57:1 light, 16.78:1 dark worst case).
- A1-4 scanner title: FIXED (`scanner-text` over `scanner-scrim`, 7.00:1, light status bar; 40% would be 2.85:1).
- A1-5, A1-6, A1-7: DESIGN.
- A1-8 tab bar translucency: FIXED (opaque bar, Reduce Transparency rule).
- A2-1 font scale: FIXED (AX2 and 200% matrix with the 280 dp width, pass criterion, growth rules).
- A2-2 fixed-height tokens: DESIGN owns the `minHeight` tokens; EXPERIENCE states that heights are minimums and controls grow (FIXED).
- A2-3 130% numeral cap and calendar: FIXED (cap recorded as an exception with the fit rule; calendar grid becomes the day list above 130%).
- A2-4 payment amount overflow: FIXED by reference to DESIGN's fit rule (measured on Barlow by the DESIGN fixer).
- A2-5 tab labels: FIXED (largest-accessibility-size cap, character budget, 200% Android test).
- A2-6 one hit rule: FIXED (larger of visual and 44/48, hit-slop, 8 pt between targets, calendar exception).
- A2-7 one-handed reach: FIXED in part (payment modals are swipe-down dismissible when idle or finished; no extra bottom Close added).
- A3-1 Check In without sight: FIXED for what ships (labels, live announcements, full-frame decode, no auto-dismiss with a screen reader, focus to overlay title, front-desk line); the missing non-camera path is the 7th follow-up item. The "every flow completable" claim is narrowed. The haptic on detect is marked `[ASSUMPTION]`: no success haptic exists in the code today (verified).
- A3-2 roles map: FIXED (table in the Accessibility Floor). A3-3 announcement mechanics: FIXED. A3-4 spoken forms: FIXED. A3-5 timeline states: FIXED (state word per step; follow-up states named). A3-6 language tagging: FIXED. A3-7 gestures: FIXED (Refresh row and action, MA-23 Close and handle label, sheet dismiss action). A3-8 decorative rules: FIXED (roles table). A3-9 calendar labels: FIXED.
- A4-1 first-strong direction: FIXED (Accessibility Floor, Voice, MA-01/MA-32/MA-20 notes). A4-2 Arabic floor: DESIGN (EXPERIENCE says Arabic sizes follow the `-ar` set). A4-3 truncation: FIXED. A4-4 OTP direction: FIXED. A4-5 FCFA in Arabic: FIXED as a recorded owner assumption. A4-6 Western digits: FIXED (reader signs off numerals). A4-7 mirror list: DESIGN (EXPERIENCE cites DESIGN's list).
- A5-1 finite pulses: FIXED. A5-2 toast durations: FIXED (also the session-expired signal moved from a toast to a banner). A5-3 skeleton cycle: FIXED as a rule (full cycle at least 1000 ms; the value is DESIGN's). A5-4 subscribe to Reduce Motion: FIXED.
- A6-1, A6-2: DESIGN. A6-3 selection by border only: FIXED (a check on every selected option).
- A7-1 orientation: FIXED (recorded exception). A7-2 Increase Contrast, Bold Text, Reduce Transparency: FIXED. A7-3 280 dp: FIXED.
- A8-1 validation timing: FIXED (one rule in Interaction Primitives). A8-2 error association: FIXED. A8-3 OTP: (a) one field with a label FIXED; (b) autofill FIXED as an `[ASSUMPTION]` addition (verified: none today); (c) auto-submit only for pasted input DECLINED, because D6 keeps auto-submit on the sixth digit as today; (d) one target FIXED; (e) paste unchanged. A8-4 autofill hints: FIXED as `[ASSUMPTION]`. A8-5 switch label: FIXED. A8-6 country flags: FIXED.
- Unsupported claims list: items 1, 4, 5, 6, 9 FIXED in the Accessibility Floor; 2, 3, 7, 8 DESIGN or recorded as device checks.

## Cold-read findings
- B1 to B5: FIXED (log entry, shield, front-desk, leaderboard notice and own rank, day strip, timeline steps). B6 danger versus warning: FIXED.
- H1 close side FIXED; H2 OTP direction FIXED; H3 Home hero order FIXED (one order, caption per state); H4 hero scope FIXED; H5 MA-15 FIXED; H6 gates FIXED; H7 goal pill FIXED; H8 language row FIXED; H10 section-header casing FIXED (uppercase in Latin on section headers, per DESIGN `label`); H11 missing components FIXED where behavioural (detail row, class row, standing row, calendar legend and day detail, hint line, notice row, exercise row, country picker, 96 avatar by reference); H12 glyphs DESIGN; H13 numeral fit FIXED by reference; H14 stat strip FIXED (streak weeks, weekly goal, badges); H15 streak unit FIXED (weeks, caption "weeks in a row", Voice row corrected); H16 date and time FIXED; H17 items outside the split FIXED (third list); H18 DESIGN timeline "ships" column is DESIGN's; H19 MA-09 anatomy and fold rule FIXED (estimate marked); H20 MA-24 FIXED; H21 class row FIXED; H22 MA-26 row FIXED; H23 History row FIXED; H24 notification row FIXED; H25 overlay layout FIXED; H26 MA-21 FIXED (hero not repeated, no odd cell); H27 goal strings FIXED (quoted from the catalog keys); H28 country picker FIXED.
- M1 centred versus start-aligned FIXED (only MA-04 and MA-20 are centred, with a stated vertical position); M2 branded wait and framed spinner FIXED; M3 MA-08 FIXED; M4 MA-13 FIXED (no "billing" row); M5 MA-05 FIXED; M6 MA-03 FIXED (box arithmetic at 320); M7 MA-12 FIXED; M8 MA-18 FIXED; M9 MA-14 FIXED (rows only when the field exists); M10 MA-28 Delete FIXED (DESIGN's destructive text action); M11 MA-29 FIXED; M12 MA-20 backdrop FIXED (present, scrim, or absent with no layout change); M13 share image in Arabic FIXED; M14 share-image accent FIXED (the gym's own dark-adjusted accent; the token name is DESIGN's); M15 disabled button FIXED; M16 return after restart FIXED; M17 offline table FIXED; M18 sections list convention FIXED (semicolon versus comma rule); M19 RTL decisions FIXED (day strip, occupancy, timeline side, share image).
- L1 physical direction words FIXED; L2 stale notes FIXED; L3 DECLINED (the two route lists match as sets; no reader impact); L4 FIXED; L5 FIXED (control-dominant screens use the title for FR-253); L6 no action; L7 DESIGN; L8 DESIGN; L9 FIXED (16 pt above the tab bar).

## Tokens I referenced that DESIGN must define (all present in DESIGN.md at the time of the final check)
`{components.switch}`, `{components.option-row}`, `{components.step-progress}`, `{components.button-compact}`, `{components.day-strip}`, `{components.sheet-log-entry}`, `{components.sheet-shield}`, `{components.sheet-front-desk}`, `{components.sheet-country-picker}`, `{components.notice-first-open}`, `{components.timeline}` (with the neutral node state for MA-31). Referenced in prose and not as braces, so expected from DESIGN: the `focus-ring` spec, `celebration-scrim`, `avatar.size-onboarding`, glyphs `gift`, `pause`, `trash`, `info`, the `-ar` Arabic essential floor, and the toast duration rule (DESIGN already states it).

## Token resolution check
All `{colors|typography|rounded|spacing|motion|components|icon|elevation}.x` references in EXPERIENCE.md (106 distinct) resolve against the DESIGN.md frontmatter as it stood at the end of this pass (colours through the `-dark`/`-light` shorthand). Placeholders such as `{date}`, `{n}`, `{max}`, `{gym}`, `{phone}`, `{label}`, `{amount}`, `{currency}`, `{count}`, `{time}`, `{min}` and `{current}` are ICU or sentence placeholders, not tokens.

## Unresolved or for the parent
- Memlog append (D9) not done here.
- DESIGN's archetype table should add MA-04, MA-13, MA-14, MA-18, MA-23, MA-27 and MA-29 (Photo viewer) explicitly.
- Owner-visible `[ASSUMPTION]`s added this pass: the Refresh row, the persistent session-expired banner, autofill hints, the OTP warning haptic and the detect haptic, the validation timing rule, the stat strip values, Book as an outline compact button, MA-31 diagram copy, MA-07 and MA-06 descriptions and glyphs, French and Arabic sheet copy (Arabic is a draft for the native reader).
- Items to confirm in code at story time are on the "Unverified existing behaviour" list.
