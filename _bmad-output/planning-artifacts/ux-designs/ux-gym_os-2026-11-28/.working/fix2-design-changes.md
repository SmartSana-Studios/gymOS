# DESIGN.md second fix pass (2026-11-28): change log

Inputs: review-rubric.md, review-accessibility.md, review-cold-read.md, .working/review-fix-decisions.md (D1 to D9, wins on conflict). Result: DESIGN.md 1066 to 1298 lines (the growth is the nine required components plus the country picker, row anatomies, the timeline phase table, the measured contrast rows and the system-settings rules; duplicated and process-history text was cut). Checks run: YAML parse, 93 distinct `{token}` references all resolve, 40 colour roles all have dark and light hex, 6 theme-invariant colours, all hex valid.

Rubric findings that have no ID are cited by section and a short name.

## Fixed in DESIGN.md

### Rubric
- C1 (high): added frontmatter components and Components specs for `switch`, `option-row` (row, ladder, grid variants), `step-progress`, `button-compact`, `day-strip`. Day strip is one jump control (D2) and "week strip (segmented)" is gone.
- C2: DESIGN names kept canonical; added specs or rows so each DESIGN-only component has a counterpart to point at (row anatomies table, sheets). EXPERIENCE does the renames (see the handoff list).
- C3: Tile is badge shelf only; MA-01 is `option-row` row variant; goal choice on MA-06 is the grid variant; goal pills (`goal-option`) are MA-23 only.
- C4: hero-module chrome is Home only; MA-24, MA-19, MA-14, MA-17, MA-30, MA-04 use a type block with no container.
- C5: `sheet-log-entry`, `sheet-shield`, `sheet-front-desk`, `notice-first-open` (plus `sheet-country-picker`) specified with anatomy, states and tokens.
- Token resolution (medium): "How tokens resolve (normative)" at the top of Colors and Typography; comment in the frontmatter.
- Glyphs (medium): `gift`, `pause`, `trash`, `trophy` added; BadgeCode to glyph table (five rows).
- Component prose and literals (low): added `control-height`, `chip-height`, `option-row-height`, `touch-gap`; `height` renamed `min-height` (D6); units sentence in Layout.
- avatar 96 (low): `avatar.size-onboarding`.
- Option-row and goal-option check (low): `selected-mark` in `text-primary`; the same for the leaderboard "You" tag.
- Extension keys (low): comment line in the frontmatter.
- `text-primary` on `accent-muted` under a gym accent (low): computed worst case 8.56 dark, 10.41 light, stated.
- Gymnation kit and Mobbin paths (low): kit folder in `sources`; the Mobbin pass is `.working/references-mobbin-2.md`.
- "Spines win over `.working/`" (low): one clause in `sources`.
- Process history (low): removed "earlier draft", "first draft", "this follows EXPERIENCE" wording and the "Failures found" paragraph (kept the surviving rules under "Rules that come out of the computation").
- Migration table (low): labelled "Migration reference, not part of the contract"; the bell-badge row corrected.
- Archetype vocabulary (medium): one table of 17 archetypes covering all 31 routes (MA-18, MA-29, MA-13, MA-08, MA-27, MA-23 added).
- Master PRD sources (medium): `prd-gym_os-2026-06-20/prd.md` added.
- MA-15 dominant (medium): weight line dominates, current weight is `hero-numeral` as its caption.
- Red/danger rule (high): one rule in Colors (D1); error-face glyph is warning; bell badge is `inverse-surface`/`inverse-text`; timeline failure, N-05 and field error stay danger; "suspended" in the danger row means the member's own status, a suspended gym stays neutral; Do's row rewritten; "narrow" and "hard failure" removed.
- Gate accent (medium): gates use the platform accent; MA-31 has `button-primary` "Check again", MA-32 none.
- Goal pill threshold (low): 404 (`goal-option.one-row-min-width`), the app's own value.
- Calendar Android hit (low): recorded as an exception on both platforms in DESIGN (EXPERIENCE names it).
- Split consistency (medium): timeline unknown and blocked nodes marked follow-up (frontmatter comments and a "Ships" column), button rule marked "Proposed, follow-up", Do's row marked, tab-bar badge tokens "reserved for the follow-up" with the dot not shipped.
- Duplicated specs (medium): process text and the tab-bar restatement tightened; DESIGN is the owner of tab bar visuals, imagery, gym identity and status semantics (EXPERIENCE to cite by name).
- Contrast gap (low): neutral fill on `surface-raised` not added (informational); occupancy and switch rows added.

### Accessibility
- A1-2 focus ring: `focus-ring` in `text-primary`, 2 pt with 2 pt offset (13.35 or more); selection is fill plus check.
- A1-3 celebration: 75% `celebration-scrim` (new colour pair, dark `rgba(10,15,23,0.75)`, light `rgba(250,250,247,0.75)`); text 16.78 dark, 9.57 light over the brightest duotone pixel, 8.11 and 15.87 over pure white.
- A1-4 scanner title: title row on `scanner-scrim` in `scanner-text`, light status bar in both themes, 7.00. Deviation from D6: the 40% scrim computes to 2.85 and fails; the existing 65% scrim is used, no new token.
- A1-5 brackets: straddle the scrim edge.
- A1-6 tertiary on muted: rule widened to "only `text-primary` on `accent-muted`" (also `text-secondary` falls to 3.70 in dark under a white gym accent).
- A1-7 occupancy: filled segments `text-primary` (15.30 and 14.37; filled against empty 3.78 and 4.47).
- A1-8 tab bar: opaque, no blur `[ASSUMPTION]`; figures hold for the opaque bar; iOS 26 glass check noted.
- A2-1 font scale: 200% target, test matrix (AX2, Android 200%, Display Size largest), "+2 steps" removed.
- A2-2 heights: all `min-height`; segmented control stacks above 130%.
- A2-3 calendar numeral cap: 130%, then the month shows as the day list (EXPERIENCE owns the behaviour).
- A2-4 amount fit rule: one rule in Typography Rules, measured on Barlow 800 (widest digit 0.624 em, separator 0.265, "FCFA" 2.42); unit in `heading`, inline or below.
- A2-5 tab labels: capped at the largest accessibility size; budget 8 Latin or 7 Arabic characters; test at 200% on a 360 Android bar.
- A2-6 hit rule: max(visual, 44 or 48) via `hitSlop`, 8 between targets; calendar the recorded exception.
- A3-1 (DESIGN part): viewfinder label, live-region announcements and detect haptic stated in the scanner spec; strings and roles are EXPERIENCE's; the non-visual check-in route is named as a follow-up.
- A3-7 (DESIGN part): visible Refresh in the title-row menu or inline "Try again"; every sheet has a Close and a labelled grabber.
- A4-1 mixed direction: first-strong rule for gym- and member-authored strings (Typography).
- A4-2 Arabic floor: `body-small-ar`, `body-small-strong-ar`, `label-ar` 15; `caption-ar` and `tab-label-ar` 14; line heights are minimums for the Naskh fallback.
- A4-3 truncation: one rule (Typography Rules).
- A4-4 OTP direction: boxes fill left to right in every language.
- A4-7 mirroring: added `clock-counter-clockwise`, `arrows-clockwise` (no mirror) and the ring note.
- A5-1 pulses: at most three cycles or 5 s, then static (Motion; `motion.pulse-limit`).
- A5-2 auto-dismiss: toast is max(5 s, 0.4 s per word), pauses on touch; success overlay stays until tapped with a screen reader; actionable messages are banners.
- A5-3 skeleton: full cycle 1200 ms (`duration-skeleton`).
- A5-4 reduce motion re-read on change.
- A6-1 clock glyph 12 pt (`glyph-clock`). A6-2 pending outline 2 pt dashed. A6-3 check on every selected option, tile and goal option.
- A7-1 orientation: portrait recorded as a deliberate exception to WCAG 1.3.4 `[ASSUMPTION]`.
- A7-2 system settings: Increase Contrast, high-contrast text, Bold Text, Reduce Transparency rules.
- A7-3 width matrix: 280 added.
- A8-1 (DESIGN part): disabled button gets a `border-strong` outline and its reason stays visible; the timing rule is EXPERIENCE's.
- A8-3 (DESIGN part): the OTP row is one target, boxes 44 minimum.

### Cold read
- B1, B2, B3 (visual part), B4, B5, B6: sheets, notice, own-rank (rank column 40 wide, the 48 numeral lives in a standing block above the list), day strip, timeline step names and phase table, one red rule.
- H1 (close at the end of the title row, back at the start), H2, H3 (hero order as MA-09, unit caption, fold rule), H4, H5, H6, H7 (404), H8, H10 (uppercase on section headers and stat captions only), H11 (option row, step progress, 96 avatar, label and value row, class row, standing row, calendar summary, legend and day detail, hint line, featured badge tile, country picker), H12 (glyphs), H13 (fit rule), H14 (plan cell in `heading`), H15 (streak counts weeks; caption "weeks in a row"), H18 (Ships column), H19 (Home containers and fold rule), H20 to H26 (row anatomies; calendar parts), H28 (country picker).
- M1 (alignment rule), M2 (branded wait is the launch mark, photo spinner), M10 (destructive text action), M12 (backdrop fallback), M13 and M14 (share image direction and accent), M15 (disabled button), M19 (day-strip and occupancy RTL), L7 (session chip foregrounds), cold-read check 10 (distinct structures per D8, in the archetype table).
- M7 icon rule on settings rows: DESIGN says icons only where a spec names one.

## Declined (with reason)
- A1-1 raise the accent-algorithm targets to 3.15 and 4.65: NFR-031 sets the floors at 3:1 and 4.5:1; raising them moves the platform accent and every computed example, tab-bar and fixture figure that EXPERIENCE also cites. Recorded instead as owner-visible thin headroom (3.05, 4.52, 4.60) with a bright-sun device check, and `text-tertiary` is barred from essential facts.
- Rubric low "prose values in component tokens" (overlay-button, hero anatomy, scanner frame-style, switch size): they describe a role or a platform value that cannot be one token.
- Rubric low "promote the contrast scripts": they are reproducible from the frontmatter with `uv run python`, and `.working/` is the sanctioned place; no move.
- Rubric low "relocate the hard-coded colour table": labelled as a migration reference in place, because EXPERIENCE's Screen Migration Notes belongs to the other fixer.
- Rubric low "`updated` timestamps": both files stay 2026-11-28; the memlog carries the order.
- A4-5 (FCFA in Arabic) and A4-6 (Eastern digits): decided or owner decisions, no DESIGN change.
- H27 (MA-23 strings in code): not visual.
- L8, L9 (notch name, instruction-line distance): cosmetic; the instruction line sits above the bottom safe area.

## Owned by EXPERIENCE (not in DESIGN)
- Rubric section 1 (Flows 21, 24, 2/8/16/20/23 failure lines, UJ-2 steps, names), section 4 states clauses (MA-12, MA-15, MA-09 empties, MA-31/32 row), section 5 dangling "change log" (two lines), section 6 Assumptions at a glance and migration relocation, section 7 `name`, sources form, LC IDs, status vocabulary line, EXPERIENCE 138 scroll note, 580 red wording, 271 Android 44.
- Accessibility A3-2 roles, A3-3 announcements and focus, A3-4 spoken forms, A3-5 state words, A3-6 language tags, A3-8 decorative rules, A3-9 calendar labels, A2-7 payment modal dismissal, A5-2 session-expired banner, A8-1 timing rule, A8-2 error association, A8-3 OTP semantics and autofill, A8-4, A8-5, A8-6.
- Cold read H9 (pointer), H16 date patterns, H17 items outside the split, H27, M3 to M6, M8, M9, M11, M16, M17, M18, L1 to L6, L9.

# For the EXPERIENCE fixer

New or changed component and token names (use exactly):
- Components: `focus-ring`, `switch`, `option-row` (variants row, ladder, grid), `step-progress`, `button-compact` (default outline, `filled` variant at most one per screen, destructive variant), `day-strip`, `sheet-log-entry`, `sheet-shield`, `sheet-front-desk`, `sheet-country-picker` (extra, for MA-02), `notice-first-open` (a full-height opaque body, NOT a sheet; no swipe or scrim dismissal; verified-facts has the code evidence). Also `button-destructive` (outlined) plus a destructive text action (Delete, `trash`, `status-danger-text`) in the Button set.
- Existing DESIGN names that EXPERIENCE should adopt: Status chip (not "status pill" or "status badge"), Button set (primary, secondary, tertiary, destructive, compact), Stat numeral, Input (phone and code), Avatar, Back and close control, Scanner viewfinder with the overlay table and `overlay-button`, Loyalty segments, Timeline, Tab bar, Occupancy meter, Notification icon, Bell badge, Launch mark, Share image, Badge tile, Month bar, Weight chart, Banner, Notice card and comeback card. "Ring card", "calendar panel", "grid card" and "hint line" are not components: use Goal ring, Calendar day cell and the Row anatomies table.
- New tokens: `spacing.control-height` 52, `chip-height` 36, `option-row-height` 64, `touch-gap` 8; `motion.duration-skeleton` 1200ms and `motion.pulse-limit`; colours `celebration-scrim-dark` and `-light`; `rounded` unchanged; `typography.*.maxFontScale`; `avatar.size-onboarding` 96; `goal-option.one-row-min-width` 404; `calendar-day-cell.glyph-clock` 12; `badge-tile.featured-chip-size` 72; `leaderboard-row.rank-column` is now 40 and has `standing-type` (`hero-numeral`); `bell-badge` is `inverse-surface` and `inverse-text`; `error-face.glyph-color` is `status-warning-text`; `occupancy-meter.filled` is `text-primary`; `input.otp-direction` is ltr; `tab-bar.background-style` is opaque.
- Changed Arabic sizes: `body-small-ar`, `body-small-strong-ar`, `label-ar` 15; `caption-ar`, `tab-label-ar` 14.

Facts to match:
- One red rule (D1): see DESIGN Colors, status table. Danger = membership expired or the member suspended; access denied; destructive action and confirmation; payment refused or flagged (failure node, N-05, flagged chip); field validation error. Not red: load error (warning), offline, pending, unknown payment, missed streak, a suspended GYM (neutral). Bell badge is neutral.
- Hero order on Home: status chip, plan name (`body-strong`), one sentence (`body`), numeral (`hero-numeral`) with a `body-small` unit caption, primary action. Hero chrome is Home only; MA-24, MA-19, MA-14, MA-17, MA-30, MA-04 are type blocks with no container. Streak unit is WEEKS ("weeks in a row"); days-left numeral caption "days left".
- Close control at the end of the title row (mirrors), back at the start. OTP boxes fill left to right in every language.
- Gates use the platform accent; MA-31 has `button-primary` "Check again" plus tertiary Log out; MA-32 has a secondary Log out only; MA-31 dominant element is a neutral three-step `timeline`, MA-32 is the `pause` glyph and a `headline` sentence.
- Timeline steps for MA-30 and MA-17: "Request sent", "Approve on your phone", "Confirmed"; absent while Idle; phase table in DESIGN (Sending, Pending, Verified, Not approved, Flagged). Unknown and blocked nodes are follow-up. Tab-bar badge tokens are reserved for the follow-up status dot ("No dot").
- Goal pill breakpoint 404 (one row at or above, otherwise 1 to 4 then 5 to 7). Pill minimum height 44, hit 48 on Android.
- Day strip: seven cells, Monday first (Monday at the start in RTL), weekday over Western date numeral, hit 44 by 48, scroll-synced selection, selected `accent-fill` pill, today ring, past days `text-secondary` and tappable, pinned above the list. Remove "segmented", "selected day" contradictions.
- Shield rule from code: every 4th week in a row earns a Shield, hold up to 2, a missed week is covered automatically, cannot be bought or given; numbers come from the server. The "You hold n of 2" line is `[ASSUMPTION]`.
- Log entry sheet: no date field; fields and keyboards as in verified-facts; Save disabled until one field, note or photo exists.
- Leaderboard: own-rank block above the list at `hero-numeral`; rank column is 40 wide (three digits); the washed own row stays in the list.
- MA-06 is the GOAL step and MA-07 the EXPERIENCE step in the IA (and in the code routes), but decision D8 labelled them the other way round. DESIGN follows the content, not the labels: the glyph grid is the goal step (MA-06), the vertical ladder is the experience step (MA-07). Please check EXPERIENCE says the same.
- Archetype names: use the 17 in DESIGN Layout archetypes (Hero and stack, Scanner, Day strip and divided list, Numeral hero, Identity stat strip grouped list, Single-question step, Language rows, Glyph grid, Ladder, Summary, Amount and status timeline, Divided list with summary line, Weight line, Badge shelf, Celebration full-bleed, Gate, Photo viewer). Screen assignments are in that table. Alignment rule: start-aligned; only MA-04, MA-20 and the launch mark centre.
- Scanner: title row on `scanner-scrim` in `scanner-text` (not `text-primary`), light status bar in both themes; the 40% scrim of D6 does not pass (2.85), the 65% scrim does (7.00). Viewfinder label and live-region strings, haptic on detect (today there is none on success, per verified-facts), toast duration max(5 s, 0.4 s per word), success overlay stays until tapped with a screen reader.
- Pulses stop after three cycles or 5 s. Skeleton cycle 1200 ms. Reduce Motion re-read on change.
- Portrait-only is a recorded exception to WCAG 1.3.4; the calendar cell is the recorded hit-area exception on both platforms (44 on Android; under 44 below 360 wide).
- Font-scale rule: 200% target, numerals capped 130%, tab labels capped at the largest accessibility size, essential facts wrap, never ellipsise. EXPERIENCE 270's "+2 steps" and "buttons grow" should cite DESIGN Typography Rules.
- Sources path form used in DESIGN: repo-relative `_bmad-output/planning-artifacts/...`; add `prd-gym_os-2026-06-20/prd.md` to EXPERIENCE sources too.
- Not done in DESIGN (yours, D9): memlog append of D1 to D9.
