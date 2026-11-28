# Input reconciliation: PRD vs DESIGN.md and EXPERIENCE.md

Date: 2026-11-28. Read-only comparison of `prds/prd-gym_os-2026-11-28/prd.md` (final) against `DESIGN.md` and `EXPERIENCE.md` (both draft). Only gaps and contradictions are listed. Section names are the spine headings where the fix belongs. "EXP" = EXPERIENCE.md, "DES" = DESIGN.md.

Total: 30 findings (A: 17 contradictions between or inside the spines, B: 13 PRD requirements dropped or only partly covered).

## 0. Route coverage and journeys

- Routes: `apps/mobile/src/app` has 34 files, 3 layouts, so 31 route screens. EXP Information Architecture lists 31 rows (MA-01..MA-32 less reserved MA-22). EXP Per-screen Specs has 31 blocks, one per row. The PRD figure (5 tabs, 8 onboarding plus lockout, about 15 stack, 2 gates = 31) matches. No missing route. Only soft spot: MA-07 is "As MA-06" with no own Dominant, States or RTL line (see B3).
- UJ-1: partly matched. See B13.
- UJ-2: matched by Flow 19. Two soft points only: restart persistence (B5) and device-locale preselection needing a logic change.
- UJ-3: no matching flow. See B8.

## A. Contradictions (spine against spine, or spine against its own rule)

A1. Android tab indicator. EXP Responsive & Platform, "Tab bar" row: indicator `accentMuted` "with the accent icon". DES Components, "Tab bar": selected icon and label are `text-primary`, "not accent, because accent glyphs on accent-muted can fail 3:1 in light". DES Colors also bans accent-coloured content on `accent-muted`. Fix in EXP (follow DES).

A2. iOS tab label contrast (breaks NFR-031). DES Components, "Tab bar": iOS selected tint is `accent-fill`, which is only guaranteed 3:1. That tint also colours the 12 pt `caption` label, which needs 4.5:1. The Android fix in the same paragraph shows the authors saw the problem and applied it to one platform only. Fix in DES Tab bar: label in `text-primary`, icon only in accent, or use `accent-text` for the label.

A3. Status chip placement on Home. EXP MA-09: the hero contains the status badge. DES Components, "Hero module": "the member's status chip sits above the hero, not inside it". Fix in EXP MA-09 or DES.

A4. Occupancy meter fill. EXP MA-09: "in neutral tokens". DES Colors (occupancy paragraph): filled with `accent-fill`. Both claim to resolve the FR-260 open case. Pick one in both files.

A5. Button shape. EXP Component Patterns, "Primary button": "pill". DES Shapes and `button-primary`: radius `md` (12), pills reserved for status and selection. Fix in EXP.

A6. Toast surface. EXP Component Patterns, "Toast": `{colors.surfaceRaised}`. DES Components, "Toast": `inverse-surface` with `inverse-text`. Fix in EXP.

A7. Start of week. DES Layout & Spacing: first day of week is "locale-driven, no longer hard-wired to Monday". EXP MA-24: "week starts on Monday in every locale". PRD FR-262 asks for "the start of the week read correctly". EXP carries a reasoned NOTE FOR UX (server counts Monday to Sunday); DES was not updated and the PRD consequence is overridden, not met. Fix in DES Layout & Spacing and record the deviation against FR-262.

A8. Splash and theme. DES Components, "Gate and launch": dark splash for dark theme, light for light. EXP Interaction Primitives ("Theme change") and Responsive & Platform ("Themes"): splash does not follow the theme, single launch-safe dark, split is only an option. Fix in DES or EXP.

A9. Profile settings entry. DES Layout & Spacing archetype table (Profile row): "settings behind a gear" (gear also in the icon map). EXP MA-12 shows Preferences inline, no gear. A gear implies a new surface, which FR-256 Out of Scope forbids (no new routes or navigation). Remove from DES.

A10. Celebration numeral. DES defines `celebration-numeral` 96/104 ("milestone only"). EXP MA-20 sets the milestone numeral in `{typography.display}` (72). Fix in EXP MA-20.

A11. Progress dominant element. DES archetype table: dominant is the weight line. EXP MA-15: dominant is the current weight numeral with the line under it. FR-254 requires one named dominant element per screen. Align.

A12. Skeleton motion. EXP Component Patterns, "Skeleton": `{motion.base}` shimmer. DES Layout & Spacing: `duration-slow` opacity pulse. Align (also relevant to NFR-032 on mid-range Android).

A13. Gym identity placement (FR-261 asks for per-screen placement). EXP Foundation lists Home header, Profile identity, celebration card, share image, gates "where data is available". DES Layout & Spacing says Home header, Profile identity block and "every gate screen", and omits the celebration screen from that list. EXP per-screen blocks also place logo and name on MA-14 and a gym mark on the MA-12 avatar, which neither list names. One authoritative placement table is needed.

A14. Token names do not resolve (FR-252 traceability). EXP says "DESIGN.md wins on names" but uses names DES does not define: `{colors.accent}`, `{colors.accentMuted}`, `{colors.surfaceRaised}`, `{colors.onAccent}`, `{colors.neutral}`, `{colors.actionRequired}`, `{colors.success.fill}` / `{colors.danger.text}` (DES uses `status-success-fill`, `status-danger-text`), `{typography.display}` / `{typography.heroNumeral}` (DES: `display-numeral`, `hero-numeral`), `{motion.base}` / `{motion.quick}` (DES: `duration-base`, `duration-quick`), `{rounded.sheet}` (does not exist). A lint-enforced token set (FR-252) cannot be built from these references. Fix: one rename pass in EXP.

A15. Stock-image count. EXP State Patterns, "Empty": "the only stock images appear in the three empty states listed below" but only two empty states have an image (Classes, Progress photos) and nothing is listed below that line. EXP Responsive & Platform counts the splash mark as image 1; DES Imagery says the mark is not stock. FR-266 asks for an exact list the owner approves, so the two lists must agree (DES: 3 stock plus 1 mark).

A16. Profile avatar placeholder. EXP MA-05 "initials-free silhouette"; EXP MA-12 "placeholder with initials when no photo". Align.

A17. Accent used outside its three roles. EXP MA-25: notification type icons in `{colors.accentMuted}`. That is decorative (not primary action, selection or progress) and DES forbids accent-coloured content on `accent-muted`. FR-260 limits the accent to defined roles.

## B. PRD requirements dropped or only partly covered

B1. FR-253 (type scale). PRD: at least one **display or numeral** style per screen at twice the body size. EXP Assumptions at a glance sets the ratio to 1.75 for "title-led" screens (gates, onboarding, History, Classes) and calls the intent met "through weight and whitespace". The PRD lets the UX pass set the ratio, but not drop the display-or-numeral qualifier. DES Typography only guarantees 2x "on every screen that has one", which is circular. About 14 screens (MA-01, 02, 03, 05, 06, 07, 08, 11, 16, 27, 31, 32, and parts of 25, 26) have no numeral style. Needs either a numeral element on them or an explicit owner-approved deviation recorded against FR-253. Fix in DES Typography and EXP Assumptions.

B2. FR-256 payment states (timeout unknown, retry blocked, fallback). Designed, but only as EXP State Patterns "proposed new states", all `needs a logic change`, with no threshold (PRD open question 8 on MTN and Orange timeout behaviour is not resolved and the PRD says to verify before designing). Tone is left as "`info` or `actionRequired`". DES Timeline defines only done, active and pending nodes: no node style for unknown or blocked, no visual for the swapped "Check payment history" button. NFR-030 freezes the logic, so the PRD asks for design that the frozen code cannot show. Fix in DES Timeline (add unknown node and tone) and EXP State Patterns (decide tone, mark as epic item), and record that OQ-8 is still open.

B3. FR-256 per-screen states (loading, empty, error, offline, suspended). Gaps:
- Suspended: EXP State Patterns, "Suspended", keeps the generic error on MA-13, MA-15, MA-28, MA-29 and MA-23 ("neutral wording is a follow-up"). Suspended is undefined for MA-09 (assumed gate), MA-11, MA-12, MA-14, MA-18, MA-19, MA-21, MA-25, MA-30.
- Offline: not stated for MA-13 (falls to error), MA-14, MA-25, MA-30 and every onboarding step except a generic "network" line.
- MA-07 has no Dominant, States or RTL line of its own.
The PRD says each screen's states are designed, "not left as defaults". Fix in EXP Per-screen Specs.

B4. FR-256 "no blank screen". EXP admits exceptions: MA-20 pre-visible background-only frame, MA-27 full-screen spinner, MA-29 spinner. Nothing specifies what the member sees between splash and first screen while the root guard resolves session, gym status and onboarding state (gate precedence). That is the most likely blank moment. Fix in EXP State Patterns (add a "launch resolve" row) and DES Gate and launch.

B5. FR-263 restart safety. PRD: onboarding progress and any entered code survive the restart; restart blocked while a payment is in flight. EXP Flow 19 sidesteps the first by removing the language control after MA-01, while EXP "Needs a logic change" row 1 says FR-263 "requires survival". Both lines stay. The payment block is also `needs a logic change`. Net: FR-263's two testable consequences are described as deferred, not delivered, and the flow and the table disagree. Fix in EXP Flow 19 and Needs a logic change.

B6. FR-262 Arabic acceptance. Missing from both spines: the key-completeness check, a stated translation source, and a named native Arabic reader (only "the reviewer" in EXP Voice; DES line on the chart axis mentions a native reader once). PRD NFR/FR-269 also makes the native reader part of sign-off; EXP Screen Migration Notes item 8 omits it. Fix in EXP Screen Migration Notes (items 2 and 8).

B7. FR-268 logging. PRD: the decision is logged in `docs/decisions.md` before any tab bar work. Neither spine nor the migration notes mention it. Fix in EXP Screen Migration Notes, step 2.

B8. UJ-3 and FR-269. No Key Flow for the owner review journey. PRD asks the owner to walk "every tab, onboarding step, stack screen and gate state" on a real device. Nothing says how the owner reaches states that are hard to trigger on a device (suspended, awaiting registration, lockout, payment pending and unknown, offline, expired), so the review would be incomplete. EXP Screen Migration Notes item 8 mentions a checklist, but the checklist is only "the 31 rows", with no per-theme and per-language grid (2 themes x 3 languages = 6 passes per route). Fix: add Flow 23 (owner review) and a state-reachability list in EXP Key Flows, and extend item 8.

B9. FR-267 branded launch. DES Gate and launch says "brand mark, vector asset" and "app icon on brand-navy". No mark, no icon concept and no splash behaviour is specified, so the "Expo starter gone" test passes while nothing on-brand replaces it. Fix in DES Imagery or Gate and launch.

B10. NFR-032 performance. PRD: install-size budget set at the start of the UX pass. DES Typography says "budget not yet set"; EXP Screen Migration Notes item 7 defers it to the build. Shimmer skeletons, count-ups, a runtime OKLCH accent computation, PNG tab icon pairs and four Tajawal files carry no per-screen performance note. Fix: set the budget number (or record why not) in EXP Screen Migration Notes item 7.

B11. NFR-030 scope creep. PRD §5 and FR-256 Out of Scope: no new features, flows or routes, presentation only. EXP "Needs a logic change" lists 16 items, several of which no FR asks for and which are new behaviour: push deep linking from notifications (MA-25), Home tab status dot, global offline signal, camera hardware failure state, decimal separator by locale, notification mark-read failure toast, cached note on Badges, Open-settings link on MA-05, Log out link on MA-08, offline banner on MA-29, pull to refresh on four more screens, OTP autofill hints, "Try again" affordance on MA-04. Only the rows tied to FR-256, FR-259, FR-260, FR-261, FR-262, FR-263 and FR-270 are required. DES Components, "Tab bar" also defines badge tokens as "carried over" although the badge is not implemented today. Fix in EXP Needs a logic change: split "required by an FR" from "spine suggestion, owner to approve or cut".

B12. FR-264 Western digits. Covered for app-formatted text. Not addressed: native surfaces that render digits by system locale (Android number-pad in an Arabic keyboard, OS date pickers, share sheet previews, permission dialogs). The PRD says no Eastern digit "anywhere". Fix in EXP Accessibility Floor, "Western digits": list these as known risks to verify on device.

B13. UJ-1 and journey labelling. PRD UJ-1 (Amina, returning member, light theme, Home first, one clear element, Check In scan, offline edge) has no single flow. Flow 1 (Kwame) is first-install onboarding with a scan. Flow 20 (Amina) is a theme switch and is labelled "UJ-1 of the PRD", but the PRD UJ-1 path has no theme switch. Flow 22 covers only the offline edge. Flow headings reuse the old spine's journey IDs ("UJ-1; mirrored", "UJ-2a", "UJ-7"), which collide with PRD UJ-1..UJ-3. Fix in EXP Key Flows: one flow whose steps are Home arrival, hero dominant element, gym accent, scan; relabel the old flows as "legacy" IDs.

## Requirements with no gap found (for completeness)

FR-254, FR-255, FR-257, FR-258, FR-259, FR-260, FR-265, FR-266 (apart from A15), FR-270 (spine only lists it as a dependency in MA-25 and the logic table; content of templates is backend), NFR-033, NFR-034 (apart from B5), NFR-035 (supportsRTL and locale declaration noted in EXP Responsive & Platform; staged rollout, rollback and the Apple duplicate-app risk in FR-261 are not in the spines, which is acceptable for a UX document).
