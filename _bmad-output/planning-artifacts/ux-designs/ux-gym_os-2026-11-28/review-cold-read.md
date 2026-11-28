# Cold read: could a React Native developer build the 31 member-app screens from DESIGN.md and EXPERIENCE.md alone

Reader: a React Native developer who has never seen GymOS. Read-only review. Inputs: DESIGN.md (1066 lines) and EXPERIENCE.md (845 lines), nothing else. No PRD, audit or `.working` file was opened. Two screens point at code (`lib/weeklyGoalSheet.ts` at E:713, the 24 h branding cache, `color-contrast.ts`); I did not open them, and each is flagged where it matters.

Citation form: `D:n` is DESIGN.md line n, `E:n` is EXPERIENCE.md line n.

Overall verdict. The two spines are strong on tokens, states and logic-frozen behaviour. They are weakest on what a developer actually needs to lay a screen out: row anatomy, the content of the overlay sheets, the unit and format of the headline numbers, and the places where DESIGN and EXPERIENCE still disagree. The shell, Check In, Celebration and the simple pushed screens can be built now. Streak, Leaderboard, Classes, the payment screens and Progress cannot be built without questions back.

---

## 1. Findings by severity

### BLOCKER (a developer cannot finish the screen without asking)

**B1. The Log entry sheet is never specified.** E:95 says overlays that are not routes are "specified inside their host", and lists "Log entry sheet (MA-15, MA-12, MA-27)". MA-15, MA-12 and MA-27 only name it as an action (E:548, E:764, E:646 "must not break"). No fields, order, units, validation, photo attach step, offline-queue look or save state exists in either file. It is the primary action on MA-15 ("Log" in the hero) and a link on MA-27. Ask: full field list and layout, which fields are required, how a photo is attached, success and failure states.

**B2. Shield explainer sheet and front-desk info sheet have no content.** Both appear in the bottom-sheet row (E:148) and the overlay list (E:95). Neither has a body anywhere. The front-desk sheet is the primary action for every Expired member and every Grace member without Mobile Money (E:588, E:589), so it is a core path, not a corner. Ask: title, body copy, buttons, whether it carries the gym's contact details and from where.

**B3. MA-19 Leaderboard: first-open notice and own-rank element are unbuildable.**
- First-open notice (E:736, E:740, E:148): "either the first-open notice or [the list]" reads as a replacement body. E:148 and E:95 call it a sheet that cannot be swiped or scrim-dismissed. E:267 calls it "a focus-trapped modal". Ask: sheet, full-screen replace or modal? What are the title, body, the "choice buttons" (how many, which style, equal weight or one primary), and what does Back do visually?
- Own rank (E:735): "own row at `hero-numeral` rank above the list". `leaderboard-row` (D:546 to 553) has a 32-wide rank column and `rank-type body-strong`. A 48-pt rank numeral does not fit a 32-wide column. Is there one own row (large) or two (a hero numeral above plus the washed row inside the list)? D:859 and D:864 say the archetype is "Numeral hero... own rank", but the DESIGN row spec says `body-strong`.
- Also unclear: "gaps shown as 'more'", "an 'unranked' line", "fewer than three ranked is one nameless row" (E:736, E:740). These read as shorthand for code states.

**B4. MA-16 Classes: the day strip contradicts itself and has no anatomy.** D:858 says "Week strip (segmented)" with dominant "the selected day's schedule". E:623 says "day strip of jump anchors (scroll to a day, not a filter)". If nothing is selected there is no "selected day", so the declared dominant element does not exist. Ask: how many days (7, 14, all that have classes), what one anchor looks like (weekday plus date numeral?), why a segmented pill track (D:927, height 44) holds more than 3 items at 360 wide, whether the strip scrolls, and which anchor is highlighted while scrolling.

**B5. MA-30 and MA-17: the "three-step timeline" has no named steps.** E:214 says "a three-step vertical timeline". E:223 says "step 2 active" and "Request sent. Approve the payment on your phone." Step 1 and step 3 are never named, nor is what each step shows in Idle, Sending, Pending, Verified and Flagged. E:225 says "timeline complete" on Verified; E:226 gives Flagged only a sentence (does a failure node show, and is it red per D:467 or warning per E:226?). It is also unstated whether the timeline is visible in Idle. Ask: step titles, step lines, node state per phase.

**B6. Danger versus warning is undecided, and it touches shared components used on almost every screen.** D:739, D:744 and D:1004 widen red to "hard failure" (load error, field error, payment refused); D:739 itself says "a load error ... uses the warning tone" and then D:639 to 641 and D:1004 draw the error face glyph in `status-danger-text`, so DESIGN contradicts itself. E:50, E:154, E:156, E:226 and E:700 use the narrow rule. The authors note the conflict (E:50, E:154) and defer it to the owner. Affected build items: `error-face` (D:639), `input.border-error` (D:414), `timeline.node-failure` (D:467), N-05 (D:1016), "flagged" on MA-30/17/14/11, and the MA-28 Delete text. A developer building shared components first cannot choose. Ask: which rule ships. The fix is one decision.

### HIGH (two developers would diverge)

**Contradictions between DESIGN and EXPERIENCE (or inside one file)**

- **H1. Close control side.** D:1006: back and close sit "at the start of the title row". E:155 and E:603: close icon "at the end edge". It decides RTL placement on MA-10, MA-13, MA-17, MA-25, MA-30.
- **H2. OTP box order in RTL.** D:931: boxes "lay out and fill in reading order (start to end, so right to left in Arabic)". E:496 and Flow 19 (E:344): "box order stays typing order", "always LTR". Opposite behaviours on MA-03.
- **H3. Home hero anatomy.** D:913: eyebrow, numeral, "one supporting line", then button; "the eyebrow is the streak and the supporting line is the next action". E:580: chip, plan name, "expiry or days remaining as one ICU sentence, the numeral, and one primary action". Different order (sentence before or after numeral), different content of the supporting line. When the numeral is days-left (E:586, E:587) the "eyebrow is the streak" is wrong; no eyebrow text is given for those states. Flow 24 (E:417) still says the chip "sits above the hero" while MA-09 and D:913 put it inside.
- **H4. Hero module versus display numeral.** `hero-module.dominant-type` is `hero-numeral` 48 (D:333); MA-24, MA-14, MA-17, MA-30 use `display-numeral` 72 (E:632, E:662, E:680, E:690), and E:139 says the Hero module is used on "Home, Streak, payments, celebration". D:887 allows one raised element per screen "normally the hero module". It is unclear whether the amount on MA-14/17/30 and the streak on MA-24 sit in the raised `xl`-radius notched module or are plain type on `background`. Celebration says "no card" (D:988). Ask: which screens use the module.
- **H5. MA-15 dominant and numeral size.** D:864: current weight in `display-numeral` with the line under it. E:762: line is dominant, weight in `hero-numeral` "as its caption". Different type size, different dominant.
- **H6. Gate screens versus accent fill and actions.** D:972: gates have "no accent fill (no action)". E:568: MA-31 has "Check again" as the primary button (accent fill, platform accent) and a Log out link; E:559 gives MA-32 a Log out secondary button. E:210 ("MA-31, MA-32: Check again shows the 'couldn't check' note") say MA-32 also has Check again; E:560 says "No Check again today". Ask: does MA-32 have Check again; is the MA-31 primary accent-filled.
- **H7. Goal pill breakpoint.** D:923: "two rows under 360 wide". E:709: "one row at 404 pt or wider, otherwise 1 to 4 then the rest". At 360 to 403 the two files disagree. Pill width is not given anywhere (only height 44, D:566).
- **H8. MA-01 language tile versus row.** D:701 and D:921 call the language choice a tile (surface, border, `lg`, padding 16, selected = muted wash plus 2-pt border). E:473 and E:474 describe three rows at `headline` with "a selection ring and check". Pick one component.
- **H9.** (Reserved: N-05 and Delete colours are part of B6 and not repeated.)
- **H10. Section-header casing.** `label` "uppercase allowed in Latin only" (D:192, D:819) and "section headers use `label`" (D:915). "Allowed" does not say whether it is on. Every list screen depends on it, and it is the single most visible "AI tell" lever (E:460 lists "heavy uppercase on every title").
- **H11. Missing components that screens rely on.** No DESIGN token or anatomy for: option row (MA-06, MA-07; E:521, E:530), onboarding segmented progress and step label (MA-05 to 08; D:861, E:511), a 96-pt photo circle (E:511; avatar sizes are only 72 and 36, D:496 to 497), label/value summary row (MA-08, MA-13, MA-14), class row time numeral (E:623), leaderboard standing row, calendar legend, day detail, summary sentence, "hint line" (E:633, E:727), notice row, "ring card", "calendar panel", featured badge tile (E:744), exercise row (E:718), country picker (E:485). Names also differ: "loyalty stamps" (E:46) versus "loyalty segments" (D:984); "status pill" (E:654) versus `status-chip`; "grid card" (E:727), "panel" (E:633) and "ring card" (E:87, E:637) have no DESIGN counterpart.
- **H12. Glyphs named that DESIGN's map lacks.** DESIGN glyph map (D:904 to 909): no `pause` (MA-32, E:559), no `gift` (free session chip, E:160), no badge glyphs (D:911 "re-mapped to the same set", mapping not given), no glyph for MA-31 ("icon", E:568) or MA-04 (E:502 "Lock icon": `lock-simple` exists). MA-21 cannot draw five badge chips.
- **H13. Numeral plus currency overflow.** `display-numeral` is 72 pt (D:114). The amount on MA-14, MA-17, MA-30 is "formatted FCFA", one unbroken isolated run that "is never split across lines" (E:280). "150 000 FCFA" at 72 pt is wider than the 320 pt available at 360 wide. Is "FCFA" the same size? Is there a shrink or two-line rule? Ask for the suffix style and the fit rule (also MA-08 at 48 pt).
- **H14. Stat strip content.** E:642, E:143, D:917: three `stat-numeral` (32 pt, 800) values: plan, weekly goal, badges. "Plan" is a name ("Monthly Premium"), not a numeral, and will not fit at 32 pt in a third of 320 pt. Ask: what text and style shows the plan.
- **H15. Streak and weekly units.** The Voice table says "Day 12 of your streak" (E:115, E:121 "0 weeks") while the ring and server count weeks (E:636). The unit of the streak numeral on MA-09 and MA-24 (days or weeks), its caption text and the caption style are never given. Likewise "N visit days" (MA-18) is the only unit-bearing numeral with an example.
- **H16. Date and time format.** E:279 pins Latin digits and Gregorian calendar but never the visible pattern or 12 or 24 hour clock. Used on MA-08 (active from, expires), MA-10 ("08:14 AM", E:606; FR/AR have no AM/PM rule), MA-11, MA-13, MA-14, MA-16, MA-18, MA-25 (day headers "Today, Yesterday, date"), MA-26 ("last <date>"), MA-28, MA-21 earned date. One pattern table per locale is missing.
- **H17. Needs-a-logic-change items outside the accepted 11 + 6 split.** The two tables (E:810 to 837) are not the full list:
  - Session-expired redirect to MA-01: "if it does not [exist] it is `needs a logic change`" (E:101).
  - Launch resolve offline with a stored session lands on Home: "changing it is a logic change" (E:172).
  - Neutral `gym_suspended` wording on MA-13, MA-15, MA-28, MA-29, MA-23: "a follow-up" (E:180), not in the follow-up table of 6.
  - MA-04 "add a visible Try again affordance" (E:504) reads as shipping, but the follow-up table (E:836) says "Today's behaviour, restyled". Ship or not?
  - MA-29 "add a banner" for offline (E:783) needs a connectivity read the screen may not have.
  - D:969 and D:471 to 485 define tab-bar badge tokens and a rule ("`status-danger-fill` when expired...") as if buildable; only E:444 and E:834 say it does not ship ("No dot"). DESIGN never says so. A DESIGN-only reader would build it.
- **H18. DESIGN timeline unknown, blocked and fallback visuals read as buildable.** D:957 to 963 say they "need a logic change" in prose only; the frontmatter (D:452 to 468) defines all six nodes with no "does not ship" flag. EXPERIENCE is clear (E:228, E:832). Acceptable if the build team reads both; flag to put a shipped/not-shipped column in the table.

**Per-screen anatomy gaps (two developers diverge)**

- **H19. MA-09 Home below the hero.** Occupancy (source, thresholds for quiet/moderate/busy, where it sits, E:580), "secondary text actions (not three equal pills)" (what they are, how laid out), guest sessions block, rewards block, My workout plan row, Upcoming classes rows (max 2) and Recent activity rows (max 3) have no row anatomy or content. The rewards block and guest block are "blocks" with no stated container, so each is a likely card. Hero `top-space` 48 plus header plus chip may push the primary action below the fold at 360 x 640; no fold rule is given.
- **H20. MA-24 Streak.** About 12 pieces listed in order (E:633) with no sizes: numeral next to ring (how side by side with a 120 ring and a 72 numeral at 360; E:632 "beside"), caption text, one-time goal hint, pending-sync note, at-risk hint, Shield chip row, notice row, comeback card, standing row ("own rank as a numeral", size unnamed), calendar panel (summary, legend, day detail are all unspecified), badges row. "Heading row" with goal pencil and goal label (E:633) is undefined.
- **H21. MA-16 Classes row.** Time "as the leading numeral" (style unnamed), Book/Booked/Full/Cancel/Cancelled visuals unspecified (button, chip or text?); "compact button" (E:624) has no height (hit area 44 given, drawn size not).
- **H22. MA-26 Workout plan.** Row has five text items (ordinal numeral, name, sets and reps, coach note, "completed N times, last <date>") with no style assignment; "Mark complete" has no button style (primary would put one accent-filled button on every row, which the owner's complaint calls out; E:460 "one accent-filled pill per card"). "Mark all complete" at the end of a `headline` plan name (E:717) will wrap on long names.
- **H23. MA-11 History row.** "date and time at the start, amount or label and a status pill at the end; plan · method under" (E:654): which string is the `body-strong` title and which is meta? For check-ins what is the title? The pill is a `status-chip` with `label` type, which already overpowers a 56-pt row.
- **H24. MA-25 Notifications row.** Unread dot "at the start" and a 36-pt type icon also at the start (E:700, D:1008): which comes first, and where the 56-pt row's two-line body fits next to the end-aligned time. Unread title is "subheading, bold" (E:699): subheading is already 600; is there a heavier weight, or is read at `body`?
- **H25. MA-10 overlay layout.** D:939: "full-screen fills". E:604: "full-screen, below the title row". Is the tab bar covered? Icon size, alignment (centred or start), sub-line type, price and time styles, and the permission-denied face's colours (scanner tokens are theme-invariant, D:937, but the face is not listed as camera content) are not set.
- **H26. MA-21 Badges.** "Large tile above the grid" has no size (badge-tile chip is 48, D:559). The latest badge: is it repeated in the grid? Five tiles in two columns leaves an odd cell; layout for it is not given. Archetype is "Numeral-hero" in E:743 but "Badge shelf" in D:865, while E:744 says never an "n of 5" numeral.
- **H27. MA-23 pill copy lives in code.** E:713 "every string from `lib/weeklyGoalSheet.ts`": the effect line, "why" line and default hint cannot be specified from the spine alone. Not read.
- **H28. MA-02 country picker.** A sheet with search and flag emoji as data (E:485): row anatomy, search field, sort order, selected indication, empty search result all missing.

### MEDIUM

- **M1. Centred versus start-aligned.** E:138 says the screen frame is start-aligned; MA-01 (E:472), MA-04, MA-31, MA-32 and MA-20 are "centred". Vertical position of the centred block (hero-top? true centre?) is not stated. D:1002 empty states are start-aligned; E:460 lists "centred layouts everywhere" as an AI tell, and five screens are centred.
- **M2. "Branded wait" (MA-27 redirect, E:45, E:549) and "framed spinner" (MA-29)** are named but not drawn (does the wait use `launch-mark`, a spinner, text?).
- **M3. MA-08 plan summary.** E:538 "summary block ... label/value pairs" versus E:461 "plan card on onboarding": a card or divided rows? The dominant is both plan name (title) and price (hero-numeral); the price wins by size but the sentence says "plan name at title". Price is "per period as one ICU message" (what does the numeral show: the number alone, or number plus "FCFA / month"?).
- **M4. MA-13 Plan.** "Plan name at headline with the status badge beside it" has no wrap rule at 360; archetype is Hero-and-stack but no hero. The "Billing" row (E:672) and "Access" row are not defined, and "Billing" collides with "no billing words to members" (D:688, E:120).
- **M5. MA-05.** "Remove" photo action, "Add photo" label placement and the permission-denied "Open settings" placement are not located. Photo circle size 96 is not a token.
- **M6. MA-03.** Box gap (6 x 44 plus gaps at 320 wide), spinner placement, resend link style (tertiary?), countdown format "MM:SS" ok but unit text missing.
- **M7. MA-12 rows.** Which rows carry icons (D:915 optional 24-pt icon, "no icon chip by default") is not said, so a developer may add one to every row. "Inline edit area" for Edit profile has no layout. Segmented controls inside list rows are not a divided-row shape.
- **M8. MA-18.** "Grid card" (E:727) vs no card in D:978; legend items, summary-sentence wording and day-detail layout unspecified; "N visit days" at zero visits (E:140 "never 0") is left to "empty month sentence".
- **M9. MA-14.** Label/value row order and "Recorded by" source are given, but "Use by or Used on" and "Member" only for some payments. Status pill is a `status-chip`, location relative to the amount fine.
- **M10. MA-28.** "Delete as an end-aligned text action in `status-danger-text` with an icon" (E:772): DESIGN has no destructive text button (only outlined `button-destructive`, D:404, and `button-tertiary` in accent-text). Repeated red on every row is also noisy.
- **M11. MA-29.** Photo box size and aspect, zoom, and Back placement over the photo not set. "Contained on surface" implies letterboxing; fine, but the error line location is not given.
- **M12. MA-20 backdrop "the one stock image, or none"** (E:754): "or none" gives two builds. Backdrop placement, duotone opacity and where headline, sub line and unit label sit in the type scale are not assigned (E:754 lists them without styles).
- **M13. Share image direction in Arabic** (D:582 to 591, E:41) is not stated: is the milestone text RTL, does the logo move?
- **M14. DESIGN `accent-fill-dark` in the share image (D:587)** is the platform accent in the frontmatter (D:21 to 23 say gym values are computed). The share image should carry the gym's dark-adjusted accent; the token name does not say so.
- **M15. Disabled button.** E:145 "reduced emphasis" versus D:391 to 392 (`surface-raised` plus `text-tertiary`, no opacity change). Not the same instruction.
- **M16. Onboarding persistence.** MA-01 to MA-08 states carry restart survival (revamp item 1), but no screen block says what the persisted step looks like on return.
- **M17. Offline row of the State table versus screen blocks.** E:198 "MA-17, MA-30: Offline-while-waiting banner (`needs a logic change`)" sits in a table otherwise full of buildable lines, with no "does not ship" mark (it is a follow-up).
- **M18. Section "Sections" lists that are order-only.** MA-09, MA-24, MA-12, MA-15, MA-20 list 8 to 14 items in order, with no spacing between them other than the global 32 gap (D:290). Whether items are separate sections or one block is unclear.
- **M19. RTL decisions missing:** day-strip order on MA-16; occupancy meter fill direction (E:256 generic rule covers bars but not the 3-segment meter); timeline node side (MA-30 says start, fine); share image; segmented-control order under RTL is covered ("start to end", E:256), not for Language where the order is "fixed" (E:477) but could be read as physical.

### LOW

- **L1.** E:107 forbids "left" and "right" in specs; E:256, E:514, E:636, E:730 and Flow 19 (E:346) say "the right in Arabic" and "Monday at the right". Descriptive, but the file breaks its own rule.
- **L2.** E:642 still says "DESIGN's archetype table mentions a gear"; DESIGN D:860 now says "no gear". E:636 says DESIGN's "older wording" on week start; D:850 already matches. Stale notes.
- **L3.** E:45 says shell list "MA-01 to MA-08"; the IA puts MA-27 at onboarding too, which E:45 handles. D:715 list is fine; the two lists spell the stack routes differently (D:715 order, E:45 order) but match as sets.
- **L4.** E:467 FR-253 coverage lists MA-21 as headline "until a first badge" but E:744 makes a tile dominant at all times.
- **L5.** MA-03 "Dominant: the six code boxes" but the FR-253 type is `headline` (E:467); same for MA-05, MA-23, MA-02. The dominant element in these is a control, the largest type is the title.
- **L6.** E:155 versus D:1006: back control hit and glyph consistent; "labelled Back" fine.
- **L7.** D:538 `session-chip.paid` etc. have no foreground tokens in the frontmatter (only in prose, D:982).
- **L8.** `{rounded.hero-notch}` appears as `radius-end-bottom` in the frontmatter; the screen specs call it "the notch". Fine, but the name is not in E.
- **L9.** E:603 "instruction line near the bottom, clear of the tab bar": distance not given.

---

## 2. One line per screen: can I build it from the spec alone

Legend: **Yes** = buildable as written; **Mostly** = buildable with small questions; **No** = blocked or two builds.

| ID | Verdict | What I would have to ask |
|---|---|---|
| MA-01 Language | Mostly | Tile (D:701) or row (E:474)? What is a "selection ring" on a preselected row; vertical position of a centred block (M1); no primary button yet "Continue" semantics only by tap. |
| MA-02 Phone | Mostly | Country picker anatomy (H28); title copy; helper example derived from selected country format; button above keyboard offset. |
| MA-03 OTP | No | OTP box order in RTL (H2); box gap; resend link style. |
| MA-04 Lockout | Mostly | Icon size and position; "Try again" after expiry vs follow-up "dead end" (H17); numeral is `hero-numeral` but no unit/caption. |
| MA-05 Profile | Mostly | 96-pt circle token (H11); where Remove sits; step label and progress anatomy (H11). |
| MA-06 Goal | Mostly | Option-row component not defined (H11); label/helper type; selected row look beyond "accent selection role". |
| MA-07 Experience | Mostly | Same as MA-06, plus description line style under each option. |
| MA-08 Plan | Mostly | Card or divided rows (M3); what exactly the price numeral contains; date format (H16). |
| MA-09 Home | No | Hero anatomy order (H3); streak unit and eyebrow (H15, H3); every section below the hero (H19); front-desk sheet content (B2); status chip location (Flow 24). |
| MA-10 Check In | Mostly | Overlay layout and tab-bar visibility (H25); close side (H1); time format (H16); permission face colours. Best-specified screen. |
| MA-11 History | Mostly | Row title vs meta (H23); month header casing (H10); empty copy per segment. |
| MA-12 Profile | No | Stat-strip "plan" value (H14); which rows have icons and the inline edit area (M7); log entry sheet (B1). |
| MA-13 Plan | Mostly | Name plus badge wrap (M4); "Billing" and "Access" row content; pay-per-session row variant order. |
| MA-14 Receipt | Mostly | 72-pt amount fit (H13); hero module or plain (H4); row set conditions. |
| MA-15 Progress | No | Numeral size and dominant (H5); log entry sheet (B1); measurement row anatomy; "toward goal" direction source for the delta colour (E:766); chart axis labels. |
| MA-16 Classes | No | Day strip (B4); row anatomy and state visuals (H21); date header format. |
| MA-17 Pay for Session | No | Timeline steps (B5); amount fit (H13); "Use by" is a follow-up extra (E:242) but listed on receipt; hero module (H4). |
| MA-18 Calendar | Mostly | Legend, summary sentence, day detail layout (H20, M8); grid card or not. |
| MA-19 Leaderboard | No | First-open notice (B3); own-rank element (B3); "more", "unranked", "Tied" lines. |
| MA-20 Celebration | Mostly | Backdrop or none (M12); styles for unit label, headline, sub line; Share vs Keep going order in RTL stack. |
| MA-21 Badges | No | Featured tile anatomy and size, duplicate in grid, odd cell, glyphs (H12, H26). |
| MA-23 Weekly goal | Mostly | Breakpoint 360 vs 404 and pill width (H7); strings only in code (H27). |
| MA-24 Streak | No | Unit and composition (H15, H20); sheet content (B2); calendar panel parts. |
| MA-25 Notifications | Mostly | Dot/icon order and unread weight (H24); N-05 colour (B6); date header format. |
| MA-26 Workout plan | Mostly | Row text styles and Mark complete style (H22); wrapping of the headline row. |
| MA-27 Body profile | Mostly | "Branded wait" (M2); link style; two fields side by side or stacked. |
| MA-28 Entries | Mostly | Delete text style (M10); date format. |
| MA-29 Photo | Mostly | Photo box and Back placement (M11); offline banner is a possible logic need (H17). |
| MA-30 Renew | No | Timeline steps (B5); amount fit (H13); failure node colour (B6); hero module (H4). |
| MA-31 Awaiting | Mostly | Accent fill vs "no action" (H6); body copy is not given ("Copy is marked ASSUMPTION in the source", E:573); icon unnamed. |
| MA-32 Suspended | Mostly | Has Check again or not (H6, E:210 vs E:560); pause glyph missing from map (H12); layout without a gym logo (no-data fallback). |

Totals: **Yes 0, Mostly 21, No 10** (No = MA-03, MA-09, MA-12, MA-15, MA-16, MA-17, MA-19, MA-21, MA-24, MA-30). No screen is a clean Yes: even MA-10 needs the overlay layout confirmed.

---

## 3. Cross-cutting checks requested

**(2) Data without a named source or format.** Streak unit (H15); date and time patterns (H16); occupancy source and thresholds (H19); "toward goal" delta direction (MA-15, E:766); plan stat (H14); pay-session "Use by" (E:242 follow-up but on the receipt too); notification and class dates; FCFA amount fit (H13). FCFA grouping and Western digits are well specified (E:122, E:125, E:280).

**(3) States referenced but not specified.** Log entry sheet, Shield sheet, front-desk sheet (B1, B2); permission-denied face colours; "branded wait", "framed spinner" (M2); MA-19 notice and the "not enough (four sub-copies)" states (E:738: four copies never listed); MA-31 body copy; MA-21 error card; the suspended-mid-session neutral line on MA-10, MA-16, MA-26 only (rest follow-up, H17).

**(4) Tokens or names not defined or differing.** `pause`, `gift` glyphs; badge glyphs; 96-pt avatar; option row; onboarding progress; featured badge tile; "ring card", "panel", "grid card", "hint line"; "language tile" versus language row; "loyalty stamps" versus "segments"; "status pill" versus `status-chip`; `common.gymSuspended` is an i18n key quoted in a visual spec (E:611). All colour, type, radius, spacing and motion tokens cited in E resolve to DESIGN frontmatter names; I found no unresolvable `{colors...}` path.

**(5) "Needs a logic change" handling.** The 11 in-revamp items are consistently shown as shipping (MA-01, MA-12, MA-15, MA-25, MA-26, MA-27, gates). The six follow-ups are mostly handled with "what the revamp does meanwhile". Risks: H17 (items outside the split), H18 (DESIGN-only reader builds the unknown/blocked nodes), D:969 (tab badge), MA-04 (E:504). No screen block reads as if a follow-up ships, except MA-04's "add a visible Try again" and the tab-badge rule in DESIGN. The accepted split is clear in E:808.

**(6) RTL.** Logical start and end is used consistently; mirrored and not-mirrored glyph lists exist (D:911). Decisions missing or contradicted: OTP order (H2); close side (H1); day strip and occupancy meter direction (M19); share image (M13). Physical words appear in descriptive text only (L1).

**(7) Per-gym accent.** The route table is clear in both files (D:715, E:45). Unclear cases: MA-31 primary under the platform accent versus "no accent fill" (H6); MA-26 "Mark complete" style (H22); share image accent token (M14); "branded wait" colour (M2); E:44 "never for fills behind status text" is hard to act on (what is the case); MA-10 tab bar is present over a camera screen and takes the gym accent (probably fine, not stated).

**(8) Contradictions.** H1 to H8, B6, H3, H6, M15, L2.

**(9) Vague words without a value.** "compact button" (E:624, E:718), "calm line" (E:224, E:633), "quiet sections" (D:859), "small mark" (E:38, E:641; D:503 gives 24), "large tile" (E:744), "slow pulse" (D:957, the timeline active node; `duration-pulse` is 1600 ms elsewhere), "reduced emphasis" (E:145), "soft" shadow (values given at D:302), "uppercase allowed" (D:192), "hero-notch" fine. No "modern", "premium", "clean" or "subtle" used as instructions; "editorial-clean" (D:3, D:682) is in the preamble only.

**(10) Would still look like a generic AI card stack if built literally.**
- Strongest structure, forced: MA-10 (viewfinder), MA-20 (full-bleed numeral), MA-04 (numeral), MA-09 hero (notched raised module and state table).
- Spec does not force distinctive structure, so a literal build trends to the common pattern:
  - MA-01, MA-06, MA-07: three consecutive option-row screens with the same shape (E:527 even asks for it); only MA-01 has its own type size. Needs one distinct device each, or a decision that this is acceptable.
  - MA-31 and MA-32: identical shape (logo, icon, sentence, button), both centred.
  - MA-11, MA-25, MA-28, MA-13, MA-14, MA-26: divided lists or label/value lists with a title; no dominant element other than the title (E:654 "The list"; E:771 "The list"). The "dominant" for MA-11 and MA-28 is "the list", which is not an element a developer can size.
  - MA-21: a two-column grid of equal tiles under one featured tile; the tile specs are boxes.
  - MA-24: calendar panel, standing row, notice row, comeback card and badges row, all described as separate blocks; the DESIGN note calls calendar and shields "quiet sections" (D:859) but the EXPERIENCE list is a card-like stack.
  - MA-09 below the hero: rewards, guest and workout "blocks" (H19).
  - MA-23, MA-29, MA-27: plain forms.
  - MA-02, MA-03, MA-05: fine as form steps but share the same template as MA-06/07/08.

---

## 4. Five most ready and five least ready

Most ready (build now, small questions only): **MA-10** Check In, **MA-20** Celebration, **MA-04** Lockout, **MA-13** Plan, **MA-28** Entries.

Least ready: **MA-24** Streak, **MA-19** Leaderboard, **MA-16** Classes, **MA-15** Progress, **MA-30** Renew (MA-17 shares every gap). Next in line: MA-09, MA-21, MA-12.

---

## 5. Counts

Findings by severity (as numbered above): **Blocker 6 (B1 to B6), High 27 (H1 to H8, H10 to H28; H9 is a pointer, not counted), Medium 19 (M1 to M19), Low 9 (L1 to L9).** Screens: 0 Yes, 21 Mostly, 10 No (31 reviewed; MA-22 reserved and excluded).
