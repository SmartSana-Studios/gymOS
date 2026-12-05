# Review fix pass: shared decisions (binding on both fixers)

The owner delegated all taste decisions ("do your work"). These resolve the cross-file conflicts the three reviews found. Both files must say the same thing. Each decision is tagged `[ASSUMPTION]` where the owner will see it on a device.

## D1. One danger rule (review: rubric C1, cold-read blocker)
Danger red is used for exactly: membership expired, suspended, access denied, destructive action and its confirmation, payment refused or flagged (including the failure timeline node and notification N-05 "payment failed"), field validation error (text and stroke, always with an icon and words).
Not red: a recoverable load error (error face, "Try again"), offline, pending, unknown payment. These use the warning tone. The error-face glyph is warning, not danger.
Bell/unread badge: not red and not the gym accent. Use `text-primary` fill with `on-primary` glyph/numeral (neutral, high contrast in both themes).
DESIGN lines about "narrow red" and "hard failure" and EXPERIENCE's "narrow red rule" are both rewritten to this rule. Remove any text saying the rule is "narrow". Four component tokens (input error, error face, failure node, notification map) must match.

## D2. Classes day strip (cold-read blocker, rubric C1)
Name: `day-strip`. Seven cells, Monday first, each cell: short weekday label above a date numeral (Western digits). It is a jump control: tapping a cell scrolls the list to that day's header; the cell whose section is at the top of the list is shown selected (scroll-synced). Selected: filled with `accent-fill` pill behind the numeral; today without selection: ring. Cells have a 44 x 48 hit area minimum. RTL: order mirrors (Monday at the start). Past days dimmed, still tappable. Specify in DESIGN.Components and EXPERIENCE.Component Patterns, and remove "segmented" and "selected day" contradictions.

## D3. Missing components get a DESIGN.Components spec and an EXPERIENCE.Component Patterns row
`switch`, `option-row` (selection row used by MA-01, 06, 07, 12), `step-progress` (onboarding), `button-compact`, `day-strip`, plus sheet anatomy for: `sheet-log-entry`, `sheet-shield`, `sheet-front-desk`, `notice-first-open` (leaderboard), and the `timeline` step names below. Add glyphs `gift`, `pause`, `trash` to the Phosphor map. Component names must be identical in both files.

## D4. Sheet and notice content (cold-read blockers). Authors write real, short copy in EN with FR and AR notes where wording matters.
- Log entry sheet (MA-15 weight/measure log, MA-12, MA-27 as they host it): title, fields, unit, date, save/cancel, error and keyboard types.
- Shield explainer (MA-24): what a shield is, how many the member holds, how it is used. Verify the real rule in the app code (grep apps/mobile/src for "shield") before writing; do not invent mechanics.
- Front-desk info sheet (expired member's primary action): what to do at the desk, gym name and the member's name or ID to show, close action. Do not invent payment methods.
- Leaderboard first-open notice (MA-19): explains that ranking is visible to others and how to opt out; layout and two buttons. Verify the opt-in/opt-out behaviour in code first. The own-rank numeral is 32 in the rank column or the rank column widens to fit three digits; pick one and say so.
- Timeline steps for MA-30 and MA-17 (the phases that exist today): "Request sent", "Approve on your phone", "Confirmed". Failure node: danger per D1.

## D5. Split consistency (accepted: 11 in the revamp, 6 follow-up). Every inline mention must say what ships now.
- Payment unknown, retry-blocked, fallback, differentiated failure, offline-while-waiting: follow-up. Keep the designs but head the section "Proposed, follow-up (not shipped by the revamp)"; Flow 21 Case B, the MA-30 and MA-17 notes and any DESIGN Do's row about unknown/blocked nodes say "follow-up". DESIGN timeline unknown/blocked node styles stay defined, marked follow-up.
- Home tab status dot: follow-up and not shipped; remove the badge tokens' "carried over" claim or mark them reserved for the follow-up. EXPERIENCE says "No dot".
- MA-04 Try-again affordance: follow-up; revamp keeps today's behaviour, restyled.
- Camera hardware failure state, push deep link, global offline signal: follow-up; make sure no screen reads as if shipping.
- Add a short third list under "Needs a logic change": **Unverified existing behaviour, check in code at story time**: session-expired redirect to MA-01; offline cold launch with a stored session landing on Home; neutral suspended wording on MA-13, 15, 28, 29, 23 (stays generic). If a check fails, the item joins the follow-up.
- NEW follow-up item (7th), from the accessibility review: a non-visual way to check in when the camera view cannot be used (the app has only QR scan). Needs a logic change. The revamp ships scanner announcements and labels (D6) only. Add to the follow-up table and say so in the MA-10 spec and the change notes.
- Replace the two references to a nonexistent "change log" with the actual location (`.memlog.md` and the "Needs a logic change" section).

## D6. Accessibility fixes (review: accessibility)
- Font scale: essential text must stay usable at 200% (WCAG 1.4.4) with layout growing, not clipping. Replace the "+2 steps" target. DESIGN component heights become `minHeight` (buttons 52, input 52, segmented 44, chips 36 are minimums; labels wrap and the control grows). Tab labels are the declared exception: cap at the platform's largest accessibility size, icons carry meaning. State the cap per type style (e.g. numerals capped at 130% with a fit rule below).
- Fit rule for large numerals (payment amount 72 sp, FCFA up to 6 digits, hero numerals): `adjustsFontSizeToFit` style rule, minimum scale 0.6, one line; if still too wide the unit label wraps below. Say it once in DESIGN.Typography and reference it. Verify digit width against Barlow if the font file is available; otherwise keep it marked as an estimate.
- Check In (MA-10) non-visual use: viewfinder container has an accessibility label, "Scanning" and "Move closer" and "Code not recognised, try again" and "Checked in" are announced as live regions, the camera permission-denied and unavailable states have labels; add haptic on detect (existing behaviour permitting). EXPERIENCE:281's claim "every flow completable with a screen reader" must be narrowed to what is true, and the gap goes to the follow-up (D5).
- Focus ring: not `accent-fill` (it is the primary button fill). Use a 2 pt ring in `text-primary` with 2 pt offset on every focusable element; selected state is a different treatment (fill + check glyph), so focus and selection are distinguishable.
- Indefinite pulses (scanner brackets, waiting node): run at most 3 cycles or 5 s, then hold static; static under reduced motion. Add to Motion. 
- Reduce Transparency and Increase Contrast: add a rule (tab bar and any blurred surface become opaque; hairlines move to the next stronger border token; tab-bar contrast figures hold for the opaque bar, so the translucent/glass bar must be checked or disabled `[ASSUMPTION]`: use the opaque bar).
- Orientation: portrait only is the existing app config; record it as a deliberate, owner-visible exception to WCAG 1.3.4 with the reason (check-in and onboarding are portrait tasks) `[ASSUMPTION]`.
- Gesture-only actions: pull-to-refresh gets a visible "Refresh" control in the title-row menu or an inline "Try again"; the goal sheet on MA-23 gets a Close button and a drag handle label; the claim "no gesture-only action" becomes true or is narrowed.
- Celebration (light theme): text over the stock image gets a scrim rule that guarantees 4.5:1 (state the scrim opacity and recompute). Scanner title and close glyph in light theme: on the camera view use white on a 40% black scrim; state it (compute 1.28 → >= 4.5).
- Gym-authored names: do not force LTR. Use first-strong direction (`writingDirection: 'auto'` / isolate marks), align to the start of the text's own direction, and keep digits and phone numbers LTR. Rewrite EXPERIENCE:276.
- OTP direction: boxes fill left to right in every language (codes are numerals); DESIGN:931 changes to match EXPERIENCE:496. Autofill and auto-submit: verify the existing code (grep OTP in apps/mobile/src); state what exists and mark anything else `[ASSUMPTION]`; auto-submit on the sixth digit stays as today and is not specified as new.
- Validation timing: errors show on blur or after the first Continue tap with the field focused; Continue stays disabled-until-valid only for fields with no error to explain; replace the "errors only after submit with disabled button" combination that hides errors. State the final rule once in Interaction Primitives.

## D7. DESIGN vs EXPERIENCE contradictions (rubric and cold read)
- Home hero order: settle in one place. Use the order in EXPERIENCE MA-09; DESIGN follows.
- Close control position: at the end of the title row in LTR, mirrored in RTL (start/end logical), in both files.
- MA-15 dominant element: the weight line (chart) dominates, with the numeral 48; DESIGN's "72 pt weight numeral" is corrected.
- Goal pill wrap threshold: use whichever the existing code uses (grep `weeklyGoalSheet`/goal pill in apps/mobile/src); otherwise 360. One value in both files.
- Gates (MA-31, MA-32): gate screens use the platform accent. MA-31 has a primary button ("Check again"); MA-32 has "Log out" only plus its status note. DESIGN's "no accent fill" is rewritten to "no gym accent". 
- Archetype names: use the names in DESIGN for both files.
- Android calendar hit size: name it as an exception in EXPERIENCE if kept (or raise to the 44/48 target).
- Streak unit: verify in the app (apps/mobile/src/app/(tabs)/streak.tsx and the streak lib) whether the streak counts days or weeks and write it once, with the label wording. Calendar legend, day detail and standing row get sizes from tokens.
- Date and time patterns: define once in Voice and Tone (long date, short date, time, relative day, month-year) per locale, Western digits, Monday-first week; reference everywhere.
- Frontmatter: EXPERIENCE gets `name`; its `sources` list includes the master PRD IDs it cites (FR-148, NFR-027, etc.) by the master PRD path; DESIGN and EXPERIENCE use the same path form for sources.
- Duplicated specs (tab bar, imagery, gym identity, status semantics): one owner each. DESIGN owns visuals; EXPERIENCE owns behaviour and refers by `{token}` or section name instead of restating values.
- `{colors.surface}` theme shorthand and the `-ar` typography mapping: state the resolution rule in a short "How tokens resolve" note at the top of DESIGN Colors and Typography (not only in a comment).

## D8. Distinct structure for screens that would build as card stacks (cold-read 10)
Give each a stated dominant element and a layout that differs from its siblings. Proposals, all `[ASSUMPTION]`:
- MA-01 language: three large native-script words stacked full-width, each its own big tap row with the language name in its own script at `headline`, no card chrome, selected shown with a check and the accent underline.
- MA-06 experience level: a vertical ladder, three rungs connected by a line, rung glyphs get bigger with level.
- MA-07 goal: two-column glyph grid with large glyphs, one dominant selected tile.
- MA-31 awaiting-registration: a three-step "you are here" diagram as the dominant element.
- MA-32 suspended: a large neutral glyph, a short statement at `headline`, the gym's name/logo as the anchor; no steps.
- MA-21 badges: first row large "latest badge" hero, the rest in the grid; locked badges recede.
- MA-24 streak: the numeral and flame hero, the calendar as the second block, a plain list for the standing row; no panel around each.
- MA-09 Home: the blocks below the hero state their container (hairline-separated sections or plain, never cards), and say which is a list.
- Lists (MA-11, 13, 14, 25, 26, 28): dominant element is the title plus one summary line above the list (count, next item), the list itself plain rows with dividers.

## D9. Housekeeping
- The memlog claims the red rule was reconciled; after this pass it will be true. Append the new decisions to the memlog.
- Do not touch the "Needs a logic change" 11 + 6 tables beyond D5.
- Do not add HTML mocks.
- Keep `status: draft`.
