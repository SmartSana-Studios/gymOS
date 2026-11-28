---
title: GymOS Mobile App Revamp — Product Requirements Document
status: final
created: 2026-11-28
updated: 2026-11-28  # Arabic and right-to-left deferred 2026-11-28 (section 4.5)
---

# PRD: GymOS Mobile App Revamp

*Companion to the master PRD (`../prd-gym_os-2026-06-20/prd.md`, v1.8). New IDs continue the master numbering: FR-252 onward, NFR-030 onward `[ASSUMPTION: the master PRD takes no new FR or NFR IDs before this one is final]`.*

## 0. Document Purpose

For the owner, for the UX pass (`bmad-ux`) and for the epics that follow. It states what the redesigned member app must be and must not break. It does not choose colours, typefaces or layouts; those belong to the UX documents. Inputs: `ux-designs/mobile-revamp-2026-11/00-current-state-audit.md` (partial, Home and shared primitives only), `research-competitors.md`, `research-references.md`, the existing UX documents in `ux-designs/ux-gym_os-2026-07-04/`, and the master PRD. Assumptions are tagged `[ASSUMPTION]` inline and indexed in section 10. The audit read only Home and the shared primitives: the claim that one container pattern repeats everywhere is verified for those, and the screen counts are a route inventory, not a screen-by-screen finding `[ASSUMPTION: the first step of the UX pass is to read every screen and confirm both]`.

## 1. Vision

The member app looks like a product a serious fitness brand would ship. Today it reads as machine-made: one card pattern repeated on every screen, one icon family, the same few text styles, and almost no difference in size or weight between what matters and what does not. The owner has said so repeatedly, and two earlier passes (Epic 8 and Epic 15) restyled the same structure without changing how it reads.

This revamp changes the structure, not just the paint. Every screen gets one dominant element and a deliberate hierarchy. The app gets a real design system, a light theme next to the dark one, a per-gym accent that stays legible, and Arabic with right-to-left layout. It does this without photography as the main device, since the app is white-label.

Nothing a member does changes. The revamp succeeds when the owner, holding a real phone, judges that the app looks good and professional on every screen.

## 2. Target User

### 2.1 Jobs To Be Done

- **Member, emotional:** I feel I belong to a good gym when I open its app.
- **Member, functional:** I check in at the door, find my classes and see my streak without thinking.
- **Gym owner, social:** My members and prospects see an app that makes my gym look professional.
- **Platform owner, business:** The app no longer undermines the sale. Gyms and their members do not judge the product by its first screen.

### 2.2 Non-Users (this revamp)

- Gym admin dashboard, coach portal, Super Admin and the public landing pages. This revamp is the member mobile app only.

### 2.3 Key User Journeys

- **UJ-1. A member opens the app on the way into the gym.**
  - **Persona + context:** Amina, member of a gym whose brand colour is deep green, phone set to light theme, French locale, mid-range Android, 4G.
  - **Entry state:** signed in, active subscription.
  - **Path:** opens the app, lands on Home, sees today's state first (check-in, next class, streak), taps Check In and scans the QR code at the gym entrance.
  - **Climax:** one clear element on Home is the thing she came for, and the gym's accent is recognisable without the screen turning unreadable.
  - **Resolution:** checked in, streak updated.
  - **Edge case:** no signal at the door; the offline check-in path behaves as in NFR-006, with the new look.

- **UJ-2. An Arabic-speaking member uses the whole app in Arabic.**
  - **Persona + context:** Omar, dark theme, Arabic locale.
  - **Entry state:** first install.
  - **Path:** language screen, phone, code, profile, plan, then Home, a class booking, the streak screen.
  - **Climax:** every screen reads right to left, icons that imply direction are mirrored, numbers and mixed Latin text display correctly.
  - **Resolution:** he never meets a screen laid out left to right.
  - **Edge case:** he changes language later; the app tells him it will restart.

- **UJ-3. The owner reviews the app on a real device.**
  - **Persona + context:** the platform owner, dark and light themes, English and French.
  - **Path:** walks every tab, onboarding step, stack screen and gate state.
  - **Climax:** no screen looks like the one before it with different text.
  - **Resolution:** signs off, or lists screens that fail.

## 3. Glossary

- **Owner** — the platform owner, who decides acceptance. Distinct from a gym owner, who runs one gym.
- **Member app** — the Expo React Native app in `apps/mobile`, used by gym members.
- **Screen** — one route in the member app. About 30 today (5 tabs, 8 onboarding steps plus lockout, about 15 stack screens, 2 gate states).
- **Gate state** — a screen shown instead of the app because of account status: suspended, awaiting registration.
- **Theme** — dark or light colour set.
- **Platform look** — the GymOS visual language shared by every gym.
- **Gym accent** — the per-gym colour that replaces the platform accent on member-facing surfaces (`gym.primary_color`).
- **Status colour** — platform-fixed colour with a fixed meaning (success, warning, danger, info, action-required). Never takes the gym accent.
- **Design token** — a named value (colour role, type style, spacing, radius, elevation, motion) that screens reference instead of literals.
- **Dominant element** — the one thing on a screen that is visibly larger or heavier than everything else.
- **Parity** — the revamped screen offers every action, state and data item the current screen offers.

## 4. Features

### 4.1 Design system foundation

**Description:** A token set and a small component library replace hard-coded values and the single Card/ListItem/IconChip pattern. Screens are built from components with more than one shape (hero, list row, stat, tile, sheet), so hierarchy can differ by screen. Realizes UJ-1, UJ-3.

**Functional Requirements:**

#### FR-252: Token set

The member app draws colour, type, spacing, radius, elevation and motion from design tokens in one place. Realizes UJ-3.

**Consequences (testable):**
- No screen contains a hard-coded colour hex. A lint or test fails when one is introduced. The existing literals in `IconChip.tsx`, `subscription-status.ts` and the Home occupancy colours are moved to tokens.
- Tokens exist for both themes and for the gym accent.

#### FR-253: Type scale with real range

The type scale has distinct display, heading, body, label and numeral styles with visibly different size and weight. Realizes UJ-3.

**Consequences (testable):**
- At least one style on each screen is a display or numeral style that is at least twice the body size `[ASSUMPTION: ratio to be set by the UX pass]`.
- Tab labels, headings and all copy go through i18n; no hard-coded English remains.

#### FR-254: Component library beyond one container

The library offers at least these distinct patterns: hero module, plain list row with divider, stat numeral, tile, bottom sheet, segmented control. No screen is a vertical stack of identical cards. Realizes UJ-3.

**Consequences (testable):**
- Each screen's specification names its dominant element.
- A card is allowed, but not as the default container for lists.

#### FR-255: Starter-template leftovers removed

Expo starter assets and comments are removed or replaced: the Profile tab's `explore` icon, `animated-icon`, `web-badge`, the starter header comment in `theme.ts`. Realizes UJ-3.

**Consequences (testable):**
- A search for those files and strings in `apps/mobile` returns nothing.

### 4.2 Screen redesign (all screens)

**Description:** Every screen is redesigned against the design system. The owner reports every screen reads the same, so there is no priority order among them for quality; delivery order is a planning matter. Realizes UJ-1, UJ-3.

#### FR-256: Every screen redesigned with parity

Each screen is redesigned with a dominant element and a documented hierarchy, with no loss of action, state or data. Realizes UJ-3.

**Consequences (testable):**
- The 5 tabs, 8 onboarding steps plus lockout, all stack screens and both gate states are covered. A coverage list in the UX document maps each route to its redesigned specification.
- Each screen's loading, empty, error, offline and suspended states are designed, not left as defaults.
- Payment screens are restyled for the phases that exist today (waiting for approval, success, failure). The new mobile-money states (timeout with unknown status, retry blocked, fallback to another method) are designed in the UX spines but are NOT delivered by this revamp: they need a payment logic change, which NFR-030 freezes, and move to a separate follow-up (owner decision 2026-11-28). A timeout is to be shown as "unknown", never as failed, when that follow-up ships.
- Where a screen shows the streak, the streak number is its dominant element.
- No screen can show a blank screen while loading or on error.
- Existing end-to-end flows pass unchanged in behaviour.

**Out of Scope:**
- New features, new data, new navigation structure, new routes.

#### FR-257: Presentation separated from logic

Large screen files (Home 981, Profile 1073, Check In 738 lines) are split so presentation components can change without touching business logic. Realizes UJ-3.

**Consequences (testable):**
- No behaviour change, proven by existing tests passing before and after each extraction.
- The split for a screen lands before that screen is restyled, so a restyle never edits business logic.

### 4.3 Light and dark themes

**Description:** The app is dark only today (`theme.ts` states light is not served). Light is new. Realizes UJ-1.

#### FR-258: Light theme

The member app offers a light theme designed as its own, not an inverted dark one. Realizes UJ-1.

**Consequences (testable):**
- Every screen is designed and verified in both themes.
- Status colours keep their meaning in both themes and meet the contrast rule in NFR-031.

#### FR-259: Theme selection

A member can follow the device theme or choose dark or light explicitly, and the choice persists. Realizes UJ-1.

**Consequences (testable):**
- Default is follow-device `[ASSUMPTION: default is device theme, not forced dark]`.
- Changing the setting updates the visible screen without a restart.

### 4.4 Gym branding inside the platform look

#### FR-260: Gym accent stays legible

The gym accent applies to defined roles only (primary action, selection, progress), and a gym colour that fails contrast in the current theme is adjusted automatically for text and controls. Realizes UJ-1.

**Consequences (testable):**
- Tested with at least one very pale and one very dark gym colour in each theme.
- Status colours and the platform shell (onboarding, auth) keep the platform accent, as in the existing UX rule.
- Uses the existing `lib/color-contrast.ts` where it fits.
- The UX pass decides, colour by colour, which hard-coded colours stay platform-fixed status colours and which take the gym accent. The occupancy colours are the open case.

#### FR-261: Gym identity beyond a colour

The gym's logo and name appear in defined places so two gyms' apps are distinguishable at a glance. Realizes UJ-1.

**Consequences (testable):**
- Placement is specified per screen in the UX pass.
- `[ASSUMPTION: no per-gym layout or typeface in this revamp; competitors document only logo and one or two colours, and no more is asked for here]`
- If Apple rejects the shared app for being near-identical across gyms, the fallback is deeper per-gym identity (open question 3), not a revert.

### 4.5 Arabic and right-to-left

> **Deferred by owner decision (2026-11-28): "drop the Arabic stuff for now".** FR-262, FR-263, FR-264 (its Arabic part), FR-270 and success measure SM-3 are NOT delivered by this revamp. They move to a later release; the requirement text below is kept as written so nothing is lost. The revamp ships English and French, dark and light. Because layouts are written with start and end properties from now on, adding Arabic later does not mean reworking screens, but it will need a second native build and store release (NFR-035).

**Description:** Arabic is a new locale next to English and French. Right-to-left is a new capability for the app. Realizes UJ-2.

#### FR-262: Arabic locale

The member app is fully available in Arabic: every string, including onboarding and gate states. Realizes UJ-2.

**Consequences (testable):**
- A key-completeness check proves Arabic has every key English has.
- The Arabic file has correct plural forms for every counted string (Arabic has six plural categories; English and French have two), and dates and the start of the week read correctly.
- Translations come from a stated source and are read by a native Arabic reader before acceptance `[ASSUMPTION: a human reviewer is named by the owner before acceptance]`.
- A language choice offered in onboarding and in settings. These two controls, and the theme control in FR-259, are the only settings added; they are required by the asks, not new features.
- Server-rendered content is covered by FR-270.

#### FR-263: Right-to-left layout

When Arabic is active the whole app lays out right to left. Realizes UJ-2.

**Consequences (testable):**
- Directional icons (back, chevrons, progress) mirror; non-directional icons (play, check) do not.
- Layouts use logical start and end, not left and right. Absolutely positioned elements and animations are checked in right-to-left. Progress bars and rings fill from the right.
- FCFA amounts, phone numbers and Latin gym names are isolated so they do not reorder inside Arabic text.
- Switching between a left-to-right and a right-to-left language prompts a restart; this is built into the flow, not a surprise.
- Onboarding progress and any entered code survive that restart. The restart is blocked while a payment is in flight.
- The native tab bar mirrors with the system layout direction (FR-268).

#### FR-264: Numerals

Numbers display as Western digits (0–9) in the Arabic locale. Owner decision, 2026-11-28. Realizes UJ-2.

**Consequences (testable):**
- No Eastern Arabic digits (٠–٩) appear anywhere in the app, including dates, counts and prices.

#### FR-270: Arabic in messages sent to the member

Notifications and emails that the system sends to a member are available in Arabic when the member's language is Arabic. Owner decision, 2026-11-28: in scope. This is backend work, so the "no new data" line in section 5 does not cover it. Realizes UJ-2.

**Consequences (testable):**
- The language value Arabic is accepted and synced to the server.
- Notification and expiry templates that today fall back to English for any language but French have an Arabic version.
- Gym-authored content (plan names, class names, gym messages) is shown as the gym wrote it.

### 4.6 Imagery and iconography

#### FR-265: Icons that are the product's own

Icons come from one deliberate set chosen for the revamp, used the same way on iOS and Android, replacing the default Material Icons. Realizes UJ-3.

**Consequences (testable):**
- Every icon on every screen comes from the chosen set or a bespoke one. No mixed families.

#### FR-266: Imagery limited to a few stock images

Photography is not a structural device. A small number of stock images may appear where a screen would otherwise feel empty (empty states, celebration, splash). Realizes UJ-3.

**Consequences (testable):**
- The UX pass lists every image in the app. `[ASSUMPTION: "very few" means a single-digit count in the whole app; the UX pass proposes the number and the owner approves it]`
- The app has no upload, per-gym photo or image-heavy layout requirement.
- Each stock image has a verified licence.

#### FR-267: Branded launch

The splash screen and app icon are on-brand and consistent with the new look. Realizes UJ-3.

**Consequences (testable):**
- The Expo starter background and icon are gone, as the Epic 15 UX pass already noted.

### 4.7 Navigation

#### FR-268: Tab bar decision

The app keeps the OS native tab bar (`expo-router/unstable-native-tabs`). Owner decision, 2026-11-28. The revamp designs within it and does not build a custom tab bar. Realizes UJ-3.

**Consequences (testable):**
- The tab bar is still the native one after the revamp.
- Tab labels, icons and the active-tab tint follow the theme, the gym accent and the locale within what the native bar allows.
- The decision is logged in `docs/decisions.md` before any tab bar work.

**Out of Scope:**
- A custom tab bar shape. Reopening it needs a new decision.

### 4.8 Acceptance

#### FR-269: Owner sign-off on a real device

The revamp is accepted by the owner reviewing every screen on a real device in both themes and in English, French and Arabic. Realizes UJ-3.

**Consequences (testable):**
- A review checklist lists every screen by route and records pass or fail with a note.
- A screen fails if the owner says it still reads as the same pattern as another screen, or if it breaks parity, contrast or right-to-left layout.
- Failed screens are reworked, not argued. A screen is reviewed at most three times before the owner and the UX pass revisit its design.
- Arabic is also passed by a native Arabic reader named by the owner (FR-262).

**Out of Scope:**
- Automated visual scoring. The owner's eye is the test.

## 5. Non-Goals (Explicit)

- No new member features or flows, and no new data beyond what Arabic needs on the server (FR-270). The theme and language controls (FR-259, FR-262) are the only settings added.
- No sharing of streaks or milestones. Reference apps make the streak a shareable moment; that is a new feature and is deferred. `[NOTE FOR PM: emotionally load-bearing for engagement, worth revisiting after acceptance]`
- No redesign of the dashboard, coach portal, Super Admin or landing pages.
- No photography-led design and no per-gym photo upload.
- No per-gym layout or typeface customisation.
- No change to payments, check-in logic, engagement counting or authorization.
- No release before 1.8 is public. The revamp starts after it.

## 6. Scope

### 6.1 In Scope

- Arabic, right-to-left and Arabic messages are deferred (see section 4.5); the items below mean English and French.

- Member app, all screens, dark and light, English, French and Arabic with right-to-left.
- Design tokens, component library, iconography, splash and app icon.
- Gym accent legibility rules.

### 6.2 Out of Scope

- See section 5.
- Store listing screenshots and marketing material `[NOTE FOR PM: worth a follow-up once the app is accepted]`.

## 7. Success Metrics

**Primary**
- **SM-1**: Owner acceptance on a real device, every screen, both themes, three languages (FR-269). Validates FR-252 to FR-270.

**Secondary**
- **SM-2**: Parity. All existing end-to-end flows and unit tests pass with no behaviour change. Validates FR-256, FR-257.
- **SM-3** (deferred with Arabic): Arabic completeness. Zero missing keys, zero left-to-right screens. Validates FR-262, FR-263.

**Counter-metrics (do not optimize)**
- **SM-C1**: Number of screens restyled. Counting screens rewards touching them, not making them good. Counterbalances SM-1.
- **SM-C2**: Crash and error rate in Sentry, unexpected logouts, check-in time and screen load time on a mid-range Android phone. A beautiful app that is slower or crashes more has failed. Counterbalances SM-1. Competitor reviews complain about stability, not looks.

## 8. Constraints and Guardrails

- **NFR-030: Behaviour parity.** The revamp changes presentation only. Check-in, payments, streaks, leaderboard privacy (NFR-027) and counts (NFR-028) behave exactly as before. Payment screens are in scope for presentation; payment logic is frozen.
- **NFR-031: Contrast.** Text is at least 4.5:1 and UI components at least 3:1 against their background, in both themes and with any gym accent after adjustment. This follows the research on WCAG-based theming `[ASSUMPTION: AA is the bar]`.
- **NFR-032: Performance.** No screen is slower than today on a mid-range Android phone on 4G. Home and the check-in screen are measured before and after `[ASSUMPTION: baseline to measure; master NFR-029 sets 2 seconds for ring, calendar and leaderboard]`. The install size does not grow beyond a budget set at the start of the UX pass, since the Arabic font and light theme add weight `[ASSUMPTION: budget not yet set; the target device and data profile are unmeasured]`.
- **NFR-033: Offline check-in unchanged.** The offline check-in path (NFR-006) is designed and tested in the new look in both themes.
- **NFR-034: Locale readiness.** Language and theme are chosen without breaking an in-progress flow such as onboarding or a payment.
- **NFR-035: Build and store.** Right-to-left needs a new native build, with the supported locales declared, and cannot ship over the air. Arabic and right-to-left are costed as their own epic, apart from the restyle. Store review of the new build is planned for. Release default: one native build, released through the stores' staged rollout, with the previous build as the rollback `[ASSUMPTION: default, owner may change; right-to-left forces a native build either way]`. Apple may reject near-identical white-label apps, so identity beyond colour matters `[ASSUMPTION: from a Trainerize notice, unverified for gym apps]`.

## 9. Open Questions

Resolved 2026-11-28: keep the native tab bar (FR-268); Western digits in Arabic (FR-264); Arabic in messages sent to members is in scope (FR-270).

1. **Typography.** Keep Barlow (500–800, heavy uppercase titles) or change it, and which Arabic family pairs with it, including font-shaping fallback and bundle cost? Owner: UX pass. Revisit: when `bmad-ux` starts.
2. **Expo version.** `package.json` pins `~58.0.26` while `apps/mobile/AGENTS.md` points to v57 docs. Which is right? Owner: Amelia (dev). Revisit: before the first build estimate. Not a UX blocker.
3. **Apple duplicate-app risk.** One shared app for all gyms or per-gym builds, and does FR-261 (logo, name, colour) clear the bar? Owner: platform owner with Winston (architect). Revisit: before the first store submission.
4. **Delivery order.** Within the single-build default (NFR-035), the order in which screen groups are built (tabs first, then onboarding). Owner: epics step. Revisit: `bmad-create-epics-and-stories`.
5. **Stock images.** Where they appear and how many. Owner: UX pass proposes, platform owner approves (FR-266).
6. **Arabic scope at first release.** The owner said the whole app; confirm it includes onboarding and gate states. Revisit: epics step.
7. **Reference coverage.** Mobbin searches cover Home, schedule and streak. Onboarding, profile, check-in, payments, notifications and right-to-left are still to search. Owner: UX pass.
8. **Mobile-money operator behaviour.** Verify timeout and pending behaviour against the MTN and Orange documentation before designing payment states. Owner: UX pass with Amelia.

## 10. Assumptions Index

- Title block: new IDs start at FR-252 and NFR-030.
- Section 0: the audit's "one container pattern" and screen counts are confirmed by a full screen read.
- FR-253: display style at least twice body size.
- FR-259: default theme follows the device.
- FR-261: no per-gym layout or typeface.
- FR-262: a native Arabic reader is named before acceptance.
- FR-266: "very few" means a single-digit count of stock images.
- NFR-031: WCAG AA is the contrast bar.
- NFR-032: the performance baseline is to be measured, and the install-size budget is not yet set.
- NFR-035: a single native build with staged rollout is the release default; the Apple duplicate-app rejection risk is unverified for gym apps.
