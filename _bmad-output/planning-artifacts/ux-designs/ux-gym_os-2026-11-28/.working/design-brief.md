# Design brief for the distill subagents (Fast path, all choices are [ASSUMPTION] for the owner to review)

Owner has delegated taste decisions ("do your work, don't ask me"). Everything below is a proposal tagged [ASSUMPTION] in the spines. Hard constraints come from the final PRD `prds/prd-gym_os-2026-11-28/prd.md` (FR-252..FR-270, NFR-030..NFR-035).

## Hard constraints (decided by the owner or the PRD)
- Member app only (apps/mobile). Dark AND light themes, designed as their own. EN, FR, AR with RTL. Western digits (0-9) in Arabic.
- Native tab bar stays (expo-router unstable-native-tabs): icon swap (SF symbol / drawable / PNG template), label text+style, bar background, selected colour, tint, badge, blur. No custom tab shape.
- No photography-led design. At most a handful (single-digit count) of stock images in the whole app; list them.
- Per-gym accent (gym.primary_color) applies to defined roles only: primary action, selection, progress. Status colours are platform-fixed and never take it. Onboarding/auth shell always uses the platform accent #E0971F. A gym colour failing contrast is adjusted automatically for text and controls.
- Contrast: text >= 4.5:1, UI >= 3:1, both themes, after accent adjustment. Only state a ratio if you computed it (use `uv run python` or node; do not invent numbers).
- Presentation only: no behaviour change. Where a needed state does not exist in code today, mark it "needs a logic change" (see conflicts in .memlog.md: payment timeout/fallback states; onboarding persistence across an RTL restart; language source of truth).
- No HTML mocks, no images. Specify screens as text with named tokens and ONE dominant element each. No hex literals in screen specs, only {token.path} references.
- Check-in: the member SCANS the gym's static QR (expo-camera). The app never shows a member QR.

## Proposed direction (assumptions)
- Brand feel: confident, athletic, editorial-clean. Character comes from type scale, whitespace, layout variety and motion, not from photos or card boxes.
- Colours: semantic role tokens, each with dark and light values: background, surface, surfaceRaised, textPrimary, textSecondary, textTertiary, border, borderStrong, accent (gym-overridable), onAccent, accentMuted; status: success, warning, danger, info, actionRequired (each with a text-safe and a fill-safe variant per theme). Start from the existing mobile dark values in .working/existing-spines-extract.md (dark base ~#0A0F17, platform accent #E0971F) and the old web palette for the light theme (bg #FAFAF7, ink #1B2A41). Replace the hard-coded error red #F87171 and the occupancy/status palettes with tokens. Say which hard-coded colours are status (fixed) vs decorative (accent or neutral).
- Typography: keep Barlow for Latin (already bundled, brand continuity) but widen the range and stop using heavy uppercase everywhere: uppercase only for small labels. Scale (proposal): display numeral 72/72, hero numeral 48/52, title 28/34, heading 22/28, subheading 18/24, body 16/24, label 13/18 (uppercase allowed), caption 12/16. Arabic: Tajawal (400/500/700/800) pairs with Barlow; set line-heights 1.15x larger for Arabic, no uppercase, no letter-spacing on Arabic. Flag bundle cost and the need to verify glyph rendering.
- Layout archetypes (the cure for "one container pattern"): Hero-and-stack (Home), Scanner (Check In), Day-strip + divided list (Classes), Numeral-hero (Streak), Identity + stat strip + grouped list (Profile), Single-question form step (onboarding), Amount + status timeline (payments), Divided list with section headers (history, notifications), Celebration full-bleed (milestone). Cards are allowed but never the default list container.
- Spacing: 4-pt base; screen margin 20; section gap 32; hero gets 48 top breathing room.
- Shape: radius tokens chip 8, control 12, sheet 24, pill 999; hero surfaces may be squared-off at one corner for character [ASSUMPTION]. Dark: flat surfaces with hairline borders, no drop shadows. Light: soft low-opacity shadow on raised surfaces, hairline border elsewhere.
- Iconography: ONE set, Phosphor (Regular for default, Fill for selected/active). Tab icons exported from the same set as PNG templates for the native bar. Remove Material Icons and starter leftovers. Directional icons list: back, chevron, arrow, progress; they mirror in RTL (use start/end semantics). Do not mirror: play, check, clock, QR, warning.
- Motion: tokens for duration (instant 100, quick 180, base 280, slow 480) and easing; count-up numerals, ring fill, state crossfades, sheet slide; honour reduce-motion by swapping to opacity-only; RTL flips horizontal motion.
- Imagery: list at most these stock images: splash/launch (brand mark only, no photo), milestone celebration backdrop (1), empty state for classes (1), empty state for progress photos (1). Everything else is type, numerals, shapes and the gym's own logo.
- Dominant element per screen (proposal): Home = today's state hero (next action: check in / next class) with the streak numeral; Check In = the viewfinder; Classes = selected day's schedule; Streak = the streak numeral and goal ring; Profile = identity + plan status; Onboarding = the one question; Pay = amount + state; Notifications = unread items; Leaderboard = the member's own rank; Progress = the weight line; Badges = latest badge.
- Gym identity (FR-261): gym logo + name in the Home header and the Profile identity block and on gate screens; accent roles as above.

## Sources the subagents must use (read them; extract, do not copy wholesale)
- PRD: _bmad-output/planning-artifacts/prds/prd-gym_os-2026-11-28/prd.md
- Surveys: .working/screens-tabs.md, screens-onboarding-gates.md, screens-stack-a.md, screens-stack-b.md, foundations.md
- Old spines extract: .working/existing-spines-extract.md (member-app rules that must survive; IDs MA-01..MA-23 and key flows 1,2,3,8,12,16 are mirrored verbatim when reused)
- References: .working/references-mobbin-2.md and the PRD workspace research-references.md and research-competitors.md
- Skill rules and shape: /workspaces/gym_os/.claude/skills/bmad-ux/references/design-md-spec.md, assets/design-example-mobile.md, assets/experience-example-mobile.md
