# Accessibility review: GymOS member app revamp (DESIGN.md + EXPERIENCE.md, 2026-11-28)

Reviewer stance: hostile but fair, WCAG 2.2 AA plus iOS HIG, Material accessibility and React Native accessibility props. Read-only on the specs. Every colour ratio below was recomputed from the hex values in the DESIGN.md frontmatter with an independent script (WCAG relative luminance, 8-bit rounded hex), not taken from the spec's table. Estimates that are not computed are marked "estimate".

Line references: `D:` = DESIGN.md, `E:` = EXPERIENCE.md.

## Verdict

**Approve with required changes.** The colour system is the strongest part of the spec. Every ratio the spec quotes reproduces exactly (including the 10-colour accent fixture and the 4.583 on-accent floor), and status is consistently colour plus icon plus word. The weak areas are the ones that the spec treats as someone else's problem: font scaling (target is "+2 steps", about 124% on iOS, against WCAG's 200%; fixed-height tokens; amount numeral width), the camera check-in for members who cannot see the viewfinder, indefinite pulses, gesture-only actions, OTP and validation behaviour, and the absence of any high-contrast, Increase Contrast, Reduce Transparency or orientation position. None of these is a redesign. Most are one rule each in the spec.

Counts: 0 critical, 4 high, 25 medium, 18 low (47 findings).

Must fix before build: A3-1, A2-1, A2-2, A2-4 (high), then A8-1, A8-3, A4-4, A1-2, A5-1, A3-7 (medium, cheap, high leverage).

---

## 1. Contrast

Reproduced exactly, both themes, nothing failing among the pairs the spec claims: text-primary/secondary/tertiary on the three surfaces (dark lowest 4.68, light 5.01), border-strong UI (3.53 / 3.22), platform accent-fill UI (5.93 / 3.05), accent-text (7.88 dark; light 4.60), on-accent on accent-fill (8.62 / 6.02), all six status `text` on three surfaces, `fill` UI on background, `on-fill` on `fill` (lowest 4.56 neutral dark, 4.83 neutral light), `text` on own `tint` (all above 5.1), overlay-button label on its on-fill (4.56 to 5.7), toast (17.75 / 15.19), scanner hint white on 65% black over a white frame (7.00), tab label/indicator/Android icon for all ten fixture colours (4.52 / 3.00 / 4.74 minimum), tab badge (4.40 to 7.71). The algorithm claim "higher of white or black is at least 4.58" is mathematically correct (crossover luminance 0.179 gives 4.583). No contrast failures were found in the declared pairs. Findings below are about undeclared pairs, margins and unsupported assumptions.

**A1-1 [medium] Zero-margin tokens in a bright-sun product.** The product target is outdoor glare on mid-range LCD panels, but the AA floors are met with no headroom: light accent-text 4.60 (platform) and 4.52 (grey, white fixtures); light tab label 4.52; light accent-fill as UI 3.00 to 3.05; light border-strong 3.22; dark neutral on-fill 4.56; dark text-tertiary 4.68; light overlay white-on-success 5.02. The gym-accent algorithm stops at the first passing step (D:711-712), so every adjusted colour lands at exactly 3.00 to 3.05 and 4.52 to 4.60. Fix: raise the algorithm targets to 3.15 and 4.65 (a visible cost of about one 0.005 OKLCH step on the worst fixtures), and state that `text-tertiary` is never used for an essential fact (it currently also colours future calendar numerals and disabled labels).

**A1-2 [medium] Focus ring is the same colour as the thing it rings.** D:900 gives every control a "2-point `accent-fill` ring"; the primary button fill is `accent-fill`. Ring against button = 1.00:1, so keyboard, Switch Access and TalkBack-with-keyboard users get no visible focus on the primary action. The same token also marks "selected" on tiles, segments and goal options, so focus and selection are indistinguishable on those. Fix: ring = 2 pt `text-primary` (contrast 15.7 to 17.8 against all backgrounds) with a 2 pt gap (offset) from the control, or a double ring (`background` gap then `text-primary`). Add a `focus-ring` token pair.

**A1-3 [medium] Celebration text over a stock image has no contrast rule.** D:988 and E:754 put `celebration-numeral` in `text-primary` over "the one stock image, duotone in `brand-navy`". Light theme: `#14202F` on `#1B2A41` is 1.14:1 if any image area sits behind the numeral, logo or button label (dark theme 13.35). The spec says the duotone "works in both themes" but never says where text sits relative to it. Fix: the backdrop is a bounded area that never sits under text, or add a scrim token and require 4.5:1 for all text over the image in both themes.

**A1-4 [medium] Scanner title row is theme-coloured over a theme-invariant camera.** D:1006 draws back/close glyphs in `text-primary`; E:603 puts the title row and close icon over the camera. Light theme: `#14202F` on camera black is 1.28:1, and a light-theme status bar (dark icons) would also vanish. Fix: on MA-10 the title, close glyph and status bar use `scanner-text` and light status-bar style regardless of theme; add to the scanner token list.

**A1-5 [low] Brackets must sit on the scrim edge to be seen.** `scanner-frame` is white with no outline. Against a sunlit white wall inside the target it is 1.0:1; it is only visible because half of the 3 pt stroke sits over the `scanner-scrim` (7.0 worst case). D:937 does not say the brackets straddle the scrim boundary. Fix: state it (or add a 40% black outer stroke).

**A1-6 [low] Undeclared forbidden pair.** `text-tertiary` on `accent-muted` is 4.28 (dark) and 4.36 (light); D:813 forbids accent colours on the muted wash but not tertiary text. Add it to the rule (tile and goal-option helper lines are the risk).

**A1-7 [low] Occupancy segments differ from each other by only 1.63:1 (dark) and 2.08:1 (light).** Each is fine against the background and the word carries the level, so this is acceptable under 1.4.11, but filled = `text-primary` would give a much clearer meter at no cost.

**A1-8 [medium] Tab bar contrast numbers assume an opaque `surface` the native bar may not give.** D:965 allows "system blur" and E:429 leaves iOS 26 glass to the system. A translucent bar takes its background from the scrolling content beneath, so the 4.52 / 3.00 / 6.62 figures (D:798-803) are not guaranteed, and iOS can override the selected tint on glass. Reduce Transparency is not mentioned anywhere. Fix: specify opaque `surface` (no blur) for the bar, or add "contrast verified on device on glass over worst-case content" to the owner checklist and say the numbers hold only for the opaque case.

Solid, no action: the status system, the overlay-button pairs, the light/dark `on-accent` handling, the honest list of failures found and fixed (D:810-815).

---

## 2. Touch targets, text size, font scale

**A2-1 [high] The font-scale target is below WCAG 1.4.4 and unmeasurable.** D:844 and E:270 promise "plus two steps without clipping". On iOS two steps above default (Large to xxLarge) is about 124%; WCAG wants 200% and iOS accessibility sizes go to about 310% (AX1 about 165%, AX2 about 195%, AX3 about 235%). Android allows 200% (Android 14+ non-linear scaling). Beyond +2 steps the spec only says "reflow" and E:388 says "largest system size" with no pass criterion. Fix: set the test matrix as iOS AX2 and Android 200% (and Display Size largest, which also shrinks effective width to about 290 dp) on Home, Check In, Classes, Streak, Profile, Renew, Pay for session, MA-03; criterion: no clipped, overlapping or ellipsised essential text, every action reachable by scrolling.

**A2-2 [high] Fixed-height tokens contradict "buttons grow".** The frontmatter uses `height`, not `minHeight`: primary and secondary button 52 (D:389,398,409,418), input 52, segmented control 44 (D:383), goal option 44, status-chip padding only but streak and session chips 36 (D:524,534), month bar 44, OTP box 44 by 56 (D:419), tertiary button 44. At 200% the button label alone is 32 sp x about 1.25 = 40 plus padding, which does not fit 52 (label clipped on the one action per screen, including "Pay 25,000 FCFA"). E:270 says buttons grow; DESIGN tokens say they do not. Fix: rename all to `min-height`, add vertical padding tokens, and state that single-line controls become multi-line (segmented control: stack vertically as radio rows above 130%).

**A2-3 [medium] 130% numeral cap fails 1.4.4 where the numeral is small.** D:844 and E:270 clamp display, hero, stat and calendar numerals at 130%. For 32 sp and larger numerals this is a defensible compromise if recorded; for the calendar day number (`body-small-strong`, 14 sp, clamp 18 sp) it is not: that digit is the content of the cell. Fix: above fontScale 1.3 replace the 7-column grid with a vertical list of visit days for the month (the spec already has day-detail rows) and record the cap as a known deviation for the large numerals.

**A2-4 [high] Payment amount can overflow at a 360 pt screen.** Display numeral 72 sp 800 weight, capped at 130% (94 sp), 320 pt usable width. Estimate with about 0.58 em digit width (confirm with Barlow 800 metrics): "120,000" about 271 pt at 100% and about 352 pt at 130%; "25,000" about 229 / 298. Annual plans in FCFA are routinely 6-digit. D:821 and E:280 say the amount is never split, but no fit rule (shrink, smaller suffix style, or placing "FCFA" on its own line) is given, and "FCFA" is part of the same isolated run. A clipped or wrapped amount on the payment screen is a money-trust failure. Fix: define `adjustsFontSizeToFit` down to 48 sp with the suffix in `stat-numeral` or `body-strong` on the baseline, tested with 8 characters at 360 pt and 200%.

**A2-5 [medium] Tab labels are "the native bar's concern" (E:270).** Five labels at 12 sp on a 360 dp Android bar (72 dp per tab) at 200% become 24 sp; "Check In", "Classes" (FR "Cours", "Série") and Arabic equivalents will truncate or wrap, and iOS UITabBar labels do not scale without the large-content viewer. The claim that the bar "sets its own label metrics" is unverified (D:205 NOTE). Fix: per-language label budget (8 characters Latin, about 7 Arabic), test at 200% on Android, accept the 12 sp exception only with those two mitigations; every tab already has an accessibility label (good).

**A2-6 [medium] 44 versus 48 is inconsistent, and adjacent targets are tight.** E:271 says 48 dp on Android for every control with one exception (calendar below 360 wide), but D:978 sets the calendar hit area to 44 on Android at all widths. D:402 tertiary button 44 with no Android value; OTP boxes 44 wide; Shield chip 44; notification icon and bell badge 36; calendar columns have 3 pt gaps, so neighbouring 44 pt targets nearly touch (one-handed use in the sun is mistap-prone). WCAG 2.5.8 (24 px) passes everywhere including 38 pt cells; the issue is the spec's own and Material's 48 dp. Fix: one rule: hit area = max(visual, 44 iOS / 48 Android) via `hitSlop` on every control, with at least 8 dp between adjacent targets; list the calendar as a recorded exception for both platforms.

**A2-7 [low] One-handed reach.** Back and close controls are top-corner (D:1006); modals MA-30/MA-17 (payments) have only the top close. Android back and iOS swipe-down exist for sheets, but payment modals do not say they are swipe-dismissible. Fix: allow swipe-down dismiss on payment modals when not mid-request, or add a bottom "Close" tertiary button in the idle state.

Solid: 14 sp essential floor with the "never only in caption" rule (D:844, E:269); the caption 12 sp uses are all repeated elsewhere; list rows min 56; the Arabic line-height set.

---

## 3. Screen reader

**A3-1 [high] Check In is not operable without sight; the spec claims otherwise.** E:281 says "Every flow is completable with the platform's screen reader and switch access". MA-10 (E:600-618) specifies no label or role for the camera view, no announcement that scanning started, no spoken or haptic cue for "QR detected", no announcement for the 15 s "Move closer" nudge, and no non-camera route (a member QR is forbidden, E:55). The 220 pt target also suggests the decoder may be limited to the box (unspecified). A blind or low-vision member cannot aim a phone at a QR they cannot find. Fix, no logic change except the first: (1) decode the full camera frame, not just the target, and say so; (2) viewfinder `accessibilityLabel` ("Camera. Point your phone at the QR code at the gym entrance."), announce "Scanning" on mount and the nudge text when it appears; (3) haptic tick on first detection; (4) when a screen reader is active, success overlay does not auto-dismiss in 2.5 s and focus moves to its title; (5) an explicit "Ask the front desk to check me in" path in the permission-denied and scanning states, documented as the accessible alternative (the staff check-in already exists in the product); (6) add Check In to the Flow 23 owner checklist as a TalkBack and VoiceOver pass line.

**A3-2 [medium] Roles, headings and states are asserted, not specified.** E:267 says "every interactive element has a role, label and state" but nothing says screen titles and section headers carry `accessibilityRole="header"` (heading navigation), standalone text actions are `link` or `button`, segmented control items are `tab`/`radio` with selected state and "1 of 3", goal pills and language rows are `radio`, and switches use the native `switch` value. E:147 puts "on/off" in the label, which double-announces next to the native value. Fix: add a one-table roles map to E:Accessibility Floor.

**A3-3 [medium] Announcement mechanics differ per platform and the spec assumes one.** "Polite live region" (E:267, E:272) and `alert` role (E:163, E:604) work on Android through `accessibilityLiveRegion`; on iOS, React Native has no live regions and `alert` is not reliably spoken, so payment transitions and check-in results can be silent on VoiceOver. Overlays and sheets also need modal semantics: `accessibilityViewIsModal` on iOS and hiding background from TalkBack, focus placed on the overlay title when it appears, and focus restored to the trigger on dismiss (only sheets are said to trap focus, D:925). Fix: specify `AccessibilityInfo.announceForAccessibility` plus `setAccessibilityFocus` for overlay arrival, payment phase change and form errors, and focus return rules for sheets and overlays.

**A3-4 [medium] Numerals, units and countdowns have no spoken form.** Hero streak numeral, ring centre and amount are bare text. A count-up (D:913, one text node updated) will make TalkBack re-announce intermediate values unless the label is static. "FCFA" is read letter by letter by VoiceOver and "MM:SS" as digits. Fix: a formatter that outputs spoken labels (`"12 day streak"`, `"25,000 francs CFA"`, `"4 minutes 59 seconds"`, `"72.4 kilograms"`) per locale, group the numeral with its eyebrow as one element, and for MA-04 announce the lockout once at start and once at expiry, not each second.

**A3-5 [medium] Payment timeline states are not exposed and the announcement list is short.** D:952-963 defines six node states by colour and glyph. Nothing gives the nodes an accessible state word ("current step", "done", "result unknown", "blocked"). E:267 lists announcements as "request sent, still waiting, confirmed, not approved" but the proposed unknown, blocked, offline-while-waiting states (E:237-241) are not in it. Fix: step element label = step title + state word; add the three states to the live announcements.

**A3-6 [medium] No language tagging for mixed-script strings.** MA-01 shows "Language / Langue / اللغة" and three language names in their own script (E:474); VoiceOver reads them in the current voice. Latin gym and plan names appear inside Arabic sentences. Fix: `accessibilityLanguage` on iOS per language row and per gym-authored string where known; accept Android best effort.

**A3-7 [medium] Gesture-only actions exist despite the claim.** Pull to refresh is the only refresh on Home, History, Classes, Streak, Badges, Leaderboard, Calendar, Entries (E:247); WCAG 2.5.7 (dragging movements) needs a single-pointer alternative, and TalkBack has no built-in pull-to-refresh gesture. MA-23 (E:709) lists swipe-down as its only dismissal besides Save, and the grabber is not an action. Fix: add a custom accessibility action "Refresh" on each scroll view (and an "Updated N min ago, refresh" row on the longest-lived screens), a visible Cancel or Close in MA-23, and an `onAccessibilityEscape`/dismiss action on every sheet.

**A3-8 [low] Decorative and image rules are thin.** No rule for hiding decorative glyphs next to words (status chip icon, row icon, notification icon), no alt convention for gym logo (hide it when the gym name is adjacent), avatar, progress photos (use the date) or occupancy segments (hide, the word carries it). Light-theme gym logos sit on white `surface-raised` (D:896), so a white logo is invisible; harmless only because the name is beside it.

**A3-9 [low] Calendar cell label examples, not the full state list.** E:267 gives "Monday 12 October, visited"; add today, at-risk (with hours), shield-saved, pending sync, milestone, future. 31 focus stops per month is acceptable given the summary sentence above the grid, but say the summary comes first.

Solid and consistent with good practice: ring as one progressbar with min/max/now; leaderboard row as one element; calendar full-date labels; month swipe disabled under a screen reader; chart as one sentence plus the entries list as the equivalent; focus to the screen title and to the celebration headline; focus-trapped first-open leaderboard notice; at-risk hint polite not alert; payment live region exists.

---

## 4. RTL and Arabic

**A4-1 [medium] "Isolate with an LTR run ... Latin gym and plan names" (E:276) is wrong for gym-authored text.** Gym, plan and class names are shown as written (FR-270) and may be Arabic inside an English or French UI, or Latin inside Arabic. Forcing LTR on an Arabic plan name scrambles it. Use a first-strong isolate (FSI, or `writingDirection: auto`) for every user- and gym-authored string (names, plan names, class names, leaderboard labels like "Chantal N."), and reserve forced LTR isolates for phone numbers, OTP, amounts, times, units and references. D:840 is closer to right ("Latin gym names") but E:276 will be the one built.

**A4-2 [medium] Arabic keeps the Latin size floor.** `body-small-ar`, `label-ar` are 14, `caption-ar` and `tab-label-ar` 12 (D:237-266). Arabic at the same point size has smaller apparent size and thin joins and dots; at 12 to 14 in sun on mid-range panels it is the weakest text in the app. D:842 defers to "check on a device" with no threshold. Fix: Arabic floor 15 for essential text (body-small-ar and label-ar), 14 for caption-ar and tab-label-ar, or state a numeric acceptance test (Arabic reader reads the stat strip and class meta at arm's length outdoors). Also say what happens when Tajawal fails and the Noto Naskh fallback applies: its vertical metrics differ, so keep the 1.15x line heights as `minHeight`, not exact heights.

**A4-3 [medium] Truncation policy is missing for longer French and Arabic strings.** Only "headings never wrap to more than two lines (three for headline)" exists (D:844). No per-component line limits: list-row title and meta, Home header gym name beside a 40 pt logo, bell and avatar, segmented labels ("Mes réservations"), status chips, class and plan names from the gym, tab labels. Fix: one rule: essential facts wrap and are never ellipsised; non-essential gym text may ellipsise at two lines with the full text reachable in the row detail; chips and segmented items wrap or stack.

**A4-4 [medium] OTP direction is specified two opposite ways.** D:931: boxes "lay out and fill in reading order (start to end, so right to left in Arabic) while the digits stay Western". E:496 and E:493: boxes "always LTR", "box order stays typing order". A code read from an SMS is read left to right; filling right to left would also put the first typed digit at the wrong end of a pasted string. Fix: boxes always LTR, matching E; correct D:931.

**A4-5 [low] FCFA in Arabic.** The suffix is Latin "FCFA" inside an Arabic sentence (E:125, E:280), isolated, which is correct for layout but a Latin abbreviation for an Arabic-only reader; spoken form is covered in A3-4. Also confirm the formatter is not hard-wired to XAF/XOF if Arabic-language markets with other currencies are in scope. Owner decision, not a defect.

**A4-6 [low] Western digits (FR-264, decided).** Correct for the Maghreb and Sahel; some Arabic readers (for example Sudan) read Eastern Arabic-Indic digits more easily. Already recorded as decided; the device risks the spec lists (Arabic number pad, OS dialogs) are the right ones. Only action: keep the Arabic native-reader sign-off on numerals, not just strings.

**A4-7 [low] Mirroring list gaps.** The lists (D:911, E:275) are right (check, clock, play, scan, camera, flame, plus, x stay; back, caret, forward, progress, sign-out mirror). Not listed: `clock-counter-clockwise` (used in the "Check payment history" primary button; rotation glyphs are not mirrored, but a history arrow often is, decide), `arrows-clockwise` (refresh, do not mirror), the ring (the spec mirrors the fill direction; acceptable since arcs are discrete segments, but Material does not mirror circular determinate indicators), and the chart axis (already flagged for the native reader). Add the three glyphs to the table.

Solid: logical start/end throughout, bidi isolates for phone, OTP, amounts, times and units applied per text node, Arabic uppercase and letter spacing off, Western digit pinning with named risk surfaces, Arabic six-category plurals, mirrored swipe sense and chevrons, camera never mirrored, tab order follows layout direction, Monday-first deviation recorded.

---

## 5. Motion, reduced motion, timers

Reduced motion is the best-specified area: every transition becomes a 180 ms fade; count-up, ring, pulse and slide jump to the final state; OTP shake becomes a static line plus haptic; skeleton static; read before first frame (E:254, D:1027). Remaining gaps:

**A5-1 [medium] Indefinite pulses violate 2.2.2 (Pause, Stop, Hide).** The scanner brackets pulse "once per `duration-pulse` while scanning" (D:441, D:1027), indefinitely; the active timeline node has a "slow pulse" for as long as a payment waits (up to the 10-minute window, E:238). Both are movement that starts automatically and lasts longer than 5 s. The at-risk outline already has the right model: "three cycles then static". Fix: apply "three cycles then static" to the bracket pulse and the active-node pulse (re-armed on state change).

**A5-2 [medium] Auto-dismiss is too short for slow readers and screen reader users.** Toast 3 s, one line (D:935, E:151); success overlay 2.5 s (D:943). The audience includes members with low literacy in the interface language, and TalkBack/VoiceOver speech plus magnification can exceed 3 s. The "Your session expired" toast (E:101) is the only signal for a forced logout and sits on MA-01. Fix: toast duration = max(5 s, 0.4 s per word), use Android `AccessibilityManager.getRecommendedTimeoutMillis`, pause on touch, and put the session-expired and any error that needs action in a persistent banner, not a toast; success overlay: tap to dismiss or at least 5 s when a screen reader is on.

**A5-3 [low] Skeleton pulse rate vs the spec's own rule.** D:1000 and D:309 give `duration-slow` 480 ms for an opacity cycle between 1 and 0.5. If 480 ms is the full cycle that is 2.1 Hz, contradicting "nothing flashes more than once per second" (E:272, D:1027). The luminance swing is tiny (surface vs background about 1.2:1), so there is no 2.3.1 risk, but the rule is false as written. Fix: full cycle at least 1000 ms and say "full cycle".

**A5-4 [low] Runtime changes of Reduce Motion.** Spec says it is read before the first frame; subscribe to changes too (`AccessibilityInfo` change event) so toggling while the app is open takes effect.

Solid: no flashing content, no auto-playing video or sound, no time limit on the payment waiting screen (no timeout on the member's side, 45 s is only a hint line), no countdown pressure, celebration respects reduced motion and keeps haptics.

---

## 6. Colour independence

Solid. Status is colour plus icon plus word everywhere it matters (chips, overlays, banners, timeline nodes, notification icons); occupancy has word plus segments; calendar states are distinguished by shape (fill, outline, dash, glyph); streak and badges use words and checks; own leaderboard row has border, wash and "You" tag. Findings are small.

**A6-1 [low] At-risk vs today cell.** Both are 2 pt outlines; the only non-colour difference is a `clock` glyph whose size is not in the token list (only star 14 and shield 12 are) plus 12 sp hours crammed into a 40 pt (38 pt on narrow screens) cell that also has a numeral. Fix: specify the clock glyph size (at least 12) and position; the hint sentence below the grid already repeats the fact.

**A6-2 [low] Pending vs empty cell** is a 1 pt dashed `border-strong` line against a 1 pt solid `border` line: the dash pattern is the only cue and is hard to see at 1 pt. Make pending 2 pt.

**A6-3 [low] Selection by border only.** Tile and language tile selected state (D:921, D:696) is `accent-muted` plus a 2 pt accent border, with no check, while E:521 and E:713 add a check for goal rows and MA-23. Add a check or filled radio mark to every selected tile and goal option so selection survives a monochrome or high-contrast display.

---

## 7. Theme and system settings

**A7-1 [medium] Portrait lock fails 1.3.4 (Orientation, AA) without a stated exception.** E:26 and E:446: "portrait only", "No landscape". Orientation is not essential for any screen here. Members with a phone on a bike or wheelchair mount, or with low vision using landscape for larger text, cannot rotate. Android 16 also stops honouring portrait locks on screens at or above 600 dp, which the spec designs for anyway. Fix: allow landscape (single column, 480 cap already specified), or record Check In (camera) as the only portrait-locked screen and the rationale.

**A7-2 [medium] No position on Increase Contrast, High Contrast text, Bold Text, Reduce Transparency, Button Shapes.** No match anywhere in either file. Consequences: `border` (1.16 to 1.59:1) is the only separator for tiles, avatar and input-less cards; tertiary buttons are accent-coloured text with no container or underline (identification by colour only); custom static font files ignore Bold Text; Reduce Transparency is not mapped (see A1-8). Fix: one paragraph: when iOS Increase Contrast or Android high-contrast text is on, `border` becomes `border-strong`, `text-tertiary` becomes `text-secondary`, tab bar opaque, tertiary buttons gain an underline or trailing glyph; Bold Text maps 400 to 600/700 (Tajawal 500 to 700).

**A7-3 [low] Narrow effective widths.** Display Size largest on Android makes a 360 dp phone about 290 dp effective; the spec tests under 360 only down to 320 (D:978 arithmetic stops at about 38 pt cells). Add 280 dp to the width matrix.

Solid: system dark/light is the default (FR-259) and the member can force either; theme change is instant without restart; status bar and keyboard follow the theme (except the scanner, A1-4); the dark splash in a light theme is documented.

---

## 8. Forms and OTP

**A8-1 [medium] Disabled-until-valid plus errors-only-after-submit means the user never gets an error.** E:156, E:488 and E:512: "Continue stays disabled until the value is plausible, an inline error appears only after a submit". A disabled button cannot be submitted, so a partial phone number or empty name shows a dimmed button and no explanation. Screen readers announce only "dimmed" or "unavailable". The disabled style is also nearly invisible as a button: `surface-raised` against `background` is 1.05:1 in the light theme (1.33 dark), label 5.74 / 4.68 (exempt as inactive, but unclear to a low-literacy member in sun). Fix: keep Continue enabled and validate on press with an announced error, or keep it disabled and show a persistent helper ("Enter 9 digits") linked to the field; give the disabled button a `border-strong` outline.

**A8-2 [medium] Error association and announcement are not specified.** D:931 and E:156 describe an error line with icon below the field and a coloured border; nothing links it to the input (RN: put the error in the input's accessibility hint or value, set the error on Android), announces it on submit (see A3-3), or says where focus goes (first invalid field). Visual treatment is good: border plus icon plus text, not colour alone. Also, D uses danger, E uses warning for the field error (known, flagged in both files; the accessibility result is the same either way, both pass).

**A8-3 [medium] OTP (MA-03).** (a) E:267 says boxes "announce 'Digit n of 6'" but E:497 and the logic-frozen list (E:4 under Screen Migration Notes) say a single hidden input; a hidden input has no per-box focus. Expose one field "Verification code, 6 digits" with its value, and hide the boxes from assistive tech. (b) Autofill is `[ASSUMPTION]` (E:257) but Flow 1 (E:291) says "code autofills"; make it required: `textContentType="oneTimeCode"` and `autoComplete="sms-otp"` on Android, plus the SMS Retriever or User Consent API if the SMS format allows. (c) Auto-submit on the sixth digit combined with the server counting attempts and the 5-minute lockout (MA-04) penalises one mistyped digit by a screen reader or motor-impaired user. Fix: auto-submit only for pasted or autofilled 6-digit strings; for typed input offer the visible "Verify" button as well. (d) 44 pt wide boxes (Android 48): make the whole row one target that focuses the hidden input. (e) Paste is supported (good); make sure the hidden input exposes the OS paste menu. (f) Direction contradiction is A4-4.

**A8-4 [low] Autofill hints on phone and name fields are `[ASSUMPTION]`.** `textContentType="telephoneNumber"` and `autoComplete="tel"` on MA-02; `name` on MA-05. Cheap and helpful for low-dexterity typing; mark required.

**A8-5 [low] Switch rows state the value in the label** (E:147), see A3-2.

**A8-6 [low] Country picker flag emoji (E:485).** Hide the emoji from assistive tech and read the country name and dial code.

Solid: visible labels above every field (not placeholder-only); placeholder text-tertiary passes 5.37 / 5.01; error never colour-only; `number-pad` and `decimal-pad` choices; digit filter and paste; keyboard does not cover the primary action; French comma risk already flagged as a logic item.

---

## Unsupported or overstated accessibility claims

1. "Every flow is completable with the platform's screen reader and switch access" (E:281): false for Check In (A3-1), pull-to-refresh and MA-23 (A3-7).
2. "Nothing flashes more than once a second" (E:272, D:1027): skeleton pulse cycle can be 2.1 Hz as written (A5-3).
3. Tab-bar contrast figures (D:798-803, D:968): valid only for an opaque `surface`; the spec allows blur and iOS 26 glass (A1-8).
4. "Dynamic type is honoured to plus two steps without clipping (carried over)" (D:844): no step-to-percentage mapping, no evidence, and fixed-height tokens say otherwise (A2-1, A2-2).
5. "Buttons grow in height" (E:270) against `height: 52px` tokens (A2-2).
6. "The day-detail list gives the same information" for sub-44 calendar cells (D:978, E:159): the list is reached by tapping the very cell that is too small.
7. "The native bar sets its own label metrics" (D:205, D:844): not verified, and used to justify the 12 sp exception.
8. "Arabic line heights 1.15x so diacritics are not clipped" (E:270): plausible, unverified for Tajawal or the Noto Naskh fallback.
9. "WCAG 2.2 AA is the bar" (E:266) but the Accessibility Floor addresses only 1.4.1, 1.4.3, 1.4.11, 2.5.8 and part of 1.4.4; 1.3.4, 2.2.2, 2.5.7, 1.4.12, 3.3.1/3.3.3 and 4.1.3 are not mapped (A7-1, A5-1, A3-7, A8-1, A8-2, A3-3).

---

## Tally

Critical 0, high 4 (A2-1, A2-2, A2-4, A3-1), medium 25, low 18. Total 47.
