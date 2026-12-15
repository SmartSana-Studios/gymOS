---
name: GymOS Member App (Revamp)
description: Confident, athletic, editorial-clean look for the GymOS member app. Dark and light themes designed as their own, English, French and Arabic with right-to-left, a per-gym accent, platform-fixed status colours. Records the Ladder look the owner approved on 2026-12-04 (photos, a pill button, one header bar, near-black dark theme); what the look does not touch is still a proposal pending owner review.
title: GymOS Member App (Revamp) — Design
status: final
created: 2026-11-28
updated: 2026-12-04
supersedes: ux-gym_os-2026-07-04/DESIGN.md (member app only; that file still governs the dashboard, coach portal and landing page)
sources:
  - _bmad-output/planning-artifacts/prds/prd-gym_os-2026-11-28/prd.md (FR-252 to FR-270, NFR-030 to NFR-035)
  - _bmad-output/planning-artifacts/prds/prd-gym_os-2026-06-20/prd.md (master PRD; FR-148, FR-155, FR-195, FR-225, FR-228, NFR-006, NFR-027, NFR-028 are cited by the screens)
  - _bmad-output/planning-artifacts/prds/prd-gym_os-2026-11-28/research-competitors.md
  - _bmad-output/planning-artifacts/prds/prd-gym_os-2026-11-28/research-references.md
  - _bmad-output/planning-artifacts/ux-designs/mobile-revamp-2026-11/00-current-state-audit.md
  - _bmad-output/planning-artifacts/ux-designs/ux-gym_os-2026-07-04/DESIGN.md and EXPERIENCE.md (member-app rules MA-01 to MA-23 that survive)
  - _bmad-output/planning-artifacts/ux-designs/ux-gym_os-2026-07-04/imports/ (Gymnation UI kit, six PNGs, cited as "the kit")
  - _bmad-output/planning-artifacts/ux-designs/ux-gym_os-2026-11-28/.working/ (foundations, existing-spines-extract, references-mobbin-2, design-brief, verified-facts; where a .working file disagrees with this spine, the spine wins)
  - _bmad-output/planning-artifacts/ux-designs/ux-gym_os-2026-11-28/.working/contrast.py, accent_test.py, tab_bar_check.py (run with uv run python; every ratio quoted below is computed from the frontmatter hex values)
  - _bmad-output/planning-artifacts/ux-designs/ux-gym_os-2026-11-28/reconcile-prd.md, reconcile-inputs.md and the three review-*.md files (findings applied; decisions in .working/review-fix-decisions.md)
# Format notes. Product extensions to the base DESIGN.md keys: `elevation`, `motion`, `icon`. All px values are React Native density-independent points.
# Theme rule: every colour role exists twice, suffixed -dark and -light; {colors.surface} means surface-dark or surface-light by the active theme (see Colors, "How tokens resolve").
# accent-* values shown are the PLATFORM accent. For a gym they are computed at runtime (see Colors, "Gym accent adjustment").
colors:
  # Dark neutrals are the near-black set of the Ladder look (2026-12-04). inverse-text-dark, celebration-scrim-dark, brand-navy and border-strong-dark keep the older navy family.
  background-dark: '#0B0B0D'
  surface-dark: '#17181B'
  surface-raised-dark: '#232428'
  text-primary-dark: '#F5F6F7'
  text-secondary-dark: '#9AA5B1'
  text-tertiary-dark: '#8794A5'
  border-dark: '#2E3035'
  border-strong-dark: '#6B7F9B'
  accent-fill-dark: '#E0971F'
  accent-text-dark: '#E0971F'
  on-accent-dark: '#000000'
  accent-muted-dark: '#332A1C'
  inverse-surface-dark: '#F5F6F7'
  inverse-text-dark: '#0A0F17'
  scrim-dark: 'rgba(0,0,0,0.60)'
  celebration-scrim-dark: 'rgba(10,15,23,0.75)'
  background-light: '#FAFAF7'
  surface-light: '#F0F0EA'
  surface-raised-light: '#FFFFFF'
  text-primary-light: '#14202F'
  text-secondary-light: '#485468'
  text-tertiary-light: '#5B6779'
  border-light: '#DEDFE3'
  border-strong-light: '#7C8696'
  accent-fill-light: '#BC7C06'
  accent-text-light: '#956100'
  on-accent-light: '#000000'
  accent-muted-light: '#E9E0CA'
  inverse-surface-light: '#14202F'
  inverse-text-light: '#F5F6F7'
  scrim-light: 'rgba(20,32,47,0.45)'
  celebration-scrim-light: 'rgba(250,250,247,0.75)'
  # Status, platform-fixed. text = text and icon on background/surface/raised. fill = solid fill (overlay, dot, badge). on-fill = label on fill. tint = chip background.
  status-success-text-dark: '#4ADE80'
  status-success-fill-dark: '#22C55E'
  status-success-tint-dark: '#0F2F1E'
  status-success-on-fill-dark: '#000000'
  status-warning-text-dark: '#FBBF24'
  status-warning-fill-dark: '#F59E0B'
  status-warning-tint-dark: '#33260D'
  status-warning-on-fill-dark: '#000000'
  status-danger-text-dark: '#F87171'
  status-danger-fill-dark: '#EF4444'
  status-danger-tint-dark: '#391417'
  status-danger-on-fill-dark: '#000000'
  status-info-text-dark: '#60A5FA'
  status-info-fill-dark: '#3B82F6'
  status-info-tint-dark: '#10263F'
  status-info-on-fill-dark: '#000000'
  status-action-text-dark: '#A78BFA'
  status-action-fill-dark: '#8B5CF6'
  status-action-tint-dark: '#241A3F'
  status-action-on-fill-dark: '#000000'
  status-neutral-text-dark: '#B0B8C4'
  status-neutral-fill-dark: '#6B7686'
  status-neutral-tint-dark: '#1E2530'
  status-neutral-on-fill-dark: '#000000'
  status-success-text-light: '#106B2E'
  status-success-fill-light: '#15803D'
  status-success-tint-light: '#E2F3E8'
  status-success-on-fill-light: '#FFFFFF'
  status-warning-text-light: '#8A5300'
  status-warning-fill-light: '#B45309'
  status-warning-tint-light: '#FBEFD6'
  status-warning-on-fill-light: '#FFFFFF'
  status-danger-text-light: '#B3261E'
  status-danger-fill-light: '#C62828'
  status-danger-tint-light: '#FCE6E4'
  status-danger-on-fill-light: '#FFFFFF'
  status-info-text-light: '#1D4ED8'
  status-info-fill-light: '#2563EB'
  status-info-tint-light: '#E3ECFC'
  status-info-on-fill-light: '#FFFFFF'
  status-action-text-light: '#6D3FD6'
  status-action-fill-light: '#7C3AED'
  status-action-tint-light: '#EDE6FB'
  status-action-on-fill-light: '#FFFFFF'
  status-neutral-text-light: '#4B5563'
  status-neutral-fill-light: '#6B7280'
  status-neutral-tint-light: '#E8E9EC'
  status-neutral-on-fill-light: '#FFFFFF'
  # Theme-invariant (same in both themes)
  platform-accent: '#E0971F'
  brand-navy: '#1B2A41'
  scanner-ground: '#000000'
  scanner-frame: '#FFFFFF'
  scanner-text: '#FFFFFF'
  scanner-scrim: 'rgba(0,0,0,0.65)'
typography:
  # Latin set. fontFamily "Barlow" is the family NAME the app loads: for weights 400 to 700 the files behind the Barlow names are Poppins (2026-12-04), only 800 is Barlow.
  # The sizes here are the Extra large text size. The default size is smaller (Typography, Text size).
  display-numeral:
    fontFamily: Barlow
    fontSize: 72px
    fontWeight: '800'
    lineHeight: 72px
    letterSpacing: -0.01em
    note: tabular numerals; always Barlow, in every locale
    maxFontScale: 1.3
  hero-numeral:
    fontFamily: Barlow
    fontSize: 48px
    fontWeight: '800'
    lineHeight: 52px
    note: tabular numerals; always Barlow, in every locale
    maxFontScale: 1.3
  celebration-numeral:
    fontFamily: Barlow
    fontSize: 96px
    fontWeight: '800'
    lineHeight: 104px
    note: milestone only; carried over from the 2026-07-04 spine
    maxFontScale: 1.3
  stat-numeral:
    fontFamily: Barlow
    fontSize: 32px
    fontWeight: '800'
    lineHeight: 36px
    note: tabular numerals; always Barlow
    maxFontScale: 1.3
  headline:
    fontFamily: Barlow
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 38px
    letterSpacing: -0.005em
    note: "[ASSUMPTION] title-led dominant style, exactly 2x body (FR-253) for screens whose dominant element is a sentence, not a numeral"
  title:
    fontFamily: Barlow
    fontSize: 28px
    fontWeight: '700'
    lineHeight: 34px
    letterSpacing: -0.005em
  heading:
    fontFamily: Barlow
    fontSize: 22px
    fontWeight: '700'
    lineHeight: 28px
  subheading:
    fontFamily: Barlow
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 24px
  body:
    fontFamily: Barlow
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-strong:
    fontFamily: Barlow
    fontSize: 16px
    fontWeight: '600'
    lineHeight: 24px
  body-small:
    fontFamily: Barlow
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
    note: essential secondary text (row meta, coach, capacity, amounts, times); the 14 floor from the 2026-07-04 spine
  body-small-strong:
    fontFamily: Barlow
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
  button:
    fontFamily: Barlow
    fontSize: 16px
    fontWeight: '700'
    lineHeight: 20px
  label:
    fontFamily: Barlow
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
    letterSpacing: 0.06em
    note: uppercase in Latin on section headers and stat captions only (chips, field labels and eyebrows are sentence case); 14 so that section headers, stat captions and chip text meet the 14 floor
  caption:
    fontFamily: Barlow
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
    note: non-essential meta only (helper lines, chart axis, in-cell hours that a sentence below repeats); never the only place a fact appears
  tab-label:
    fontFamily: Barlow
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
    maxFontScale: platform largest accessibility size
    note: "[NOTE FOR UX] documented exception to the 14 floor: the native tab bar sets its own label metrics (unverified); every tab also has an icon and an accessibility label; label budget 8 Latin or 7 Arabic characters"
  # Arabic set (Tajawal). Line height about 1.15x Latin. No uppercase, no letter spacing. Numeral styles stay Barlow.
  headline-ar:
    fontFamily: Tajawal
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 44px
  title-ar:
    fontFamily: Tajawal
    fontSize: 28px
    fontWeight: '700'
    lineHeight: 40px
  heading-ar:
    fontFamily: Tajawal
    fontSize: 22px
    fontWeight: '700'
    lineHeight: 32px
  subheading-ar:
    fontFamily: Tajawal
    fontSize: 18px
    fontWeight: '700'
    lineHeight: 28px
  body-ar:
    fontFamily: Tajawal
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 28px
  body-strong-ar:
    fontFamily: Tajawal
    fontSize: 16px
    fontWeight: '700'
    lineHeight: 28px
  body-small-ar:
    fontFamily: Tajawal
    fontSize: 15px
    fontWeight: '400'
    lineHeight: 24px
  body-small-strong-ar:
    fontFamily: Tajawal
    fontSize: 15px
    fontWeight: '700'
    lineHeight: 24px
  button-ar:
    fontFamily: Tajawal
    fontSize: 16px
    fontWeight: '700'
    lineHeight: 24px
  label-ar:
    fontFamily: Tajawal
    fontSize: 15px
    fontWeight: '700'
    lineHeight: 24px
  caption-ar:
    fontFamily: Tajawal
    fontSize: 14px
    fontWeight: '500'
    lineHeight: 22px
  tab-label-ar:
    fontFamily: Tajawal
    fontSize: 14px
    fontWeight: '500'
    lineHeight: 20px
rounded:
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
  hero-notch: 4px
  # Role names. Same values as the scale above; the role name is what a screen spec cites.
  chip: 8px
  control: 12px
  sheet: 24px
  pill: 9999px
spacing:
  '1': 4px
  '2': 8px
  '3': 12px
  '4': 16px
  '5': 20px
  '6': 24px
  '7': 32px
  '8': 40px
  '9': 48px
  '10': 64px
  screen-margin: 20px
  section-gap: 32px
  hero-top: 48px
  row-min-height: 56px
  touch-min: 44px
  touch-min-android: 48px
  control-height: 52px
  chip-height: 36px
  option-row-height: 64px
  touch-gap: 8px
  calendar-grid-inset: 16px
  content-max-width: 480px
elevation:
  # Dark: no shadows. Flat surfaces, hairline border, raised = lighter surface.
  flat: 'border 1px {colors.border}'
  raised-dark: 'background {colors.surface-raised}, border 1px {colors.border}, no shadow'
  raised-light: '0 1px 2px rgba(20,32,47,0.06), 0 4px 12px rgba(20,32,47,0.08)'
  sheet-light: '0 -8px 24px rgba(20,32,47,0.12)'
  sheet-dark: 'background {colors.surface-raised}, top border 1px {colors.border-strong}'
motion:
  duration-instant: 100ms
  duration-quick: 180ms
  duration-base: 280ms
  duration-slow: 480ms
  duration-count-up: 700ms
  duration-pulse: 1600ms
  duration-skeleton: 1200ms
  ease-standard: 'cubic-bezier(0.2, 0, 0, 1)'
  ease-enter: 'cubic-bezier(0, 0, 0, 1)'
  ease-exit: 'cubic-bezier(0.3, 0, 1, 1)'
  reduced: 'opacity only, duration-quick; no translate, scale, count-up or pulse'
  pulse-limit: 'three cycles or 5 s, then static; re-armed on a state change'
icon:
  set: Phosphor
  weight-default: Regular
  weight-active: Fill
  size-xs: 16px
  size-sm: 20px
  size-md: 24px
  size-lg: 32px
  size-xl: 48px
components:
  # Heights are minimums (min-height): labels wrap and the control grows (Typography, Rules).
  focus-ring:
    color: '{colors.text-primary}'
    width: 2px
    offset: 2px
  hero-notice:
    background: '{colors.surface}'
    radius: 20px
    padding: '{spacing.4}'
    plan-name-type: '{typography.subheading}'
    sentence-type: '{typography.body-small}'
    bar-background: '{colors.accent-fill}'
    bar-foreground: '{colors.on-accent}'
    bar-min-height: '{spacing.touch-min-android}'
    anatomy: status-chip, plan name, sentence, closing bar (first quiet action); the photo-card with the numeral and the pill-button follows (Home only)
  list-row:
    min-height: '{spacing.row-min-height}'
    padding-inline: '{spacing.screen-margin}'
    divider: '{colors.border}'
    title: '{typography.body-strong}'
    meta: '{typography.body-small}'
    meta-color: '{colors.text-secondary}'
    pressed-background: '{colors.surface}'
  section-header:
    type: '{typography.label}'
    case: uppercase in Latin, sentence case in Arabic
    color: '{colors.text-secondary}'
    space-above: '{spacing.section-gap}'
    space-below: '{spacing.2}'
  stat-numeral:
    type: '{typography.stat-numeral}'
    color: '{colors.text-primary}'
    caption-type: '{typography.label}'
    caption-color: '{colors.text-secondary}'
    name-type: '{typography.heading}'
  header-bar:
    min-height: 48px
    padding-inline: '{spacing.screen-margin}'
    padding-inline-control-side: '{spacing.2}'
    margin-bottom: '{spacing.3}'
    title-type: '{typography.heading}'
    subtitle-type: '{typography.body-small}'
    subtitle-color: '{colors.text-secondary}'
    home-avatar: 36px in a 40px ring of '{colors.accent-fill}', 2px
    home-logo: 40px
  pill-button:
    background: '{colors.accent-fill}'
    foreground: '{colors.on-accent}'
    radius: '{rounded.pill}'
    min-height: '{spacing.control-height}'
    type: '{typography.button}'
    case: uppercase
    trailing-glyph: caret-right, '{icon.size-xs}'
    disabled-background: '{colors.surface-raised}'
    disabled-foreground: '{colors.text-tertiary}'
  photo-card:
    radius: '{rounded.xl}'
    title-type: '{typography.headline}'
    title-case: uppercase
    foreground: '{colors.scanner-text}'
    min-height-home: 300px
    min-height-streak: 260px
    min-height-upcoming: 220px
    width-upcoming: 260px
    scrim: black at 0.35 (top), 0.1 (at 0.4), 0.92 (foot)
  photo-frame:
    theme: always dark
    photo-share: 0.7 of the window height (sign-in and lockout)
    wash: black 0.6 (top), black 0.35 (at 0.35), background 0.85 (at 0.72), background (foot)
    step-band: 0.2 of the window height, from 112px to 184px, plus the top inset
  week-bars:
    height: 8px
    radius: 4px
    gap: '{spacing.2}'
    done: '{colors.accent-fill}'
    waiting: '{colors.accent-muted} with a 1px dashed {colors.border-strong} outline'
    empty: '{colors.surface-raised} with a 1px {colors.border-strong} outline'
  week-strip:
    cell-size: 34px
    cell-border: 1.5px
    lit: '{colors.accent-fill} with a check in {colors.on-accent}'
    today-border: '{colors.accent-fill}'
    other-border: '{colors.border}'
    radius: 20px
  stat-ring:
    size: 88px
    ring-radius: 38px
    stroke: 7px
    open-angle: 60 degrees (streak arc)
    numeral-type: '{typography.stat-numeral}'
    wave-opacity: 0.25 (back), 0.5 (front), faded together where a gym colour would drop the numeral below 3:1
  tile:
    background: '{colors.surface}'
    border: '{colors.border}'
    radius: '{rounded.lg}'
    padding: '{spacing.4}'
    min-size: '{spacing.touch-min}'
    earned-border: '{colors.accent-fill}'
  bottom-sheet:
    background: '{colors.surface-raised}'
    radius-top: '{rounded.xl}'
    scrim: '{colors.scrim}'
    grabber: '{colors.border-strong}'
    grabber-label: Drag handle (carries a dismiss action)
    close: '{components.back-control}'
    title-type: '{typography.heading}'
    padding: '{spacing.screen-margin}'
  segmented-control:
    track: '{colors.surface}'
    track-border: '{colors.border}'
    selected-background: '{colors.surface-raised}'
    selected-border: '{colors.accent-fill}'
    selected-border-width: 2px
    selected-foreground: '{colors.text-primary}'
    selected-type: '{typography.body-strong}'
    unselected-foreground: '{colors.text-secondary}'
    radius: '{rounded.pill}'
    min-height: 44px
    hit-min-android: '{spacing.touch-min-android}'
  button-primary:
    background: '{colors.accent-fill}'
    foreground: '{colors.on-accent}'
    radius: '{rounded.control}'
    min-height: '{spacing.control-height}'
    type: '{typography.button}'
    disabled-background: '{colors.surface-raised}'
    disabled-border: '{colors.border-strong}'
    disabled-foreground: '{colors.text-tertiary}'
  button-secondary:
    background: transparent
    border: '{colors.border-strong}'
    foreground: '{colors.text-primary}'
    radius: '{rounded.control}'
    min-height: '{spacing.control-height}'
  button-tertiary:
    background: transparent
    foreground: '{colors.accent-text}'
    min-height: '{spacing.touch-min}'
    type: '{typography.button}'
  button-destructive:
    background: transparent
    border: '{colors.status-danger-text}'
    foreground: '{colors.status-danger-text}'
    radius: '{rounded.control}'
    min-height: '{spacing.control-height}'
  button-compact:
    background: transparent
    border: '{colors.border-strong}'
    foreground: '{colors.text-primary}'
    radius: '{rounded.control}'
    min-height: '{spacing.touch-min}'
    padding-inline: '{spacing.4}'
    type: '{typography.button}'
    filled-background: '{colors.accent-fill}'
    filled-foreground: '{colors.on-accent}'
    destructive-border: '{colors.status-danger-text}'
    destructive-foreground: '{colors.status-danger-text}'
  input:
    background: '{colors.surface}'
    border: '{colors.border-strong}'
    border-focus: '{colors.accent-fill}'
    border-error: '{colors.status-danger-text}'
    error-icon: warning-circle
    foreground: '{colors.text-primary}'
    placeholder: '{colors.text-tertiary}'
    radius: '{rounded.control}'
    min-height: '{spacing.control-height}'
    otp-box-min-width: 44px
    otp-box-height: 56px
    otp-direction: ltr in every language
  switch:
    track-on: '{colors.accent-fill}'
    thumb-on: '{colors.on-accent}'
    track-off: '{colors.border-strong}'
    thumb-off: '{colors.surface-raised}'
    track-disabled: '{colors.border}'
    label-disabled: '{colors.text-tertiary}'
    size: platform native (iOS 51 by 31, Android 52 by 32)
    row-min-height: '{spacing.row-min-height}'
  option-row:
    min-height: '{spacing.option-row-height}'
    padding-inline: '{spacing.screen-margin}'
    divider: '{colors.border}'
    title-type: '{typography.subheading}'
    description-type: '{typography.body-small}'
    description-color: '{colors.text-secondary}'
    selected-mark: check
    selected-mark-color: '{colors.text-primary}'
    selected-mark-size: '{icon.size-md}'
    selected-underline: '{colors.accent-fill}'
    selected-underline-width: 2px
    ladder-glyph-sizes: 24px, 32px, 40px
    ladder-glyph-column: 40px
    ladder-card: as the grid tile (background, border, selected wash)
    card-background: '{colors.surface}'
    card-label-case: uppercase
    selected-description-color: '{colors.text-primary}'
    grid-columns: 2
    grid-min-height: 112px
    grid-glyph-size: '{icon.size-xl}'
    grid-radius: '{rounded.lg}'
    grid-border: '{colors.border-strong}'
    grid-selected-background: '{colors.accent-muted}'
    grid-selected-border: '{colors.accent-fill}'
    grid-selected-border-width: 2px
  step-progress:
    segment-height: 4px
    segment-gap: '{spacing.1}'
    segment-radius: '{rounded.pill}'
    filled: '{colors.accent-fill}'
    empty: '{colors.border-strong}'
    label-type: '{typography.body-small}'
    label-color: '{colors.text-secondary}'
  day-strip:
    cells: 7
    cell-hit-width: '{spacing.touch-min}'
    cell-hit-height: 48px
    weekday-type: '{typography.body-small}'
    weekday-color: '{colors.text-secondary}'
    date-type: '{typography.body-strong}'
    date-color: '{colors.text-primary}'
    past-foreground: '{colors.text-secondary}'
    selected-pill: '{colors.accent-fill}'
    selected-pill-size: 36px
    selected-foreground: '{colors.on-accent}'
    today-ring: '{colors.text-primary}'
    today-ring-width: 2px
  status-chip:
    background: '{colors.status-success-tint}'
    foreground: '{colors.status-success-text}'
    radius: '{rounded.pill}'
    padding: '{spacing.1} {spacing.3}'
    type: '{typography.label}'
    case: sentence case
    icon-size: '{icon.size-sm}'
  toast:
    background: '{colors.inverse-surface}'
    foreground: '{colors.inverse-text}'
    radius: '{rounded.control}'
    type: '{typography.body}'
    enter: '{motion.duration-base}'
    duration: max(5 s, 0.4 s per word); pauses while touched
  scanner-viewfinder:
    ground: '{colors.scanner-ground}'
    frame: '{colors.scanner-frame}'
    frame-style: four corner brackets straddling the scrim edge, not a closed frame
    frame-radius: '{rounded.lg}'
    frame-stroke: 3px
    target-size: 220px
    bracket-arm: 32px
    pulse: '{motion.duration-pulse}'
    result-ground-session-required: '{colors.status-action-fill}'
    result-ground-offline-guest: '{colors.status-info-fill}'
    result-ground-gym-suspended: '{colors.status-neutral-fill}'
    scrim: '{colors.scanner-scrim}'
    hint-foreground: '{colors.scanner-text}'
    title-row-ground: '{colors.scanner-scrim}'
    title-row-foreground: '{colors.scanner-text}'
  timeline:
    line: '{colors.border-strong}'
    line-width: 2px
    node-size: 24px
    node-glyph-size: '{icon.size-xs}'
    # Not reached yet. Outline node, no glyph.
    node-pending: '{colors.border-strong}'
    # Waiting on the member (approve on the phone). Action-required violet, hourglass glyph, pulse limited per Motion.
    node-active: '{colors.status-action-fill}'
    node-active-glyph: hourglass
    # FOLLOW-UP, not shipped by the revamp: result not known (timeout). Info blue, question glyph. Never danger.
    node-unknown: '{colors.status-info-fill}'
    node-unknown-glyph: question
    # FOLLOW-UP, not shipped by the revamp: retry blocked or fallback offered. Warning amber, prohibit glyph.
    node-blocked: '{colors.status-warning-fill}'
    node-blocked-glyph: prohibit
    # Confirmed.
    node-done: '{colors.status-success-fill}'
    node-done-glyph: check
    # Payment refused or flagged: danger (one red rule, see Colors).
    node-failure: '{colors.status-danger-fill}'
    node-failure-glyph: x
    # Gate variant (MA-31): all nodes in neutral.
    node-neutral: '{colors.status-neutral-fill}'
    step-type: '{typography.body-strong}'
    step-meta-type: '{typography.body-small}'
  tab-bar:
    background: '{colors.surface}'
    background-style: opaque, no blur (Reduce Transparency holds by construction)
    # iOS: icon takes accent-fill (3:1), label takes accent-text (4.5:1). If the native bar only takes one tint, use accent-text for both.
    selected-tint: '{colors.accent-fill}'
    selected-label-color: '{colors.accent-text}'
    unselected-tint: '{colors.text-secondary}'
    label-type: '{typography.tab-label}'
    # Android: solid indicator pill in accent-fill (3:1 against the bar), selected icon on-accent (4.5:1 on the indicator), label accent-text.
    android-indicator: '{colors.accent-fill}'
    android-selected-icon: '{colors.on-accent}'
    android-selected-label: '{colors.accent-text}'
    # Reserved for the follow-up Home status dot (needs a logic change, not shipped by the revamp). Unused today.
    badge-expired: '{colors.status-danger-fill}'
    badge-expiring: '{colors.status-warning-fill}'
    badge-on-fill-expired: '{colors.status-danger-on-fill}'
    badge-on-fill-expiring: '{colors.status-warning-on-fill}'
  occupancy-meter:
    segments: 3
    segment-height: 8px
    segment-gap: '{spacing.1}'
    segment-radius: '{rounded.pill}'
    filled: '{colors.text-secondary}'
    empty: '{colors.border}'
    fill-direction: from the start edge (mirrors)
    word-type: '{typography.body}'
    word-color: '{colors.text-primary}'
  avatar:
    size-profile: 96px
    profile-overlap: 64px up over a 200px photo cover
    edit-drawer-badge: 32px
    size-header: 36px
    size-onboarding: 96px
    background: '{colors.surface-raised}'
    border: '{colors.border}'
    initials-type: '{typography.heading}'
    initials-color: '{colors.text-primary}'
    silhouette-color: '{colors.text-secondary}'
    gym-mark-size: 24px, beside the gym name on Profile
    gym-mark-radius: '{rounded.sm}'
  badge-strip:
    background: '{colors.surface}'
    border: '{colors.border}'
    radius: '{rounded.lg}'
    padding: 16px
    medal-size-max: 44px
    medal-size-min: 32px
    medal-gap-min: 10px
    earned-medal: '{colors.accent-fill}'
    earned-glyph: '{colors.on-accent}'
    locked-medal-border: '{colors.border}'
  calendar-day-cell:
    hit-width: 44px
    hit-height: 44px
    visual-size: 40px
    column-gap: 3px
    radius: '{rounded.full}'
    row-gap: 6px
    numeral-type: '{typography.body-small-strong}'
    lit-background: '{colors.accent-fill}'
    selected-background: '{colors.border}'
    selected-ring-on-lit: '{colors.on-accent}'
    mark-size: 10px, one mark under the numeral, drawn from a 36px cell
    lit-foreground: '{colors.on-accent}'
    today-outline: '{colors.text-primary}'
    at-risk-outline: '{colors.status-warning-fill}'
    at-risk-hours-type: '{typography.caption}'
    pending-outline: '{colors.border-strong}'
    pending-outline-width: 2px dashed
    future-foreground: '{colors.text-tertiary}'
    mini-size: 28px
    pulse: '{motion.duration-pulse}'
  streak-chip:
    min-height: '{spacing.chip-height}'
    background: '{colors.surface}'
    border: '{colors.border}'
    radius: '{rounded.pill}'
    glyph-color: '{colors.accent-fill}'
    type: '{typography.body-small-strong}'
    shield-hit: '{spacing.touch-min}'
    shield-glyph-color: '{colors.text-secondary}'
  session-chip:
    min-height: '{spacing.chip-height}'
    radius: '{rounded.pill}'
    paid: '{colors.status-neutral-tint}'
    paid-foreground: '{colors.status-neutral-text}'
    free: '{colors.status-success-tint}'
    free-foreground: '{colors.status-success-text}'
    dormant: '{colors.surface}'
    dormant-foreground: '{colors.text-secondary}'
    type: '{typography.body-small-strong}'
  loyalty-progress:
    segment-height: 8px
    segment-gap: '{spacing.1}'
    segment-max: 12
    fill: '{colors.accent-fill}'
    track: '{colors.border}'
    numeral-type: '{typography.stat-numeral}'
  leaderboard-row:
    min-height: '{spacing.row-min-height}'
    rank-column: 40px
    rank-type: '{typography.body-strong}'
    own-background: '{colors.accent-muted}'
    own-foreground: '{colors.text-primary}'
    own-tag-foreground: '{colors.text-primary}'
    person-chip: '{colors.status-neutral-tint}'
    standing-type: '{typography.hero-numeral}'
    standing-caption-type: '{typography.label}'
  badge-tile:
    background: '{colors.surface}'
    border: '{colors.border}'
    radius: '{rounded.lg}'
    chip-size: 48px
    featured-chip-size: 72px
    columns: 2
    earned-border: '{colors.accent-fill}'
    earned-border-width: 2px
    locked-foreground: '{colors.text-secondary}'
    date-type: '{typography.body-small}'
  goal-option:
    min-height: 44px
    radius: '{rounded.pill}'
    background: '{colors.surface}'
    border: '{colors.border-strong}'
    selected-background: '{colors.accent-muted}'
    selected-border: '{colors.accent-fill}'
    selected-foreground: '{colors.text-primary}'
    selected-mark: check, in text-primary
    hit-min-android: '{spacing.touch-min-android}'
    one-row-min-width: 404px
  celebration:
    background: '{colors.background}'
    backdrop-scrim: '{colors.celebration-scrim}'
    numeral-type: '{typography.celebration-numeral}'
    numeral-color: '{colors.text-primary}'
    count-up: '{motion.duration-count-up}'
    enter: '{motion.duration-base}'
    logo-max: 120px
    card: none
  share-image:
    width: 1080px
    height: 1920px
    background: '{colors.background-dark}'
    foreground: '{colors.text-primary-dark}'
    lit-day: '{colors.accent-fill-dark}'
    logo-max: 120px
    brand-icon: 20px # the GymOS app icon in the footer (fix pass 2026-12-15)
    numeral-type: '{typography.celebration-numeral}'
  banner:
    background: '{colors.status-warning-tint}'
    foreground: '{colors.status-warning-text}'
    radius: '{rounded.md}'
    padding: '{spacing.3} {spacing.4}'
    type: '{typography.body-small}'
    icon-size: '{icon.size-sm}'
    info-background: '{colors.status-info-tint}'
    info-foreground: '{colors.status-info-text}'
  notice-card:
    background: '{colors.surface}'
    border: '{colors.border}'
    radius: '{rounded.lg}'
    padding: '{spacing.4}'
    title-type: '{typography.subheading}'
    body-type: '{typography.body}'
    dismiss: '{components.button-tertiary}'
  month-bar:
    min-height: 44px
    title-type: '{typography.subheading}'
    chevron-hit: '{spacing.touch-min}'
    disabled-foreground: '{colors.text-tertiary}'
  weight-chart:
    height: 160px
    line: '{colors.accent-fill}'
    line-width: 2.5px
    dot-visual: 8px
    dot-hit: '{spacing.touch-min}'
    grid: '{colors.border}'
    axis-type: '{typography.caption}'
    axis-color: '{colors.text-secondary}'
    tooltip-background: '{colors.inverse-surface}'
    tooltip-foreground: '{colors.inverse-text}'
    tooltip-type: '{typography.body-small}'
    thumb-size: 72px
  skeleton:
    block: '{colors.surface}'
    block-on-surface: '{colors.surface-raised}'
    radius-line: '{rounded.sm}'
    radius-block: '{rounded.lg}'
    pulse: '{motion.duration-skeleton}'
    pulse-opacity-low: 0.5
  empty-state:
    glyph-size: '{icon.size-xl}'
    glyph-color: '{colors.text-secondary}'
    title-type: '{typography.heading}'
    body-type: '{typography.body}'
    body-color: '{colors.text-secondary}'
    alignment: start
  error-face:
    glyph-size: '{icon.size-lg}'
    glyph-color: '{colors.status-warning-text}'
    title-type: '{typography.heading}'
    body-type: '{typography.body}'
    action: '{components.button-secondary}'
  back-control:
    hit: '{spacing.touch-min}'
    hit-android: '{spacing.touch-min-android}'
    glyph: arrow-left (start of the title row)
    glyph-size: '{icon.size-md}'
    glyph-color: '{colors.text-primary}'
    close-glyph: x (end of the title row)
  overlay-button:
    background: on-fill of the overlay's status colour
    foreground: the overlay's status fill colour
    radius: '{rounded.control}'
    min-height: '{spacing.control-height}'
    type: '{typography.button}'
  notification-icon:
    size: 36px
    radius: '{rounded.pill}'
    glyph-size: '{icon.size-sm}'
    unread-dot: '{colors.text-primary}'
  bell-badge:
    min-size: 20px
    background: '{colors.inverse-surface}'
    foreground: '{colors.inverse-text}'
    type: '{typography.caption}'
    cap: 9+
  sheet-log-entry:
    base: '{components.bottom-sheet}'
    detent: full height, scrolls
    field: '{components.input}'
    field-layout: weight full width, five measurements in two columns, gap 12
    note-min-lines: 3
    photo-thumb: 72px
    save: '{components.button-primary}'
  sheet-shield:
    base: '{components.bottom-sheet}'
    glyph: shield
    glyph-size: '{icon.size-lg}'
    glyph-color: '{colors.text-secondary}'
    body-type: '{typography.body}'
    action: '{components.button-primary}'
  sheet-front-desk:
    base: '{components.bottom-sheet}'
    glyph-size: '{icon.size-lg}'
    glyph-color: '{colors.text-secondary}'
    body-type: '{typography.body}'
    identity-type: '{typography.body-strong}'
    action: '{components.button-secondary}'
  sheet-country-picker:
    base: '{components.bottom-sheet}'
    detent: full height
    search: '{components.input}'
    row: '{components.list-row}'
    selected-mark: check, in text-primary
  notice-first-open:
    presentation: full-height opaque body, not a sheet; no swipe or scrim dismissal
    background: '{colors.background}'
    glyph-size: '{icon.size-xl}'
    glyph-color: '{colors.text-secondary}'
    title-type: '{typography.headline}'
    body-type: '{typography.body}'
    note-type: '{typography.body-small}'
    primary: '{components.button-primary}'
    secondary: '{components.button-secondary}'
  launch-mark:
    size: 96px
    mark-color: '{colors.platform-accent}'
    splash-ground: '{colors.background-dark}'
    icon-ground: '{colors.brand-navy}'
---

## Brand & Style

> **Arabic and right-to-left are deferred (owner decision 2026-11-28).** Every Arabic, Tajawal, `-ar` token and right-to-left rule in this file stays as the design for the release that ships Arabic; the revamp stories do not build or test it. What does apply now: layouts use start and end properties so Arabic can be added without reworking screens.

This spine supersedes `ux-gym_os-2026-07-04/DESIGN.md` for the member app only. The dashboard, coach portal and landing page keep the old spine.

> **The Ladder look (owner decision 2026-12-04).** On a real phone the owner rejected the first build of this spine and chose "ladder with photos" (after the Ladder fitness app on Mobbin), then approved it screen by screen: photographs on sign-in, sign-up, Home, Streak and Profile, a pill button on those screens, one fixed header bar, a near-black dark theme, Poppins for text at smaller sizes with a four-step text size, and always-dark sign-in and sign-up. This file records that look. Where it breaks a PRD rule it says so; the PRD amendments are listed in `deferred-work.md`.

What the Ladder look does not touch is a proposal tagged `[ASSUMPTION]` for the owner to review on a real device; the PRD constraints (FR-252 to FR-270, NFR-030 to NFR-035) are not tagged because they are decided.

The member app today reads as one pattern: a dark navy screen, a stack of identically rounded cards, heavy uppercase headings, the same accent pill on every screen. The owner's complaint is that every screen looks the same. The revamp answers that with structure, not decoration. Character comes from a few things: a type scale with real range (a 72-point numeral beside small body text), one dominant element per screen, a photograph that fades into the page where a screen sets a mood, layout archetypes that differ screen to screen, and purposeful motion. Gradients appear only as the wash and scrim that keep words readable on a photo.

The feel is confident, athletic and editorial-clean. A member opening the app should see their own numbers first (streak, next class, plan state) and almost nothing else competing with them. The gym's identity is a logo, a name and one colour; the platform's identity is the type, the spacing and the status language, and those do not change per gym (FR-261, no per-gym layout or typeface).

Dark and light are two designed themes, not an inversion (FR-258). Default follows the device (FR-259). Layered depth works differently in each: dark uses lighter surfaces and hairlines, light uses white raised surfaces over a warm paper background with a soft shadow.

**Token names.** Specs cite the frontmatter names exactly. Short forms used in other documents resolve as follows:

| Short form | Frontmatter name |
|---|---|
| `colors.accent` | `colors.accent-fill` (`accent-text` for text) |
| `accentMuted` | `accent-muted` |
| `surfaceRaised` | `surface-raised` |
| `onAccent` | `on-accent` |
| `success.fill` | `status-success-fill` (likewise `.text`, `.tint`, `.on-fill`, and the roles warning, danger, info and neutral) |
| `actionRequired` | `status-action-*` |
| `typography.display` | `display-numeral` |
| `heroNumeral` | `hero-numeral` |
| `motion.base` | `motion.duration-base` (likewise `instant`, `quick`, `slow`) |
| `motion.easing` | `ease-standard` |

`rounded.sheet`, `rounded.control`, `rounded.chip` and `rounded.pill` exist as role names.

Voice rules from the 2026-07-04 spine survive unchanged and are not restated here: short, plain, no hype, no exclamation marks, no "0 weeks", never red for a missed or at-risk streak, no billing words to members.

## Colors

Every colour role has a dark and a light value in the frontmatter. Components refer to roles, never to hex (FR-252). A lint rule fails the build on a hex literal in `apps/mobile/src` outside the token file `[ASSUMPTION]`.

**How tokens resolve (normative).** (1) `{colors.X}` in a component or in prose means `X-dark` or `X-light` for the active theme; colours with no suffix (`platform-accent`, `brand-navy`, `scanner-*`) are theme-invariant. (2) `accent-*` values in the frontmatter are the platform accent; for a gym they are computed (Gym accent adjustment). (3) `{typography.X}` means `X-ar` when the Arabic font is active and `X-ar` exists; the numeral styles have no `-ar` and stay Barlow. A resolver that reads the frontmatter alone applies these three rules.

**Neutrals.** The dark set is near-black (owner, 2026-12-04, with the Ladder look): `background` `#0B0B0D` darkest, `surface` `#17181B` for grouped content, `surface-raised` `#232428` for raised elements and sheets, `border` `#2E3035`. Four values keep the older navy family: `inverse-text-dark`, `celebration-scrim-dark`, `brand-navy` (app icon, share and celebration duotone) and `border-strong-dark`. The light set is warm paper (`background`), a slightly darker `surface` for grouped content and pure white `surface-raised`. `text-primary` carries headings and key data, `text-secondary` carries supporting copy, `text-tertiary` is the weakest text that still passes 4.5:1 and is used for placeholders, disabled labels, captions and future calendar numerals only, never for an essential fact. `border` is a decorative hairline between rows and around flat surfaces (it is deliberately below 3:1). `border-strong` is the border of any control a member must find (input, secondary button, unselected tile) and of any faint shape that carries a state, and passes 3:1: the outline of an empty week bar (solid) and of a waiting one (dashed), the outline of an unselected choice card, and an unfilled step-progress segment (decided 2026-12-04).

**Accent tokens.** The accent is `accent-fill` (solid fills and strokes: primary button, selected-segment border, progress ring and bars, selected-tile border, selected tab icon on iOS, Android tab indicator), `accent-text` (accent-coloured text and links, tertiary button), `on-accent` (label or icon on an `accent-fill`) and `accent-muted` (a quiet selection wash, 14% of `accent-fill` over the surface it sits on). The accent is for primary action, selection and progress (FR-260); the approved Ladder look also draws it in a few places that carry the gym's identity (last rows of the table), which goes past FR-260. Nothing else takes the gym colour, including status, headings, borders, notification icons, and the occupancy meter. The 2026-07-04 code used the accent more widely (lit calendar cells, earned badges, streak flame, own leaderboard row, weight line, notification chips, session chips); each is mapped to a role or removed here:

| Component | Accent use | Role |
|---|---|---|
| Primary button, pill button, tertiary button and link text, the Home notice card's closing bar, the camera badge in the edit drawer | `accent-fill` or `accent-text` | Primary action |
| Segmented control, badge tile, goal option, option-row, switch, day-strip, text size slider | `accent-fill` border, underline, track, pill or filled part, `accent-muted` wash on goal option and the choice cards of option-row, always with a `check`, a word or a position | Selection |
| Tab bar (selected icon, label, Android indicator) | `accent-fill`, `accent-text`, `on-accent` | Selection |
| Input focus border, filled OTP box | `accent-fill` | Selection (the focus ring is `text-primary`, see Components) |
| Leaderboard own row | `accent-fill` border plus `accent-muted` wash, content `text-primary` | Selection ("this is you") |
| Step-progress, loyalty segments, Streak week bars, lit week-strip day and today's border, Profile stat rings, lit calendar day and band, milestone day, streak flame glyph, earned badge border and check, weight line and dots | `accent-fill` | Progress |
| Notification icons, session chips, leaderboard person chip, status chips, occupancy meter | none: neutral or status tokens only | not accent `[NOTE FOR UX]` (the old spine tinted notification icons `primary` and the paid-session chip accent; both are decorative, so they leave the accent) |
| Home header avatar ring; Profile plan chip and the icon tiles of its menu rows (`accent-text` on `accent-muted`); the photo-source glyphs of the edit drawer | `accent-fill`, `accent-text`, `accent-muted` | Gym identity (Ladder look; outside FR-260) |

**Gym accent adjustment (what runs, in words).** `[ASSUMPTION]` The algorithm replaces the YIQ black-or-white pick in `lib/color-contrast.ts` and runs once per gym colour per theme, when the branding cache loads, and again on a theme change.
1. Input is the gym's `primary_color` (six-digit hex, already validated). If it is malformed or missing, use the platform accent.
2. Backgrounds checked are the three surfaces the accent can sit on in the active theme: `background`, `surface`, `surface-raised`.
3. Compute `accent-fill`: the contrast ratio of the colour against each of the three backgrounds. If the lowest is 3:1 or more, keep the colour unchanged. Otherwise convert to OKLCH, keep hue and chroma, and move lightness in steps of 0.005, toward white in the dark theme and toward black in the light theme, until the lowest ratio reaches 3:1. If the converted colour leaves the screen's colour range at a step, lower chroma until it fits. The loop always ends because white (dark theme) and black (light theme) both pass; it stops at the first passing step, so the colour moves as little as possible.
4. Compute `accent-text` the same way with a 4.5:1 target. It never moves toward the background relative to `accent-fill`: it only moves further from the background than `accent-fill` did.
5. Compute `on-accent`: whichever of pure white and pure black has the higher contrast against the final `accent-fill`. The higher of the two is at least 4.58:1 for any colour (derived from the luminance crossover of white and black, then confirmed on the test colours, lowest 4.95), so a label on an adjusted accent always passes 4.5:1.
6. `accent-muted` is `accent-fill` at 14% opacity over the surface it sits on.
7. Which routes use which accent.
   - Platform accent, never a gym colour: onboarding MA-01 to MA-08; lockout MA-04; MA-27 when reached from onboarding (the language buttons of MA-01 are white on the photo and take no accent); auth; launch; the two gate screens MA-31 and MA-32 (a gate shows the gym's logo and name, but the accent stays the platform's).
   - Gym accent: every authenticated tab and every stack route (MA-09, MA-10, MA-16, MA-24, MA-12, MA-11, MA-13, MA-14, MA-15, MA-17 to MA-21, MA-23, MA-25, MA-26, MA-28, MA-29, MA-30); MA-27 when reached from Profile with `?from=profile`.
   - `[ASSUMPTION]` The gym-branding provider is mounted once at the root of the authenticated stack; today it is mounted in the tabs layout and the plan modal only, and whether each stack route remounts it is unverified (a build task, not a design decision).
   - Both accents go through the same steps 3 to 5, so the platform accent also adjusts in the light theme.
8. Honest cost: a very pale gym colour in the light theme, or a very dark one in the dark theme, ends up visibly different from what the gym owner picked (a pale yellow becomes olive, a white becomes grey). The dashboard should preview the adjusted result `[NOTE FOR UX]`. `[NOTE FOR UX]` The Gymnation kit keeps one bright accent; here half the light-theme colours dull when adjusted. Declined as a change: the 3:1 and 4.5:1 floors are decided (NFR-031), and progress elements (stat rings, bars 8) already carry the accent at the largest sizes the roles allow (reconcile-inputs G2).

Computed examples (ratio = lowest against the three backgrounds of that theme; the platform gold needs no change in dark):

| Gym colour | Theme | accent-fill (ratio) | accent-text (ratio) | on-accent (ratio) |
|---|---|---|---|---|
| `#E0971F` platform | dark | unchanged `#E0971F` (6.36) | unchanged (6.36) | black (8.62) |
| `#E0971F` platform | light | `#BC7C06` (3.05) | `#956100` (4.60) | black (6.02) |
| `#12122E` very dark navy | dark | `#686C8E` (3.04) | `#8488AC` (4.50) | white (5.09) |
| `#12122E` very dark navy | light | unchanged (15.94) | unchanged (15.94) | white (18.23) |
| `#FFF3B0` very pale yellow | dark | unchanged (13.81) | unchanged (13.81) | black (18.70) |
| `#FFF3B0` very pale yellow | light | `#978B4B` (3.00) | `#796D2D` (4.55) | black (6.11) |
| `#2E8B57` mid green | dark | unchanged (3.65) | `#419C67` (4.56) | black (4.95) |
| `#2E8B57` mid green | light | unchanged (3.71) | `#197C49` (4.57) | black (4.95) |

A test fixture of these colours (very pale, very dark, near-black, pure white, mid green, red, hot pink, grey) covers the FR-260 test for both themes.

**Status colours (platform-fixed).** Success, warning, danger, info, action-required and neutral never take the gym accent and keep their meaning in both themes (FR-258). Each has four values per theme: `text` (text and glyphs on any surface, 4.5:1 or more), `fill` (solid colour for overlays, dots and badges, 3:1 or more against the background), `on-fill` (the label on a fill, 4.5:1 or more) and `tint` (chip background, with `text` on it at 4.5:1 or more). Every status is colour plus label plus icon, never colour alone. Meaning of each role:

| Role | Meaning | Where it comes from |
|---|---|---|
| success | Confirmed: active membership, checked in, payment verified, goal met | carried over |
| warning | Expiring, grace, at-risk (outline and glyph only, words in `text-primary`), already checked in, wrong QR, a recoverable load error, offline, retry blocked (follow-up) | carried over, plus load error and offline |
| danger | The one red rule. Exactly these uses: membership expired or the member suspended; access denied (check-in denied overlay, front-desk denied alert); a destructive action and its confirmation; payment refused or flagged (the failure timeline node, N-05 "payment failed", the flagged chip); a field validation error (text and stroke, always with an icon and words). Nothing else is red | the 2026-07-04 rule plus payment refused or flagged and field validation, decided in the review pass |
| info | A recoverable step the system or the front desk completes, or a notice the member acknowledges: "Check-in saved, your session will be verified", the post-sync denial notice, the guest "no paid session" badge, a payment whose result is not yet known (follow-up). Not passive information, not a failure | the 2026-07-04 V1.6 token ("a recoverable step, not a failure") |
| action-required | The member's own next step is needed to proceed: the session-required overlay ("Pay for your session"), a payment waiting for the member to approve on the phone | new violet token, see below |
| neutral | No plan, locked, a suspended gym (nothing the member did), the gate screens, secondary people chips | carried over |

`[NOTE FOR UX]` Never red: a recoverable load error (the error face uses the warning tone and "Try again"), offline, pending, an unknown payment result, a missed, at-risk or ended streak, and a suspended gym. The unread count on the bell is neither red nor the gym accent: `inverse-surface` fill with `inverse-text` (ratios in Computed contrast). Owner to approve the widening of the old rule to payment refused or flagged and field validation; if cut, those move to `status-warning-text`.

`[NOTE FOR UX]` Action-required is a split of the old token, not a carry-over. The 2026-07-04 spine had one blue token, `info`, for both "the member must act" and "pending verification". This spine keeps blue `info` for the second and gives the first (the session-required overlay, a payment waiting for the member's approval) the violet `status-action` token, so the two never look the same on a scanner overlay. The role is carried over; the hue for session-required changes from blue to violet. A payment whose result is not known is shown as info, never danger (FR-256; follow-up).

`[ASSUMPTION]` Occupancy (Home) is information, not status and not progress: a three-segment meter (filled `text-secondary`, empty `border`) plus a word in `text-primary` (quiet, moderate, busy), so neither red nor the accent appears for a busy gym. This resolves the FR-260 open case; the old traffic-light colours are removed.

**Hard-coded colours today and where they go (FR-252). Migration reference, not part of the contract.** Fixed means status, takes no gym accent. Decorative means neutral or accent by role.

| Today (file or place) | Class | New token |
|---|---|---|
| `#F87171` error text, about 17 files | Fixed status | `status-danger-text` |
| Green `#123321` / `#1F5C3A` / `#4ADE80` (subscription active, payment verified, IconChip success, Home sessions line, RewardsCard) | Fixed status | `status-success-tint` / (no border) / `status-success-text` |
| Amber `#3A2A12` / `#5C4420` / `#FBBF24` (expiring_soon, grace_period, payment pending, IconChip warning, Home/Classes/Progress warning blocks) | Fixed status | `status-warning-tint` / (no border) / `status-warning-text` |
| Red `#3A1414` / `#5C1F1F` / `#F87171` (expired, payment flagged, IconChip danger, Classes block) | Fixed status | `status-danger-tint` / (no border) / `status-danger-text` |
| Neutral `#1E2530` / `#2E3846` / `#B0B8C4` (no_plan, IconChip neutral) | Fixed status | `status-neutral-tint` / (no border) / `status-neutral-text` |
| Blue `#1D4ED8` / `#122A3A` / `#1F4D6B` / `#60A5FA` (info-status, Home info line) | Fixed status | `status-info-fill` / `status-info-tint` / (no border) / `status-info-text` |
| Blue payment processing (member approves on the phone) | Fixed status | `status-action-fill` / `status-action-tint` / `status-action-text` (the member's own step) |
| `workout-plan` text `#10B981` (off-palette second green) | Fixed status | `status-success-text` |
| Home occupancy low/medium/busy (green/amber/red) | Decorative data | neutral three-segment meter (`occupancy-meter`), see above |
| Check-in overlay `#4ADE80`, `#B8860B`, `#B3261E` (drifted from the palette) | Fixed status | `status-success-fill`, `status-warning-fill`, `status-danger-fill` with `status-*-on-fill`; session-required uses `status-action-fill`; offline-guest "will be verified" uses `status-info-fill`; gym-suspended uses `status-neutral-fill` |
| Check-in overlay buttons (white pressable, `Brand.primary` label, no style) | Fixed status | `overlay-button`: the overlay's `on-fill` as background, its `fill` as label (both themes, at least 4.56:1) |
| Notification chips `primary` tint `#2E4568` and the other four chip tints (IconChip) | Fixed status or neutral | see `notification-icon` map: N-01 to N-05 status tints, N-06 to N-08 `status-neutral-tint` (not accent) |
| Calendar mark 10 (star, shield) under the numeral; hours text 10/12; bell badge font 10/12; chart height 160; photo thumb 72 | Literals | `calendar-day-cell.mark-size`, `.at-risk-hours-type` (`caption`), `bell-badge.type` (`caption`), `weight-chart.height`, `.thumb-size` |
| Share image palette, background `#0A0F17` (the dark background of the day) | Fixed dark by design | `share-image`: `background-dark` (deliberately not theme-following), `text-primary-dark`, `accent-fill-dark` for lit days only |
| `keyboardAppearance`, `userInterfaceStyle` (follow the system today) | Platform | follow the app theme, not the system, once the preference exists (FR-259) `[ASSUMPTION]` |
| Check-in camera ground `#000000`, frame/text/icons `#FFFFFF` | Fixed, theme-invariant | `scanner-ground`, `scanner-frame`, `scanner-text` |
| Home bell badge `#F87171` with `#0A0F17` text | Neutral (not red, not accent) | `inverse-surface` with `inverse-text` (`bell-badge`) |
| `WARNING_COLOR` at-risk calendar ring | Fixed status | `status-warning-fill` (ring only; the hours in `status-warning-text`, the words in `text-primary`) |
| IconChip primary tint `#2E4568` / `#3F587F` / `#FFFFFF` | Decorative | `surface-raised` with `text-primary` glyph (chip border `border`) |
| Toast `#1F2937` / `#F9FAFB` (4 copies) | Decorative | `inverse-surface` / `inverse-text` |
| Scrim `rgba(0,0,0,0.5)` (2 sheets) | Decorative | `scrim` (theme-specific) |
| Card shadow `#000`, web boxShadow | Decorative | `elevation.raised-light`; none in dark |
| `linkPrimary` `#3c87f7` (unused) | Decorative | removed; links use `accent-text` |
| `backgroundElement` `#212225`, `backgroundSelected` `#2E3135` (off-palette greys) | Decorative | `surface-raised`, `accent-muted` |
| Light placeholder palette (`Colors.light`, background `#F4F4EF`) | Decorative | replaced by the light set; background becomes `#FAFAF7` |
| Splash `#0A0F17` (now `#0B0B0D`), adaptive icon `#1B2A41`, Brand.primary | Brand | `background-dark` (splash dark), `brand-navy` (icon) |

**Computed contrast (WCAG ratios; scripts in `.working/`, run with `uv run python`).** Theme pairs tested against `background`, `surface` and `surface-raised` unless stated. Text needs 4.5, UI needs 3. Headroom is thin by design (NFR-031 sets the floors); the lowest light-theme figures are 3.05 (platform `accent-fill`), 4.52 (tab label on a fixture colour) and 4.60 (`accent-text`), apart from `accent-text` on `accent-muted` (Rules below), so a bright-sun device check belongs on the owner's list.

| Pair | Dark | Light |
|---|---|---|
| `text-primary` on background | 18.17 | 15.72 |
| `text-secondary` on surface (lowest of the three) | 6.20 on raised | 6.69 on surface |
| `text-tertiary` on the three backgrounds (lowest) | 5.03 on raised | 5.01 on surface |
| `border-strong` on the three backgrounds (UI, lowest) | 3.79 | 3.22 |
| platform `accent-fill` on the three backgrounds (UI, lowest) | 6.36 | 3.05 |
| `on-accent` on platform `accent-fill` | 8.62 | 6.02 |
| status `text`, six roles, lowest on any surface | 5.61 (danger on raised) | 6.03 (action on background) |
| status `fill`, six roles, lowest against background (UI) | 4.27 (neutral) | 4.62 (neutral) |
| status `on-fill` on `fill`, six roles, lowest | 4.56 (neutral) | 4.83 (neutral) |
| status `text` on its own `tint`, six roles, lowest | 5.90 (danger) | 5.20 (action) |
| `inverse-text` on `inverse-surface` (toast, bell badge) | 17.75 | 15.19 |
| Focus ring (`text-primary`) on the three backgrounds, lowest | 14.33 | 14.37 |
| scanner white text and glyphs on the 65% `scanner-scrim` over a worst-case white camera frame (theme-invariant; title row, hint, brackets edge) | 7.00 | 7.00 |
| Tab bar selected label (`accent-text`) on the bar (`surface`), platform accent | 7.28 | 4.60 |
| Tab bar selected label, lowest across the ten fixture gym colours | 5.16 | 4.52 |
| Tab bar iOS icon and Android indicator (`accent-fill`) on the bar, platform accent (UI) | 7.28 | 3.05 |
| Same, lowest across the ten fixture colours (UI) | 3.46 | 3.00 |
| Android selected icon (`on-accent`) on the indicator (`accent-fill`), lowest across the ten fixture colours | 4.95 | 4.95 |
| Tab bar unselected tint (`text-secondary`) on the bar | 7.09 | 6.69 |
| Tab badge fill on the bar (UI), reserved for the follow-up: danger / warning | 4.72 / 8.27 | 4.91 / 4.39 |
| Segmented control: `text-primary` on the selected thumb (`surface-raised`) / `text-secondary` unselected on track (`surface`) | 14.33 / 7.09 | 16.44 / 6.69 |
| Occupancy meter: filled (`text-secondary`) on `surface` (UI) / empty (`border`, decorative: the word carries the level) on `surface` | 7.09 / 1.34 | 6.69 / 1.16 |
| Switch on: track (`accent-fill`) on the three backgrounds, lowest (UI) / thumb (`on-accent`) on the track | 6.36 / 8.62 | 3.05 / 6.02 |
| Switch off: track (`border-strong`) on the three backgrounds, lowest (UI) / thumb (`surface-raised`) on the track | 3.79 / 3.79 | 3.22 / 3.68 |
| Disabled button outline (`border-strong`) on `surface-raised` (UI) / label (`text-tertiary`, exempt as inactive) | 3.79 / 5.03 | 3.68 / 5.74 |
| Celebration `text-primary` on the 75% `celebration-scrim` over the brightest duotone pixel (`brand-navy`) / over pure white (bound); the duotone is no longer used | 16.78 / 8.11 | 9.57 / 15.87 |
| Celebration over a photo, worst pixel for each theme (dark: pure white, light: pure black; bounds, not measured): `text-primary` / `text-secondary` and the gym name | 8.10 / 3.50 | 8.59 / 4.00 |
| Timeline node fills used (success, danger, info, warning, action) on `background` (UI), lowest | 4.64 (action) | 4.80 (success) |
| Timeline and overlay glyph (`on-fill`) on the fill, lowest of those five | 4.96 (action) | 5.02 (success) |
| `text-primary` on `accent-muted` under any gym accent (wash of white or black at 14%, worst surface) | 9.14 | 10.41 |
| Week bar outlines (`border-strong`) on the week card (`surface`) (UI) | 4.34 | 3.22 |
| Profile stat wave: `text-primary` numeral over the overlap of the two waves, lowest across the fixture colours (large text, 3) | 3.19 (white gym) | 3.05 (very dark navy gym) |

Rules that come out of the computation:
- On `accent-muted` only `text-primary` text is safe everywhere. On the raised surface `text-secondary` falls to 3.95 in dark under a white wash and `text-tertiary` to 3.96 on the platform wash; light `accent-text` is 4.01 on the platform wash. A selected choice card therefore draws its label and description in `text-primary`, and selection is marked by an `accent-fill` border (passes 3:1 against the surround) and a `check` in `text-primary`.
- **Open fault in the approved look:** the Profile plan chip is `accent-text` on `accent-muted`, under 4.5:1 for most gym colours in the light theme (3.72 to 4.01, platform 4.01) and for a mid grey gym in dark (4.45). It is recorded in `deferred-work.md`. The icon tiles of the menu rows use the same pair as a glyph, where 3:1 applies and is met.
- Title row over the camera: the scanner title and close glyph use `scanner-text` on a `scanner-scrim` band in both themes. A 40% black scrim was tried and fails (white on 40% black over a white wall is 2.85; 55% gives 4.74); the existing 65% scrim gives 7.00, so no new scrim token is needed.
- Light on-accent: white on the adjusted platform gold gives 3.49, so light buttons on gold carry black labels (6.02).
- Tab bar: the 12-point label takes `accent-text` because `accent-fill` is only guaranteed 3:1 (treatments: Components, Tab bar). All ten fixture colours pass in both themes (`tab_bar_check.py`); the figures hold for the opaque bar only.
- Deliberate exceptions: `border` (hairline, 1.16 to 1.49) is decorative; where it draws a shape (a week-strip day that is neither lit nor today, an unfilled arc of the days-a-week stat ring, an empty occupancy segment) the same fact is a numeral or a word beside it. Status chip tints against the background are informational only (the chip's own text passes).

## Typography

**How tokens resolve.** Rule 3 of Colors, "How tokens resolve", applies: `{typography.X}` means `X-ar` when the Arabic font is active and `X-ar` exists. Sizes are density-independent points (the frontmatter writes px); each numeral style carries its `maxFontScale`.

**Faces (owner, 2026-12-04, after the phone pass).** Text is **Poppins** (400 500 600 700). Numerals (800) stay **Barlow**, because Poppins has no tabular figures. Poppins is loaded **under the Barlow family names** (`Barlow_400Regular` to `Barlow_700Bold` in `app/_layout.tsx`, files in `apps/mobile/assets/fonts-preview/`), so every `fontFamily: Barlow` in this file and in the code means "the loaded text face"; renaming the families is owed. `[ASSUMPTION]` The old every-heading-uppercase style (40-point and 26-point uppercase titles) stays dropped. Uppercase is used where the Ladder look draws it (see Casing).

The table gives the design sizes, which are the **Extra large** text size and the values of the frontmatter.

| Style | Size / line | Weight | Use |
|---|---|---|---|
| display-numeral | 72 / 72 | 800 | Streak count on the Streak screen, amount on a payment screen |
| hero-numeral | 48 / 52 | 800 | Home streak or days left, the lockout countdown, rank, month visit days |
| celebration-numeral | 96 / 104 | 800 | Milestone screen only (kept) |
| stat-numeral | 32 / 36 | 800 | Stat strip, plan figures |
| headline | 32 / 38 | 700 | `[ASSUMPTION]` The dominant sentence on a screen whose dominant element is not a numeral: the onboarding question, a gate's state sentence, the title of a list screen |
| title | 28 / 34 | 700 | Screen title where a numeral or the viewfinder is dominant; overlay titles |
| heading | 22 / 28 | 700 | Section or sheet title |
| subheading | 18 / 24 | 600 | Row group titles, card titles |
| body, body-strong | 16 / 24 | 400, 600 | Copy, row titles |
| body-small, body-small-strong | 14 / 20 | 400, 600 | Essential secondary text: row meta (coach, capacity, plan and method, amount, time), timeline step lines, banner text, calendar numerals |
| button | 16 / 20 | 700 | Button labels |
| label | 14 / 20 | 600 | Section headers, stat captions, chip text |
| caption | 12 / 16 | 500 | Non-essential meta only: chart axis, in-cell hours repeated by a sentence below |
| tab-label | 12 / 16 | 500 | Tab bar labels only (documented exception) |

**Text size (owner, 2026-12-04).** Poppins reads large, so the member chooses one of four steps in Profile, under Preferences (Text size): a stepped slider from a small A to a large A with a live preview, stored on the device, applied to the whole app at once. The default is **Default**. The system font scale multiplies the chosen step.

| Style (size / line) | Small | Default | Large | Extra large |
|---|---|---|---|---|
| headline | 22 / 29 | 24 / 31 | 26 / 34 | 32 / 38 |
| title | 19 / 26 | 21 / 28 | 23 / 30 | 28 / 34 |
| heading | 16 / 22 | 17 / 24 | 19 / 26 | 22 / 28 |
| subheading | 14 / 20 | 15 / 21 | 16 / 22 | 18 / 24 |
| body, body-strong | 12 / 18 | 13 / 20 | 14 / 21 | 16 / 24 |
| body-small, body-small-strong | 11 / 16 | 12 / 18 | 13 / 19 | 14 / 20 |
| button | 12 / 18 | 13 / 19 | 14 / 20 | 16 / 20 |
| label | 11 / 16 | 11 / 16 | 12 / 18 | 14 / 20 |
| caption, tab-label, numeral styles | unchanged at every step | | | |

Text drawn with the older `ThemedText` component follows the same choice: its own base sizes are the Large step, scaled by 0.86 (Small), 0.93 (Default) and 1.12 (Extra large). Letter spacing is the em value of the style times the size in force.

**FR-253 (one style per screen at least twice body size).** The PRD asks for a display or numeral style. At Extra large, 2x body is 32 and the table below holds. **At the default size `headline` is 24 against a body of 13 (about 1.85 times), so a title-led screen does not meet the ratio**; screens with a numeral do (32 and above against 13). This is the owner's choice of sizes; the PRD amendment is listed in `deferred-work.md`.

| Screen kind | How it meets FR-253 |
|---|---|
| Numeral screens | A numeral style (72, 48, 96 or 32 against body 16) |
| Title-led screens with no honest numeral: onboarding questions, gates, plan details, the payment-state sentences | `headline` (2x body at Extra large only) |
| Check In idle | The camera viewfinder is the dominant element; its title row stays `title` |
| Pushed list screens (History, Notifications, Workout plan, entries) and Classes | The title is the header bar's `heading`; the list is the content. These screens do not meet the ratio |
| Photo viewer MA-29 | The photo is the dominant element |

`[NOTE FOR UX]` `headline` is a proposed title-led style, not a display or numeral; if the owner holds the PRD wording literally, the alternative is a numeral on each of those screens, which would invent content. Numeral styles use tabular figures so counts do not jitter during count-up.

**Arabic.** `[ASSUMPTION]`
- **Font.** Tajawal (weights 400, 500, 700, 800), paired with Barlow because it is geometric, close in stroke contrast and ships Latin glyphs for brand names. Weight 600 maps to 700.
- **Line height.** The `-ar` set uses line heights about 1.15x the Latin set (headline 44, title 40, heading 32, subheading 28, body 28, body-small 24, button 24, label 24, caption 22, tab-label 20), kept as minimums, so the Noto Naskh fallback (different vertical metrics, used when Tajawal fails to load) does not clip diacritics or ascenders.
- **Case and spacing.** Arabic has no uppercase and no letter spacing: `textTransform` and `letterSpacing` are forced off whenever the Arabic font is active.
- **Size floor.** Arabic reads smaller than Latin at the same point size, so its floor is one step higher: `body-small-ar`, `body-small-strong-ar` and `label-ar` are 15, `caption-ar` and `tab-label-ar` 14. A measured on-device check by a native reader is still required; if Tajawal reads small, the fix is 16 to 17 in the `-ar` body set only.
- **Numerals.** Display, hero, celebration and stat numerals are always Barlow in every locale, so a streak of 12 looks the same in all three languages; digits inside running text follow the surrounding font. All digits are Western (FR-264).

**Direction of mixed text.** Gym-authored and member-authored strings (gym, plan and class names, leaderboard labels) use first-strong direction (`writingDirection: 'auto'` or a first-strong isolate) and align to the start of their own direction, so an Arabic plan name inside an English screen is not scrambled. Forced left-to-right isolates are for phone numbers, OTP, amounts, times, units and references only (FR-263).

Bundle cost: Tajawal adds roughly 4 static files (estimate, not measured). The install-size budget required by NFR-032 is set in EXPERIENCE.md, Screen Migration Notes, not here; the cost items this spine adds to it are listed under "Performance notes" in Components `[NOTE FOR UX]`. Glyph rendering, vertical metrics and the size-for-size look next to Barlow must be checked on a device before the `-ar` sizes are accepted.

**Rules.**
- **Font scale (WCAG 1.4.4).** Essential text stays usable at 200%: the layout grows, nothing clips or overlaps, and every action stays reachable by scrolling. Test matrix: iOS accessibility size AX2 and Android 200% with Display Size largest (about 290 wide), on Home, Check In, Classes, Streak, Profile, Renew, Pay for session and MA-03. Heights in the frontmatter are minimums: labels wrap and the control grows (a segmented control stacks into radio rows above 130%, see Segmented control).
- **Declared exceptions.** The uppercase headline of the lockout (MA-04) and of the sign-up steps (MA-05 to MA-08, MA-27 from sign-up) follows the system font size only to **140%** (owner, 2026-12-04, passed on the phone): at 200% on a 360-wide screen a long French word in capitals ("D'EXPÉRIENCE") breaks in two, and the headline is already large text. Everything else on those screens scales in full. Numeral styles (display, hero, celebration, stat) cap at 130%, because the ring, cells and tiles are fixed-size, and use the fit rule below; the calendar day numeral also caps at 130%, and above that the month is shown as the day list. Tab labels cap at the platform's largest accessibility size and lean on the icon and the accessibility label; budget 8 Latin or 7 Arabic characters per label, tested at 200% on a 360-wide Android bar `[NOTE FOR UX]` (the native bar's own label metrics are unverified).
- **Floors.** At Extra large the minimum essential text is 14 (Arabic 15): `body-small`, `label`, `body`. **At the default size the floor is not met** (owner, 2026-12-04): body is 13, `body-small` 12, `label` 11, and the smallest step goes to 11; the system font scale and the Large and Extra large steps are the way up. The PRD amendment is listed in `deferred-work.md`. `caption` (12) is for non-essential meta only; a fact that appears only in caption size must move to `body-small`.
- **Casing.** Uppercase in Latin: `label` on section headers; the headline of sign-in, lockout and the sign-up steps; the title on a photo card; the member's name on Profile; the label of a pill button; the step indicator; the labels of the sign-up choice cards; the app name on the first screen. Everything else is sentence case: header bar titles, chips, field labels and eyebrows. A French space before "?", "!", ":" or ";" in a sign-up headline is drawn as a no-break space. Arabic has no case.
- **Truncation.** Essential facts wrap and are never ellipsised. Non-essential gym-authored text (class and plan names inside lists) ellipsises at two lines with the full text in the row's detail. Chips and segment labels wrap. Headings wrap to at most two lines on a 360-wide screen at default scale, `headline` to three.
- **Fit rule for large numerals.** One line, `adjustsFontSizeToFit`, minimum scale 0.6. A payment amount is the number in `display-numeral` (72); its currency unit ("FCFA") is set in `heading`, on the number's baseline if it fits on the line and on its own line below if not. Measured with fontTools on the static files the app loads, the digits and separator in Barlow 800 and the unit in the heading weight, Poppins 700: the widest digit is 0.624 em, the separator 0.265 em, "FCFA" 2.593 em. Six digits plus a separator is at most 4.0 em, so "120,000" is 289 at 72 (fits the 320 available at 360 wide), 375 at 130% (shrinks to 0.85) and the unit goes below; "25,000" is 244 plus the unit at 22 (57 plus an 8 gap), 309, and sits inline at default scale.
- **Strings.** Headings and every string go through i18n (FR-253); the four hard-coded English tab labels are removed.

## Layout & Spacing

Four-point base. Screen margin 20, gap between sections 32, minimum row height 56, minimum hit area 44 on iOS and 48 on Android (`touch-min`, `touch-min-android`; the hit-area rule is under Components, Every interactive component; all carried or proposed `[ASSUMPTION]`). Existing code tokens (2, 4, 8, 16, 24, 32, 64) map onto steps 1 to 10; the 20, 12, 40 and 48 steps are new. Content is one column, capped at 480 and centred on wide screens (carried over). Width cases tested: 280 (Android Display Size largest), 320, 360 to 430, over 600. Units are React Native density-independent points throughout (the frontmatter writes px; older text says pt, sp or dp).

Everything uses logical start and end, never left and right (FR-263): padding, margin, text alignment, absolutely positioned elements and swipe directions. The calendar's week starts on Monday in every locale, Arabic included, because the server counts weeks from Monday to Sunday; in right-to-left the Monday column sits at the start side (the right) and the grid mirrors. `[NOTE FOR UX]` FR-262 asks for the start of the week to "read correctly" in Arabic; this is a deliberate deviation recorded against it: a locale-driven first day would make the grid disagree with the weekly goal and streak counts, and the alternative needs a logic change. Transitions that move horizontally flip in right-to-left.

**Header bar (owner, 2026-12-04).** One bar for the tabs Home, Classes, Streak and Profile and for the pushed and modal screens (`header-bar`): a single row at least 48 high above the scroll view, so it never moves; 12 of margin under it; side padding `screen-margin`, 8 on a side that holds a back or close control. Back at the start of a pushed screen, Close at the end of a modal, the title in `heading` (the screen's header for assistive technology), an optional `body-small` subtitle. A title that wraps grows the bar and keeps 4 above and below. A tab may put its own controls at the start and end. Check In (the scanner title row), the weekly goal sheet, the sign-in, lockout and sign-up screens, the gates and the celebration keep their own tops.

**Photo frames (owner, 2026-12-04).** Sign-in (MA-01 to MA-03) and lockout (MA-04): a photo over the top 0.7 of the window fades into the page (`photo-frame`), and the words and controls are stacked at the foot; the keyboard lifts the stack and the photo stays. Sign-up (MA-05 to MA-08, and MA-27 from sign-up): a photo band of 0.2 of the window (112 to 184, plus the top inset) with the back control on a `scanner-scrim` disc, then the step indicator, an uppercase headline, the content and a pill button pinned above the keyboard; the band is not drawn while the keyboard is up. Both frames are **always dark**, whatever the Light setting says, because their words sit on and under a photo; the lines a screen colours itself (errors, spinners) take the dark values too.

**Layout archetypes.** Each screen is built from one archetype and states its dominant element. This table is the one archetype vocabulary: EXPERIENCE reads each screen's archetype from it. Cards are allowed, never the default list container (FR-254). Alignment is start by default; only the language buttons (MA-01), the celebration (MA-20) and the launch mark centre. On the photo frames the stack sits at the foot; elsewhere content starts under the header bar. `[NOTE FOR UX]` Adding a stat strip or tile pair under the Home hero is declined: it would compete with the one dominant element (reconcile-inputs G4).

| Archetype | Screens | Dominant element | Shape |
|---|---|---|---|
| Hero and stack | MA-09 Home | The photo card holding the numeral (streak weeks or days left) or the status headline, and the one pill button | Header bar (avatar, gym logo and name, bell), the week strip, the notice card closed by a bar in the accent, the photo card, then plain sections on `background`: occupancy, secondary text actions, guest block and rewards, workout row, Upcoming classes as a sideways row of photo cards, Recent activity as a divided list |
| Scanner | MA-10 Check In | The viewfinder | Full-bleed camera, title row on a scrim band, four brackets, one hint line, result overlay on top |
| Day strip and divided list | MA-16 Classes | The day strip with the first day's schedule under it | `day-strip`, then divided class rows grouped under day headers |
| Numeral hero | MA-24 Streak, MA-19 Leaderboard, MA-18 Calendar, MA-04 Lockout | The numeral: streak weeks, own rank, visit days this month, the countdown | MA-24: the streak weeks on a photo card, then the week card (this week's visits and the week bars), then the standing row and the calendar. MA-18 and MA-19: a type block on `background` with no container. MA-04: the countdown in the sign-in photo frame |
| Identity, stat strip, grouped list | MA-12 Profile | Identity plus plan status | A photo cover with the edit pencil, the avatar overlapping it, the name, the gym logo and name, the plan chip, a row of three stat rings, then rows grouped in cards under section headers; preferences sit inline (no gear, no extra route, FR-256); editing is a drawer |
| Single-question step | MA-02 Phone, MA-03 Code, MA-05 Profile, MA-27 Body profile, MA-23 Weekly goal | The one question or control | The photo frame (MA-02, MA-03 sign-in; MA-05, MA-27 sign-up with `step-progress` on MA-05), title, one control, one pill button. MA-23 keeps the `button-primary`; MA-27 from Profile has the header bar in place of the photo and the `pill-button` for Save |
| Language choice | MA-01 | The question | The sign-in photo frame: the app mark and name, the question as an uppercase headline in the device language with the other language under it, one full-width "Continue in ..." button per language, each in its own words; the device's language is filled white |
| Glyph grid | MA-06 Goal | The selected tile | Sign-up frame; `option-row` grid variant: two columns of large glyph tiles, one selected |
| Levels | MA-07 Experience | The selected card | Sign-up frame; `option-row` ladder variant: three choice cards, the glyph growing with the level |
| Summary | MA-08 Plan, MA-13 Plan details | The plan name and price (MA-08), the plan name with its status chip (MA-13) | MA-13: a photo card (status as its tag, plan name as its title, the price line under it), then the label and value rows in one `Card` on the margin (2026-12-06). MA-08 keeps its bare rows |
| Amount and status timeline | MA-30 Renew, MA-17 Pay for session, MA-14 Receipt | The amount, with state beneath | Type block (amount numeral, state chip), then `timeline` (MA-30, MA-17); MA-14 is a plain `surface` card (logo, name, amount, chip) over its label and value rows in a second card (2026-12-06); never Home's photo cards |
| Divided list with summary line | MA-11 History, MA-25 Notifications, MA-26 Workout plan, MA-28 Entries | The title plus one summary line (count, next item, last update) | MA-26 and MA-28: title row, one `body` summary line, then plain divided rows; section or date headers. MA-11 opens on a photo card (this month's check-ins as the numeral, the last-payment line under it, "View Plan" as a text action below) and MA-25 on a plain `surface` card (the unread count as the numeral and the summary line); both then group their rows one `Card` per month or per day, the hairline running from the content edge to the card's edge (2026-12-06) |
| Weight line | MA-15 Progress | The weight line (chart) with the current weight in `hero-numeral` as its caption | One hand-drawn line chart, a stat strip, entries and photo timeline below |
| Badge shelf | MA-21 Badges | The latest badge, large | A featured tile on top, the rest in a two-column grid; locked tiles recede |
| Celebration full-bleed | MA-20 Milestone | The milestone numeral | Full-bleed `background`, numeral, one line, one button |
| Gate | MA-31 Awaiting registration, MA-32 Gym suspended | MA-31: a three-step "you are here" diagram; MA-32: the state sentence at `headline` over a large neutral glyph | Gym logo and name as the anchor on a `rack` photo card (Ladder look, 2026-12-06), the words in a plain surface card under it, no tabs; both have one pill button (MA-31 also a Log out text action) |
| Photo viewer | MA-29 Photo | The photo | Photo contained on `surface`, back control, one switch row under it |

Gym identity (FR-261), one placement table (EXPERIENCE per-screen blocks follow it):

| Where | What shows |
|---|---|
| Home header bar (MA-09) | The member's avatar, then logo 40 and the gym's name (`heading`, wraps), at the start. A gym with no logo, or one that fails to load, shows the name alone |
| Profile identity block (MA-12) | Name of the member; under it the gym logo at 24 (`avatar.gym-mark-size`) beside the gym name; the plan in a chip below |
| Payment receipt (MA-14) | Logo, name, amount and chip on one `surface` card, then the label and value rows in a second card |
| Gate screens (MA-31, MA-32) | Logo and name, where the gym's data is available; platform accent |
| Celebration (MA-20) | Logo (max 120) and name above the numeral; no card |
| Share image | The gym's logo (max 120) and name at the top; the GymOS mark (the app icon at 20 and the word "GymOS") once, in a footer; no member name (owner, 2026-12-15: "its our brand, people have to see it") |
| Everything else | None. The platform shell (MA-01 to MA-08, auth, launch) never shows gym identity because it runs before a gym is known; MA-01 shows the app's own mark and name |

Offline, loading, empty and error states are part of every screen's spec (FR-256). No screen renders blank: loading uses skeletons shaped like the final layout (see Skeleton); errors use a heading, one sentence and a retry button (see Error face).

## Elevation & Depth

Hierarchy comes from size and layout first, tone second, shadow last. Three levels.
- **Flat (level 0).** Grouped content: `surface` with a one-point `border` in both themes. Lists and sections are plain `background` with row dividers.
- **Raised (level 1).** Raised is the pressed state of a card, the unfilled week bar and the disabled button; it is no longer one hero module. Dark: `surface-raised`, `border`, no shadow. Light: `surface-raised` (white), a soft low-opacity shadow, no border. The 2026-07-04 rule that "raised only reads on dark" is replaced by this pair.
- **Sheet (level 2).** Bottom sheets sit on `surface-raised` over a `scrim`. Dark: top border `border-strong`. Light: sheet shadow.

No drop shadow in dark and no glass. Gradients are used only over photographs: the wash of the photo frames, the scrim of the photo cards and the fading arc of the streak stat ring. `[ASSUMPTION]` The installed glass-effect package stays unused. Pressed state is a `surface` background change, never a shadow change.

## Shapes

`[ASSUMPTION]` Radius scale, with the role names a screen spec cites: `sm` or `chip` 8 (small icon containers), `md` or `control` 12 (buttons, inputs, toast, banner), `lg` 16 (tiles, flat grouped surfaces, scanner brackets), `xl` or `sheet` 24 (photo cards, sheets), 20 on the Home notice card, the week card and the week strip (a value of the Ladder look with no token yet), `full` or `pill` (pill buttons, language buttons, status chips, segmented control, goal options, streak and session chips, count pills, the day-strip's selected date, the step-progress segments). The shared button (`button-primary` and its variants) has `{rounded.control}`. The Ladder screens (sign-in, lockout, sign-up, body profile and the Home photo card) use the full-width `pill-button` instead. The notched hero corner (`hero-notch`) is no longer drawn.

Icons sit in no container by default; where a container is needed (chip, tile) it is `sm` or full circle. Progress rings and segmented progress use round caps. Gym logos are shown unclipped on `surface-raised` with `sm` radius; a logo is never recoloured.

## Components

Component tokens are in the frontmatter. This section gives anatomy and state rules. All dimensions are React Native density-independent points. Heights are minimums: labels wrap and the control grows.

**Every interactive component** has default, pressed, focused, disabled, and loading where it triggers work.
- **Focus** is a 2-point ring in `text-primary` drawn 2 points outside the control (`focus-ring`), on every focusable element (not yet met by the goal row, the goal hint and the Streak block button of the week card, `deferred-work.md`). Where the control's container clips (a row inside a menu card, the Home notice bar, the cover pencil, the avatar over the cover) the ring is drawn inside it; on the notice bar it takes `on-accent`, on the cover pencil `scanner-text`. It is not the accent, because the primary button is the accent and a ring in its own colour is invisible; and selection is never a ring, it is a fill or border plus a `check`, so focus and selection cannot be confused. Ring contrast against the page is 14.33 or more in both themes.
- **Hit area** is at least 44 (iOS) or 48 (Android) around every control through `hitSlop` (where a control's visual size is 44 the hit area grows to the platform minimum), with at least 8 (`touch-gap`) between adjacent targets. The calendar cell is the one recorded exception, on both platforms (see Calendar day cell).
- **System accessibility settings.** Increase Contrast (iOS) or high-contrast text (Android): `border` becomes `border-strong`, `text-tertiary` becomes `text-secondary`, tertiary buttons gain an underline. Reduce Transparency: only scrims are translucent; the tab bar is opaque. Bold Text: weights step up one (400 to 600, 500 to 700; Tajawal 500 to 700). Reduce Motion is in Motion.
- **Orientation** is portrait only, a deliberate exception to WCAG 1.3.4 `[ASSUMPTION]`: it is the existing app config (`app.json`), and Check In (camera framing) and onboarding (one-handed phone entry) are portrait tasks. The owner decides whether to lift it for the other screens.
- **No gesture-only action.** Pull to refresh always has a visible equivalent: a "Refresh" item in the title-row menu (`dots-three`) on the tab and list screens, or the inline "Try again" where a load failed. Sheets: see Bottom sheet (visible Close, dismiss action on the grabber).

**Icons (FR-265).** One set: Phosphor, Regular by default, Fill for the selected or active state `[ASSUMPTION]`. Sizes 16, 20, 24, 32, 48. Material Icons and the Expo starter glyphs are removed. Tab icons are the same glyphs exported as template images (PNG template images on both platforms; Android drawables only if the PNG route fails on a device). Glyph map from today's Material names:

| Role | Phosphor glyph |
|---|---|
| Tabs | house, scan, calendar-blank, flame (streak), user |
| Navigation | arrow-left (back), caret-left, caret-right, x, dots-three |
| Status | check, check-circle, warning, warning-circle, info, clock, hourglass, ticket, gift (free session), question, prohibit, x-circle, lock-simple, pause (gym suspended) |
| Domain | bell, bell-ringing, barbell, users-three, ranking, medal, trophy, shield, star, flag, scales, chart-line, wallet, globe, clock-counter-clockwise, sign-out, eye-slash, arrows-clockwise, pencil-simple, plus-circle, camera, trash (delete), user, calendar-blank, flame |

Badge glyphs (`BadgeCode`, five codes in the app) `[ASSUMPTION]`: `first_visit` flag, `visits_7` star, `visits_30` medal, `visits_100` trophy, `four_weeks` shield.

Mirroring in right-to-left:
- **Mirrors:** back arrow, caret-left and caret-right, any forward arrow, progress arrows, sign-out, and the chart's time axis `[ASSUMPTION]` (verify with the native Arabic reader).
- **Does not mirror:** check, check-circle, play, clock, clock-counter-clockwise, arrows-clockwise, hourglass, scan and QR, warning, info, bell, flame, camera, plus, x, medal, logos, and any glyph that depicts a real object.
- **Week bars and step progress:** fill from the start edge.

**Hero (Home).** Home (MA-09) only, in the Ladder look, two cards:
- **Notice card.** `surface`, radius 20: the `status-chip`, the plan name in `subheading`, one `body-small` `text-secondary` sentence; closed, where there is a first quiet action, by a bar in `accent-fill` (48 minimum) with its label in `body-strong` `on-accent` and a `caret-right`.
- **Photo card** (`photo-card`, 300 minimum): the numeral in `hero-numeral`, counting up once (`duration-count-up`), with its `body-small` caption under it ("weeks in a row", "days left"); a state with no numeral puts a status headline there. Then the `pill-button`, the one primary action. Further quiet actions are tertiary compact buttons under the card.
The streak numeral counts weeks, the server's `streak_weeks`. Every other dominant numeral (rank on MA-19, amounts on MA-14, MA-17 and MA-30) is a type block on `background`.

**Photo card.** `xl` radius, a photograph under a dark scrim, words and controls stacked at the foot in `scanner-text`, an optional tag at the top start, an uppercase `headline` title. Its height is a minimum: at large text the words make the card taller and nothing is clipped. Words and controls on a photo take the dark colours in both themes. A card that is a button draws its focus ring outside.

**Pill button** (`pill-button`). Full width, 52 minimum, pill caps, `accent-fill` with `on-accent`, the label uppercase in `button` type with a `caret-right`; disabled is `surface-raised` with a `text-tertiary` label; loading shows a spinner. Used on sign-in, lockout, sign-up, body profile and the Home photo card.

**Week strip** (`week-strip`; Home). This week's seven days in a card (`surface`, radius 20): the weekday letter in `body-small` over a 34 circle; a visit day is filled `accent-fill` with a check, today has an `accent-fill` border, other days a `border` one. Each day is one element with the calendar's label.

**Divided list row.** Minimum height 56, content inset by `screen-margin`, divider `border` starting at the content edge (start side, flips). Anatomy: optional 24-point icon in `text-secondary` (only where a spec names it), `body-strong` title, optional `body-small` meta line in `text-secondary` (essential, so not `caption`), trailing value or `caret-right` (mirrors). Pressed: `surface` background. A row whose body folds and unfolds its text carries one `caret-right` cue after the text column, turned 90 degrees (pointing down) while folded and -90 degrees (pointing up) once open: the one glyph is turned, never swapped. No box, no icon chip by default. A leading status chip or `status-*-fill` dot is allowed for state rows. Section headers use `label` in `text-secondary` with `section-gap` above.

Row anatomies used by more than one screen (all divided rows, minimum 56, titles wrap):

| Row | Anatomy |
|---|---|
| Label and value (MA-08, MA-13, MA-14) | `body-small` `text-secondary` label at the start, `body-strong` value at the end; a long value wraps to a second start-aligned line |
| Class (MA-16) | Time in `heading` (Barlow, tabular) in a 64-wide start column; `body-strong` name; `body-small` coach and capacity; at the end the compact pill (Book filled in the gym colour, Cancel outlined in the danger colour; 36 high, 48 to touch) or a `status-chip` (Booked success, Full and Cancelled neutral) |
| History (MA-11) | Date in `body-strong` over time in `body-small` at the start; amount or label in `body-strong` and a `status-chip` at the end; `plan · method` in `body-small` under. Check-in rows have no chip |
| Notification (MA-25) | The 8-point unread dot at the start edge, then the 36 `notification-icon`; title `body-strong` unread and `body` read (no heavier weight); body `body-small` up to two lines; time in `body-small` at the end of the title line |
| Workout (MA-26) | Ordinal in `heading`, `body-strong` name, `body-small` sets and reps, coach note and "completed N times, last date" in `body-small` `text-secondary`; at the end a round check control (40 across, a 48 touch target): an unfilled `border-strong` outline (3:1 against the surfaces) until the exercise has been completed, then filled in `accent-fill` with an `on-accent` check, a spinner while it saves; its words ("Mark Squat complete") are only spoken. "Mark all complete" is a compact pill inside the photo card (Ladder look, 2026-12-06) |
| Standing (MA-24) | `body` sentence at the start, own rank in `stat-numeral`, `caret-right`; opens MA-19 |
| Calendar summary, legend, day detail (MA-18, MA-24) | The summary sentence in `body` sits above the grid and is read first. The legend is one wrapping line of `body-small` items, each a 14-point sample in the cell state's own shape plus a word. Tapping a cell opens a day detail row under the grid: date in `body-strong`, visit time and status words in `body-small` |
| Hint line | One `body-small` `text-secondary` sentence, 8 under its parent, no container |

**Stat numeral and stat ring.** The Profile stat strip is three rings of 88 (`stat-ring`), each with its value in `stat-numeral` inside and a `body-small` `text-secondary` caption centred under it; above 130% font scale they stack in one column. Each stat is one element with its full sentence. Weeks in a row: a fading arc, open 60 degrees at the foot for a filled `flame`. Days a week: seven arcs, the goal filled. Badges: a circle filled with two waves up to the share earned; the waves are drawn at 0.25 and 0.5 and fade together only for a gym colour that would take the numeral under 3:1.

**Profile identity and menu.** A photo cover 200 high with a 48 round pencil on a `scanner-scrim` disc at its end-top corner; the avatar (96) in a page-coloured rim overlaps it by 64; then the name in uppercase `headline`, the gym logo (24) beside the gym name, and the plan chip. Under the stats, each group of rows is one card under its `section-header`: rows of at least 56 with the glyph in a 36 tile (`accent-text` on `accent-muted`), `body-strong` title, optional `body-small` meta, a `caret-right`, hairline dividers. The footer is the app mark (28) beside its name and version, with the privacy policy link under it.

**Text size control** (Profile, Preferences). A label and the step's name, a slider from a small A to a large A with four stops and a 24 thumb, 48 high as a target, adjustable one step at a time by a screen reader, then a two-line preview in a bordered box. In this card the Language and Appearance segmented controls are compact: 34 high, hit area kept by `hitSlop` 7.

**Week card and week bars** (`week-bars`; MA-24, in place of the former goal ring). Under the streak photo card (260 minimum, the streak weeks in `display-numeral`): a card (`surface`, radius 20) with a filled `flame` beside this week's count in `heading` and its unit, the caption sentence, then one bar per visit of the goal (1 to 7), 8 high. Done: `accent-fill`. Waiting to sync: the `accent-muted` wash with a dashed `border-strong` outline. Still to do: `surface-raised` with a solid `border-strong` outline. The outline keeps both unfilled kinds at 3:1 against the card. A met goal is said by the caption. The photo card and the week card are one button that opens the calendar; its label carries the ring sentence, so the bars are not read one by one. The loading face draws the photo block and three bar placeholders.

**Tile.** Badge shelf only (`badge-tile`): `surface`, `border`, `lg` radius, padding 16. Earned badge: 2-point `accent-fill` border and a `check` (progress role), earned date in `body-small`; locked: `border` only, progress in words, never a padlock, and the glyph and text recede in `text-secondary`. The badge chip is 48 in the grid and 72 in the featured tile (the latest badge, full width, on top); an odd last tile stays in the first column. The language and goal choices are `option-row`, not tiles.

**Option row.** The selection control of MA-06 and MA-07. The language and appearance choices on Profile use `segmented-control`. Both variants are choice cards: `surface`, `lg` radius, a 1-point `border-strong` outline at rest (3:1), `surface-raised` while pressed; selected adds the `accent-muted` wash, a 2-point `accent-fill` border and a `check` (24, `text-primary`), the glyph turns to its Fill weight, and nothing moves. The label is uppercase `subheading`. **Grid** (MA-06): two columns of 112-minimum tiles with a 48-point glyph above the label. **Ladder** (MA-07): three full-width cards, at least 64 high, the glyph (24, 32, 40, growing with the level) in a 40-wide column, the label and its `body-small` description, `text-secondary` at rest and `text-primary` on the selected wash; at large text the glyph moves above the words. The plain **row** variant (a divided row with a `check` and a 2-point `accent-fill` underline) remains in the component. RTL: the check sits at the end edge by logical position; the grid fills from the start.

**Language buttons** (MA-01). One pill per language, 52 minimum, full width: a 1-point white outline on the photo, the device's language filled white with black words, a `caret-right`. The words are "Continue in ..." in that language; the spoken label starts with those words and adds the position, and carries that language.

**Step progress.** Onboarding only (MA-05 to MA-08). N segments, 4 high, gap 4, pill caps, under the photo band and above the headline: filled `accent-fill` (progress), empty `border-strong` (3:1), filling from the start edge. An uppercase `body-small-strong` `text-secondary` label "Step n of N" sits above it (the count is also its accessibility value). Not interactive.

**Day strip.** MA-16. Seven cells across the screen width, Monday first (Monday at the start in right-to-left), each cell a hit area of at least 44 wide by 48 high: the short weekday in `body-small` `text-secondary` above the date numeral in `body-strong` (Western digits). It is a jump control, not a filter: tapping a cell scrolls the list to that day's header, and the cell whose section is at the top of the list is shown selected (scroll-synced), so there is always a selection. Selected: a 36-point `accent-fill` pill behind the numeral, numeral in `on-accent` (8.62 dark, 6.02 light). Today when not selected: a 2-point `text-primary` ring around the numeral. Past days use `text-secondary` (not opacity) and stay tappable. The strip stays pinned above the list `[ASSUMPTION]`. At 130% font scale the weekday and numeral cap and the cell does not grow.

**Switch.** Platform native size (iOS 51 by 31, Android 52 by 32). On: `accent-fill` track, `on-accent` thumb. Off: `border-strong` track, `surface-raised` thumb. Disabled: `border` track, label in `text-tertiary`. The whole row (56 minimum) is the target and the row label does not repeat the on or off word. Selection is the thumb position plus the track colour; iOS "On/Off Labels" is honoured by the platform. Thumb direction mirrors in right-to-left (native).

**Sheet: edit profile** (MA-12). A full-height bottom sheet that lifts above the keyboard: the avatar (96) with a 32 camera badge (it opens the library), the two photo sources as rows in one grouped card (take a photo, choose from the library), the permission notice, the name field, the phone as a locked read-only line, and Save pinned. Close, the scrim and a swipe down cancel; Close is inert while saving.

**Bottom sheet.** `surface-raised`, `xl` radius on the top corners, grabber in `border-strong` (a decoration with the accessibility label "Drag handle" and a dismiss action), `scrim` behind, content inset by `screen-margin`. A title row in `heading` with a visible Close (`x`, `back-control`) at the end edge on every sheet except the first-open notice. Slides up `duration-base` with `ease-enter`, exits `duration-quick` with `ease-exit`. Focus is trapped and returns to the trigger on close. Uses the router form sheet where a detent is needed, the modal otherwise.

**Sheet: log entry** (`sheet-log-entry`; MA-15, MA-12, MA-27). Full-height sheet that scrolls, title "Log progress" in `heading`, Close at the end.
- **Fields.** Each is an `input` with its label above in `label` sentence case, the unit in the label: Weight (kg) full width, then Waist, Chest, Hips, Arms, Thighs (cm) in two columns with a 12 gap, then Note (multiline, three lines minimum, placeholder "How are you feeling?"), then the photo row. Numeric fields use the decimal keypad.
- **Photo row.** A secondary `button-compact` "Add photo" (camera or library); with a photo, a 72 thumbnail in `sm` radius with "Change photo" and "Remove photo" as `button-tertiary`.
- **No date field.** The entry takes the time it is saved (today's behaviour; a back-dated entry is a logic change).
- **Save.** "Save entry" is `button-primary`, pinned above the keyboard, disabled until at least one field, a note or a photo is present. It shows the loading spinner while saving, and Close is inert while saving. A successful save closes the sheet.
- **Errors.** An out-of-range or unreadable number shows the danger field error under that field. A failed save shows a `banner` (warning tone) above the button with "Try again" semantics and keeps every value. Offline, the entry is queued and the sheet closes as on success `[ASSUMPTION: the queued row shows the pending treatment]`.
- **Close** with unsaved values discards them (today's behaviour).

**Sheet: Shield explainer** (`sheet-shield`; MA-24). `shield` glyph at 32 in `text-secondary`, title "Streak Shield" in `heading`, body in `body`, one `button-primary` "Got it". Backdrop tap, Got it and Android back close it. The rule it explains, from the app: every 4th week in a row (the server's `shield_every_weeks`) earns one Shield; if you miss a week a held Shield keeps the streak going on its own; you can hold up to 2 (`shield_cap`); Shields cannot be bought or given. The body states the interval and the cap, and one line under it states how many the member holds now ("You hold 1 of 2") `[ASSUMPTION: the held count is new text; the chip already shows it]`. The numbers always come from the server; the sheet never hard-codes 4 or 2.

**Sheet: front-desk info** (`sheet-front-desk`; MA-09). Replaces the native alert that opens today. Opened by the front-desk action of an expired member, a grace member without Mobile Money, and a member whose gym has not connected Mobile Money. `info` glyph at 32 in `text-secondary`, title in `heading` ("See the front desk"; the native alert today is titled "Renew with cash"), one `body` paragraph (what to do at the desk), then a block "Show this at the desk": the gym name in `body-strong` and the member's name in `body-strong`. No payment methods are named and no billing words appear. One `button-secondary` Close. `[ASSUMPTION]` the member ID is not shown because the app holds no member number today.

**Sheet: country picker** (`sheet-country-picker`; MA-02). Full-height sheet: a search `input` first, then divided rows: a 24-point flag emoji (decorative, hidden from assistive technology), the country name in `body-strong`, the dial code in `body-small` at the end; the selected row carries a `check` in `text-primary`. Alphabetical by the displayed name `[ASSUMPTION]`. No match shows the compact empty state "No country matches". Tapping a row selects and closes.

**Leaderboard first-open notice** (`notice-first-open`; MA-19). A full-height opaque body, not a sheet, shown in place of the list (and as a full-screen modal when opened from Profile). No swipe or tap-outside dismissal; the Android back button leaves the screen without choosing `[ASSUMPTION]`.
- **Content,** start-aligned from `hero-top`: a 48-point `eye-slash` glyph in `text-secondary`; the title "You're on your gym's leaderboard" in `headline` (up to three lines); the body in `body` (members of the gym see a monthly ranking of visits; others would see you as your first name and the first letter of your last name; never your photo or phone number); two `body-small` `text-secondary` lines ("Until you choose, other members see you as Anonymous." and "You can change this any time in your Profile.").
- **Buttons.** Two stacked full-width buttons pinned to the bottom: "Show my name" (primary) and "Appear as Anonymous" (secondary), the shared button at equal size, so neither choice is pushed on a privacy question, neither preselected, both disabled while the choice saves.
- **Failure.** A failed save shows the warning-tone error line above the buttons and the member stays Anonymous.

**Segmented control.** Pill track on `surface` with `border`, minimum height 44 (hit area 48 on Android; the compact form of the Preferences card is 34 with the hit area kept by `hitSlop`). The selected segment is a `surface-raised` thumb with a 2-point `accent-fill` border and a `text-primary` `body-strong` label; unselected segments are `text-secondary`. The selection is an outline, not an accent fill, so a screen with a segmented control and a primary button shows one filled accent element, not two (reconcile-inputs G1). Selection slides `duration-quick`. Used for Classes view, History tabs and the theme choice in settings; labels wrap and above 130% font scale it stacks into radio rows.

**Button set.** The shared button uses `{rounded.control}` (12); the Ladder screens use the `pill-button` (above). The one full-width primary action of a screen is the pill: Renew, Pay for session, Celebration, both gates and Body profile; a secondary action beside it is a tertiary text action. Per-row and inline actions (Book, Cancel, Mark complete, Log, Delete), the buttons in sheets (Weekly goal Save) and the Leaderboard notice’s two equal choices keep the shared button until their own pass.

| Variant | Spec |
|---|---|
| Primary | `accent-fill`, `on-accent`, minimum height 52, one per screen section |
| Secondary | Transparent, `border-strong` outline, `text-primary` label |
| Tertiary | No container and no side padding, `accent-text` label, 44 high (its touch target reaches about 10 points past the text on each side), underlined under Increase Contrast; a start-aligned one has its text on the 20 screen margin |
| Destructive | Transparent with `status-danger-text` outline and label, for log out and cancel booking (`[ASSUMPTION]` cancel booking is destructive; today it is a plain button) |
| Destructive text action (no screen uses it since 2026-12-06: Delete on MA-28 became the compact destructive pill) | `status-danger-text` label with a `trash` glyph, no container, 44 high |
| Compact pill (Book, Cancel on Classes, 2026-12-06) | At least 36 high on screen (the label may wrap), 48 to touch, pill radius, uppercase `button` type, no caret, as wide as its word and never under 64; a busy pill keeps its label drawn but invisible under the spinner, so the row does not jump. Book is the gym colour filled, Cancel an outline in the danger colour. The rule below about a column of accent pills no longer holds for Book: a day's rows sit in one card and the pill is small |
| Compact (`button-compact`: Add photo; Mark complete is now the round check control, see Workout (MA-26)) | Minimum height 44 (hit area 48 on Android), padding 16, `button` type, default outline like Secondary. Filled variant (`accent-fill`): at most one action per screen, so a list never shows a column of accent pills. Destructive variant: the danger outline |

States for every variant:
- **Loading:** a spinner inside, width locked.
- **Disabled:** `surface-raised` fill, 1-point `border-strong` outline and `text-tertiary` label, no opacity change. A disabled button always has its reason visible next to its field (an error line or helper text); where it would not, the button stays enabled and validates on press (EXPERIENCE, Interaction Primitives).
- **Pressed:** 0.96 scale, `duration-instant`.

Proposed, follow-up (not shipped by the revamp): in the payment unknown and retry-blocked states the primary position holds "Check payment history" (primary style, leading `clock-counter-clockwise`) and "Try again" is removed or demoted; the copy and the rule are EXPERIENCE's.

**Input.** Minimum height 52, `surface`, `border-strong`, `{rounded.control}`; focus switches the border to `accent-fill` (2 points) and adds the `focus-ring`; error uses a `status-danger-text` border and, under it, an error line in `status-danger-text` with a `warning-circle` and words (colour is never the only cue), linked to the field for assistive technology. Label above in `label`, sentence case. When errors show is an EXPERIENCE rule. OTP: six boxes, each at least 44 wide by 56 high, drawn from one hidden input that takes focus 500 ms after the screen arrives (so the keyboard opens on a settled screen), filled box gets an `accent-fill` border, the row is one target that focuses the input, shake on error (`duration-quick`). The boxes fill left to right in every language, Arabic included, because the code is a string of Western digits read left to right; the row is laid out left to right and does not mirror. Phone number content is always left-to-right isolated.

**Status chip.** Pill, `status-*-tint` background, `status-*-text` label and 20-point icon, `label` type in sentence case, no border (colour plus icon plus word carries the meaning). Used for subscription state and payment state; the occupancy word is not a chip.

**Toast.** `inverse-surface` with `inverse-text`, `{rounded.control}`, `body`, bottom of the screen above the tab bar, enters `duration-base`, stays for the longer of 5 seconds and 0.4 seconds per word, pauses while touched, and uses the platform's recommended timeout where it exists (Android `getRecommendedTimeoutMillis`). No status colour inside a toast; an error toast carries a leading `warning-circle` in `inverse-text`. Anything the member must act on (a session expiry, a failure) is a persistent `banner`, not a toast.

**Scanner viewfinder.** Scanner tokens do not change with the theme.
- **Anatomy.** `scanner-ground` fills the screen. Four corner brackets in `scanner-frame` (arm 32, stroke 3, corner radius `lg`) mark a 220 by 220 target and straddle the edge of the scrim so they stay visible on a bright wall. Outside the target a `scanner-scrim` darkens the camera. One hint line in `scanner-text` and `body`. The title row (title and close glyph) sits on a `scanner-scrim` band in `scanner-text` with a light status bar in both themes (7.00).
- **Motion.** The brackets pulse (opacity 1 to 0.6, `duration-pulse`) for three cycles or 5 seconds while scanning, then hold static; static under reduced motion.
- **Accessibility.** The viewfinder has an accessibility label, scanning and result announcements are live regions and a detect fires a haptic (EXPERIENCE owns the strings).
- **Permission denied.** Replaces the viewfinder with a `lock-simple` glyph (48, `scanner-text`), one sentence and a secondary button to settings, on `scanner-ground`.
- **Nudge.** The 15-second "move closer" nudge replaces the hint line.
- **Follow-up.** A non-visual way to check in when the camera cannot be used (needs a logic change).

Result overlays fill the screen below the title row and leave the tab bar visible `[ASSUMPTION]`, start-aligned: a 48-point glyph, the title in `title`, one `body` line, then the `overlay-button`. They are theme-following (the active theme's status `fill` and `on-fill`; light-theme overlays are the darker fills with white labels). Each carries its `on-fill` colour for glyph, title (`title`) and `overlay-button`, fades in `duration-base`, is announced to assistive technology, and keeps the existing haptics.

| Overlay | Fill | Dismiss |
|---|---|---|
| Success (online, offline "syncing", free session used) | `status-success-fill` | auto 2.5 s; stays until tapped or for at least 5 s when a screen reader is on |
| Already checked in, wrong QR or network | `status-warning-fill` | stays |
| Denied, expired | `status-danger-fill` | stays |
| Session required (guest at a charging gym) | `status-action-fill` (the member's own step: pay) | stays |
| Offline guest, "saved, will be verified" | `status-info-fill` (pending verification) | stays |
| Gym suspended | `status-neutral-fill` | stays |

The member never sees a member QR; the member scans the gym's.

**Timeline.** Vertical list of steps, node 24 with a 2-point `border-strong` line between them and a 16-point glyph inside each reached node (colour plus glyph plus the step's words, never colour alone; each node's accessible label is its step title plus a state word). Step title `body-strong`, step line `body-small`. For payments (MA-30, MA-17) the steps are "Request sent", "Approve on your phone" and "Confirmed"; the timeline is absent while Idle and appears when the request is sent. It is also the MA-31 gate diagram, in neutral nodes (`node-neutral`).

Node state by payment phase:

| Phase | Step 1 | Step 2 | Step 3 |
|---|---|---|---|
| Sending | active | pending | pending |
| Pending (approve on the phone; the "still waiting" line after 45 s) | done | active | pending |
| Verified | done | done | done |
| Not approved or refused | done | failure | pending |
| Flagged at verification | done | done | failure |

Node states:

| Node state | Meaning | Node and glyph | Tone | Ships |
|---|---|---|---|---|
| pending | A step not reached yet | `border-strong` outline, no glyph | neutral | yes |
| active | Waiting for the member to approve on the phone | `status-action-fill`, `hourglass`, pulse (Motion) | action-required | yes |
| success | Confirmed | `status-success-fill`, `check` | success | yes |
| failure | Refused or flagged | `status-danger-fill`, `x` | danger (the one red rule) | yes |
| unknown | Timeout: the result is not known | `status-info-fill`, `question` | info, never danger | follow-up |
| blocked | Retry blocked or fallback offered, because the first payment may have gone through | `status-warning-fill`, `prohibit` | warning | follow-up |

Proposed, follow-up (not shipped by the revamp): the unknown and blocked nodes, their time thresholds (EXPERIENCE; they depend on the MTN and Orange timeout behaviour, PRD open question 8) and the fallback. NFR-030 freezes payment logic, so they need a logic change. Today the payment screens have a "still waiting" line after 45 seconds and one generic failure message; the revamp restyles exactly those. Copy for the waiting state tells the member to approve on their phone, the opposite of the "do not close" pattern of other apps.

**Tab bar.** The native bar is kept (FR-268); the design acts only on what it allows: icon, label text and style, bar background, selected tint. Background `surface`, opaque and without blur, so the contrast figures hold and Reduce Transparency changes nothing `[ASSUMPTION]` (whether iOS 26 lets the bar opt out of system glass is to be checked on a device; if it cannot, the figures hold for the opaque case only). Tabs: Home, Check In, Classes, Streak, Profile; unselected `text-secondary`, selected icon the Fill variant. Label `tab-label` (12, the documented exception), not uppercase.
- iOS: selected icon `accent-fill` (UI, 3:1), selected label `accent-text` (text, 4.5:1). If the native bar takes only one selected tint, both take `accent-text`.
- Android: a solid indicator pill in `accent-fill` with the selected icon in `on-accent` and the label in `accent-text`.
- Contrast figures against the bar (`surface`), platform accent and all ten fixture gym colours: Colors, Computed contrast (tab bar rows).
- Home status dot (follow-up, not shipped: it needs a logic change to feed status to the tab layout). The `badge-*` tokens are reserved for it: `status-danger-fill` when expired, `status-warning-fill` when expiring or in grace, never an engagement dot.
The bar mirrors with the system layout direction. `[NOTE FOR UX]` Whether the icon fill swap is possible with template images, and whether iOS applies the label colour separately from the icon tint, must be checked on both platforms.

**Gate and launch.**
- **Gate screens (MA-31, MA-32).** `background`, a `rack` photo card carrying the gym's logo and name where its data is available as the anchor (the identity slot keeps its height and draws nothing when nothing was read), the words in one surface card under it, no tabs, neutral tone, no billing words, platform accent (never the gym's).
  - MA-31: a three-step `timeline` in neutral nodes as its dominant element, one `body` sentence and one `pill-button` "Check again" (platform accent) with a tertiary Log out.
  - MA-32: a 48-point `pause` glyph in `text-secondary`, one `headline` sentence, one `body` sentence and a `pill-button` Log out; no steps and no other action.
- **Launch (FR-267).** The native splash is one launch-safe colour, `background-dark` (`#0B0B0D`, also baked into the splash image), in both themes; it shows after the next native build (a themed split needs a dark variant in the native splash config and is `[ASSUMPTION]` optional). The `launch-mark` is the existing GymOS bar-glyph mark in `platform-accent`, 96 wide, centred, no gym branding, no animation beyond the default cross-fade. The starter splash and animated logo are removed.
- **App icon.** The same mark on `brand-navy`, the older navy, kept for now. The artwork is a vector asset and is the owner's to approve.
- **Launch resolve.** Between the splash and the first screen the root guard resolves session, gym status and onboarding state; the same `background-dark` with the mark stays on screen (no blank frame, no spinner), then cross-fades to the resolved screen in `duration-base`. The "branded wait" on MA-27's redirect is this same mark on `background-dark`, with no spinner.
- **Photo loading (MA-29).** A 24-point spinner in `text-secondary` is centred in the photo box.

**Occupancy meter.** Three segments, 8 high, gap 4, round caps: filled `text-secondary`, empty `border` (decorative, under 3:1), filling from the start edge. Quiet fills one, moderate two, busy three. The word (quiet, moderate, busy) sits beside it in `body` `text-primary`; the word carries the level and the segments repeat it. Never accent, never a status colour.

**Avatar.** 96 on the Profile identity block, in the edit drawer and on the onboarding profile step (MA-05), 36 in a 40 ring of `accent-fill` in the Home header, circle on `surface-raised` with a `border` hairline. With a photo: the photo, cover. With a name and no photo: the first letter of the first name in `heading` in `text-primary`. With no name yet (MA-05): a `user` silhouette in `text-secondary`. The gym mark (24, `sm` radius, on `surface-raised` with a hairline) sits beside the gym name under the Profile avatar, not on it.

**Calendar day cell** (redrawn 2026-12-15 after the owner called the boxed grid "bizarre"; Mobbin references: Liven and Future Pro for plain numerals with a solid circle only on a workout day, Duolingo for consecutive days joined as one band, Pliability for the soft selected day, Centr for a small mark under the numeral). The month grid is inset by `calendar-grid-inset` (16). Nothing is drawn round an ordinary day: no border, no fill. Each cell has a 44 by 44 hit area and a 40 by 40 circle (`full` radius), column gap 3, rows 6 apart, so seven cells need 7 x 44 + 6 x 3 = 326 and fit the 328 available at 360 wide. Below 360 wide the cells shrink and fall under 44 (about 38 at 320, about 34 at 290), and the Android hit area is also 44, not 48: both are recorded exceptions to the hit-area rule on both platforms `[NOTE FOR UX]`, and the day detail row (below the grid, opened from the cell) carries the same information. The day numeral is `body-small-strong`. A cell holds the numeral and at most one mark under it (10-point glyph or the hours in `caption`; the order is hours, then star, then shield, so a milestone Sunday in a Shield-saved week shows the star and its label still says both). A mark is drawn only from a 36-point cell up and only while numeral plus mark, at the phone's text scale (capped 1.3), fit the cell; otherwise none. **Declared exception:** on a 290 to 310 wide phone (cells 34 to 35) and at large text no mark is drawn, so at-risk today and plain today differ by colour and pulse only and a milestone day looks like any visit day there: the cell label, the day detail row and the at-risk hint line carry the words (the old corner marks showed from 32). Visit days side by side in one week row join into one rounded `accent-fill` band, rounded at its start and end only (logical start and end, so right-to-left needs no case); a run never crosses a row. The 28-point mini variant (celebration) has the numeral hidden. States, each distinguished by shape as well as colour:

| State | Spec |
|---|---|
| empty | Plain numeral `text-secondary`, no border and no fill |
| lit | `accent-fill` circle (a band when side by side), `on-accent` numeral, no check |
| today | 2-point `text-primary` ring on the circle edge (numeral `text-primary`) |
| at-risk | Today, 2-point `status-warning-fill` ring and the hours in `caption` under the numeral (the same fact is a sentence in the hint line, so caption is allowed); pulse per Motion |
| milestone | Lit plus a 10-point `star` in `on-accent` under the numeral |
| shield-saved | The Sunday: a 10-point `shield` glyph in `text-secondary` under the numeral, and the week keeps its hairline |
| pending | Today, 2-point dashed `border-strong` ring: a queued offline visit |
| selected | The tapped day: a `border` circle behind the numeral; on a visit day a 2-point `on-accent` ring 3 points inside the circle |
| future | Numeral `text-tertiary`, no ring, no fill, not tappable |

**Badge strip** (`badge-strip`; MA-24, 2026-12-15). One card in place of the plain "5 of 5 badges" list row: `surface`, 1 `border`, `lg` radius, 16 inside, pressed fill `surface-raised`, side margins `screen-margin` (20). First line: the count sentence in `body-strong` and a `caret-right` in `text-secondary` at the end. Under it five round medals in shelf order (first visit, 7, 30, 100, four weeks), `space-between` across the card. A medal is as large as fits five with at least 10 between them: 44 from 360 wide, 41 at 320, 35 at 290, never below 32. An earned medal is a solid `accent-fill` circle with its glyph (24) in `on-accent`; a badge still to earn is a 1 `border` circle with the glyph in `text-secondary`, never a padlock. The medals are decoration, hidden from assistive technology; the card is one button with the count as its label and opens the shelf (MA-21). While the badges are not known only the first line shows.

**Streak chip and Shield chip.** 36 minimum-height pills on `surface` with a `border` hairline, `body-small-strong` text. The streak chip carries a `flame` glyph in `accent-fill` (progress). The Shield chip carries a `shield` glyph in `text-secondary`, has a 44 hit area and opens `sheet-shield`. Neither is drawn at zero.

**Session chip.** 36 minimum-height pill, `body-small-strong`: paid ticket `status-neutral-tint` with `status-neutral-text`, free gift (`gift` glyph, the word "Free") `status-success-tint` with `status-success-text`, dormant `surface` with `text-secondary`. Free sessions never appear as payments.

**Loyalty segments.** "n / N" in `stat-numeral`, then N segments 8 high with gap 4 (up to 12; above that a continuous 8-high bar): filled `accent-fill` (progress), track `border`. The label is a sentence in `body`.

**Leaderboard row.** Minimum height 56, a 40-wide rank column at the start (`body-strong`, wide enough for three digits), a `status-neutral-tint` person chip (never a photo; `eye-slash` for an anonymous row), name and visits. Own row: `accent-muted` wash across the card, `text-primary` content and "You" in the name slot (said once, no second tag); no rank styling for anyone. Since 2026-12-06 the board is one card on the 20 screen margin and the rows sit inside it: each row is inset 16 at both ends so the rank and the visit count sit 16 inside the card edge, the hairline starts at the content edge and ends inside the card, and the own row's 2-point `accent-fill` border is gone (the wash and "You" carry it). One element for accessibility ("Rank 4, name, 11 visits"). The own-rank card above the list (a plain `surface` card; the "standing block" before 2026-12-06) is the screen's dominant element: the own rank in `hero-numeral` (it lives in the block, not in the 40-wide column) with a `label` caption, then the sentence line ("N visits behind the member above"); the washed own row inside the list is the position in context.

**Celebration.** Full-bleed `background`, no card. Gym logo (max 120) and name, then `celebration-numeral` in `text-primary` counting up over `duration-count-up`, one line, one primary button. The backdrop (Imagery 2; since 2026-12-06 the bundled `sprint` photo, not a duotone) sits under a 75% `celebration-scrim` (`background` at 75%), so the image reads as a faint texture. The scrim values are the tokens (`rgba(250,250,247,0.75)` light, `rgba(10,15,23,0.75)` dark), not exactly `background`. Worst case for the `sprint` photo, whose pixels are not measured, is a pixel at the far end of its range under the scrim: composite = 0.75 x scrim + 0.25 x pixel. Dark over a pure white pixel: (71.25, 75, 81), luminance 0.0698; `text-primary` (0.9204) gives (0.9204 + 0.05) / (0.0698 + 0.05) = 8.10, `text-secondary` and the gym name (0.3695) give 0.4195 / 0.1198 = 3.50. Light over a pure black pixel: (187.5, 187.5, 185.25), luminance 0.4989; `text-primary` (0.0139) gives 0.5489 / 0.0639 = 8.59, `text-secondary` and the gym name (0.0872) give 0.5489 / 0.1372 = 4.00. So `text-primary` (numeral, headline, sub line, button label) holds 4.5 at the extremes, while `text-secondary` (the gym name and the unit label) holds it only when the photo's pixels under it are not at the extreme: the 3.50 and 4.00 are bounds, not measurements, and a check on a phone with the real photo is still owed. Enter fades over `duration-base`. No confetti, no sound. Reserved mascot slots stay zero-height. The primary is the `pill-button` (Share, or Keep going when sharing is unavailable); Keep going beside Share, the share error's Try again and See your badges are tertiary text actions (the share Try again was a secondary button before 2026-12-06).

**Share image.** 1080 by 1920, built on the device, fixed dark (`background-dark`, `text-primary-dark`) in both themes, gym logo (max 120) and name, the milestone numeral in `celebration-numeral`, lit days in the gym's accent as adjusted for the dark theme (the platform value `accent-fill-dark` when no gym colour exists), regardless of the device theme. In Arabic the milestone line reads right to left and aligns to the start; the logo and numeral stay centred. A footer closes the image with the GymOS mark: the app icon at 20 pt beside the word "GymOS" in `label` and `text-primary-dark`, centred, once, with 12 pt above it; the word is a brand name and is not translated, and its 32 pt is taken off the logo's room. No member name, no other member data.

**Banner.** Inline under the title row, never over content, never a toast: `status-warning-tint` background with `status-warning-text` for offline and pending, `status-info-tint` and `status-info-text` for notices, `md` radius, padding 12 by 16, a 20-point glyph, `body-small` text. Persistent until the condition ends or the member taps "Got it" (tertiary button).

**Notice card and comeback card.** `surface`, `border`, `lg` radius, padding 16, `subheading` title, `body` text, one tertiary action. The tone sits in a leading 20-point glyph (`status-info-text` for the post-sync denial notice), not in the fill. Never raised.

**Month bar.** 44 minimum height: previous and next carets at the ends (44 hit area each, mirrored in right-to-left), month and year in `subheading` between them; a disabled caret is `text-tertiary`.

**Weight chart.** 160 high, one `accent-fill` line (progress), 2.5 stroke, round joins; 8-point dots each with a 44 hit area; gridlines `border`; axis labels in `caption` `text-secondary` (the same values are in the entries list); tooltip `inverse-surface` with `inverse-text`, `sm` radius, `body-small`. The chart is one element with a sentence label (first value, latest value, change). Photo thumbnails 72, `sm` radius. The time axis mirrors in right-to-left `[NOTE FOR UX]`.

**Reads that must not hang.** After a correct code the account state is read before a sign-up step opens, and on MA-27 from Profile the saved height and weight are read before the fields open; each read is given 8 seconds, after which the app moves on (the code screen) or offers "Try again" (body profile).

**Skeleton.** A block of `surface` (on a `surface` parent, `surface-raised`), `sm` radius for text lines and `lg` for blocks, shaped like the final layout. It pulses in opacity between 1 and 0.5 over a full cycle of `duration-skeleton` (1200 ms, so well under three flashes a second), static at full opacity under reduced motion. It is a pulse, not a travelling shimmer, which is cheaper on mid-range Android.

**Empty state.** Start-aligned, not centred: an optional stock image (Classes, Progress photos only) or a 48-point glyph in `text-secondary`, a `heading`, one `body` sentence in `text-secondary`, and where an action exists one secondary button. Top space `hero-top`.

**Error face.** A 32-point `warning-circle` in `status-warning-text` (a recoverable load error is warning, not danger), a `heading`, one `body` sentence and a secondary "Try again" button. Used only where the screen's core data failed to load; secondary reads fail silently. On Renew and Pay for session the face's Back is a `pill-button` when it is the face's only action ("See the front desk"); when a Try again is showing the face keeps its secondary Back and has no pill.

**Back and close control.** 44 by 44 (48 on Android) hit area, 24-point glyph in `text-primary`; on a photo it sits on a `scanner-scrim` disc. Back is `arrow-left` at the start of the header bar (mirrors) on a pushed screen; close is `x` at the end of the title row (mirrors to the left in right-to-left) on a modal or sheet. Replaces the three text arrows and the one bare close glyph in code.

**Notification icon.** A 36 circle in a status tint with a 20-point glyph in the matching status text, never accent. The unread dot and title weight are in Row anatomies (Notification).

| Type | Meaning | Glyph | Tint and text |
|---|---|---|---|
| N-01 | Expiry reminder | `clock` | warning |
| N-02 | Expiry reminder, soon | `warning` | warning |
| N-03 | Membership expired | `warning-circle` | danger |
| N-04 | Payment confirmed | `wallet` | success |
| N-05 | Payment failed | `wallet` | danger |
| N-06 | Quiet-gym alert | `barbell` | neutral |
| N-07 | Class reminder | `calendar-blank` | neutral |
| N-08 | Streak reminder | `bell-ringing` | neutral |

**Bell badge.** A 20 by 20 minimum circle on the end-top corner of the bell, `inverse-surface` with `inverse-text` (neutral, 17.75 dark and 15.19 light; not red and not the accent), count in `caption` capped at "9+". The count is also in the notification list; the bell's accessibility label carries the number.

**Overlay button.** Inside a full-screen result overlay: background is the overlay's `on-fill`, label is the overlay's `fill`, `{rounded.control}`, minimum height 52, `button` type. Both pairs are at least 4.56:1 in both themes.

**Performance notes (NFR-032).** Cost items this spine adds, to be sized against the budget in EXPERIENCE: four Tajawal files, the Phosphor subset plus the tab-icon PNG pairs, skeleton pulses (opacity only, native driver), count-up numerals (one text node updated, not a layout), the runtime accent adjustment (a few dozen colour operations, once per gym per theme, cached), and two removed items (Material Icons font 357 KB and about 348 KB of starter assets) `[NOTE FOR UX]`.

**Motion.**

| Duration token | ms | Use |
|---|---|---|
| instant | 100 | Press |
| quick | 180 | Selection, small fades, sheet exit |
| base | 280 | Sheet enter, overlay fade, toast |
| slow | 480 | Unused since the week bars replaced the goal ring |
| skeleton | 1200 | Full pulse cycle |
| count-up | 700 | Count-up numerals |
| pulse | 1600 | Pulses (below) |

- **Easings.** Standard for state changes, enter (decelerate) for things appearing, exit (accelerate) for things leaving.
- **Transitions.** Pushed screens slide on the start-to-end axis (flipped in right-to-left); sheets slide up; overlays, tab changes and state changes cross-fade. Motion is used for count-up numerals, status crossfade and sheet slide.
- **Pulses.** The at-risk outline (opacity 1 to 0.45), the scanner brackets (1 to 0.6) and the active timeline node run for at most three cycles or 5 seconds and then hold static; the node's count restarts on a state change.
- **Reduced motion.** Every transition becomes an opacity fade at `duration-quick`; count-up, pulse and slide are replaced by the final state; haptics remain. The setting is read before the first frame and re-read when it changes while the app is open.
- **Flash limit.** Nothing flashes more than once per second.

## Imagery

**Photographs (owner, 2026-12-04).** The Ladder look uses photography as structure, which goes past FR-266 (the PRD amendment is listed in `deferred-work.md`). Seven bundled stills in `apps/mobile/assets/photos-preview/`, credited in its `CREDITS.md` (listed as CC0): `press` (Home card, sign-up step 1), `sprint` (Streak card, step 2), `ropes` (Profile cover, step 3, an upcoming class), `back` (body profile in sign-up, an upcoming class), `headphones` (an upcoming class), `rack` (language, lockout; no people), `dumbbell` (phone, code, step 4; no people). **No model release is recorded for the people shown: those five must be cleared or replaced before the branch is merged or built for the stores.** A photo is decorative and hidden from assistive technology; no fact is carried by a photo, and none shows on the leaderboard.

With the images below, the app holds at most these. Each needs a verified licence before it ships `[NOTE FOR UX]`.

| # | Image | Where | Note |
|---|---|---|---|
| 1 | Launch brand mark | Splash and app icon | The existing GymOS bar-glyph mark (see Gate and launch), vector, not a photo, not counted as stock |
| 2 | Milestone backdrop | Celebration screen | Since 2026-12-06 the bundled `sprint` photo fills the slot (no new file, no duotone), under the 75% `celebration-scrim`. The contrast row in the table below was first computed for a duotone; the photo's bounds are in the Celebration paragraph (`text-secondary` falls under 4.5 at the extreme pixel) and a phone check is owed. Emptying the slot (`null`) still gives the plain `background` (both pass 4.5:1) |
| 3 | Classes empty state | Classes with nothing scheduled | Not bundled (the slot is `null`); the screen draws its glyph empty state. If one is added it needs its own contrast check |
| 4 | Progress photos empty state | Progress with no photos | Not bundled; the screen draws its glyph and text empty state. If one is added it needs its own contrast check |

Total: seven photographs, up to two duotone stock images (rows 3 and 4; none is bundled; row 2 is the `sprint` photo) and one brand mark. Member profile photos, progress photos and gym logos are the member's or gym's own content, not stock, and are never placed on the leaderboard (carried over). `[NOTE FOR UX]` Images 2 to 4 may be replaced by type and shape if licensing or taste says so; the design does not depend on them. The non-photographic graphic devices are the oversized numeral (72, 96), the stat rings, the week bars and the 48-point glyphs of the empty states.

## Do's and Don'ts

| Do | Don't |
|---|---|
| Name one dominant element per screen and make it at least twice body size (numeral style, or `headline` on title-led screens) | Stack identical cards as the default container |
| Draw every colour from a role token; hex only in the token file | Put a hex literal in a screen file (lint fails it) |
| Use the gym accent for primary action, selection and progress, and for gym identity only where the Colors table lists it (Home avatar ring, Profile plan chip and menu icon tiles, edit-drawer photo glyphs) | Use the gym accent for status, headings, any other border or list icon, notification icons, the bell badge, focus or the occupancy meter |
| Use the `pill-button` on the Ladder screens and `{rounded.control}` buttons elsewhere | Mix both kinds of primary button on one screen |
| Take text sizes from the scale, so the member's text size and the system font scale both apply | Put a fact only in `caption` size, or fix a font size in a screen |
| Mark focus with the 2-point `text-primary` ring (`on-accent` on the Home notice bar, `scanner-text` on the cover pencil) and selection with a fill or border plus a `check` | Use the accent as the focus ring |
| Draw the selected tab and indicator from `accent-text`, `accent-fill` and `on-accent` | Use `accent-muted` or an accent-coloured glyph on it for the selected tab |
| Draw `text-primary` on `accent-muted`; the one accent-coloured exception is `accent-text` on the Profile plan chip and menu icon tiles (the chip is under 4.5:1, an open fault) | Put `text-secondary` or `text-tertiary` on `accent-muted`, or an accent colour on any other `accent-muted` surface |
| Run the accent adjustment on every gym colour in both themes | Trust a gym colour to be legible; the old black-or-white pick was not a contrast check |
| Show status as colour, icon and word | Use red for a missed, at-risk, ended or unknown state, a load error or offline; red is the one rule in Colors |
| Show an unknown payment result with the info node and "Check payment history" (follow-up, not shipped by the revamp) | Show a timeout as a failure |
| Let controls and photo cards grow with font scale and wrap labels | Clip, shrink or ellipsise an essential fact, or fix the height of a card that holds words |
| Keep one filled compact button per screen at most | Repeat an accent-filled pill on every list row |
| Use logical start and end for padding, margin, alignment, swipes and ring direction | Use left, right, marginLeft or a hard-coded arrow glyph |
| Mirror directional icons and keep Western digits | Mirror check, clock, scan, play or warning; show Eastern Arabic digits |
| Keep numerals in Barlow in every locale | Let an Arabic font change the look of a count |
| Turn uppercase and letter spacing off for Arabic | Uppercase a heading or track out Arabic text |
| Keep dark flat with hairlines and light soft-shadowed | Use a drop shadow in dark, glass anywhere, or a gradient other than the ones over photos and the streak arc |
| Replace motion with a plain fade under reduced motion, and stop pulses after three cycles | Animate without a reduced-motion path or pulse indefinitely |
| Use the native tab bar's own limits (icon, label, tint) on an opaque bar | Build a custom tab bar shape or let the bar blur |
| Keep the platform accent on the onboarding, auth and gate screens | Show a gym colour before a gym is known |
| Say what the member built or what is in reach | Show "0", countdown pressure, game words or a member QR |
| Keep photographs to the list above, under their wash or scrim | Add a photo without a licence on record, put words on a bare photo, or put a photo on a leaderboard row |

`[NOTE FOR UX]` Open items, in order of risk: (1) action-required violet as a split of the old blue token, and the one red rule widened to payment refused or flagged and field validation (owner to approve or cut); (2) FR-253 and the 14-point floor, both broken at the default text size (PRD amendment owed); (3) thin light-theme contrast headroom (3.05, 4.52, 4.60) for bright sun, and the plan chip under 4.5; (4) the iOS and Android selected-tab treatments, the opaque bar against iOS 26 glass, and separate icon and label tints; (5) Tajawal bundle size, the Arabic 15-point floor and an on-device glyph check; (6) the mirrored chart time axis and ring direction; (7) the adjusted-colour preview in the dashboard; (8) follow-up items that need a logic change (the list is in EXPERIENCE, Needs a logic change): the unknown, blocked and fallback timeline states and their thresholds, the Home status dot, a non-visual check-in route; (9) calendar cells below 44 on narrow screens; (10) Monday-first week in Arabic against FR-262; (11) portrait-only against WCAG 1.3.4.
