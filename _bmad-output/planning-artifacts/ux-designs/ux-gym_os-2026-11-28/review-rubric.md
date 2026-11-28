# Spine Pair Review — GymOS member app revamp

Reviewed 2026-11-28: `DESIGN.md` (1066 lines) and `EXPERIENCE.md` (845 lines) against the PRD (FR-252..FR-270, NFR-030..035, UJ-1..3) and the 2026-07-04 spines. Read-only; neither spine was edited. Line citations are to the files as they stand now.

## Overall verdict

This is a strong pair on the mechanical layer. All 136 distinct `{token}` references resolve, every colour role has a hex in both themes, every quoted contrast ratio reproduces, all 31 routes have a block, and the old-spine rules are restored or flagged. It is not yet a clean contract for architecture and story dev, for three reasons:

- The red/danger rule is still two different rules, and DESIGN contradicts itself on it.
- Several components that many screens depend on have no visual spec at all.
- The accepted 11/6 logic-change split has not reached the inline screen text.

No critical findings. The two highs should be settled before epics are cut. The rest is reconciliation work, mostly in EXPERIENCE.

Finding counts: 0 critical, 2 high, 17 medium, 26 low (the C1 to C5 items and the risks section are counted once each).

## 1. Flow coverage — adequate

Checked: UJ-1 to UJ-3 against the Key Flows (header at EXPERIENCE 285 maps UJ-1 to Flow 24, UJ-2 to Flow 19, UJ-3 to Flow 23), plus the FR-named journeys (FR-256 payments, FR-259/260 theme and accent, FR-263 restart, FR-269 owner walk). Each flow was checked for protagonist, numbered steps, climax beat and failure path. Personas Amina, Omar and the owner match the PRD. Every flow has a climax. Flows 1, 3, 19, 21 and 22 have failure paths.

### Findings
- **[medium]** Flow 21 narrates the follow-up payment states as a revamp journey. Case B (EXPERIENCE 368) and its climax ("a slow operator never turns into failed and never invites a second USSD prompt", 369) depend on the timeout, unknown and retry-blocked states. The accepted split defers these to the follow-up (806-838), so the revamp cannot deliver this climax. Today the screen has only the 45 s "Still waiting" line. *Fix:* retitle Flow 21 as follow-up, or cut Case B and the climax to what the revamp ships (pending, still waiting, verified, not approved). Keep the proposed-state narrative in the Payments section.
- **[medium]** Flow 24 contradicts MA-09 and DESIGN. Step 2 (416) puts the status chip "above the hero". MA-09 (580), the hero table and DESIGN 913 all make it the first item inside the hero. Step 2 also says the gym green appears "only on that button and on progress (the ring)". MA-09 has no ring (the ring is MA-24), and the selected tab and focus ring also take the accent (46). *Fix:* align step 2 to MA-09 and say "primary action, selected tab, progress".
- **[low]** Flows 2, 8, 16, 20 and 23 have no failure path. Flow 8 has no failed upload or offline log. Flow 16 has no week-not-met or comeback-card path, which matters for a voice rule built on never scolding. *Fix:* add one "Failure:" line each, as Flows 1 and 3 do.
- **[low]** The UJ-2 edge case (change language later, restart prompt) is an unnumbered "Later:" paragraph (349) with no steps or beat. The paragraph's "interim guard" wording is stale now that onboarding persistence is an accepted in-revamp item. *Fix:* number it as steps 7 to 8, and state the guard as a fallback only.
- **[low]** Name and persona drift. Flow titles are not the PRD's UJ titles, and the old flows use "Amara" while the new ones use "Amina" (easy to conflate). UJ-3's PRD persona walks English and French, while Flow 23 walks three languages (correct per FR-269, but unflagged). *Fix:* add the PRD UJ title in each flow header, and one sentence on the Flow 23 deviation.

## 2. Token completeness — adequate

Checked: a YAML parse of the frontmatter, every `{path}` reference in both files, dark/light parity, hex validity, and a recomputation of every contrast row with `.working/contrast.py` and `tab_bar_check.py`. Also checked which tokens the prose names that the frontmatter lacks.

- **Counts:** 84 colour keys (39 themed roles, each with `-dark` and `-light`, plus 6 theme-invariant), 28 typography styles, 41 components.
- **Parity and hex:** no missing theme pair and no bad hex.
- **References:** 0 unresolved real references in DESIGN (84 distinct) or EXPERIENCE (52 distinct). The three non-token braces in EXPERIENCE are placeholders: `{amount}`, `{currency}` and `{planning_artifacts}`.
- **Contrast:** all quoted ratios reproduce, including text-primary 17.75/15.72, border-strong 3.53/3.22, the status text, fill and on-fill minima (5.22, 4.17, 4.56 dark and 6.03, 4.62, 4.83 light), the tab-bar fixture sweep (0 failures) and the overlay button pairs. Load-bearing combinations are all stated.

### Findings
- **[medium]** Theme shorthand and Arabic mapping are not machine-resolvable. 121 of 131 component colour references use bare roles (`{colors.surface}`), but the frontmatter only has `surface-dark` and `surface-light`. The convention lives in a YAML comment (21-23). A strict resolver, or a script extracting tokens, fails on nearly every component. Likewise, nothing states that `{typography.body}` becomes `body-ar` when Arabic is active (206 and 840 describe the set but give no resolution rule). *Fix:* add a "Token resolution" paragraph at the top of Colors and Typography stating both rules as normative. If the format allows, add a `themes:` key.
- **[medium]** Glyphs used but missing from the Phosphor map (DESIGN 903-909). `gift` (session chip, EXPERIENCE 160 and DESIGN 982), `pause` (MA-32, EXPERIENCE 559) and `trash` (Delete with an icon, 772) are absent. `.working/fix-experience-changes.md` flagged `trash` and `gift` as "tokens needed", and they were never added. The badge glyphs are "re-mapped to the same set" (911) with no table. *Fix:* add the three glyphs and a BadgeCode to glyph table (five rows).
- Switch (counted under C1, not separately): it is used on at least five screens (MA-12 x4 including notifications, MA-19, MA-29) and has no DESIGN spec: no track, thumb or on/off colours, no 3:1 target, no size. See finding C1 below. *Fix:* add a `switch` component with token refs. Off-track on `border-strong` (3:1) is the obvious choice.
- **[low]** Component tokens that hold prose or literals. Prose values: `hero-module.status-chip` (335), `overlay-button.background` and `foreground` (653-654), `scanner-viewfinder.frame-style`, `input.otp-box: 44px by 56px`. Raw literals repeated across components with no spacing token: 52 (button, input, overlay button), 44, 36 and 72. Units mix `px` (frontmatter) with pt, sp and dp (prose). *Fix:* add `control-height: 52px` and `chip-height: 36px`, and state once that all values are React Native density-independent units.
- **[low]** No avatar size for the 96 pt photo circle on MA-05 (EXPERIENCE 511). DESIGN's avatar is 72 or 36. *Fix:* add `avatar.size-onboarding: 96px`, or change MA-05 to 72.
- **[low]** Option-row and goal-option checks. EXPERIENCE gives the selected option rows (MA-06, MA-07) and goal pills a check (521, 530, 708, 713). DESIGN's goal-option has none. The rule "nothing accent-coloured on `accent-muted`" (813) fails for an accent-coloured check on the wash (light 2.65). *Fix:* specify the check glyph in `text-primary` and add it to `goal-option`. The same applies to the leaderboard "You" tag.
- **[low]** Frontmatter keys `elevation`, `motion` and `icon` sit outside the spec's key list (design-md-spec.md 11-19). They are reasonable extensions but unflagged. *Fix:* one comment line saying they are product extensions.
- **[low]** Contrast of `text-primary` on `accent-muted` is only stated for the platform accent (12.18 dark, 12.51 light). Under a gym accent the wash differs. 14% of any colour cannot reach the failing region, so it is safe, but it is not stated. *Fix:* add one sentence, or one fixture-sweep row.

## 3. Component coverage — thin

Checked: all 41 DESIGN component tokens and bold-headed Components paragraphs, the EXPERIENCE Component Patterns table (30 rows), and every component named in the 31 screen blocks.

### Findings
- **[high] C1.** Components used across many screens have no visual spec in DESIGN. A dev will invent them, which is what FR-254 and the owner's "every screen looks the same" complaint exist to prevent.
  - Switch row (see above).
  - Selection option row (MA-01 language rows at `headline`, MA-06 and MA-07 option rows with a "filled check at the end edge"). DESIGN only has `tile` (language) and `goal-option` (pill).
  - Step progress ("segmented progress at top", MA-05 to MA-08; DESIGN names it only in the archetype table at 861).
  - Compact button (Book, Cancel and Mark complete at 44 pt hit, radius `control`, EXPERIENCE 624 and 718). DESIGN's button set has one 52-high size.
  - Day strip of jump anchors (MA-16, 623). DESIGN calls it a "week strip (segmented)" (858), which is a different control with different behaviour.

  *Fix:* add rows to DESIGN Components and frontmatter for `switch`, `option-row`, `step-progress`, `button-compact` and `day-strip`. Make the MA-16 control one thing in both files.
- **[medium] C2.** Component names differ across the two files and some patterns have no counterpart.
  - Name pairs that differ: Status badge or "status pill" (EXPERIENCE 149, 654) against Status chip (DESIGN); Primary button against Button set; Stat strip against Stat numeral; Phone and code inputs against Input; Avatar placeholder against Avatar; Back control against Back and close control; Result overlay against Scanner viewfinder with overlay table; Loyalty progress against Loyalty segments.
  - DESIGN components with no EXPERIENCE Component Patterns row: Notice card and comeback card, Month bar, Weight chart, Scanner viewfinder, Timeline (it lives in State Patterns), Tab bar (Responsive only), Occupancy meter, Notification icon, Bell badge, Overlay button, Launch mark, Share image, Badge tile.
  - EXPERIENCE patterns with no DESIGN counterpart: Screen frame, Numeral, Language row.

  *Fix:* make DESIGN's names canonical and rename in EXPERIENCE. Add one short behavioural row per DESIGN-only component, or a one-line "behaviour is in MA-xx" pointer.
- **[medium] C3.** The Tile and language choice conflict. DESIGN (701, 921) says the language choice is a Tile and goal options are pills. EXPERIENCE says Tile is for "badge shelf, goal options" (144) while MA-01 uses three rows and the Profile language control is a segmented control (146, 164). Three different controls are described for one choice. *Fix:* decide row or tile for MA-01, and fix the Tile row to "badge shelf only".
- **[medium] C4.** Hero module scope. EXPERIENCE lists it on Home, Streak, payments and celebration (139). DESIGN defines it as one raised `xl` card with a notch, "one per screen", described on Home, and celebration has `card: none` (988). The Streak and payment "hero" and "amount hero" may be the same chrome or only a type block. *Fix:* state which screens use the module chrome and which use a type-only dominant block.
- **[medium] C5.** Four overlay sheets are listed as "specified inside their host" (EXPERIENCE 95) but are not. The Log entry sheet (MA-15, MA-12, MA-27) has no fields, validation, offline-queue behaviour or photo states. The Shield explainer sheet (MA-24) and the front-desk info sheet (MA-09, and the fallback at 239) have no content rules. The leaderboard first-open notice has no choice labels beyond "choices". *Fix:* add a short block each, or mark them "unchanged from today" with the existing keys named.

## 4. State coverage — adequate

Walked all 31 routes. Counts match: 5 tabs, 9 onboarding screens (MA-01 to MA-08 plus MA-27), 2 gates and 15 stack screens equal 31 IA rows and 31 per-screen blocks in IA order. Every block has a States line. State Patterns plus the suspended/offline matrix (187-210) cover offline and suspended per screen. The payment phases table and the leaderboard, calendar and celebration variants are covered. Cold-load is covered by the Launch resolve row.

### Findings
- **[low]** Permission-denied is stated globally (183) but not in the MA-12 and MA-15 States lines, although both reach the photo picker. MA-12's notification switches have no state for OS push permission denied (the PRD and State Patterns settle only the "no priming" dialog). *Fix:* add one clause to each States line.
- **[low]** MA-09 States omit the empty cases for Upcoming classes and the workout row, which are listed as sections. *Fix:* add "absent when none" (or the empty line).
- **[low]** The suspended/offline table row "MA-31, MA-32" (210) says "Check again shows the 'couldn't check' note". MA-32 has no Check again (560). *Fix:* split the row.
- Note (no defect): no screen block names a focus state (keyboard or screen-reader focus on arrival). The Accessibility Floor covers focus order and "focus lands on the title" globally (268). This is adequate for a phone-only app, so it is noted but not a defect. The Log entry sheet (C5) is the one real state hole.

## 5. Visual reference coverage — adequate (spine-only)

Files: `imports/` is empty. There is no `mockups/` or `wireframes/` (owner rule). `.working/` holds 14 files: accent_test.py, contrast.py and tab_bar_check.py; design-brief, existing-spines-extract, foundations, fix-design-changes and fix-experience-changes; references-mobbin-2; and four screens-*.md survey files. Sources frontmatter references `.working/` sensibly. The spines name no mocks they do not have, which is consistent with the owner rule.

### Findings
- **[medium]** Dangling "change log". EXPERIENCE 18 ("see the list of needed tokens in the change log") and 101 ("raised in the change log, not promised") point to a section that does not exist. The only candidate is `.working/fix-experience-changes.md`, which neither spine links. The open item at 101 is therefore not tracked anywhere a consumer would look. *Fix:* replace both with a pointer to the Needs-a-logic-change table (after adding the missing rows, see section 8) and to the glyph additions.
- **[low]** The Gymnation kit (six PNGs in `ux-gym_os-2026-07-04/imports/`) and Mobbin pass 2 are cited by name (DESIGN 716, 819, 927; EXPERIENCE 454-455, 598) with no path. *Fix:* give the paths once, in sources or in Inspiration.
- **[low]** The three contrast scripts exist only in `.working/` (scratch), yet DESIGN cites them as the proof of every ratio (19, 782). *Fix:* promote them next to the spines (as the skill does for `.working/` keepers), or say they are reproducible from the frontmatter.
- **[low]** There is no "the spines win over `.working/`" statement. `.working/screens-*.md` carry per-screen survey detail that EXPERIENCE sources but does not link.

## 6. Bloat and overspecification — thin

DESIGN is 85 KB and EXPERIENCE 132 KB. Most substance is load-bearing. The weight is in duplication and process residue, and the duplication has already produced the drift in sections 3 and 7.

### Findings
- **[medium]** The same spec is stated twice, and the two copies have diverged.
  - Tab bar: DESIGN 965-970 against EXPERIENCE 429-431 and 444 (the badge contradiction is in section 8).
  - Imagery list: DESIGN 1029-1040 against EXPERIENCE 176 and 450.
  - Gym-identity table: DESIGN 869-879 against EXPERIENCE 33-43.
  - Status semantics: DESIGN 733-746 against EXPERIENCE 47-54 (the red rule).
  - Accent role map: DESIGN 696-706 against EXPERIENCE 46.

  *Fix:* give each fact one owner (DESIGN for tokens, treatments and the identity table; EXPERIENCE for behaviour) and have the other file cite it by name only.
- **[low]** Process history in a contract: "the earlier draft put it above the module" (913), "the first draft" (814, 966), "this follows EXPERIENCE" (913, 937), "DESIGN's spec now draws them" (EXPERIENCE 602), and the whole "Failures found during computation" paragraph (810-815). A consumer reading the final spine does not need this. *Fix:* move to `.memlog.md` and the reconcile docs, keeping only the surviving rule ("nothing accent-coloured on accent-muted").
- **[low]** Migration material sits inside the design spine. The 30-row "Hard-coded colours today" table (750-780) and the file and hex trivia are architecture or migration input. They are useful, but EXPERIENCE's Screen Migration Notes is the natural home. Flow 23's QA-kit script table (392-410) is a QA runbook. Screen Migration Notes carries line counts. *Fix:* relocate, or label "reference, not contract".
- **[low]** "Assumptions at a glance" (841-845) repeats inline tags and is stale. It still lists the payment 120 s and 300 s thresholds as decisions to take, and the narrow-red conflict as open. *Fix:* regenerate from the current tags, or drop it.
- Not bloat, kept: per-screen "Must not break" lines. They carry code identifiers but are exactly what story dev needs.

## 7. Inheritance discipline — adequate

Passes: `sources` in both files resolve to existing files (PRD, research docs, audit, old spines, `.working/`, reconcile docs). Token references resolve. MA-01 to MA-32 is a stable scheme (MA-22 reserved and explained, 94-95). N-01 to N-08 is identical in both files. Old rules are restored or flagged with `[NOTE FOR UX]` (Monday-first week, 14 sp floor, narrow red, offline banner, session-expired, guest handling). FR and NFR numbers cited match the PRD.

### Findings
- **[medium]** Archetype vocabulary differs between the files.
  - DESIGN has 12 archetypes (860-867). EXPERIENCE (465) lists 9 and then uses others ad hoc: "Centred notice", "Photo viewer", "Divided list", "Amount plus status", "Single-question sheet".
  - Per-screen mismatches: MA-15 (DESIGN "Weight line", EXPERIENCE "Numeral-hero"), MA-21 ("Badge shelf" against "Numeral-hero"), MA-19 (DESIGN groups it under Numeral hero, EXPERIENCE says Divided list), MA-04, MA-31 and MA-32 ("Gate" against "Centred notice"), MA-13 (listed under list screens in DESIGN, "Hero-and-stack" in EXPERIENCE), and MA-18 and MA-29 (not in DESIGN's table).

  *Fix:* one shared archetype list, with each screen's archetype read from DESIGN's table.
- **[medium]** The master PRD IDs EXPERIENCE cites (FR-148, FR-155, FR-195, FR-225, FR-228, NFR-006, NFR-027, NFR-028, as in 567, 667, 740) are not in either `sources`. Only the new companion PRD is. *Fix:* add `prd-gym_os-2026-06-20/prd.md` to both `sources`.
- **[medium]** The MA-15 dominant element and style differ. DESIGN says the current weight numeral at `display-numeral` with the line under it (864). EXPERIENCE says the weight line is dominant and the numeral is its caption at `hero-numeral` (762). *Fix:* pick one. The 762 version, with the DESIGN archetype row corrected, matches the FR-253 coverage list.
- **[low]** Status vocabulary: the PRD glossary names five status colours including "action-required". The spines have six (adding neutral) and the token is `status-action`. DESIGN says so at 686 but the PRD glossary is not updated. *Fix:* one line in the PRD amendment already planned.
- **[low]** EXPERIENCE `sources` uses `{planning_artifacts}` placeholders while DESIGN uses repo-relative paths, and DESIGN mixes two path bases. EXPERIENCE omits the old DESIGN.md and the audit. *Fix:* use the same literal form in both, and add the missing two.
- **[low]** The logic-change items have no IDs, so stories cannot cite "item 3" stably. *Fix:* number the 17 (for example LC-01 to LC-11 in the revamp, LF-01 to LF-06 follow-up) and have inline tags use them.

## 8. Shape fit — strong

DESIGN body order is correct (Brand & Style, Colors, Typography, Layout & Spacing, Elevation & Depth, Shapes, Components, Imagery, Do's and Don'ts). The one invented section (Imagery) is placed sensibly and earns its place against FR-266. Motion and Icons sit inside Components. EXPERIENCE has all eight defaults plus both triggered sections (Inspiration, Responsive & Platform). It adds four invented sections:
- Per-screen Specs and Needs a logic change earn their place.
- Screen Migration Notes is useful for the architecture consumer.
- Assumptions at a glance does not (see section 6).

Frontmatter: DESIGN has name, description, title, status, created, updated, supersedes and sources. EXPERIENCE has title, status, created, updated, supersedes and sources, and lacks `name` (the example spine has one, low impact). Both are `status: draft`, which fits a spine awaiting owner review. See section 7 for the sources defects.

### Findings
- Order note (no defect): Imagery sits between Components and Do's and Don'ts, which is fine, but DESIGN's final `[NOTE FOR UX]` open-items paragraph (1066) lives after the Do's table. *Fix:* leave, or fold into Do's. No action needed.

## Specific risks

### (a) Contradictions between DESIGN and EXPERIENCE

- **[high] Red/danger rule.** The two files differ, and DESIGN contradicts itself.
  - EXPERIENCE (50) keeps the old narrow rule: red only for expired, denied and destructive. Load errors, form errors, payment "not approved" and N-05 are warning-toned.
  - DESIGN (739, 744) widens red to hard failure and field errors, but also says load errors are warning (744). Its own frontmatter and prose then draw the error-face glyph in `status-danger-text` (641, 1004: "Red here is the widened danger rule"). That is a self-contradiction.
  - `.memlog.md` (decision of the EXPERIENCE fix pass) records "Red reconciled ... DESIGN edited to match EXPERIENCE". Neither file shows that.
  - Components affected: `error-face.glyph-color`, `input.border-error`, `timeline.node-failure`, N-05 and the payment flagged chip.
  - Also in neither list: `bell-badge` uses `status-danger-fill` for an unread count (665).
  - DESIGN's danger row still lists "suspended" (739) although a suspended gym is neutral (948).

  *Fix:* the owner decides once, and both files are rewritten to the same rule. The lowest-risk option is the one DESIGN names as its own fallback, which is to cut the widening. Then change those four component tokens, give the bell badge an explicit colour (neutral or warning), and delete both "the files differ" notes (EXPERIENCE 50, 154, 156).
- **Status-action violet against info blue: consistent.** Both files agree: violet for session-required and "approve on your phone" (DESIGN 746, 957, 946; EXPERIENCE 52, 223, 612), blue for pending verification, notices and unknown payment (DESIGN 958, EXPERIENCE 51, 237). The hue-change notes agree.
- **12 sp tab-label exception: consistent.** DESIGN 200-205 and 844 against EXPERIENCE 269 and 429. Unit wording differs only (px, sp, pt).
- **Headline 32: values consistent.** Usage drifts slightly: MA-12 puts the member name at `headline` and MA-11 puts the list title at `headline` while the dominant element is the list. FR-253 coverage still resolves (union of the lists is all 31 routes).
- **Button radius 12: consistent.** `control` is used in both files, including the compact Book and Mark complete buttons (EXPERIENCE 624, 718), which still lack a DESIGN spec (C1).
- **[medium]** Gate accent. DESIGN 972 says gates have "no accent fill (no action)". EXPERIENCE MA-31 (568) makes "Check again" the primary button (an accent fill, platform accent). *Fix:* DESIGN should say the primary button on MA-31 uses the platform accent.
- Classes day control (counted under C1): DESIGN "week strip (segmented)" (858) against EXPERIENCE "day strip of jump anchors, not a filter" (623). Folded into C1.
- **[low]** Goal pills wrap at 404 pt (EXPERIENCE 709) against "two rows under 360 wide" (DESIGN 923). *Fix:* pick one threshold (404 is the arithmetic that fits seven 44 pt pills).
- **[low]** Calendar Android hit is 44, not 48 (DESIGN 978), but EXPERIENCE declares the only exception as "below 360 pt wide" (271). *Fix:* name the Android 44 in EXPERIENCE 271.
- **[low]** EXPERIENCE 580 says "red is reserved for an expired membership", which contradicts its own three-use rule at 50.
- **[low]** EXPERIENCE 138 says MA-26, MA-25, MA-14, MA-13, MA-30 and MA-17 "are fixed today" and must scroll. Only MA-25 and MA-26 appear in the logic-change table (824-825). *Fix:* say whether wrapping a ScrollView is presentation work (then 25 and 26 move out of the table) or add all six.

### (b) Consistency with the accepted 11 in-revamp / 6 follow-up split

The split section (806-838) is clean and the counts are right (11 and 6). The inline text has not caught up:

- **[medium]** The Payments section heading (228) says "proposed new states (all needs a logic change)". It does not say they are deferred and not shipped by the revamp. MA-30 and MA-17 notes (683, 686), the offline-table cell (197), DESIGN's button rule (929) and Do's row ("Show an unknown payment result ...", 1054), and Assumptions at a glance (843) all read as if the states ship, or leave a decision open. Flow 21 is the worst case (see section 1). *Fix:* one sentence under the 228 heading ("follow-up, not delivered by the revamp; MA-30 and MA-17 keep today's phases, restyled"), and the same tag on the five other mentions.
- **[medium]** Home status dot. The split says the revamp ships "No dot" (834). EXPERIENCE 444 keeps it as an "optional [ASSUMPTION]", and DESIGN still ships the badge in the tab-bar token list (482-485), the contrast table (804) and the prose (969). *Fix:* mark the badge tokens and prose "follow-up" or remove them from the revamp contract.
- **[low]** OTP lockout dead end (MA-04, 504). The split says "today's behaviour, restyled". The line proposes `[ASSUMPTION: add a visible Try again affordance after a short wait]`, which is a shipped-fix wording. *Fix:* drop the assumption or tag it "follow-up".
- **[medium]** `needs a logic change` items in the screens that are in neither table. The session-expired redirect is "unverified; if it does not exist, it is `needs a logic change`" (101), the launch fallback to Home when offline with a stored session is "a logic change" (172), and the "Language and direction" guard note (259) is partly in. The table intro (20) promises each item is "listed again in the table near the end". *Fix:* add rows for the two items (as in-revamp or follow-up, per owner), or reword the intro.
- **[low]** Flow 19's "interim guard" (343, 349) describes onboarding persistence as undelivered, but it is now an accepted in-revamp item. The wording is a fallback, which is fine, but it reads as the plan. *Fix:* label it "fallback if the item slips".
- Checked and consistent with the split: camera hardware failure (618), push deep link (701), global offline signal (150, 179), decimal separator (552, 766), gym name on gates (39, 568), Arabic notification templates (703), theme store, accent contrast (273), restart-block while paying (259, 349), workout-plan and notifications scroll (700, 718).

### (c) Frontmatter completeness

- **DESIGN:** complete. Every `sources` entry resolves, and `supersedes` resolves.
- **EXPERIENCE:** complete except that it has no `name`, and the sources defects are in section 7. `updated` is the same date in both files although EXPERIENCE changed after DESIGN (the owner split came in later). Add times, or a one-line DESIGN revision note that it has not seen the 11/6 split.

## Mechanical notes

- **Token check:** a YAML parse of the DESIGN frontmatter (84 colour keys, 28 typography styles, 41 components). 0 unresolved real `{refs}` in either file after allowing for the theme shorthand. Prose short forms at DESIGN 686 (`colors.accent`, `motion.base`, `typography.display`) are deliberate aliases and are listed there.
- **Contrast recomputed independently** from the frontmatter hex values, and matched: dark and light text-primary, secondary, tertiary and border-strong minima, status text/fill/on-fill/tint minima, the tab-bar and overlay pairs, the toast, the disabled label (4.68, 5.74), the 10-colour accent fixture (`accent_test.py`, 0 failures in `tab_bar_check.py`), and the stated failures (light accent-text on accent-muted 4.01, accent-fill on accent-muted 2.65). One gap not stated: neutral status fill on `surface-raised` in dark is 3.14 (passes 3:1, quoted only against background at 4.17).
- **Routes:** 31 IA rows, 31 per-screen blocks, in IA order. IDs MA-01 to MA-32 with MA-22 reserved.
- **Logic-change tags:** 11 + 6 split verified. 59 `[ASSUMPTION]` tags in EXPERIENCE and 23 in DESIGN are acknowledged by convention and not counted as defects. Only the inconsistent ones above are listed.
- **Gaps in `.working/fix-experience-changes.md` "Tokens needed" that were never applied to DESIGN:** `trash`, `gift` (section 2).
