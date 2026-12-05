# Epic 32 Context: A look of its own: design system, light and dark themes, gym accent

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

The member app (`apps/mobile`) moves from per-screen hex values and hand-rolled cards to one token system and one shared component library. A member can pick Light, Dark or System (default System) and it applies at once. Any gym colour is adjusted so text and controls stay legible in both themes, proven once here so later screen epics only consume it. The epic also fixes the performance and install-size baseline the revamp is measured against, adds mobile lint to the gate, swaps Material Icons for Phosphor, and removes safe Expo starter leftovers. It is the first epic of the revamp and gates every screen story.

## Stories

- Story 32.1: Baseline performance and install-size budget
- Story 32.2: Token set, theme-aware `useTheme` with dark parity, hex-literal rule, mobile lint in the gate
- Story 32.3: Type scale with real range
- Story 32.4: Light theme goes live: scheme provider, status palettes, elevation, fixed-dark surfaces
- Story 32.5: Theme preference store and the Appearance control
- Story 32.6: Gym accent stays legible in both themes
- Story 32.7: One icon set, Phosphor, in place of Material Icons
- Story 32.8: Motion and accessibility foundation
- Story 32.9: Actions and fields (buttons, input, validation timing, switch, segmented control, focus ring, form frame)
- Story 32.10: Feedback and state components (banner, toast, chips, error face, empty state, skeleton, notice card, refresh row)
- Story 32.11: Structure components (list row, section header, stat numeral, avatar, gym logo, back control, bottom sheet)
- Story 32.12: Starter-template leftovers removed

## Requirements & Constraints

- Presentation only: check-in, payments, streaks, leaderboard privacy and counts, and authorization do not change. Only two logic changes belong here: the theme preference store (32.5) and gym accent contrast against the theme background (32.6).
- Contrast in both themes and with any gym accent after adjustment: text at least 4.5:1, UI strokes and fills at least 3:1. The decorative `border` hairline is deliberately below 3:1; `border-strong` borders anything a member must find. `text-tertiary` never carries an essential fact.
- Status colours are platform-fixed, never take the gym accent, and are always colour plus icon plus word. Red is only for expired or suspended membership, access denied, destructive actions, payment refused or flagged, and field validation errors; recoverable errors, offline, pending, suspended gym and missed streaks are never red. Processing payment moves from info blue to action-required violet.
- Gym accent applies to primary action, selection and progress only; never status, headings, borders, list or notification icons, avatars, focus ring or occupancy.
- Type: essential text at least 14 (only `caption` and `tab-label` are 12); headline exactly 2x body; numerals at least 2x body, tabular, one line, fit down to 0.6, font scale capped at 1.3; essential facts wrap, never ellipsise.
- Accessibility: hit area at least 44 (iOS) or 48 (Android) with 8 between targets; usable at 200% font scale; no gesture-only action; Reduce Motion, Bold Text and Increase Contrast honoured; pulses stop after 3 cycles or 5 s.
- Performance: install size at most 1.5 MB (decimal) above baseline after removals; Home and Check In at most 10% slower. Stories that add or remove weight (32.7, 32.12, later 34.1) append a measured delta to the baseline file; the final gate is Story 38.6.
- Every new i18n key exists in `en.json` and `fr.json` with `pnpm run check:i18n` passing. Arabic and RTL are deferred, but files created or rewritten use start/end properties, never left/right.
- Voice rules are tests: no exclamation marks, loss words, game words or billing words to members, no sentences built from prefix and suffix keys (a shrinking allowlist of existing offenders is cleared by later screen stories).

## Technical Decisions

- Stack: Expo SDK 58, React Native 0.88.1, React 19.3, Reanimated 4.7, react-native-svg. Read the v58 docs, not v57. No UI kit and no new native module in this epic; Phosphor runs over `react-native-svg` (package imported glyph by glyph versus a generated SVG subset, chosen by measured bundle size and recorded in `docs/decisions.md`). Vitest is node-only with no component renderer, so proof is pure-function and source-reading tests plus the owner's device check.
- All hex and `rgba()` live in `src/constants/tokens.ts`. A test parses the DESIGN.md frontmatter and fails on any drift in colour, radius, spacing, typography or motion values. `useTheme()` resolves from tokens and keeps eight legacy keys as aliases so existing screens need no edits. A hex-literal lint rule has a shrinking allowlist enforced by a ratchet test; Story 38.3 drives it to empty.
- Mobile lint joins `.github/workflows/ci.yml` and the `scripts/ci-local.sh` static stage; the new line must still end `|| return 1` for the self-test.
- Scheme comes from a provider with a nested `ThemeScope` to force a scheme (the share image is always dark). The preference is device-wide in AsyncStorage (`gymos.themePreference`), survives log-out, and the root gate waits for its read so there is no wrong-theme first frame. A change calls `Appearance.setColorScheme` with a 180 ms cross-fade and no remount; if Android recreates the Activity, fall back and record it.
- Gym accent: `adjustAccent(hex, scheme)` returns `{ fill, text, onAccent }`, moving OKLCH lightness in 0.005 steps (hue and chroma kept) until 3:1 for fill and 4.5:1 for text against background, surface and surface-raised; `onAccent` is pure white or black by higher contrast. Ten fixture colours with expected hex values come from the UX `.working/accent_test.py`. The cache is keyed by gym id, cleared at sign-out, memoised per hex and scheme; the provider is enabled only when fully onboarded so onboarding and gates stay platform-coloured. `useGymAccentColor()` keeps its string return.
- Status roles are data (`constants/status-roles.ts`): success, warning, danger, info, action, neutral, each with text, fill, on-fill, tint. Existing status lookup tables hold roles, not hex. Dark elevation is flat with a border; light raised uses the token shadow.
- This epic owns the shared components, which later epics reuse by story id and never rebuild: `Text`, numeral fit, motion, count-up, pulse, a11y and spoken-form helpers (32.3, 32.8); buttons, input, switch row, segmented control, focus ring, form frame (32.9); banner, toast, status chip, error face, empty state, permission notice, skeleton, notice card, refresh row, `screenStateOf` (32.10); list row, section header, stat numeral, avatar, gym logo, back control, bottom sheet (32.11). Looks are pure spec modules tested over both themes and the ten accent fixtures. Existing haptics, the celebration motion plan and the at-risk pulse are logic-frozen; no haptic is added in shared components.
- Dev-only `src/app/dev/design-check.tsx` (registered only when `__DEV__`, not one of the 31 routes) is where component stories prove theme, language, font-scale and accessibility items; each story adds its section.
- Starter removals (32.12) keep `ThemedView`, `AnimatedSplashOverlay` and the splash images (until 34.2), and the Profile `explore` tab icon (until 34.1).
- Workflow: per story run `scripts/ci-local.sh --only static` and `--only unit`, plus mobile test, typecheck, `check:i18n` and mobile lint, then merge locally into the epic branch. One full `scripts/ci-local.sh` and one code review at the epic's last story. Never push, open a PR or merge to master mid-epic. Add dated `docs/decisions.md` entries (newest first) and a sprint-status `last_updated` line. The lockfile change in 32.7 busts the turbo cache; two page-templates tests may time out under load (rerun when quiet); the first EAS build after it needs `--clear-cache`.

## UX & Interaction Patterns

- Dark is navy; light is a designed warm-paper set, not an inversion. Splash is one launch-safe dark colour in both themes; Check In keeps a light status bar in both themes.
- Buttons are radius 12, never pills. Primary is accent fill with `on-accent` label; disabled is a raised fill with strong outline and tertiary label, never opacity; pressed scales to 0.96. Segmented control selection is an accent outline on a raised thumb, so a screen shows one filled accent element; it stacks into radio rows above 130% font scale.
- Validation runs on blur after an edit and on submit, never per keystroke; the error stays under the field with icon and words until an edit fixes it; an invalid submit moves focus to the first invalid field.
- Toast uses inverse colours with no status colour, lasts at least 5 s or 0.4 s per word (extended to the Android recommended timeout); anything the member must act on is an inline banner. Error face uses warning tone, never red. Empty state is start-aligned, not centred.
- Sheets are one level only, dismissable by swipe, scrim tap, Android back and a visible Close; focus moves to the title on open and back on close.
- Icons are Regular by default and Fill for selected; sizes 16, 20, 24, 32, 48; decorative icons are hidden from assistive tech and labelled only when icon-only.

## Cross-Story Dependencies

- 32.1 gates the rest: its baseline file and `perf:bundle` script feed 32.7, 32.12 and Story 38.6; it also corrects the SDK version text in AGENTS.md and the architecture spine.
- 32.2 tokens and `useTheme` precede everything. 32.3 creates the design check page. 32.4 makes light live (until Epic 38 a light device shows part-converted screens, so owner review waits). 32.5 needs 32.4. 32.6 needs 32.2 and 32.4 and supplies the accent fixtures that 32.9 reuses. 32.8 precedes 32.9 to 32.11. 32.12 runs after 32.2 (allowlist ratchet).
- 32.9 restyles `Button` and `SegmentedControl` in place with unchanged props. No screen adopts the new components here; Epics 34 to 37 swap them in and Story 38.3 checks nothing old is left.
- 32.8 `spoken.ts` uses a private amount-digit stand-in that Story 33.1 replaces with `formatFcfa`.
- Later epics (34 to 37) consume tokens, components, Phosphor, motion and the accent from this epic.
