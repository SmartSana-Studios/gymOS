---
name: GymOS Member App (Revamp)
title: GymOS Member App (Revamp) — Experience
status: final
created: 2026-11-28
updated: 2026-12-04
supersedes: ux-gym_os-2026-07-04/EXPERIENCE.md (member app, apps/mobile, only)
sources:
  - _bmad-output/planning-artifacts/prds/prd-gym_os-2026-11-28/prd.md (FR-252 to FR-270, NFR-030 to NFR-035, UJ-1 to UJ-3)
  - "_bmad-output/planning-artifacts/prds/prd-gym_os-2026-06-20/prd.md (master PRD; FR-148, FR-155, FR-195, FR-225, FR-228, NFR-006, NFR-027 and NFR-028 are cited below)"
  - _bmad-output/planning-artifacts/prds/prd-gym_os-2026-11-28/research-competitors.md
  - _bmad-output/planning-artifacts/prds/prd-gym_os-2026-11-28/research-references.md
  - _bmad-output/planning-artifacts/ux-designs/mobile-revamp-2026-11/00-current-state-audit.md
  - _bmad-output/planning-artifacts/ux-designs/ux-gym_os-2026-11-28/DESIGN.md (visual identity; owns every token)
  - _bmad-output/planning-artifacts/ux-designs/ux-gym_os-2026-11-28/.memlog.md (decisions and open items)
  - _bmad-output/planning-artifacts/ux-designs/ux-gym_os-2026-11-28/.working/ (design-brief, screens-tabs, screens-onboarding-gates, screens-stack-a, screens-stack-b, foundations, existing-spines-extract, references-mobbin-2, verified-facts); these are survey notes, and this file wins where they differ
  - _bmad-output/planning-artifacts/ux-designs/ux-gym_os-2026-07-04/DESIGN.md and EXPERIENCE.md (member-app rules carried forward)
  - _bmad-output/planning-artifacts/ux-designs/ux-gym_os-2026-07-04/imports/ (the six Gymnation kit PNGs cited in Inspiration)
---

# GymOS Member App (Revamp) — Experience Spine

> Supersedes `ux-gym_os-2026-07-04/EXPERIENCE.md` **for the member app only**. The old spine still governs the dashboard, coach portal, Super Admin and landing pages. Where this file reuses an old screen ID (MA-01..MA-23) or flow number it keeps it verbatim. Paired with `DESIGN.md` in this folder.
>
> **Ownership.** DESIGN owns tokens, visual values and component anatomy; this file owns behaviour, copy and states. Visual values are referenced as `{token.path}` using the exact names in the DESIGN.md frontmatter (`{colors.accent-fill}`, `{typography.display-numeral}`, `{motion.duration-base}`, `{rounded.control}`, `{components.button-primary}`). `{colors.surface}` and the other bare colour roles are shorthand for the `-dark` or `-light` value of the active theme (DESIGN, "How tokens resolve"). When a screen needs a visual that DESIGN lacks, this file names the need in prose and does not invent a value; open needs are tracked in `.memlog.md`. No hex, no images, no HTML mocks (standing owner rule): screens are text with named tokens and one dominant element.
>
> **Conventions.**
> - `[ASSUMPTION]` is a proposal the owner has delegated and will review on a real device (FR-269).
> - `needs a logic change` means presentation work alone cannot deliver it (NFR-030 freezes payments, check-in, engagement counting, authorization). Every mention carries its status: `(revamp)` is one of the 11 accepted items, `(follow-up)` is not shipped by the revamp and the screen keeps today's behaviour. Every item is listed in "Needs a logic change" near the end.
> - `[NOTE FOR UX]` is a deliberate deviation from, or tension with, the PRD or the old spine, with the reason. A rule from the old spine is "kept" only when unchanged.
> - Journeys: `UJ-1` to `UJ-3` are the PRD's (section 2.3); journeys inherited from the old spine are "legacy UJ-n".
> - Lengths are React Native density-independent units (pt on iOS, dp on Android, sp for type); the touch-target rule is in the Accessibility Floor.

> **The Ladder look (owner decision 2026-12-04).** After the first phone pass the owner approved a rebuilt look: photographs on sign-in, sign-up, Home, Streak and Profile, a pill button on those screens, one fixed header bar, a near-black dark theme, Poppins at smaller sizes with a four-step text size, always-dark sign-in and sign-up, and French "flamme" for the streak. `DESIGN.md` records the visuals; the blocks below record the behaviour. Where the look breaks a PRD rule (FR-253, FR-260, FR-266, the 14-point floor) the amendment is listed in `deferred-work.md`.

## Foundation

> **Arabic and right-to-left are deferred (owner decision 2026-11-28).** The Arabic and right-to-left behaviour, Flow 19 and the Arabic copy below stay as the design for the release that ships Arabic; the revamp stories do not build or test them, and the Language control stays as it is today (English and French). Five of the eleven accepted logic changes (saved language as source of truth, Arabic as a client and server language, onboarding persistence across a language restart, Arabic notification templates, restart blocked during a payment) move with Arabic; six remain (theme preference store, gym accent contrast, decimal separator by locale, gym name and logo on the gates, two scroll containers).

- **Form factor.** Phone, portrait only (`orientation: portrait`, `apps/mobile/app.json`), iOS and Android with feature parity. Content is capped at 480 and centred on large screens (`{spacing.content-max-width}`) `[ASSUMPTION: cap kept from the old spine]`. No tablet layout is designed. `[NOTE FOR UX]` Portrait-only is a deliberate, owner-visible exception to WCAG 1.3.4 (Orientation) `[ASSUMPTION]`: Check In (a camera aimed at a wall QR) and onboarding are portrait tasks and the shipped app is portrait-locked. A member who needs landscape (a bike or chair mount) is not served; the owner confirms the exception on a device.
- **Platform.** Expo SDK 58 (`expo ~58.0.26`, expo-router 58, React Native 0.88, React 19.3). `[NOTE FOR UX]` `apps/mobile/AGENTS.md` points at the v57 docs; 58 is the installed and pinned version, which resolves PRD open question 2. Not a UX blocker; the agent instruction should be corrected before the build epic.
- **Navigation.** The OS native tab bar (`expo-router/unstable-native-tabs`) is kept (FR-268, owner decision 2026-11-28). The revamp designs inside what it allows (Responsive & Platform) and builds no custom bar. Root stack hides headers; each screen draws its own title row.
- **UI system.** No third-party component kit. An in-house component library over React Native primitives, with all colour, type, spacing, radius, elevation and motion drawn from one token set (FR-252) for both themes. Components have more than one shape (hero, plain row, stat, tile, sheet, segmented control) so no screen is a stack of identical cards (FR-254). `DESIGN.md` names the tokens and components; this spine says how they behave.
- **Themes.** Dark and light, each designed on its own (FR-258), default follows the device, member can force either (FR-259). `[ASSUMPTION]` Preference is stored on the device only. Sign-in, lockout and the sign-up steps (MA-01 to MA-08, and MA-27 from sign-up) are **always dark** (owner, 2026-12-04): their words sit on and under a photograph.
- **Text size.** The member picks Small, Default, Large or Extra large in Profile, under Preferences; the choice is stored on the device, applies at once to the whole app and is multiplied by the system font scale (sizes: `DESIGN.md.Typography`).
- **Locales.** English, French, Arabic (RTL).
  - Direction flips need a native build and an app restart (NFR-035). Western digits 0 to 9 everywhere (FR-264).
  - Language resolution order is kept from the old spine: the member's saved account preference, then the device locale, then English (making the account preference win on cold start is `needs a logic change (revamp)`, see the logic table). The language picked at MA-01 is provisional until MA-08 writes it to the account.
  - When a gym is switched, every screen shows the active gym's data and identity, and nothing is left over from the previous gym.
  - Key parity is checked on every pull request across all three catalogs and, for Arabic, across the six plural categories (see Screen Migration Notes, step 2).
- **Type and icons.** Poppins for Latin text and Barlow for numerals (Poppins is loaded under the Barlow family names), Tajawal for Arabic, uppercase where `DESIGN.md.Typography` (Casing) lists it; one icon family (Phosphor, Regular default, Fill for selected) `[ASSUMPTION]`. Starter leftovers (explore icon, animated-icon logo parts, web-badge, Material Icons, starter comments) go (FR-255, FR-265).
- **Gym identity (FR-261).** Where a logo and name show is the one table in `DESIGN.md.Layout & Spacing` (Gym identity); this spine does not repeat it. No per-gym layout or typeface. Behaviour:
  - Home header: loads logo and name from the 24 h branding cache with no skeleton.
  - Platform shell (MA-01 to MA-08, launch): never shows a gym, because it runs before a gym is known.
  - Gate screens: show logo and name only once they read gym data (`needs a logic change (revamp)`: gates read no gym data today).
  - Receipt: already shows the gym name as a row and adds the logo `[ASSUMPTION]`.
  - Celebration: carries the gym name and logo only, no GymOS wordmark, no member data. Share image: the gym name and logo, plus the GymOS mark (app icon and the word) in a footer, no member data (owner, 2026-12-15).
- **Accent rule.** The gym accent (`{colors.accent-fill}` for fills and strokes, `{colors.accent-text}` for text) is for three roles: primary action, selection, progress; the Ladder look also draws it as gym identity on the Home avatar ring and on Profile (plan chip, menu-row glyph tiles), which goes past FR-260. `DESIGN.md.Colors` holds the one accent table. The focus ring is not an accent role (Accessibility Floor). Status colours (the `status-*` roles: `{colors.status-success-fill}`, `{colors.status-warning-fill}`, `{colors.status-danger-fill}`, `{colors.status-info-fill}`, `{colors.status-action-fill}`, `{colors.status-neutral-fill}` and their `-text`, `-tint`, `-on-fill` siblings) are platform-fixed and never take it. A gym colour that fails contrast in the current theme is adjusted automatically for text and controls, never for fills behind status text (FR-260, NFR-031). `[NOTE FOR UX]` The old spine let the Shield glyph, paid-session chip, leaderboard person chip, notification icons, status chips and occupancy meter take the accent; the three-role rule (FR-260) removes the accent from all of them.
- **Accent scope (which routes take the gym accent).**
  - Platform accent: MA-01 to MA-08 (the MA-01 language buttons are white on the photo and take none), MA-27 when reached from onboarding, MA-31, MA-32, the launch screen and the branded wait.
  - Gym accent, via the gym provider wrapped around every authenticated route: the five tabs and every pushed or modal route (MA-11, MA-13 to MA-21, MA-23, MA-25, MA-26, MA-28, MA-29, MA-30, MA-17), and MA-27 when opened with `?from=profile`.
  - `[NOTE FOR UX]` The old spine listed the shell as MA-01 to MA-08 plus auth and splash; gates and MA-27 are added here because the code and the owner's rule ("a gym colour before a gym is known") both point that way. DESIGN's shell list follows this scope.
- **Status semantics (one rule set; DESIGN.Colors holds the tokens).** Every status is colour plus icon plus label, never colour alone. A status colour is never replaced by the gym accent.

  | Tone | Used for | Never for |
  |---|---|---|
  | success `{colors.status-success-fill}` | Confirmed: checked in, active, verified, paid, today covered; a met goal | A pending or unknown result |
  | warning `{colors.status-warning-fill}` | Expiring, grace, at-risk, already done, wrong QR; a recoverable load error (the error face and "Try again"); offline; pending sync; a failed save; retry blocked (follow-up). At-risk calendar cell: outline and glyph only, words stay `{colors.text-primary}` | Anything the member caused to be refused (that is danger) |
  | danger (red) `{colors.status-danger-fill}` | Exactly: an expired membership; a suspended membership (a member status; a suspended gym is neutral); access denied (the check-in denial overlay and the front-desk denied alert); a destructive action and its confirmation (Log out, Cancel booking, Delete); a payment refused or flagged, including the failure timeline node and notification N-05 "payment failed"; a field validation error (text and stroke, always with an icon and words) | A missed day, an at-risk or ended streak, a load error, offline, pending, an unknown payment result, a bell or unread count |
  | info `{colors.status-info-fill}` | A recoverable step the system or the front desk completes, or a notice the member acknowledges: the offline-verify overlay ("Check-in saved. Your session will be verified"), the post-sync denial notice, a guest with no paid session, an unknown payment result (follow-up) | An error |
  | action-required `{colors.status-action-fill}` | The member's own next step: the session-required overlay ("Pay for your session") and the active "Approve on your phone" step of a payment | Danger |
  | neutral `{colors.status-neutral-fill}` | No plan, locked, the gate screens, a suspended gym, secondary people chips, anything passive | |

  The unread count on the bell is not a status: it takes `{colors.inverse-surface}` fill with `{colors.inverse-text}` (DESIGN `bell-badge`), never red and never the gym accent. `[NOTE FOR UX]` The old spine painted session-required in blue (one blue token served "act now" and "pending verification"); splitting it to violet is a hue change decided for this pass, and reverting is one token swap in MA-10 and Flow 12.
- **Check-in model.** The member scans the gym's static QR with the camera. The app shows no member QR anywhere (see Inspiration & Anti-patterns, rejected membership pass).

## Information Architecture

Verified against `apps/mobile/src/app` on 2026-11-28: 34 files, 3 layouts, **31 route screens**. `[NOTE FOR UX]` The old spine listed Progress as a tab; the shipped bar is Home, Check In, Classes, **Streak**, Profile, and Progress is pushed from Profile. This spine follows the code. The PRD's "about 30 screens" and "5 tabs" both hold.

| ID | Route | Group and presentation | Reached from | Purpose |
|---|---|---|---|---|
| MA-01 | `/onboarding/language` | Onboarding stack, entry | Cold start, no session | Pick EN, FR or AR |
| MA-02 | `/onboarding/phone` | Onboarding, push | MA-01 | Phone entry, sends OTP to registered members only |
| MA-03 | `/onboarding/otp` | Onboarding, push | MA-02 | 6-digit code, auto-submit, resend |
| MA-04 | `/onboarding/lockout` | Onboarding, replace, no back | MA-03 resend | 5-minute lockout countdown |
| MA-05 | `/onboarding/profile` | Onboarding, replace (new accounts only) | MA-03 | Name (required), photo (optional), step 1 of 4 |
| MA-06 | `/onboarding/goal` | Onboarding, push | MA-05, or MA-03 for existing names | Goal, step 2 of 4 |
| MA-07 | `/onboarding/experience` | Onboarding, push | MA-06 | Experience, step 3 of 4 |
| MA-08 | `/onboarding/plan` | Onboarding, push | MA-07 | Read-only plan, "Confirm and start", step 4 of 4 |
| MA-27 | `/onboarding/body-profile`; `/body-profile?from=profile` from Profile | Onboarding, push; from Profile a route of the onboarded group (`app/body-profile.tsx`, the same screen) | MA-08, MA-12 | Optional height and starting weight |
| MA-32 | `/suspended` | Gate, root `Stack.Protected` | Root guard | Gym suspended, neutral |
| MA-31 | `/awaiting-registration` | Gate, root `Stack.Protected` | Root guard, right after OTP | Registration fee not settled, neutral |
| MA-09 | `/` (Home) | Tab 1 | App open | Today's state and next action |
| MA-10 | `/checkin` | Tab 2 | Tab, Home action, MA-17 success | Scan the gym QR; result overlays |
| MA-16 | `/classes` | Tab 3 | Tab, Home "Upcoming classes" with `?tab=bookings` | Book and cancel classes |
| MA-24 | `/streak` | Tab 4 | Tab, Home streak line | Streak and week card, badge strip, calendar, leaderboard standing |
| MA-12 | `/profile` | Tab 5 | Tab, Home avatar | Identity, settings, log out |
| MA-11 | `/history` | Pushed, outside the tabs, no tab bar | MA-12, MA-09 activity rows | Check-ins and Payments list |
| MA-14 | `/history/payment/[id]` | Pushed | MA-11, MA-09 | Read-only receipt |
| MA-13 | `/plan` | Modal | MA-09 status area, MA-11 | Read-only plan details |
| MA-30 | `/renew` | Modal | MA-09 Renew | Mobile-money renewal |
| MA-17 | `/pay-session` | Modal | MA-09, MA-10 "Pay now" | Mobile-money pay-per-session |
| MA-25 | `/notifications` | Modal | MA-09 bell | Notification history |
| MA-23 | `/goal` | Form sheet, 60% detent, grabber | MA-24, MA-12 | Weekly goal 1 to 7 |
| MA-26 | `/workout-plan` | Pushed | MA-09 | Coach-assigned plan, mark done |
| MA-18 | `/calendar` | Pushed | MA-24 hero block, MA-12 | Month grid of visit days |
| MA-19 | `/leaderboard` | Pushed | MA-24, MA-12 | Monthly rank; first-open notice |
| MA-21 | `/badges` | Pushed | MA-24, MA-12, MA-20 | Badge shelf, detail sheet, share |
| MA-20 | `/celebration/[milestoneId]` | Fade overlay, no swipe | MA-09 auto, once | Milestone 7, 30, 100 |
| MA-15 | `/progress` | Pushed | MA-12 | Weight line, measurements, photos, log entry |
| MA-28 | `/progress/entries` | Pushed | MA-15 | Entries list, soft delete |
| MA-29 | `/progress/photo/[id]` | Pushed | MA-15 grid | Photo viewer, share-with-coach switch |

New IDs MA-24 to MA-32 are assigned here to routes that had none `[ASSUMPTION: stable, not renumbered later]`. MA-22 "Your Month" (`/month/:yyyy-mm`, Could in the old spine) has no route in the code and is not built; the ID stays reserved and it is not specified here (the PRD forbids new routes). Overlays that are not routes are specified in "Sheets and Notices" and in their host block: country picker (MA-02), leaderboard first-open notice `{components.notice-first-open}` (MA-19), badge detail sheet (MA-21), Shield explainer `{components.sheet-shield}` (MA-24), Log entry `{components.sheet-log-entry}` (MA-15, MA-12, MA-27), front-desk info `{components.sheet-front-desk}` (MA-09), check-in result overlays (MA-10).

**Coverage list for FR-256.** All 31 rows above have a block in Per-screen Specs: 5 tabs, 8 onboarding steps plus lockout, 2 gates, 15 stack screens.

**Route files since 2026-12-04.** History and the payment receipt live in `app/history/`, outside the tabs group (under it, with no native tab trigger, neither could open on a phone); their paths are unchanged. MA-27 has a second route, `app/body-profile.tsx`, because the `onboarding` group is closed to a member whose sign-up is finished; a bare link to it goes to Profile.

**Gate precedence (unchanged, logic-frozen).** No session over everything, then suspended over awaiting-registration over onboarding over tabs. A member whose fee is unsettled lands on MA-31 straight after OTP and never sees MA-05 to MA-08 until staff settle it. MA-31 shows no onboarding progress bar and no "Step n of 4" copy; its own three-node status diagram has no numbers (MA-31).

**Session expired (old rule, restored).** When the session is gone while the app is open or after a refresh, the member is sent to MA-01 and an info banner (not a toast, because this is the only signal for a forced logout) reads "Your session expired. Please log in again." It stays until dismissed or until the member picks a language. It outranks every other gate because nothing else can be read without a session. It is not an error face: no screen shows "Try again" for a lost session. Whether the redirect exists in code today is unverified and no string for it exists in the app (`.working/verified-facts.md`); the check is on the "Unverified existing behaviour" list under "Needs a logic change", and if it fails the item joins the follow-up.

**Navigation rules.**
- Tab bar on the five tabs only. Never on onboarding, gates, modals, pushed routes or celebration. Re-tapping the active tab scrolls its content to the top (old rule; native on iOS, to be verified on Android).
- Modal stack at most one level deep; sheets open over a screen, never over another sheet.
- No drawer, no new tab, no engagement dot ("a dot would turn a streak into an obligation"). No tab badge ships; the Home status dot is a follow-up (Responsive & Platform).
- Directional wording is logical: "start", "end", "forward", "back". Never "left" or "right" in specs or copy.

## Voice and Tone

Microcopy only. Brand posture lives in `DESIGN.md`. Carried from the old spine, plus Arabic and payment rules.

| Do | Don't |
|---|---|
| "Checked in." "12 weeks in a row." | "Awesome! You crushed it!" |
| "You're offline. Check-in still works." | "Network error" |
| "Approve the payment on your phone. You can leave this screen." | "Do not close this window" (mobile money requires the member to leave) |
| "We haven't heard back yet. Check your payment history before trying again." | "Payment failed" for a timeout |
| "This payment wasn't approved. You can try again." | "Error 403", codes, stack text |
| "See the front desk." | Billing or dunning words to a member; "your gym owes", "unpaid" |
| "3 visits this week. 1 more to reach your goal." | "You missed 2 days", "Streak lost", "0 weeks", "Streak: 0" |
| "25,000 FCFA" (EN), "25 000 FCFA" (FR) | Raw `5000 XAF` strings, decimals |

- **Rules that survive.** Short, plain, factual. No exclamation marks, no hype, no game words (unlock, level up), no countdown pressure, no loss language, no individual named in comparisons. Vocabulary: visit, weekly goal, ring, streak, Shield, comeback, leaderboard, Anonymous, badge (never trophy), gym challenge. Session (a paid day-visit) is not class; in French, "séance" versus "cours". The apps say "gym" for every category. Copy is catalog-keyed and speaker-neutral (no "I").
- **French streak word (owner, 2026-12-04).** French says "flamme" for the streak (the tab, the screen title, the Shield and reminder texts). "Série" stays only for exercise sets.
- **Currency (FR-263).** Display label is **FCFA** for XAF and XOF `[NOTE FOR UX]` the old spine writes "XAF"; members know the currency as FCFA, and the code stays in data. Integers only, no decimals. Grouping follows the locale; Arabic uses Western digits and the same grouping as English `[ASSUMPTION]`. One shared formatter; no `{amount} {currency}` string concatenation in screens.
- **Arabic voice.** Modern Standard Arabic, neutral register, no dialect `[ASSUMPTION]`. Prefer wording that avoids grammatical gender of the member where Arabic allows it; where it cannot, use the masculine plural-neutral form the native Arabic reader prefers. That reader is named by the owner (FR-262, FR-269) and is a sign-off role, not an optional reviewer; until named, every Arabic string is a draft `[ASSUMPTION]`. Never translate gym-authored content (plan names, class names, gym messages): shown as written (FR-270). Gym-authored text keeps its own script and first-strong direction (Accessibility Floor, RTL and bidi); it is not transliterated and a Latin gym name inside an Arabic sentence is not forced LTR.
- **Sentence assembly.** No prefix + numeral + suffix keys (today's `expiresInDaysPrefix` pattern) and no `label: value` joins in code. Every sentence is one ICU message with placeholders, so word order, plurals (Arabic has six categories: zero, one, two, few, many, other) and bidi can be translated.
- **Tone is the same for every audience** (member, guest, staff-adjacent). Gate screens are neutral and never mention money.
- **Empty states** say what will appear and what to do, in one sentence, with at most one action. No jokes.
- **Language screen** shows each language name in its own script, no flags `[NOTE FOR UX]` the old MA-01 used flag emoji; the old spine's own public-surface rule says a flag stands for a country, not a language, and Arabic has no single country.

**Date and time patterns (one definition; every screen cites it by name).** Western digits, Gregorian calendar, Monday-first week in every locale (FR-264), no ordinal suffixes, never "12/10". Each pattern is one formatter call per locale, not a string join. Verified today: an English day-month label is "24 Nov" and a French one "24 novembre", and a check-in time follows the device's short time (`.working/verified-facts.md`); the rest is `[ASSUMPTION]`.

| Pattern | English | French | Arabic |
|---|---|---|---|
| Long date | Monday 12 October 2026 | lundi 12 octobre 2026 | الاثنين 12 أكتوبر 2026 |
| Short date (year only when not the current year) | 12 Oct | 12 octobre | 12 أكتوبر |
| Weekday and short date | Mon 12 Oct | lun. 12 octobre | الاثنين 12 أكتوبر |
| Time | 8:14 AM | 08:14 | 08:14 |
| Relative day (list headers, notifications) | Today, Yesterday, then the short date | Aujourd'hui, Hier | اليوم، أمس |
| Month and year | October 2026 | octobre 2026 | أكتوبر 2026 |
| Countdown | 4:59 | 4:59 | 4:59 |

English uses the 12-hour clock, French and Arabic the 24-hour clock. Times, countdowns and dates with Western digits sit in an LTR isolate (Accessibility Floor, RTL and bidi). Arabic month and weekday names need an Arabic locale that pins the Latin numbering system (part of `needs a logic change (revamp)`: Arabic as a client locale).

## Component Patterns

Behavioural only. Names are DESIGN's component tokens; anatomy, sizes and colours are in `DESIGN.md.Components`. Cards are allowed and are never the default list container (FR-254). "Plain" means no card, no border box: hairline dividers or whitespace only.

| Component | Use | Behavioural rules |
|---|---|---|
| Screen frame (behaviour only, no token) | Every route | Safe-area aware, own top (the header bar, below, on the tabs and the pushed and modal screens), start-aligned (centred only on the MA-01 buttons and MA-20). One dominant element, declared per screen. The frame reserves the bottom inset for the native tab bar. A screen whose content can exceed the viewport scrolls: MA-13, MA-14, MA-17 and MA-30 get a plain scroll wrapper as part of their restyle (no logic); MA-25 and MA-26 are the two accepted scroll-container items. Spacing: blocks of a screen are `{spacing.section-gap}` apart, items inside a block `{spacing.3}`. Title row: back at the start, close at the end (logical, so mirrored in RTL). |
| Home hero (`DESIGN.md.Components`, Hero) | MA-09 only | Two cards: the notice card (status chip, plan name, expiry or days sentence, and a closing bar that is the first quiet action) and the photo card (the numeral with caption, or a status headline, then the one pill button). Further quiet actions are text actions under it. The numeral counts up once on first appearance. Never holds a list. The notice bar and the pill are separate targets. |
| {components.header-bar} | Home, Classes, Streak, Profile, pushed and modal screens | Fixed above the scroll content. The title is the screen's header for assistive technology and takes focus where a screen moves focus to its title. Back at the start of a pushed screen, Close at the end of a modal, each one press, one route step. |
| {components.pill-button} | Sign-in, lockout, sign-up, MA-27, Home hero, and the one primary action of Renew, Pay for session, Celebration and the two gates | The primary action of those screens. Behaves as `{components.button-primary}`: disabled and busy states are announced, a busy press does nothing. |
| {components.photo-card} | MA-09, MA-24 | The photo is decorative and hidden from assistive technology. A card that is a button is one target with one sentence label. It grows with its words. |
| {components.week-strip} | MA-09 | This week's seven days; each day is one element with the calendar's sentence. Not a button. |
| Numeral (behaviour only) | Streak, week count, amounts, ranks, counts | `{typography.display-numeral}`, `{typography.hero-numeral}`, `{typography.celebration-numeral}` (milestone only) or `{typography.stat-numeral}`. Tabular figures, Western digits. Large numerals follow the one fit rule in `DESIGN.md.Typography` (one line, shrink to fit, then the unit wraps below). Count-up only where a motion plan exists (MA-09, MA-20, MA-24). Never rendered at 0 for streak, weeks or earned badges; say what is in reach instead. A static spoken label carries the final value (Accessibility Floor). |
| {components.list-row} | History, notifications, classes, leaderboard, entries, settings, Home sections | Plain divided row, min `{spacing.row-min-height}`, whole row is the tap target, trailing meta or chevron at the end edge. A row whose body folds and unfolds carries one `caret-right` cue after the text column, turned 90 degrees (down) when folded and -90 degrees (up) when open. **Detail row** (label and value, MA-08, MA-13, MA-14): label `{typography.body-small}` in `{colors.text-secondary}` at the start, value `{typography.body-strong}` at the end; labels wrap, values never ellipsise. Rows appear only when the field exists on the record. |
| {components.section-header} | Every grouped list | Latin renders in uppercase (the `label` style); Arabic and French sentence case are not forced; titles and chip words are never uppercase. Optional "see all" at the end edge. |
| {components.stat-ring} | MA-12 strip | Up to three rings with captions (streak weeks, weekly goal in days, badges earned), all from the one engagement read Profile already holds. A value that does not exist (no run yet, none earned) is left out, so the strip shows two or one, never "0"; with the engagement gate off the strip is absent. Each stat is one element with a sentence label; the rings are decorative. Above 130% font scale they stack. |
| {components.badge-tile} (and {components.tile}) | MA-21 badge shelf | Earned = accent progress role (border and check); locked = neutral plus progress words, never a padlock. `{components.tile}` is the generic surface and carries no selection behaviour of its own. |
| {components.option-row} | MA-06 (grid, goals), MA-07 (ladder, experience) | One single choice per group: label, optional description, a check when selected (end edge for the ladder, end-top corner for the grid or a stacked card) plus the accent border and wash. A tap selects and never deselects; no border-width layout shift. Role `radio` inside a group labelled by the question. |
| Language buttons (`DESIGN.md.Components`) | MA-01 | One button per language, in its own words ("Continue in English", "Continuer en français"). A tap chooses and continues. Role `radio` in a group; the spoken label starts with the visible words, adds the position, and carries that language. |
| {components.goal-option} | MA-23 | The 1 to 7 pill. Selected and "current goal" each carry a check glyph in addition to the wash and border, so selection survives a monochrome display. |
| {components.step-progress} | MA-05 to MA-08 | Four segments and one ICU step label ("Step 2 of 4"), announced as one progress element. Fills from the start edge. Back decrements. Not shown on MA-01 to MA-04, MA-27, the gates or any other screen. |
| {components.segmented-control} | Classes, History, Leaderboard, Language, Theme | Selected = outlined thumb in the accent selection role plus heavier weight (a screen with a segmented control and a primary button shows one filled accent element). Language and Appearance use it on Profile (3 options each). Labels wrap and the control grows (the Profile Preferences card uses the compact height, same hit area); at large type the options stack (Accessibility Floor, Font scale). Role `tab` or `radio` with selected state and "1 of 3". |
| {components.day-strip} | MA-16 Available | A jump control, not a filter. Seven cells, Monday first (the first cell sits at the start edge, so Monday is at the start edge in both directions), each a short weekday label above a date numeral. Tapping a cell scrolls the list so that day's header is at the top; the cell whose section is at the top is shown selected (scroll-synced). The strip shows the week (Monday to Sunday) of the section at the top and re-targets when the list scrolls into another week. Selected = `{colors.accent-fill}` pill behind the numeral (there is always a selection); today without selection = ring; past days in `{colors.text-secondary}` and still tappable; a tap on a day with no sessions scrolls to the next day that has sessions. Hit area at least 44 by 48; the strip stays pinned above the list. |
| {components.switch} | MA-12 notifications and Anonymous leaderboard, MA-29 share with coach | Label (the setting name only) and helper at the start, switch at the end. State is the native switch value; the label never contains "on" or "off". Optimistic with rollback and a visible failure line. Disabled with a one-line reason when it needs a connection. |
| {components.button-primary} | One per screen state | Fill `{colors.accent-fill}`, label `{colors.on-accent}`, `{rounded.control}` (the Ladder screens use `{components.pill-button}` instead). Loading = spinner inside, width locked. Disabled uses DESIGN's disabled treatment and is never removed. Heights are minimums; a long label wraps and the button grows. |
| {components.button-secondary}, {components.button-tertiary}, {components.button-destructive} | Secondary, text link, destructive | Secondary: outline `{colors.border-strong}`. Tertiary: text link with a 44 pt hit area. Destructive (Log out, Cancel booking, Delete) always goes through a confirm alert; its confirm button is the destructive style. |
| {components.button-compact} | Row actions: Add photo (sheet); on 2026-12-06 Book and Cancel (MA-16) and Delete (MA-28) became the compact pill (`PillButton size=compact`, 36 high, 48 touch) and Mark complete (MA-26) the round check control | The in-row action, `{rounded.control}`, 44 pt hit area (48 dp on Android), outline by default so a list of rows never shows a stack of accent fills (DESIGN allows its filled variant for at most one action per screen); Cancel uses the destructive outline. Delete on MA-28 is the compact destructive pill since 2026-12-06 (it was DESIGN's destructive text action). |
| {components.bottom-sheet} | Goal, Log entry, badge detail, Shield explainer, country picker, front-desk info | Behaviour is in "Sheets and Notices". Every sheet has a visible Close (x) at the end of its title row, except the first-open notice. |
| {components.status-chip} | Plan status, payment status, class state, session state | Colour plus icon plus label, always all three. Occupancy is not a chip (it is `{components.occupancy-meter}` plus a word). |
| {components.banner} | Offline, pending sync, cached data, denial notice, session expired | Inline under the title row, never over content, never a toast. Info tone for notices, warning tone for offline and pending. Persistent until the condition ends or the member taps "Got it". The offline banner is per screen where `isConnected` is already read; a global signal is `needs a logic change (follow-up)`. |
| {components.toast} | Goal saved, errors from background actions | One at a time, bottom above the tab inset, never a status colour (an error toast carries a leading warning glyph). Duration is the larger of 5 s and 0.4 s per word, extended to the platform's recommended accessibility timeout, and paused while touched. Anything that needs an action is a banner, not a toast. |
| {components.empty-state} | Every list | Icon or one of the three allowed stock images, one sentence, at most one action, start-aligned. |
| {components.skeleton} | Every first load | Matches the final layout; pulse is static under reduce motion and its full cycle is at least 1000 ms. No screen is blank while loading (FR-256). |
| {components.error-face} | Every load | Message plus "Try again", in place of the failed block only. Warning tone with a warning glyph (recoverable): never red and never the old hard-coded red. |
| {components.back-control} | Pushed routes and modals | Pushed = back arrow at the start (mirrors in RTL), labelled "Back". Modal and sheet = close glyph at the end edge, labelled "Close". One pattern per presentation. |
| {components.input} | MA-02, MA-03, MA-05, MA-12, MA-27, sheets | Visible label above every field. Direction rules are in Accessibility Floor (RTL and bidi). Validation timing is the one rule in Interaction Primitives. The error is danger-toned with an icon and words (DESIGN input error), linked to its field. |
| {components.avatar} | MA-05, MA-12, Home header | Initials of the display name when one exists; a neutral silhouette while no name exists yet. One rule on every screen. 96 on MA-05, Profile and the edit drawer; in the Home header it is a button to Profile. |
| {components.week-bars} | MA-24 | One bar per visit of the weekly goal (1 to 7), filling from the start edge: done, waiting to sync (dashed outline), still to do (outline). Decorative inside the block, which is one button with the ring sentence as its label; a met goal is said by the caption. |
| {components.calendar-day-cell} and {components.month-bar} | MA-24, MA-18 | States: empty (plain numeral), lit (solid circle, joined into a band beside another visit day in the row), today (ring), at-risk, milestone, shield-saved, pending (dashed ring), selected, future. Shape accompanies colour. One mark under the numeral at most; bands and marks use start/end (redrawn 2026-12-15). Cell and grid sizes are DESIGN's; the narrow-screen and large-type fallbacks are in Accessibility Floor (Touch targets, Font scale). The at-risk hours are a sentence in the hint line; the in-cell hours repeat that fact and are never the only place it appears. Month swipe and chevrons are equivalent. |
| {components.session-chip} | MA-09 guest block, MA-16 | Paid (ticket glyph, neutral tint), free (gift glyph, success tint, word "Free"), dormant (muted). Always a word. Lapsed sessions disappear with no row and no message. A free session is never listed as a payment anywhere. |
| {components.loyalty-progress} | MA-09 rewards | "n / N" plus N segments (continuous bar above 12), accent progress role. The whole block is one element with a sentence label (the segments are decorative). Flat, never raised; absent, not empty, when the programme is off. |
| {components.streak-chip} (and its Shield chip) | MA-24 | Flame glyph in the accent progress role plus one line; the Shield glyph is neutral; neither is drawn at 0. The Shield chip keeps a 44 pt hit area, opens `{components.sheet-shield}`, and sits beside the ring block, never inside it. |
| {components.occupancy-meter} | MA-09 | A server band (quiet, moderate, busy) as three neutral segments plus a word; fills from the start edge. Shown only when the gym has a capacity configured; otherwise absent. Information, not progress: no accent, no traffic-light colour. |
| {components.leaderboard-row} | MA-19 | One accessibility element per row. Own row: wash across the card and "You" in the name slot (said once; the 2 pt border went when the board moved into a card, 2026-12-06). No rank styling for anyone, no crowns or medals (FR-228). |
| {components.notification-icon} and {components.bell-badge} | MA-25, MA-09 | Type icon in a status tint (never the accent); unread = dot plus a heavier title. The bell badge shows the unread count (cap "9+") in the neutral fill; the bell's accessibility label carries the number. |
| {components.notice-card} | Notice row and comeback card (MA-24, MA-09) | One tertiary action; tone only in a leading glyph. Never raised. At most one per screen block. |
| {components.weight-chart} | MA-15 | One line, each point selectable by touch (nearest point); one sentence label for assistive tech and the entries list (MA-28) is the equivalent. |
| {components.scanner-viewfinder} and {components.overlay-button} | MA-10 | Full-screen result overlays (`alert` role, announced once, fills follow the theme, the camera tokens do not). Detailed in MA-10. |
| {components.timeline} | MA-30, MA-17; MA-31 (neutral nodes) | Vertical steps with node states; step names and per-phase states are in Payments; MA-31 reuses it as its status diagram. Each step's accessibility label is title plus state word. |
| {components.tab-bar} | Five tabs | Native bar, opaque, no badge ships (Responsive & Platform). Tab labels come from the i18n catalogs. |
| {components.celebration}, {components.share-image}, {components.launch-mark} | MA-20, MA-21, launch | Behaviour in MA-20, MA-21 and State Patterns (Launch resolve). |

### Sheets and Notices

The overlays that are not routes. Layout and tokens are DESIGN's (`sheet-log-entry`, `sheet-shield`, `sheet-front-desk`, `notice-first-open` over `{components.bottom-sheet}`); this section gives content, fields, states and behaviour. Copy is English with French (and Arabic where wording matters); the Arabic is a draft until the native reader signs it off (Voice, Arabic voice). Existing wording is verbatim from the app's catalogs and marked "today".

**Shared sheet behaviour.** Sizes and glyphs are DESIGN's. Opens with `{motion.duration-base}`, grabber, top radius `{rounded.sheet}`, one level only (a sheet never opens over a sheet). Dismiss by swipe-down, scrim tap, Android back and a visible Close or primary button, so no sheet depends on a gesture; every sheet also exposes a dismiss accessibility action. Focus moves to the sheet title on open and returns to the control that opened it on close; the background is hidden from assistive tech while it is open. The one exception to swipe and scrim dismissal is the leaderboard first-open notice (it is not a sheet).

#### Edit profile drawer (MA-12)

| Item | Spec |
|---|---|
| Opens from | The "Edit profile" row, the avatar, or the pencil on the cover. |
| Contents, in order | The photo with a camera badge (opens the library); "Take photo" and "Choose from library" as rows (no system alert); the permission notice with "Open settings" when refused; the name field; the phone, read only, with a lock glyph and one spoken sentence. |
| Actions | "Save" pinned above the keyboard, disabled until something changed, busy while saving. Close, the scrim and a swipe down cancel and discard; Close is inert while saving. |
| Logic | The dirty check (`lib/profileEdit.ts`) and the save (`hooks/use-profile.ts`) are unchanged. |

#### Log entry sheet `{components.sheet-log-entry}` (MA-15 "Log", MA-12 "Log progress entry", MA-27 "Log your first progress entry")

Today a slide-up page sheet; the revamp keeps the fields and logic (`LogEntrySheet`, client entry id stable across retries, offline queue) and restyles it.

| Item | Spec |
|---|---|
| Title | "Log progress" (`{typography.heading}`); FR "Enregistrer une progression". Close glyph at the end edge. |
| Fields, in order | Weight (kg); then a section header "Measurements" with Waist, Chest, Hips, Arms, Thighs (cm), two columns above 360 pt and 130% font scale, otherwise one column; Note (multiline, three lines, placeholder "How are you feeling?"); Photo. Visible label above every field, the unit inside the label ("Weight (kg)"), isolated. |
| Keyboards | `decimal-pad` for every numeric field. A comma decimal separator in French is `needs a logic change (revamp)` (decimal separator item); until then the dot is the only separator the schema accepts. |
| Date | No date field today, and none is added: an entry is dated the day it is saved. |
| Photo | "Add photo" (`{components.button-compact}`) opens the existing picker (iOS action sheet, Android alert with Take Photo and Choose from Library). Once set: a 72 pt thumbnail with "Change photo" and "Remove photo" as `{components.button-tertiary}`. Permission denied: one inline line and "Open settings". Too large and upload failed have their own inline lines (today's keys). |
| Required | At least one value, a note or a photo. "Save entry" stays disabled until then, with a persistent helper under it, "Add at least one value or a photo", so the disabled state is explained (Interaction Primitives, Validation timing). |
| Actions | "Save entry" (`{components.button-primary}`, loading spinner, width locked); "Cancel" (`{components.button-tertiary}`) and the Close glyph discard the typed values as today; both are ignored while saving. |
| Errors | Invalid values: "Check the values you entered and try again." (danger tone, field validation). Save failed: "Couldn't save your entry. Check your connection and try again." (warning tone, a failed save). Both announced; focus stays in the sheet. |
| Online and offline | Online: saves, closes, the host refetches and a toast reads "Entry saved" `[ASSUMPTION: copy]`. Offline: the entry is queued, the sheet closes, the host shows its pending-sync banner ("Some entries haven't synced yet"). |
| Keyboard | The sheet scrolls; Save is reachable above the keyboard. |
| RTL | Numerals LTR; labels at the start; units isolated. |

#### Shield explainer `{components.sheet-shield}` (MA-24)

The rule, verified in the app and migration 0190 (`.working/verified-facts.md`): every Nth met week in a row earns one Shield; a Shield is held until used, up to a cap; when the member misses a week, a held Shield keeps the streak going on its own. N and the cap come from the server (defaults 4 and 2). Shields can't be bought or given. No mechanics beyond this are stated.

| Item | Spec |
|---|---|
| Opens from | The Shield chip on MA-24 (only drawn when the member holds at least one, so the sheet never shows "0"). |
| Content, top to bottom | The `shield` glyph; title "Streak Shield" (`{typography.heading}`); how many are held, one line "You hold {n} of {max}." (new text; the chip already shows the count); the rule, today's body: "Every {N} weeks in a row earns a Shield. If you miss a week, a Shield keeps your streak going on its own. You can hold up to {max}. Shields can't be bought or given." (`{typography.body}`); the next-Shield line when the server sends one, "{count} more weeks to your next Shield" (`{typography.body-small}`), or "You're holding the maximum of {max} Shields." at the cap. |
| Action | "Got it" (`{components.button-primary}`). Scrim tap, swipe and Android back also close it. |
| French | Title "Bouclier de flamme"; "Chaque tranche de {N} semaines d'affilée vous rapporte un bouclier. Si vous manquez une semaine, un bouclier maintient votre flamme tout seul. Vous pouvez en détenir {max} au maximum. Les boucliers ne s'achètent pas et ne se donnent pas."; button "Compris". |
| Arabic | Draft: title "درع السلسلة"; the same three sentences, reader to approve. |

#### Front-desk info sheet `{components.sheet-front-desk}` (MA-09)

Today an OS alert ("Renew with cash", one OK button). The revamp makes it a content-height sheet with the same words and adds what to show at the desk. Its trigger is the primary action for an expired member and for a grace member when Mobile Money is not connected, and the follow-up payment fallback reuses it. It names no payment method beyond what today's wording says.

| Item | Spec |
|---|---|
| Content, top to bottom | The `info` glyph; title "See the front desk" (`{typography.heading}`); today's body: "Your gym's mobile money payment isn't available right now. See front desk to renew with cash." (`{typography.body}`; FR "Le paiement mobile money de votre salle n'est pas disponible actuellement. Voir l'accueil pour renouveler en espèces."); a "Show this at the desk" block as a plain detail row pair: gym name (with the 40 pt logo when the gym has one) and the member's name (`{typography.body-strong}`), both first-strong direction. No member ID is shown: none is read by the app today. |
| Action | "Close" (`{components.button-secondary}`); scrim tap, swipe and Android back also close it. |
| States | Single. Offline: unchanged (no network is needed). |

#### Leaderboard first-open notice `{components.notice-first-open}` (MA-19, and a full-screen modal from the Profile Anonymous switch)

Not a sheet and not dismissible by swipe or scrim: today it replaces the screen body with one full-height opaque scrolling view (same component in place on `/leaderboard` and as a full-screen modal from Profile). While unseen the list is not rendered and no board call is made; the member appears as Anonymous until they choose (verified, `.working/verified-facts.md`).

| Item | Spec |
|---|---|
| Content, top to bottom | The glyph DESIGN names; title "You're on your gym's leaderboard" (`{typography.headline}`); body "Members of {gym} can see a monthly ranking of visits. Other members would see you as {label}: your first name and the first letter of your last name. Never your photo or phone number." (`{typography.body}`, {label} like "Chantal N."); two `{typography.body-small}` lines in `{colors.text-secondary}`: "Until you choose, other members see you as Anonymous." and "You can change this any time in your Profile." |
| Buttons | Two stacked full-width buttons: "Show my name" (`{components.button-primary}`) and "Appear as Anonymous" (`{components.button-secondary}`), equal size so neither choice is pushed on a privacy question; neither is pre-selected; both are disabled while a call runs and the pressed one shows a spinner. Both are visible without scrolling at 360 by 640 `[ASSUMPTION]`. |
| States | Saving; save failed "Couldn't save your choice. You still appear as Anonymous." (warning tone); offline "Connect to the internet to choose." (buttons disabled). |
| Leaving | Only the Back control and Android back leave, and they record nothing. The hide choice is written before the notice is marked seen. |
| French | "Vous êtes dans le classement de votre salle"; buttons "Afficher mon nom" and "Apparaître comme Anonyme". |
| Arabic | Draft: "Anonymous" is "مجهول" in the screen and the notice; reader to approve. |

## State Patterns

Every screen designs these, none is left to a default. Per-screen specifics are in the blocks.

| State | Treatment |
|---|---|
| Launch resolve | Between the native splash and the first screen the root guard resolves session, gym status and onboarding state (gate precedence above). The splash, with its brand mark, is held on screen until it resolves, so there is no blank frame and no spinner, and then it cross-fades to the resolved screen, as DESIGN's launch spec says `[ASSUMPTION: needs the splash to stay up, a native-config change, not a logic change]`. If resolving takes longer than about 2 s the mark stays; no extra element appears. If resolving fails offline with a stored session, the member should land on Home with the offline banner rather than on a login screen `[ASSUMPTION]` This is on the "Unverified existing behaviour" list (Needs a logic change): if the guard does not do this today, changing it is a logic change and the item joins the follow-up. |
| Session expired | Redirect to MA-01 with the persistent info banner "Your session expired. Please log in again." (see Information Architecture; the redirect is unverified). Not an error face. |
| Loading, first load | Skeleton matching the layout. Subsequent loads are silent (data stays). Exceptions where the screen cannot show a skeleton: gate screens (nothing loads), celebration (background-coloured frame for under one frame-rate beat, then the screen; see note in MA-20), MA-27 and MA-29, which hold a branded wait or a framed spinner (see their blocks) because the content is a redirect or a single image. |
| Loading, action | Spinner inside the triggering control, control keeps its width, other controls stay enabled unless they conflict. |
| Empty | One sentence + one action, list-specific icon. The only stock images are the three listed in Responsive & Platform, Imagery: the celebration backdrop (MA-20), the Classes empty state (MA-16) and the Progress photos empty state (MA-15). |
| Error, whole screen | Error face with "Try again"; trust-critical reads (subscription status on Home) keep showing the error even after a first load, as today. |
| Error, section | Section shows its own error face; the rest of the screen is unaffected. Secondary Home reads that fail silently today stay silent `[ASSUMPTION: no new error UI for secondary reads, to preserve behaviour]`. |
| Offline | Check-in and Progress logging keep working and queue. Classes, goal save, leaderboard choices, photo sharing need connectivity and say so inline. A persistent warning banner under the title row. Old rule: a persistent banner on every screen under the branded header; this spine keeps the banner but delivers it per screen where `isConnected` is already read, because a global "you're offline" signal outside the pending-queue banner on Home is `needs a logic change (follow-up)` and is not shipped. Home offline cold start (no cached data): the error face adds one line "You're offline. Check-in still works." and the tab bar stays, so the Check In path is never hidden by the error `[ASSUMPTION: copy; uses the connectivity flag the offline-sync hook already exposes]`. |
| Suspended | `{colors.status-neutral-text}` tone, "temporarily unavailable" wording, never billing words and never "check your connection". Full-app gate on MA-32. Mid-session `gym_suspended` results surface as a neutral line on MA-10, MA-16, MA-17, MA-26 and MA-30; on the screens that collapse it into a generic error today (MA-13, MA-15, MA-28, MA-29, MA-23) the generic error stays, and neutral wording there is not part of the revamp (see the "Unverified existing behaviour" list). Screen by screen: see the table below. |
| Pending | Pending-sync banner (queued check-in, queued progress entry), dashed calendar cell, "Syncing" suffix on offline check-in success, pending payment (below). |
| Privacy | Progress data (weight, measurements, photos) is visible to the member and the assigned coach only (old rule, restated here and on MA-15). Leaderboard: first-open notice before any list; unseen notice means the member is Anonymous; own hidden state shown. Progress photos: private by default, lock badge when not shared; signed URLs never persisted. |
| Permission denied | Camera (MA-10): lock glyph, one sentence, "Open settings" (colours in MA-10). Photo (MA-05, MA-12, MA-15): same pattern; today's MA-05 error has no settings action (`[ASSUMPTION]` add the link). Push: raw OS dialog fires after onboarding with no priming; priming screen would be a new feature, not specified. |

**Suspended and offline, screen by screen (FR-256).** "Gate" means the root guard moves the member to MA-32 the next time it re-reads gym status (foreground or focus), so the screen's own suspended state is only the short window before that. Every offline cell is one sentence on the screen's existing error or banner slot, in the neutral or warning tone, never "Network error".

| Screen | Suspended | Offline |
|---|---|---|
| MA-09 Home | Gate (assumed); until then the trust-critical error face | Pending banner when a check-in is queued; cold start shows the error face plus the check-in line above |
| MA-10 Check In | Neutral overlay ("temporarily unavailable") | Camera and decode keep working, warning banner over the camera, offline result variants |
| MA-11 History | Gate; until then the generic error face | Error face on first load; loaded pages stay |
| MA-12 Profile | Gate; until then the generic error card | Anonymous switch disabled with a line; language and theme still work |
| MA-13 Plan | Generic error (kept) | Error face with the offline sentence when `isConnected` is already known, otherwise the generic error |
| MA-14 Receipt | Gate; until then the single load error | Single load error with "Try again" |
| MA-15 Progress | Generic error (kept) | Logging keeps working and queues, pending and cached banners |
| MA-16 Classes | Neutral toast | Book and Cancel disabled with an inline line |
| MA-17, MA-30 Payments | Neutral line (`gym_suspended` initiate error) | The idle phase says a connection is needed; the offline-while-waiting banner is `needs a logic change (follow-up)` and not shipped |
| MA-18 Calendar | Collapses to error today (kept) | Cached month with banner, or "not saved on your phone yet" with Try again |
| MA-19 Leaderboard | Gate; until then the error alert | Stale or offline banner; choice buttons disabled |
| MA-20 Celebration | Not reachable (Home gates first) | Celebration needs no network; share needs the device only |
| MA-21 Badges | Gate; until then the error card | Device copy with the cached note |
| MA-23 Weekly goal | Collapses to save-failed (kept) | Save disabled with an offline line |
| MA-24 Streak | Gate; until then per-section error faces | Per-section offline faces, pending dashed cell |
| MA-25 Notifications | Gate; until then the error face | Error face on first load; read rows stay |
| MA-26 Workout plan | Neutral card (explicit today) | Cached banner, completions queue |
| MA-27 Body profile | Gate; until then the inline save error | Save error line; Skip stays available |
| MA-28 Entries | Collapses to error (kept) | Delete disabled with a connectivity banner |
| MA-29 Photo viewer | Collapses to error (kept) | Banner and disabled switch only if the screen already reads connectivity (Unverified list) |
| MA-01 to MA-08 | Not reachable before login (gate precedence) | MA-02 and MA-03: inline line "You're offline. Connect to continue." instead of the shared network line when `isConnected` is false `[ASSUMPTION]`; MA-05, MA-08: inline save error; MA-01, MA-06, MA-07: no network needed |
| MA-31 | Suspended wins over it (gate precedence) | Check again shows the "couldn't check" note; Log out stays available |
| MA-32 | The suspended state itself | Log out stays available; there is no Check again |

### Payments: states that exist today (renew MA-30, pay-session MA-17)

Archetype for both: Amount and status timeline. The plan price is the dominant element (`{typography.display-numeral}`, formatted FCFA, a type-only block, not a card) with a three-step vertical `{components.timeline}` beneath it: **Request sent**, **Approve on your phone**, **Confirmed**. The timeline is not shown in Idle and appears when Sending starts. Both screens share one phase machine and, after the revamp, one component set; their copy is separate (today MA-17 borrows `renew.*` keys, so renew wording changes leak) `[ASSUMPTION: split the keys in the extract-presentation step]`.

| Phase (today) | What the member sees in the redesign | Behaviour that must not change |
|---|---|---|
| Loading | Skeleton of amount and phone row | Reads plan, member, charging flags |
| Load error / no active plan / not available | Error face with Back (warning tone, recoverable); "See the front desk" for not available, in the info tone (today it is red; red is reserved by the danger rule) | Informational cases stay non-blocking to Back |
| Idle | Amount hero, plan line, payer phone (LTR input, defaults to member phone, editable), primary "Pay {amount}" | Phone validation via the existing schema; amount derived server-side |
| Sending | Button spinner, "Sending payment request", phone field disabled | Loading button blocks double submit |
| Initiate errors | Inline alert line above the button in the warning tone (a request that could not start is recoverable, not a refusal), return to idle. Cash-fallback wording kept as text ("See the front desk to pay with cash") for gymCredentialsUnavailable and mobileMoneyDisabled; gym_suspended neutral | One message per error code; screen returns to idle |
| Pending (waiting for approval) | Timeline step 2 active (the action-required node, because the member must approve on their phone): "Request sent. Approve the payment on your phone." Amount stays visible. "You can leave this screen; the payment continues." `[ASSUMPTION: copy; verify the leave-and-return claim, resume exists today]` | Realtime channel plus 5 s safety-net poll always on; resume of an in-flight payment on mount; no polling restart after teardown |
| Still waiting (after 45 s) | One extra calm line under the timeline: "Still waiting for confirmation. This can take a minute." Nothing else changes, no timer shown | 45 s threshold |
| Verified | Timeline complete, check, status success. Renew: "Renewal complete" + Done. Pay-session: "Paid session confirmed" + "Scan now" (replace to MA-10). Haptic success on MA-17 as today | Done returns and Home refreshes on focus; replace navigation on Scan now |
| Flagged | One failure state in the danger tone (a payment refused or flagged): the failure node on step 2, `x-circle`, "This payment wasn't approved. You can try again." Try again + (MA-17) Back. Haptic error on MA-17 | Single undifferentiated failure today; no new reasons |

**Timeline steps by phase** (`{components.timeline}`; node states are DESIGN's: pending, active, done, failure). Each step has a title in `{typography.body-strong}` and one line in `{typography.body-small}`. Step 1 "Request sent": "Sending to {phone}" while sending, then "Sent to {phone}" (phone isolated LTR). Step 2 "Approve on your phone": "Confirm the payment in your mobile money prompt. You can leave this screen; the payment continues." Step 3 "Confirmed": empty until done, then "Payment received".

| Phase | 1 Request sent | 2 Approve on your phone | 3 Confirmed |
|---|---|---|---|
| Idle | Timeline not shown | | |
| Sending | active (hourglass, finite pulse) | pending | pending |
| Pending | done (check) | active (action-required violet, hourglass, finite pulse) | pending |
| Still waiting | done | active, plus the one calm line under the timeline | pending |
| Verified | done | done | done (success) |
| Flagged (today one undifferentiated failure: not approved, refused or flagged) | done | failure (danger, `x`); its line reads "Not approved" | pending |

DESIGN also defines a failure on step 3 for a payment flagged at verification; telling the two apart needs the reason, which is the differentiated-failure follow-up, so the revamp draws the step 2 failure for every refusal.

### Payments: proposed states, follow-up (not shipped by the revamp)

`[NOTE FOR UX]` FR-256 requires timeout-unknown, retry-blocked and fallback states, but NFR-030 freezes payment logic and the code has no timeout, no declined-versus-timeout distinction and no tappable fallback. Designed here as proposals so the epics can cost them; the revamp ships none of them: MA-30 and MA-17 keep the phases above, restyled, and each state below is `needs a logic change (follow-up)`. DESIGN's timeline defines the node styles (pending, active, unknown, blocked, success, failure) and leaves the time thresholds to this spine. PRD open question 8 (how MTN and Orange behave on timeout) is still open: every threshold below is an `[ASSUMPTION]` to be replaced by the verified value before anything ships. Rule that holds either way: a timeout is shown as **unknown**, never as failed, and never in red.

Reference clock, from the code: the existing "Still waiting" line appears at 45 s (`STILL_WAITING_MS` 45 000) and the safety-net poll runs every 5 s (`POLL_INTERVAL_MS` 5 000), alongside the realtime channel.

| Proposed state | Threshold `[ASSUMPTION]` | Tone | Design | Needs |
|---|---|---|---|---|
| Still waiting (exists) | 45 s after send, kept | neutral text under the timeline | One calm line, nothing else changes | Nothing, today's behaviour |
| Timeout, status unknown | 120 s after send, that is 75 s after the 45 s line and 24 poll ticks at 5 s | info, never danger and never the failure style | The active step becomes DESIGN's unknown node (info fill, question glyph) and reads "We haven't heard back from your operator". Body: "Your payment may still go through. Check your payment history before trying again." Link to History. The poll and realtime keep running, so a late confirmation still resolves the screen to Verified | Client threshold, an unknown status value |
| Retry blocked | 300 s after send (60 poll ticks), until the payment resolves or 10 min after send, whichever is first (the QA kit's late-confirmation test uses an 11 minute old payment, so the server already has a window of about that size; verify) | warning (DESIGN's blocked node, prohibit glyph) | "Pay" and "Try again" are replaced by "Check payment history" so the member cannot create a duplicate USSD prompt, including when they leave and reopen the screen inside the window. Re-enabled when the payment resolves or the window ends | Client guard on top of the server's payment_already_pending |
| Fallback to another method | Shown from the blocked state, and with Flagged | neutral (secondary button, not a status colour) | A "Pay at the front desk" button opening the existing front-desk info sheet. Mobile Money stays the only digital method (provider resolved server-side; the member never picks MTN or Orange) | A new action; no new payment path |
| Differentiated failure | When the reason arrives with the status | danger (a refusal; it keeps the recoverable wording) | Declined, insufficient funds, cancelled, operator error each get their own sentence, and each keeps Try again | A reason code from the payment function |
| Offline while waiting | The first poll that returns no answer (within 5 s of losing connection) | warning | Banner on the pending screen: "You're offline. We'll keep checking when you're back." The timeline keeps its current node | Surface the swallowed `fetchPaymentStatus` null |
| Success extras | On Verified | success | Renew success shows the new expiry date and a "View receipt" link to MA-14; pay-session shows "Use by" | Re-read after verify; receipt link needs only the payment id already held |

## Interaction Primitives

- **Tap** to act. No long-press anywhere (reserved for system text selection). **Swipe**: edge-swipe back on pushed routes (system); month swipe on the calendar grid; swipe-down on sheets and on a payment modal that is idle or finished. Every swipe has a visible equivalent (Back and Close controls, month chevrons, a Close button on every sheet). No swipe-to-delete: Delete on entries is an explicit row action with a confirm alert.
- **Pull to refresh** where it exists today (Home, History, Classes, Streak, Badges, Leaderboard, Calendar, Entries). It is never the only way: each of these screens also ends with an inline "Updated {time}. Refresh" row (`{components.button-tertiary}`) at the end of its scroll content and exposes a "Refresh" accessibility action `[ASSUMPTION]`. Adding pull to refresh to Profile, Notifications, MA-15 and MA-26 is presentational `[ASSUMPTION]`.
- **Back behaviour.**
  - Pushed routes: the back control and the system edge-swipe go back one level; the arrow mirrors in RTL and the swipe starts from the start edge.
  - Android hardware back follows the stack (predictive back is disabled today, unchanged).
  - **Intercepted, must not change:** MA-04 (back swallowed, swipe disabled); MA-20 (Android back equals "Keep going", swipe does nothing); MA-19 first-open notice (only the Back control and Android back exit, they record nothing; no swipe or scrim dismissal); MA-03 is reached by `replace` and is not returnable; MA-31 and MA-32 have no back.
  - Onboarding back from MA-05 returns to MA-02 because OTP used replace; kept as today. MA-27 has no visible back (as today); the system gesture still returns to MA-08 `[ASSUMPTION: visual consistency not worth a navigation change]`.
- **Validation timing (the one rule, applied to MA-02, MA-05, MA-27 and every sheet field).**
  - When: a field is validated when it loses focus after it has been edited, and when Continue or Save is tapped. Never per keystroke.
  - Error: appears under the field in the danger tone with an icon and words, is linked to the field (accessibility hint or value, and the platform's input error on Android), is announced, and stays until an edit makes the value valid.
  - Button state: Continue or Save is disabled only while a required field is empty (the label already says what is needed) or, where the only rule is "at least one value", disabled with a persistent helper line that says so. Once a value has been entered, the button is enabled; a tap with an invalid field does not submit: focus moves to the first invalid field and its error is announced.
  - OTP validates on the sixth digit (auto-submit as today).
- **Motion tokens** `{motion.duration-instant}` 100, `{motion.duration-quick}` 180, `{motion.duration-base}` 280, `{motion.duration-slow}` 480 ms, count-up `{motion.duration-count-up}` 700, pulse `{motion.duration-pulse}`, easing `{motion.ease-standard}`, `{motion.ease-enter}`, `{motion.ease-exit}` `[ASSUMPTION]`. Used for: count-up numerals, state crossfades, sheet slide, skeleton pulse, tab-content fade. Onboarding and pushed routes slide toward the end edge going forward (mirrored in RTL), sheets slide up, overlays and tab switches cross-fade. The celebration keeps its own precomputed motion plan (700 ms count-up, 400 ms fade and 0.96 scale, 150 ms reduced) because that plan is logic-frozen and tested.
- **Finite pulses.** No animation runs indefinitely (WCAG 2.2.2). The scanner brackets, the active timeline node and the at-risk cell outline each pulse at most three cycles or 5 s, whichever is first, then hold static; they re-arm on a state change (a new scan session, a new payment phase, a new focus). Under reduce motion they are static from the start.
- **Reduce motion** (the system setting, read before the first frame and subscribed to, so toggling while the app is open takes effect): slides and scales become opacity-only crossfades at `{motion.duration-quick}`; count-ups jump to the final value; skeleton pulse and every pulse above are static; the OTP shake becomes the static error line (and the proposed warning haptic). Existing haptics stay.
- **Reduce Transparency and Increase Contrast** (iOS), **high-contrast text and Remove animations** (Android): the tab bar is opaque `{colors.surface}` in every case (no blur, no glass) `[ASSUMPTION]`, so DESIGN's tab-bar contrast figures hold; any other blurred surface becomes opaque; hairlines move from `{colors.border}` to `{colors.border-strong}`; `{colors.text-tertiary}` text becomes `{colors.text-secondary}`; tertiary buttons gain an underline; Bold Text maps weights 400 and 500 to 600 and 700 (Tajawal 500 to 700).
- **Haptics (today; one proposed addition).** Verified in code: Warning on the offline-verify overlay and Error on the session-required overlay in Check In; goal save Light; pay-session Success and Error; milestone Success (also under reduce motion). Check-in success and denial and a wrong OTP code have no haptic today (the wrong code only shakes), which corrects the old spine's list. A Warning haptic on a wrong code is proposed `[ASSUMPTION]` so that the shake and its reduced-motion replacement both have a non-visual cue. A tick on first QR detection is proposed `[ASSUMPTION]` and joins follow-up item 7 if the story review finds it touches frozen check-in code. Nothing on tab switches, buttons or passive notices.
- **RTL gestures and motion.** Horizontal motion mirrors with layout direction. Calendar month swipe behaves like turning a page: next month = finger moves toward the start edge, previous = toward the end edge, so the physical swipe inverts in RTL, as does the side of the "next" chevron. Camera preview is never mirrored. Progress, rings and bars fill from the start edge.
- **Keyboard.** Forms scroll and keep the primary action reachable above the keyboard: on sign-in the stack at the foot lifts and the photo stays; on the sign-up steps the pill is pinned above the keyboard and the photo band is not drawn while it is up. MA-02 closes the keyboard on a successful Continue, and MA-03 takes focus 500 ms after it arrives, so the code boxes are never behind it (MA-30 and MA-17 are not covered). Inputs: `number-pad` for phone and OTP, `decimal-pad` for body fields. Autofill hints are `[ASSUMPTION]` additions with no logic change, because none exists today (`.working/verified-facts.md`): `textContentType="oneTimeCode"` and `autoComplete="sms-otp"` on the OTP field, `telephoneNumber` and `tel` on the phone field, `name` on MA-05. The hidden-input pattern and the digit filter stay.
- **Banned.** Carousels as navigation, confetti, sound, hero animation on cold open, engagement dots, countdown pressure, drag-to-reorder, custom tab bar, per-screen back affordances other than the two patterns above.
- **Language and direction change** (Profile, MA-01).
  - English to French (both left to right) applies immediately, no reload, saved to the account.
  - A direction change (to or from Arabic) opens a sheet: title "The app will restart", body names the new language, buttons "Restart now" and "Cancel". Blocked with a neutral line while a payment is in flight (`needs a logic change (revamp)`). After the restart the member lands where they were (Profile; the session survives).
  - Surviving a restart during onboarding is FR-263 and `needs a logic change (revamp)`: the member returns to the step they left with entries restored, including the entered code, and no "welcome back" text. **Fallback if the item slips:** onboarding offers no language control after MA-01, so a direction change can happen only when nothing has been entered (Flow 19).
- **Theme change.** Applies at once, no restart, one frame cross-fade `{motion.duration-quick}`. Options: System (default), Light, Dark. The native splash and the share image do not follow the theme (Responsive & Platform).

## Accessibility Floor

Behavioural. Visual contrast and the computed ratios live in `DESIGN.md`.

- **Standard.** WCAG 2.2 AA (NFR-031): text at least 4.5:1, UI components at least 3:1, in both themes and with any gym accent after adjustment. Colour is never the only signal. Deliberate, owner-visible deviations:

  | Criterion | Deviation | Mitigation |
  |---|---|---|
  | 1.3.4 Orientation | Portrait only (Foundation) | Check In and onboarding are portrait tasks |
  | 1.4.4 Resize text | Numerals cap at 130%; tab labels cap at the platform's largest accessibility size; the uppercase headlines of MA-04 and the sign-up steps cap at 140% (owner, 2026-12-04, passed on the phone) | Numeral fit rule (DESIGN.Typography); tab icons carry meaning; label budget below; the capped headlines are already large, and everything under them scales in full |
  | 1.4.4 and 2.5.8 | Calendar cells fall under 44 below 360 pt wide (and keep a 44 hit area on Android) | 24 pt minimum holds; above 130% font scale the grid becomes a list; day detail |
  | 2.1.1 Keyboard, assistive-tech parity | Check In has no non-camera path | Scanner labels and announcements ship; a non-visual alternative is follow-up item 7 |
  | 14 sp essential floor | Not met at the default text size (body 13, secondary 12, label 11; smallest step 11); tab labels at 12 | The Extra large step restores the floor; the system font scale applies on top; icon plus accessibility label on every tab |

- **Roles, labels and states** (every interactive element has a role, a label and a state).

  | Element | Rule |
  |---|---|
  | Screen title, section header, sheet title | `header`; focus lands on the screen title after navigation and on the headline after the celebration appears |
  | Standalone text action | `button` (or `link` when it leaves the app) |
  | Segmented control, option-row, goal option, tile | Options are `radio` (segmented: `tab` with selected state) with "1 of 3"; the group is labelled by the question |
  | Switch | The native `switch` value; the label is the setting name only |
  | Streak and week card (MA-24) | One button whose label is the week's sentence (with the at-risk sentence when it shows) and whose hint says it opens the calendar |
  | Step progress | One `progressbar` with min, max, now and the step label |
  | Calendar cell | One full sentence ("Monday 12 October, visited"; also today, at risk with hours left, saved by a Shield, pending sync, milestone, future); the month's summary sentence comes first in focus order; never "12/10" |
  | Leaderboard row | One element ("Rank 4, Chantal N., 11 visits") |
  | Weight chart, stamp row, stat rings, week bars | Decorative with one sentence ("Weight 72.4 kg, down 1.1 kg since the start, 6 entries"; "4 of 8 stamps"); the entries list is the equivalent; points are not separate stops |
  | Timeline step | Label is the step title plus its state word ("Request sent, done"; "Approve on your phone, waiting for you"; "Confirmed, not yet"); the follow-up states add "result unknown" and "blocked" |
  | OTP field | One field labelled "Verification code, 6 digits" exposing its value; the six boxes are hidden from assistive tech |
  | Glyphs beside words (chip icon, row icon, notification type, occupancy segments, gym logo beside its name, avatar beside a name, flag emoji in the country picker) | Hidden from assistive tech; the word carries the meaning. Progress photos are labelled by their date |
  | Mixed-script strings | `accessibilityLanguage` per language row and per gym-authored string where the script is known (iOS); best effort on Android |

- **Announcements and focus.** On iOS there are no live regions, so announcements use `AccessibilityInfo.announceForAccessibility` and focus moves with `setAccessibilityFocus`; on Android `accessibilityLiveRegion` is used. They apply to: a result overlay arriving (focus to its title), a payment phase change (request sent, still waiting, confirmed, not approved), a form error (focus to the first invalid field), a sheet opening or closing (focus rules in Sheets and Notices, Shared sheet behaviour). Overlays and sheets are modal: `accessibilityViewIsModal` on iOS, background hidden from TalkBack. The at-risk hint is polite, never `alert`. Language switch re-announces the title. Tab labels come from the same catalog as everything else.
- **Spoken forms.** A formatter produces the spoken label of every numeral, unit and countdown per locale: "12 weeks in a row", "25,000 francs CFA", "4 minutes 59 seconds", "72.4 kilograms", "Rank 4 of 12". A count-up numeral carries a static label with its final value, so intermediate values are never announced. The MA-04 lockout is announced once at the start and once at expiry, never each second.
- **Check In without sight (MA-10).** What ships in the revamp: the camera container is labelled "Camera. Point your phone at the QR code at the gym entrance."; "Scanning" is announced when the camera starts; "Move closer" (the 15 s nudge), "Code not recognised, try again" (wrong QR) and "Checked in" are announced as live messages; the permission-denied and camera-unavailable faces carry labels; the whole camera frame is decoded (the 220 pt target is a visual guide, verified), so a member does not have to centre the code; with a screen reader on, the success overlay does not auto-dismiss at 2.5 s (tap to dismiss, or at least 5 s) and focus moves to its title. The instruction line also names the front desk as the alternative `[ASSUMPTION: copy]`. What does not ship: a non-camera way to check in (follow-up item 7). `[NOTE FOR UX]` The old claim that every flow is completable with a screen reader is narrowed: every flow is, except scanning the QR without being able to aim the phone.
- **Focus.** Every focusable element shows (not yet met by the goal row, the goal hint and the Streak block button on MA-24, `deferred-work.md`) a 2 pt ring in `{colors.text-primary}` with a 2 pt offset (DESIGN's focus-ring spec; 14.33:1 or better on every surface in both themes, computed; drawn inside a control whose container clips, and in `on-accent` or `scanner-text` where it sits on the accent or on a photo). It is never the accent, because the accent is the primary button's fill; selection is a different treatment (fill or wash plus a check glyph), so focus and selection are distinguishable. Focus order follows layout direction: in RTL it runs start to end, right to left, and sections and rows are in the same order as the visual order.
- **Text size floor.** At the Extra large step essential text is at least 14 sp: status words, coach and capacity on Classes, "plan · method" and amounts on History, notification time, error and helper lines that carry an instruction, chip words, `{typography.body-small}` and `{typography.label}` are 14, `{typography.body}` is 16. At the default step they are smaller (`DESIGN.md.Typography`, Text size): an owner decision of 2026-12-04 that the PRD still has to take in. `{typography.caption}` (12) is for non-essential meta only. `{typography.tab-label}` (12) is the one exception at every step. Arabic essential-text sizes follow DESIGN's `-ar` set.
- **Font scale (WCAG 1.4.4).** Essential text must stay usable at 200% with the layout growing rather than clipping.
  - Test matrix: iOS accessibility size AX2 (about 195%), Android font scale 200% with Display size largest (effective width about 290 dp), plus a 280 dp width, on Home, Check In, Classes, Streak, Profile, Renew, Pay for session and MA-03.
  - Pass: no clipped, overlapping or ellipsised essential text, and every action reachable by scrolling.
  - Controls: heights are minimums (`minHeight`) and labels wrap, so buttons, inputs, chips and segmented labels grow; rows wrap.
  - Segmented control: stacks vertically as radio rows above 130%.
  - Goal pills: wrap to two rows.
  - Photo cards: the height is a minimum, so the card grows with its words.
  - Profile stat rings: stack in one column above 130%.
  - Sign-up choice cards: the glyph moves above the words at large text; goal tiles go one per row.
  - Numerals: cap at 130% and follow the one fit rule in `DESIGN.Typography` (a payment amount stays on one line and never splits at a digit group).
  - Calendar grid: becomes the list of the month's visit days above 130%.
  - Arabic: line heights are 1.15 times larger and are minimums, so the fallback font (Noto Naskh) can differ.
  - Tab labels: capped at the platform's largest accessibility size and budgeted at 8 Latin or 7 Arabic characters per tab (check "Check In", "Classes", "Streak", "Cours", "Flamme" and the Arabic labels at 200% on a 360 dp Android bar `[ASSUMPTION]`).
- **Truncation.** Essential facts wrap and are never ellipsised (status, dates, amounts, class time, coach, capacity). Gym-authored text that is not essential (a class description, a plan note) may ellipsise at two lines with the full text in the row detail. Chips and segmented labels wrap or stack.
- **Touch targets.** One rule: the hit area is the larger of the visual size and 44 pt on iOS or 48 dp on Android (`{spacing.touch-min}`, `{spacing.touch-min-android}`), applied with a hit-slop to every control, with at least 8 pt between adjacent targets. It includes today's offenders: class Book and Cancel (about 28 high), the entries back control, the awaiting-registration links, close glyphs and the weight-chart points (nearest point). The recorded exception on both platforms is the calendar cell: a 44 hit area with a 3 pt gap, and below 360 pt wide the cells shrink under 44 (24 pt minimum, WCAG 2.5.8 holds).
- **Gestures.** No action is gesture-only. Swipes and pull to refresh have the visible equivalents listed in Interaction Primitives; photo pick has a button; every sheet has a Close control and a dismiss action (Sheets and Notices); MA-23's grabber is labelled "Close, drag handle".
- **Timeouts.** Toast duration and the banner rule are in Component Patterns ({components.toast}). The success overlay is tap-to-dismiss or at least 5 s with a screen reader. The payment waiting screen has no member-side time limit (the 45 s line is a hint).
- **Reduce motion, Reduce Transparency, Increase Contrast.** As in Interaction Primitives. Nothing flashes more than once a second, including the skeleton (full cycle at least 1000 ms).
- **Contrast with the gym accent.** The accent is checked against the active theme's background and surface for text, strokes and progress fills, and adjusted when it fails (the existing `getContrastTextColor` only picks text on accent; the background check is `needs a logic change (revamp)` in `color-contrast.ts`). Tested with one very pale and one very dark gym colour in each theme (FR-260). `{colors.text-tertiary}` never carries an essential fact.
- **Camera screen colours.** On MA-10 the title, close glyph and status bar use `{colors.scanner-text}` and a light status-bar style in both themes, over a `{colors.scanner-scrim}` band (65% black): computed white on that band over a white camera frame is 7.00:1, so the 4.5:1 floor holds. (A 40% black band computes to 2.85:1 and is not used.)
- **RTL and bidi.**
  - Layout uses logical start and end only. Directional glyphs mirror and the rest do not, per `DESIGN.md.Components` (Icons).
  - Phone numbers, masked phone, OTP, FCFA amounts, times, countdowns, units (kg, cm), references, emails and dates with Western digits sit in an LTR isolate, applied per text node by the formatter or component, not per screen.
  - Gym-authored and member-authored text (gym, plan and class names, member names, leaderboard labels like "Chantal N.") is shown as written with first-strong direction (`writingDirection: 'auto'` or a first-strong isolate), aligned to the start of its own direction; it is never forced LTR.
  - Inputs holding LTR content (phone, OTP, numeric body fields, reference) are laid out LTR and aligned to their own text start inside an RTL screen; name fields follow first-strong direction.
  - Mixed strings are single ICU messages; no concatenation of translated and untranslated parts.
- **Western digits.** Arabic formats with Latin numbering for numbers, dates, times, counts, prices and ranks, in the app and in notification text rendered in-app (server text is FR-270). Dates pin the Latin numbering system and the Gregorian calendar `[ASSUMPTION]`. Known risks to verify on a device, because the app does not format them: the number pad on a phone with an Arabic keyboard, an OS date picker if one is ever used, the share-sheet preview, and permission dialogs. Each is a pass or fail line in Flow 23. The native Arabic reader signs off numerals as well as strings.
- **FCFA formatting.** One formatter: integer, no decimals, grouped per locale, suffix "FCFA", the whole amount in one LTR isolate. The Latin "FCFA" inside an Arabic sentence is a recorded owner decision `[ASSUMPTION]`.
- **Keyboard and switch access.** Every flow is completable with the platform's screen reader and switch access except non-visual scanning at Check In (above). Switch Access and a hardware keyboard reach every control, in the order stated under Focus.

## Key Flows

Named-protagonist journeys. Flow numbers 1, 2, 3, 8, 12, 16 mirror the old spine, and their old journey IDs are written "legacy UJ-n" so they do not collide with the PRD's UJ-1 to UJ-3; flows 19 to 24 are new `[ASSUMPTION]`. PRD journeys map as: UJ-1 to Flow 24 (with Flow 22 for its offline edge), UJ-2 to Flow 19, UJ-3 to Flow 23.

### Flow 1 — Kwame's First Check-In (legacy UJ-1; mirrored)

Kwame, French phone, mid-range Android, gets an SMS invite from his gym.
1. Installs and opens. MA-01 shows Français pre-highlighted; he taps it.
2. MA-02: +237 default, types his number. MA-03: the code autofills (a hint added by the revamp, none exists today) and auto-submits on the sixth digit.
3. MA-05 name, MA-06 goal, MA-07 experience, MA-08 plan, "Confirm and start". MA-27 he skips.
4. MA-09 Home, light theme because his phone is light. Header shows his gym's logo and name; accent is the gym's.
5. He taps Check In (MA-10), scans the gym's QR at the door.
6. **Climax:** scan to green "Checked in" in under 2 seconds, no paperwork, works the first time.

Failure: gym charges a registration fee and staff have not settled it: after OTP Kwame lands on MA-31 with "Check again", never on profile. Wrong QR: amber overlay with "Try again".

### Flow 2 — Amara's Grace Period (legacy UJ-2a; mirrored)

Amara, expired yesterday, still inside grace, arrives at the door.
1. MA-09 status chip is warning-toned with a warning icon: "You can still check in". Hero shows the days.
2. She scans at the door. Overlay is green, "Checked in".
3. **Climax:** 45 seconds at the door; Amara never knows anything was wrong, and the money is collected at the desk.

Variant: Renew is the primary action when Mobile Money is connected.

Failure: Renew is unavailable (Mobile Money not connected): the primary action is "See front desk", which opens the front-desk info sheet, and check-in still works for the whole grace window.

### Flow 3 — Amara Returns Expired (legacy UJ-2b; mirrored)

1. MA-09 status chip is red (danger), "See front desk to renew"; the primary action reads "See front desk" and opens the front-desk info sheet; the Check In tab is still navigable.
2. At the door, MA-10 shows the red "Access denied" overlay, not auto-dismissing, with "See front desk".
3. **Climax:** the system catches Amara at the door, not in an audit three days later.

### Flow 8 — Amara Tracks Her Progress (legacy UJ-7; mirrored)

1. Rest-day evening, Profile, Progress (MA-15). Weight line is the hero; delta is never red.
2. "Log" opens the sheet; she adds weight and a photo.
3. The photo appears in the grid with a lock badge.
4. **Climax:** the photo is private by default; nobody, not even her coach, sees it until she flips "Share with coach" on MA-29.

Failure: offline, "Save entry" queues the entry, the sheet closes and MA-15 shows "Some entries haven't synced yet"; a photo that fails to upload shows its inline line in the sheet and the typed values stay.

### Flow 12 — Ange Pays Per Session (legacy UJ-11; mirrored)

Ange, guest at a charging gym, forgot to pay.
1. MA-10 scan returns the "Pay for your session" overlay in the action-required tone (never danger; the old spine painted it info blue, see Status semantics).
2. "Pay now" opens MA-17: price hero, her phone prefilled. She confirms.
3. Pending timeline; she switches to her MoMo app, approves, comes back. MA-17 shows "Paid session confirmed".
4. "Scan now" replaces to MA-10; she scans again.
5. **Climax:** the forgotten-payment Thursday costs one extra scan and the gym nothing; the app never pretended she was checked in.

Offline variant: overlay reads "Check-in saved. Your session will be verified" with an hourglass, info tone, non-dismissing, warning haptic; not green.

### Flow 16 — Mireille Keeps Her Week (legacy UJ-15; mirrored)

1. Saturday evening. MA-24: streak numeral is the hero, the week bars show 2 of 3 visits.
2. A single calm reminder arrives; the today cell is amber with the hours left.
3. She goes, scans, the third week bar fills, the cell turns lit. Her 30th visit triggers MA-20 over Home once.
4. **Climax:** one calm reminder, one amber cell with hours left; she goes because the week she built is worth protecting, not because anything scolded her.

Failure: the week is not met. Nothing scolds: the week card keeps its count and no "streak lost" line appears; a held Shield saves the week quietly with a notice on MA-24, and with no Shield the comeback card shows a goal and no blame.

### Flow 19 — Omar's Arabic First Install (PRD UJ-2, "An Arabic-speaking member uses the whole app in Arabic")

Omar, Arabic phone, dark theme, first install, gym with no registration fee.
1. MA-01: his device locale pre-highlights العربية (`needs a logic change (revamp)`: device detection maps `ar`). He taps it.
2. Because the layout direction changes, a sheet says the app will restart; he confirms. The app relaunches already right to left, with Arabic stored, and lands on MA-02 (FR-263, `needs a logic change (revamp)`). Fallback if that item slips: it relaunches on MA-01 with Arabic preselected and he taps once more; nothing is lost because nothing has been entered yet.
3. MA-02 phone: the field stays left to right inside the mirrored screen; MA-03 OTP boxes stay left to right, because a code is read and pasted as numerals.
4. MA-05 to MA-08 mirrored; progress fills from the start edge; the back arrow mirrors; plan price reads "25,000 FCFA" in one unbroken run.
5. MA-09 Home: gym logo at the start edge, bell at the end, tab bar mirrored; Classes: books one; Streak: calendar with Monday at the start edge (the week starts on Monday in every locale, see MA-24).
6. Later, in Profile, Omar switches language: the restart sheet appears, and the restart is blocked while a payment is in flight (`needs a logic change (revamp)`).
7. FR-263 asks that onboarding progress and an entered code survive a restart; the onboarding persistence item delivers it (`needs a logic change (revamp)`); the fallback is in Interaction Primitives (Language and direction change).
8. **Climax:** every screen reads right to left, directional icons are mirrored, numbers and the Latin gym name display correctly, and Omar never meets a left-to-right screen.

Failure: if the stored language is lost, the step 2 fallback applies.

### Flow 20 — Amina Switches Theme (FR-259 and FR-260; no PRD journey)

Amina, French, light device theme, gym accent deep green.
1. Opens the app: follows the device, light. Gym green shows only on primary actions, selection, and the ring.
2. Profile, Appearance: picks Dark.
3. The whole screen cross-fades to dark in one beat; the green is lightened automatically for text and controls so it stays legible; status colours keep their meaning.
4. **Climax:** the gym's accent is recognisable in both themes and never turns a screen unreadable.

Edge: a very pale gym colour is darkened in light theme for text and controls; a very dark one is lightened in dark theme. Per-gym colour never touches status chips.

Failure: if the stored preference cannot be read, the app follows the device theme and the member can pick again.

### Flow 21 — Esther's Mobile-Money Renewal With Approval Elsewhere (new; the phases that exist today)

Esther, MTN, grace period, switches app to approve.
1. MA-09: Renew. MA-30 shows the amount hero and her prefilled phone; she taps "Pay 25 000 FCFA".
2. The timeline appears: "Request sent" is done and "Approve on your phone" is active: "Request sent. Approve the payment on your phone. You can leave this screen; the payment continues."
3. She opens her MoMo app, approves; the realtime update and the 5 s poll both stand ready.
4. Case A, success: she returns, MA-30 shows the complete timeline, "Renewal complete", Done.
5. Case B, not approved: the provider refuses or flags the payment: step 2 turns to the danger failure node and the screen says "This payment wasn't approved. You can try again."; Try again returns to Idle.
6. Case C, slow operator: after 45 s one calm line, "Still waiting for confirmation. This can take a minute.", appears and nothing else changes; realtime and the poll keep running, so a late approval resolves the screen to "Renewal complete".
7. **Climax:** Esther leaves the screen to approve and comes back to find the payment resolved by itself, with no second prompt to send.

Follow-up variant (not shipped by the revamp): past a proposed threshold the active step becomes the unknown node, "We haven't heard back from your operator", and Try again is replaced by "Check payment history" (Payments, proposed states).

### Flow 22 — Didier Checks In at a Door With No Signal (new)

Didier, subscriber, basement gym, no data.
1. He opens MA-10; camera and QR decode work offline. A warning banner reads "You're offline. Check-in still works."
2. He scans. Overlay is green, "Checked in, 8:14 AM, Syncing".
3. Home later shows "Offline check-in pending sync" until signal returns; calendar shows today's cell dashed.
4. **Climax:** the door never waits for the network; if the sync later denies the visit, a dismissible notice says it wasn't counted, and a denial is never silent.

Variant: an offline scan by a charged guest shows the info-tone overlay with the hourglass, not green.

### Flow 23 — The Owner Reviews Every Screen on a Device (PRD UJ-3, "The owner reviews the app on a real device"; FR-269; new)

The platform owner, one real phone (iOS or Android), the local stack and the existing QA kits (names below), signs off or lists failing screens. The PRD walk for UJ-3 uses English and French; this flow walks three languages because FR-269 names Arabic.

1. **Set the grid.** Two themes (Light, Dark, set from Profile, Appearance) times three languages (English, French, Arabic, set from Profile or the device) is six walks. Each walk visits all 31 routes in IA order (onboarding, gates, five tabs, pushed and modal screens). One walk sets theme and language once, so it is six sittings, not 186 separate setups. The Arabic walks include the restart sheet.
2. **Walk a route.** For each route the checklist (one row per route, one column per walk) records pass or fail with a note. A screen fails if it still reads as the same pattern as another screen, or if it breaks parity, contrast or right-to-left layout (FR-269). At most three review rounds per screen before the design is revisited.
3. **Reach the hard states** with the setups below. A state that cannot be reached on a device today is reviewed against this spine's text and marked "deferred" on the checklist, not silently skipped.
4. **Extra checks per walk.** A very pale and a very dark gym colour in each theme (change the gym colour in the dashboard Settings, FR-260); the Western digit risks listed under Accessibility Floor (Arabic number pad, permission dialogs, share-sheet preview); the font-scale matrix in the Accessibility Floor; a VoiceOver and a TalkBack pass of Check In (labels, announcements, overlay focus) and of the OTP field; the native Arabic reader signs off numerals as well as strings.
5. **Climax:** no screen looks like the one before it with different text.
6. **Resolution:** the owner signs off, or lists the failing routes with the walk (theme and language) where each failed.

Failure: a state that cannot be reached on a device is marked "deferred", never skipped; a screen that fails three review rounds returns to design.

How to reach each state (reference, not contract: setups help the walk, the rules are above). Kits are named as they exist in the repository (`scripts/`); local Supabase only, never production. Where no kit covers a state this is said, and the extra setup is an `[ASSUMPTION]`.

| State to review | Screens | Setup |
|---|---|---|
| Fresh onboarding (language to plan, body profile) | MA-01 to MA-08, MA-27 | Add a member from the dashboard (Members, Add member) and sign in with that phone number and the local OTP shown in the kit READMEs (`123456`); the existing kits seed members who are already onboarded `[ASSUMPTION]`. Re-running a seed deletes the QA gym and leaves the phone session stale: sign out and in again |
| Wrong code, resend, lockout | MA-03, MA-04 | Enter any code other than the local OTP for the error; request a resend three times for one number for the 5-minute lockout |
| Awaiting registration | MA-31 | `scripts/epic18-qa/seed.mjs`, then sign in as the member "Awaiting Mobile" (`+237 699000001`). Collecting or waiving the fee from the dashboard (Members) clears the gate on the next "Check again" |
| Gym suspended | MA-32 | No kit has a member in a suspended gym. `scripts/epic23-qa/seed.mjs` creates a gym already inserted as suspended (a later status update on an existing gym is silently reverted, so it has to be suspended at insert) but only with staff accounts. Add one member to that gym `[ASSUMPTION: small addition to a kit]` and sign in as them |
| Active, expiring, grace, expired, no plan | MA-09, MA-10, MA-13, MA-30 | `scripts/epic19-qa/state.mjs expired` gives the expired member. Expiring and grace are not scripted: assign a plan with a short end date from the dashboard, or set the end date on the local database `[ASSUMPTION]` |
| Guest and session states: none, paid, used, lapsed, exempt | MA-09, MA-10, MA-17, MA-14 | `scripts/epic19-qa/state.mjs none`, `paid`, `used`, `lapsed`, `exempt` (then scan the gym QR shown on the dashboard Settings page) |
| Payment waiting, still waiting, verified, not approved | MA-30, MA-17 | `scripts/epic19-qa/fake-tara.mjs` (fake provider with an Approve and Decline page on port 4010) or `scripts/epic19-qa/tara.mjs success` and `failed`. Leave a payment unanswered for 45 s to see "Still waiting" |
| Payment unknown, retry blocked, fallback, differentiated failure | MA-30, MA-17 | Not reachable: `needs a logic change (follow-up)`. Review against the Payments section and mark deferred |
| Check-in results: success, already in, expired, session required, wrong QR | MA-10 | Scan the dashboard Settings QR in each member state above; a QR from another gym or any other code gives the wrong-QR overlay. `scripts/epic30-31-qa/checkin.mjs` records a real check-in without the camera |
| Offline: check-in, banners, cached screens | MA-09, MA-10, MA-16, MA-18, MA-19, MA-21, MA-26 | Airplane mode on the phone (the engagement README lists the expected offline sentences per screen); reopen the app offline for the cold-start face |
| Error faces | any list screen | Airplane mode, then pull to refresh a screen that has never loaded; or stop the local API |
| Empty states | MA-11, MA-15, MA-16, MA-21, MA-25 | A brand-new member (new account above, or `scripts/epic30-31-qa/state.mjs new A`); a gym with no scheduled classes for the Classes empty state |
| Streak, ring, at-risk, Shield, comeback, badges, leaderboard variants, celebration | MA-09, MA-12, MA-18 to MA-21, MA-24, MA-20 | `scripts/epic30-31-qa/state.mjs --list` shows every persona; `epoch.mjs off` for the dark gate, `board.mjs full`, `two`, `none` for the leaderboard, `state.mjs milestone6 A` then `checkin.mjs A` for the 7-visit celebration. Run `teardown.mjs` before any CI run |
| Session expired | MA-01 and the banner | Re-run a seed so the phone's session goes stale, then act in the app `[ASSUMPTION]`; if the redirect does not appear, record it on the "Unverified existing behaviour" list |
| Permission denied | MA-10, MA-05, MA-12, MA-15 | Deny camera or photos in the OS settings, reopen the screen |

### Flow 24 — Amina Checks In on the Way Into the Gym (PRD UJ-1, "A member opens the app on the way into the gym"; new)

Amina, French, light device theme, mid-range Android on 4G, gym colour deep green, signed in with an active subscription.
1. She opens the app. The native splash (one launch-safe dark in both themes) is held with its mark until session, gym status and onboarding state resolve (Launch resolve), then it cross-fades to Home in the light theme, with no blank frame.
2. MA-09 Home: the hero's first item is the status chip (success, "Actif"), then her plan line and the dominant numeral, her streak in weeks (or the days left when she has no streak yet), and the one primary action, "Check in" on the gym's green, adjusted automatically so its label stays legible in light. The green appears only on primary actions, selection (the selected tab) and progress (the ring); nothing else on the screen takes it.
3. She taps "Check in". MA-10 opens: the camera viewfinder is the dominant element and stays dark in the light theme (camera tokens do not follow the theme).
4. She scans the gym's static QR at the entrance. The overlay is green, "Checked in" with the time, and dismisses itself after 2.5 s; the app never shows her a QR.
5. **Climax:** one clear element on Home was the thing she came for, and the gym's accent was recognisable without any screen turning unreadable.
6. **Resolution:** back on Home her streak has updated (the numeral counts up once on first appearance).

Failure: a wrong QR gives the warning overlay with "Try again"; an expired membership gives the red denial (Flow 3).

Edge case: no signal at the door. The offline check-in behaves as NFR-006 requires, in the new look: see Flow 22 (green "Checked in, Syncing" for a subscriber, the info-tone hourglass overlay for a charged guest).

Variants by status: expiring or grace puts Renew (when Mobile Money is connected) as the hero action and keeps a quieter "Check in" with "You can still check in" for grace; expired replaces Check in with "See front desk" (Flow 3).

## Responsive & Platform

| Topic | iOS | Android |
|---|---|---|
| Tab bar | UITabBar through native tabs; selected icon uses the Fill variant; every selected-state colour is `{components.tab-bar}` in DESIGN and this spine adds none. The bar is opaque `{colors.surface}`: iOS 26 glass and `minimizeBehavior` are not used `[ASSUMPTION]`, so the computed contrast figures hold. | Material bottom navigation; the selected indicator and the selected icon and label colours are DESIGN's tab-bar spec; label visibility set so all five labels show. `[NOTE FOR UX]` The old spine said "no indicator bar"; the Android native bar always draws one, so the old line is relaxed. Label size is the native bar's own (declared exception to the text floor). |
| Tab icons | PNG template exports from the same Phosphor set for all five tabs (not SF Symbols), supplied as a Regular and Fill pair. | Same PNG templates `[ASSUMPTION]`; drawable swap is possible per state. |
| Tab content | The native bar does not inset content; the screen frame reserves the inset (iOS about 50, Android about 80 today; confirm per device). | Same. |
| Back | System edge swipe from the start edge. | Hardware and gesture back follow the stack; intercepted routes are listed in Interaction Primitives. |
| Sheets and modals | Page and form sheets with grabber (goal at a 60% detent). | Same via router presentation; Android back dismisses. |
| Photo pick | `ActionSheetIOS` (documented crash fix, keep). | `Alert` with Take Photo, Choose from Library. |
| Share | OS share sheet anchored to the button on iPad. | OS share sheet. |
| Haptics | Taptic generator via expo-haptics. | Vibration fallback; same call sites. |
| Status bar | Style follows the theme; on MA-10 it is light in both themes. | Same; adaptive icon background follows the brand mark. |
| Permissions | Camera, photos strings shown by the OS; `app.json` strings localised (EN, FR, AR) `[ASSUMPTION]`. | Same. |
| Layout direction | Needs `supportsRTL` and supported locales declared; native build. | Same; `forceRTL` and relaunch. |
| Fonts | Poppins (loaded under the Barlow family names), Barlow numerals and Tajawal, embedded or loaded at runtime; Arabic falls back to SF Arabic if Tajawal fails. | Falls back to Noto Naskh; verify weight rendering on device. |

**Tab bar limits (what the native bar will not do).** Allowed: icon swap, label text and style, bar background, selected tint, badge, blur. Not allowed: custom shape, floating or centre-raised button (so Check In cannot be a raised scan button), per-tab React components, per-gym animated indicator on iOS. Five tabs is the cap of the Android bar. Streak is never hidden (a hidden native tab cannot be navigated to and remounts the navigator).

**Home tab status dot: follow-up, not shipped.** No badge appears on any tab. The old MA-09 rule (a dot when expired or expiring) is not implemented today and feeding status to the tab layout is `needs a logic change (follow-up)`. DESIGN's tab-bar badge tokens are reserved for that follow-up.

**Width and size.** Designed at under 360, 360 to 430, and over 600 pt; above 600 content is centred and capped at 480. The font-scale matrix adds a 280 dp effective width. No landscape (Foundation, recorded exception).

**Themes.** The splash and app icon are on-brand in one launch-safe dark colour in both themes (DESIGN, Gate and launch); a dark and light split is an option `[ASSUMPTION]` needing a second splash variant in the native config. A member on a light device sees a dark splash and then a cross-fade into the light Home. The share image stays fixed dark so it looks the same wherever it is posted. Status bar and keyboard follow the theme, except on MA-10 and on the always-dark sign-in, lockout and sign-up screens (light status bar).

**Imagery (FR-266).** The list and treatments are `DESIGN.md.Imagery`: one brand mark, seven bundled photographs (the Ladder look; five show people with no model release on record and must be cleared or replaced before merge or a store build) and up to two duotone stock images (Classes empty state MA-16, Progress photos empty state MA-15; none is bundled; the celebration backdrop MA-20 is the `sprint` photo since 2026-12-06). Photography as structure goes past FR-266; the amendment is listed in `deferred-work.md`.

## Inspiration & Anti-patterns

- **Lifted from the competitor and reference set.** The one dominant element per screen and the large numeral as the streak hero (Strava, Hevy, Ladder profile strips and streak numerals). Day-grouped schedules with a clear day header (class apps in the Mobbin pass). Identity at top, a stat strip of three numerals, then grouped lists (Hevy, Strava, Ladder, Sweatcoin; the Gymnation kit in `ux-gym_os-2026-07-04/imports/` informs the same shape). Single-question onboarding steps with one primary action and progress above (the research-references onboarding set).
- **Lifted from Mobbin pass 2** (`.working/references-mobbin-2.md`). MoonPay order status for payments: amount as the headline, a vertical three-step timeline, and "You can safely close this screen." Shell "Authorizing" for the single-line expectation-setting paragraph. talabat for Arabic: fully mirrored layout, heavy Arabic headings, Latin brand names kept unmirrored inside Arabic text, Western digits in prices and ratings, carousels starting from the end edge. Only one Arabic reference was found; onboarding and notification Arabic are not covered.
- **Rejected: "do not close this window" (Deliveroo, Klarna).** Mobile money requires the member to leave to approve, so the copy must say the opposite.
- **Rejected: membership pass with member QR (Nike Run Club, lululemon, CLEAR).** The gym owns the QR; the member scans. The viewfinder is the dominant element.
- **Photography-led screens: rejected on 2026-11-28, adopted on 2026-12-04** in the screens named above, by the owner after the phone pass. The concern stands (the app is white-label, so one set of photos serves every gym).
- **Rejected: streak loss language, shame and streak sharing.** Sharing of streaks is a PRD non-goal (`[NOTE FOR PM]` already logged there).
- **AI-made tells to avoid** (the owner's complaint, FR-254). The revamp changes layout archetypes per screen so no screen reads as the previous one with different text. The tells:
  - the same bordered card with the same icon chip on every list;
  - every row has an icon in a tinted square;
  - heavy uppercase on every title;
  - one accent-filled pill per card (the Ladder screens have one pill button per screen);
  - symmetric three-equal-button action rows;
  - gradient hero and glow;
  - emoji as icons (⚠ 🔒 ✓ ⏸);
  - a coloured box around every block of text;
  - two sizes of text used across the whole app;
  - centred layouts everywhere;
  - hover-style emphasis with no hierarchy.
- **Cards** survive only where a self-contained unit helps (plan card on onboarding, rewards). Lists are divided rows with section headers. `[NOTE FOR UX]` The celebration is full-bleed with no card; the old spine put one r24 card on `surface` there, so this is a change for the owner to confirm on device, not a carry-over.

## Per-screen Specs

One block per route, in IA order, in the same labelled lines: Archetype, Dominant, Sections (in order), Actions, States, RTL, Must not break, and Logic and notes where a screen has any.
- "Dominant" is the single element visibly larger or heavier than everything else (FR-254).
- Archetype names are the ones in `DESIGN.md.Layout & Spacing`: Hero and stack, Scanner, Day strip and divided list, Numeral hero, Identity, stat strip, grouped list, Single-question step, Amount and status timeline, Language choice, Glyph grid, Levels, Summary, Divided list with summary line, Weight line, Badge shelf, Celebration full-bleed, Gate, Photo viewer.
- In a Sections line a semicolon separates blocks (`{spacing.section-gap}` apart) and a comma separates items inside one block.
- Every choice is `[ASSUMPTION]` unless it restates code or PRD fact.
- "Must not break" lists logic-frozen behaviour (Screen Migration Notes).
- Offline and suspended cells for every screen are in the State Patterns table. Dates and times follow "Date and time patterns" in Voice and Tone.
- **Header bar (2026-12-04).** The tabs Home, Classes, Streak and Profile and every pushed or modal screen below draw `{components.header-bar}`. Where a block says "Back; title" or "Close", that is this bar; where it names the title at `{typography.headline}` as dominant, the title is now in the bar at `{typography.heading}` and the summary line stays under it. MA-10, MA-23 and the gates keep their own tops.

**FR-253 coverage.**

| Group | Screens | Rule |
|---|---|---|
| Numeral-led | MA-04, MA-08, MA-09 (member states that carry a numeral), MA-14, MA-15, MA-17, MA-18, MA-19, MA-20, MA-24, MA-30 | Meet "at least twice body" outright: hero numeral 3 times, display numeral 4.5 times, celebration numeral 6 times |
| Title-led | MA-01, MA-02, MA-03, MA-05, MA-06, MA-07, MA-09 (states without a numeral), MA-11, MA-12, MA-13, MA-16, MA-21, MA-23, MA-25, MA-26, MA-27, MA-28, MA-31, MA-32 | No honest numeral, so the title or dominant sentence is `{typography.headline}` (32, exactly twice body) |
| Control-dominant (a subset of title-led) | MA-02, MA-03, MA-05, MA-06, MA-07, MA-23 | The FR-253 type is the title above the control |
| Other dominant element | MA-10 (the viewfinder), MA-29 (the photo) | Meet the intent by that element |

**At the default text size** `headline` is 24 against a body of 13, and the pushed list screens title themselves in the header bar's `heading`, so the title-led rows of this table meet FR-253 only at Extra large (`headline`) or not at all (header bar); the PRD amendment is listed in `deferred-work.md`.

`[NOTE FOR UX]` `headline` is a proposed title-led style, not literally a display or numeral style; if the owner holds the PRD wording literally, the alternative is a numeral on each of those screens, which would invent content. The owner confirms on a device.

### Onboarding (platform accent `{colors.accent-fill}` only; the gym provider is never mounted here)

All of MA-01 to MA-08, and MA-27 from sign-up, are always dark. MA-01 to MA-04 use the sign-in photo frame, MA-05 to MA-08 and MA-27 the sign-up frame (`DESIGN.md.Layout & Spacing`, Photo frames).

**MA-01 Language** `/onboarding/language`
- **Archetype.** Language choice.
- **Dominant.** The question as an uppercase `{typography.headline}` in the device language, over the `rack` photo.
- **Sections.** Session-expired banner when the member was redirected here; the app mark and name; the question in the device language, then in the other language under it (`{typography.body}`), each tagged with its language; one button per language at the foot ("Continue in English", "Continuer en français"). The device language is filled white.
- **Actions.** Tap a button = choose and continue (no separate Continue). A direction change (Arabic, deferred) opens the restart sheet first.
- **States.** Preselected; session-expired banner; returns here with Arabic preselected only under the fallback in Interaction Primitives.
- **RTL.** The buttons are stacked, so their order is fixed top to bottom; each keeps its own script direction.
- **Must not break.** Every language visible at once, `changeLanguage` before navigation, SequencingGuard needs `language`, the spoken label contains the visible words. The choice is provisional until MA-08 writes it to the account (old rule).
- **Logic and notes.** The persisted language key and preselecting Arabic from the device are `needs a logic change (revamp)`.

**MA-02 Phone** `/onboarding/phone`
- **Archetype.** Single-question step.
- **Dominant.** The uppercase title at `{typography.headline}`, with the phone field under it, at the foot of the `dumbbell` photo frame.
- **Sections.** Back (on the photo); title; one-line helper; phone row (country-code button, then number, LTR); helper example; inline error; "Continue" (`{components.pill-button}`).
- **Actions.** Back; the country picker; Continue. Validation follows the one rule in Interaction Primitives (Validation timing).
- **Country picker** (`{components.sheet-country-picker}`). A full-height sheet with a search field over a list: each row a flag emoji (decorative, hidden from assistive tech), the country name and the dial code at the end, the selected country marked with a check. Alphabetical by the displayed name `[ASSUMPTION]`. Search ignores accents and matches name or dial code (today's behaviour). Empty result: "No country matches". Selecting closes the sheet and clears the query. It has a Close control like every sheet.
- **States.** Submitting; invalid format; not registered ("Contact your gym to get an invite", no action); network (shared message, a rate limit also lands here today); offline (a distinct line when the connectivity flag is already known `[ASSUMPTION]`). Errors follow Interaction Primitives (Validation timing).
- **RTL.** The whole row is forced LTR. The helper uses a Latin example `+237 6 XX XX XX XX`, isolated, derived from the selected country `[ASSUMPTION]`. Autofill hint: Interaction Primitives (Keyboard).
- **Must not break.** Existence check before OTP send, E.164 or null contract, autoFocus, Sub-Saharan list. Continue is disabled while the field is empty. The keyboard is closed before MA-03 is pushed. Error lines take the dark colours whatever the theme setting.

**MA-03 OTP** `/onboarding/otp`
- **Archetype.** Single-question step.
- **Dominant.** The six code boxes under the uppercase title (`{typography.headline}`), in the `dumbbell` photo frame.
- **Sections.** Back; title; masked phone line (isolated); six boxes; a 24 high line that holds the spinner or the error; the resend row (a `{components.button-tertiary}` "Resend code" with "Resend in 0:42" at `{typography.body-small}` while counting).
- **Boxes.** 44 wide and 56 high with a gap of 8 (6 x 44 + 5 x 8 = 304); under 360 pt wide they shrink to 40 (280, the usable width at 320). The whole row is one target that focuses the hidden input. Boxes always fill left to right in every language, because a code is read and pasted as numerals. A filled box takes the accent selection border.
- **Actions.** Type or paste (digit filter, slice to 6); auto-submit on the sixth digit for typed and pasted input alike, as today; resend (60 s countdown, the server counts attempts); back.
- **States.** Verifying (boxes disabled, spinner, Resend off); wrong code (shake, static danger line "That code isn't right. Try again." with the code cleared); network; resend in flight (the link shows a spinner); offline line as MA-02. After a correct code the account state is read (8 s at most, the spinner stays) before any sign-up step opens, so a finished member goes to Home without a step flashing.
- **RTL.** Boxes stay LTR in typing order (see Boxes); masked phone and MM:SS isolated.
- **Autofill.** One-time-code hints: Interaction Primitives (Keyboard) `[ASSUMPTION]`.
- **Must not break.** One hidden input, `handleCodeChange` reading the typed value, `editable=false` while verifying, replace on success, resend re-entrancy guard. The field takes focus 500 ms after the screen arrives. Error and spinner colours are the dark ones whatever the theme setting.

**MA-04 Lockout** `/onboarding/lockout`
- **Archetype.** Numeral hero (the countdown).
- **Dominant.** The countdown "MM:SS" at `{typography.hero-numeral}`, in the `rack` photo frame, stacked at the foot (start-aligned).
- **Sections.** `lock-simple` glyph 48; uppercase title (`{typography.headline}`, capped at 140%); one sentence; countdown; "Try again" (`{components.pill-button}`), disabled until expired. No back control; platform accent.
- **Actions.** "Try again" once expired. Back is swallowed.
- **States.** Locked; expired. If the resync fails the button stays disabled, which is today's behaviour, restyled: a visible Try again after a short wait is `needs a logic change (follow-up)` and not shipped.
- **RTL.** Start-aligned; digits LTR. The lockout is announced once at start and once at expiry (Accessibility Floor, Spoken forms).
- **Must not break.** Back swallowed (iOS swipe off, Android back handled), countdown from wall-clock `lockedUntil`, the server is the source of truth, hint cleared on expiry.

**MA-05 Profile** `/onboarding/profile`
- **Archetype.** Single-question step (photo and name).
- **Dominant.** The 96 pt photo circle (`{components.avatar}`, onboarding size) with the name field under it.
- **Sections.** Back (on the `press` photo band); `{components.step-progress}` ("Step 1 of 4"); uppercase title (capped at 140%); photo circle (neutral silhouette while no name exists, initials once a name is typed; the circle is hidden from assistive technology, the button under it is the named control) with "Add photo" under it ("Change photo" and "Remove" once set); name field with its label; inline error; "Continue" pinned (`{components.pill-button}`).
- **Actions.** Photo picker; Remove; Continue (disabled only while the name is empty; a name that is too long shows its error on blur or tap).
- **States.** Submitting; photo permission denied (an inline line above the name field with "Open settings", an addition `[ASSUMPTION]`); too large; upload failed; name too long; save failed. Field errors follow Interaction Primitives (Validation timing); a failed save is warning-toned.
- **RTL.** Progress fills from the start edge; the step label is one ICU string; the name field follows first-strong direction. Autofill hint: Interaction Primitives (Keyboard).
- **Must not break.** Writes `users` not `members`, iOS ActionSheet versus Alert split, name required, 5 MB cap.

**MA-06 Goal** `/onboarding/goal`
- **Archetype.** Single-question step.
- **Dominant.** A two-column grid of four large goal options (`{components.option-row}`, grid variant: a large glyph above the label). The selected option is the dominant one: Fill glyph, accent wash, accent border and a check at its end-top corner; the others stay outlined only.
- **Sections.** Back (on the `sprint` photo band); `{components.step-progress}`; the question as the uppercase title (capped at 140%); helper sentence; the grid in fixed order (Lose weight, Build muscle, Improve fitness, General wellness) with glyphs `scales`, `barbell`, `chart-line`, `star` `[ASSUMPTION]`; "Continue" pinned (`{components.pill-button}`).
- **Actions.** Tap a tile to select (a tap does not deselect); Continue (disabled until a goal is set); back.
- **States.** Selected or not; cannot fail.
- **RTL.** The grid fills from the start edge; the check sits at the end-top corner.
- **Must not break.** Values `lose_weight`, `build_muscle`, `improve_fitness`, `general_wellness`, fixed order, nothing written until MA-08.

**MA-07 Experience** `/onboarding/experience`
- **Archetype.** Levels.
- **Dominant.** Three choice cards (Beginner, Intermediate, Advanced), stacked (`{components.option-row}`, ladder variant); the card glyph (`barbell`) grows with the level. Each has its label and a one-line description. Selected: wash, accent border, check, Fill glyph.
- **Sections.** Back (on the `ropes` photo band); `{components.step-progress}` ("Step 3 of 4"); uppercase title ("What's your experience level?", capped at 140%); helper ("This helps your coach pick the right starting load"); the three cards; "Continue" pinned. Descriptions: Beginner "New to training, or coming back after a long break"; Intermediate "You train regularly and know the main exercises"; Advanced "Years of steady training, comfortable planning your own sessions".
- **Actions.** Tap a card to select (no deselect); Continue (disabled until one is selected) pushes to MA-08; back returns to MA-06 with the choice kept in memory.
- **States.** Selected or not; cannot fail. Local only until MA-08, so a kill loses it unless onboarding persistence ships (`needs a logic change (revamp)`).
- **RTL.** Glyph column and check use start and end; description text start-aligned.
- **Must not break.** Values `beginner`, `intermediate`, `advanced` (`ExperienceLevelInput`); the plan screen's guard requires a non-null level; nothing is written until MA-08.

**MA-08 Plan** `/onboarding/plan`
- **Archetype.** Summary.
- **Dominant.** The price at `{typography.hero-numeral}` (the number in FCFA, one ICU message, the period "per month" under it at `{typography.body}`), under the plan name at `{typography.title}`.
- **Sections.** Back (on the `dumbbell` photo band); `{components.step-progress}`; uppercase title (capped at 140%); plan name; price; summary as plain detail rows (Duration, Active from, Expires or "No expiry"); the note "This plan was set by your gym. Contact them to make changes." (`{typography.body-small}`); "Confirm and start" pinned (`{components.pill-button}`), the submit error under it.
- **Actions.** Confirm and start (writes the chosen language to the account along with the profile); back; Try again in the error cards; Log out link in the no-plan card.
- **States.** Loading; load error (retry); no plan assigned (today a dead end: add a Log out link); submitting; submit error under the button.
- **RTL.** Price and dates isolated; detail rows mirror.
- **Must not break.** Write order `preferred_language` first, `onboarding_completed_at` last, zero-row guards, push (not replace) to MA-27, never call `refreshSession` here.

**MA-27 Body profile** `/onboarding/body-profile`, and `/body-profile?from=profile` from Profile
- **Archetype.** Single-question step, optional.
- **Dominant.** The two numeric fields (Height (cm), Starting weight (kg)), stacked, under the title.
- **Sections.** From sign-up: the sign-up frame (`back` photo band, no back control), uppercase title, helper sentence, the two fields, "Log your first progress entry" (`{components.button-tertiary}`, opens `{components.sheet-log-entry}`); pinned: inline error, "Save" (`{components.pill-button}`), "Skip". From Profile: the header bar with Back, the theme and gym accent in force, the helper without the skip sentence, the saved height and starting weight in the fields, "Log a progress entry"; pinned: "Save" and "Cancel".
- **Actions.** Save; Skip (sign-up) or Cancel and Back (Profile); open the log-entry sheet.
- **States.** Saving; invalid input; from sign-up, redirecting (the branded wait: `{components.launch-mark}` static on `{colors.background-dark}`, no spinner, the one accepted non-skeleton load) and redirect timed out after 8 s with a `{components.button-secondary}` "Try again"; from Profile, reading the saved values (fields disabled, Save busy) and read failed or unanswered after 8 s (warning line, "Try again", no Save).
- **RTL.** Numeric fields LTR; unit labels isolated.
- **Must not break.** Wait for the `isOnboarded` flip after `refreshSession`, dual use via `?from=profile`, zero-row guard, multi-gym `getCurrentMember`, Save never writes a field the member was not shown.
- **Logic and notes.** A comma decimal separator on French keyboards may be rejected by the schema (unverified); fixing it is `needs a logic change (revamp)` (decimal separator).

### Gates (platform accent, neutral, no money words)

**MA-32 Gym suspended** `/suspended`
- **Archetype.** Gate.
- **Dominant.** The statement "GymOS is temporarily unavailable for this gym. Please check back later." at `{typography.headline}`, verbatim, in a plain surface card under a `rack` photo card that carries the gym's name and logo (Ladder look, 2026-12-06). No steps, no diagram.
- **Sections.** The photo card with the gym logo and name on its scrim where available (the identity slot keeps the logo's height and draws nothing when none was read); a card holding a large `pause` glyph and the statement; "Log out" as the only action (`{components.pill-button}`) under the card. Platform colours only.
- **Actions.** Log out (spinner in the button while signing out `[ASSUMPTION]`). No Check again.
- **States.** Single. Offline: Log out stays available.
- **RTL.** Start-aligned; the gym name takes first-strong direction.
- **Must not break.** No billing language ever, log out clears the same caches as Profile logout before `signOut`, exclusive with other groups.
- **Logic and notes.** Logo and name need `needs a logic change (revamp)` (gate gym data); until then the gym line is absent and the screen reads the same.

**MA-31 Awaiting registration** `/awaiting-registration`
- **Archetype.** Gate.
- **Dominant.** A three-step "you are here" diagram: a vertical `{components.timeline}` in neutral nodes (DESIGN's neutral node style, no status colour): "Phone verified" (reached), "Registration with your gym" (current, with the word "You are here"), "Your membership" (next). No numbers, no "step" words, and the nodes are never the onboarding questions. The title "Registration not complete" sits above it at `{typography.headline}`; the title, the diagram, the message and the note are in one plain surface card under a `rack` photo card that carries the gym's name and logo (Ladder look, 2026-12-06).
- **Sections.** The photo card with the gym logo and name; title; the diagram; message (`{typography.body}`; `[ASSUMPTION]` copy: "Your gym is finishing your registration. See the front desk, then check again."); optional status note (still awaiting, couldn't check) with an `alert` role; "Check again" as `{components.button-primary}` in the platform accent; "Log out" as a text link at 44 pt.
- **Actions.** Check again; Log out; a foreground transition refreshes automatically.
- **States.** Idle; checking (spinner in the button, "Checking"); still awaiting; refresh failed (warning tone "couldn't check").
- **RTL.** The diagram's nodes and line sit at the start edge; text start-aligned.
- **Must not break.** No payment option or billing words (FR-148, FR-155), `refresh()` semantics (true still awaiting, false settled, null failed), foreground refresh, suspended wins.
- **Logic and notes.** The copy is `[ASSUMPTION]` in the source too.

### Tabs

**MA-09 Home** `/`
- **Archetype.** Hero and stack.
- **Dominant.** The photo card of the hero, whose largest element depends on the member's state (table below): the streak numeral at `{typography.hero-numeral}` when the engagement gate is on and the streak is above zero; otherwise the days-left numeral; where no numeral applies, the status headline at `{typography.headline}`. Never a streak numeral at zero or with the gate off, and never "0".
- **Hero anatomy, top to bottom.** Notice card: status chip; plan name; the expiry or days remaining as one ICU sentence; a closing bar in the accent holding the first quiet action. Photo card: the numeral with its caption ("weeks in a row", "days left", "sessions" for a guest's usable sessions), or the status headline; the primary action (`{components.pill-button}`). Any further quiet action is a `{components.button-tertiary}` under the card.
- **Sections.** Header bar, fixed (the member's avatar, which opens Profile; the gym logo at 40 and the gym name, wrapping; the bell with the neutral unread badge at the end; a gym with no logo shows the name alone); the week strip; banners (offline-pending, session-denial notice); the hero; the welcome line; occupancy row (meter plus word, shown only when the server returns a band, else absent); guest sessions block when it applies (session chips in a wrapping row, the lapse caption under it); rewards block (`{components.loyalty-progress}`, absent when the programme is off); My workout plan (one list row; absent when none); Upcoming classes (section header with "See all", a sideways row of photo cards with the class name and its time and coach; absent when none); Recent activity (section header, up to 3 divided rows; the line "No recent activity" when none).
- **Fold rule.** At 360 by 640 the primary action may sit below the first screenful now that the week strip, the notice card and the photo card precede it; the owner passed the look on a phone, not this rule on its own `[ASSUMPTION: check on a small Android phone]`.
- **Occupancy.** Server band `low`, `medium` or `busy` (words "quiet", "moderate", "busy") from `member_occupancy_band()`, null when the gym has no capacity configured; raw counts never reach the app. Drawn in DESIGN's `{components.occupancy-meter}`: information, not progress, so no accent and no traffic-light colour (FR-260 open case).
- **Hero by member state** (one primary action per state; Renew is offered only when Mobile Money (Tara) is connected, otherwise the front-desk action).

  | Member state | Chip | Largest element | Primary action | Quieter actions and notes |
  |---|---|---|---|---|
  | Active, gate on, streak above 0 | success | Streak numeral (weeks) | Check in | View plan |
  | Active, gate off, unknown, or no streak yet | success | Days-left numeral when the plan has an expiry; otherwise the plan name at `{typography.headline}` | Check in | View plan |
  | Expiring soon | warning | Days-left numeral | Renew when connected, otherwise Check in | Check in (when Renew is primary) and View plan; the front-desk info sheet when Renew is not available |
  | Grace | warning, warning icon | Status headline at `{typography.headline}` ("You can still check in") | Renew when connected, otherwise "See front desk" | Check in stays available with the grace note |
  | Expired | danger | Status headline ("See front desk to renew") | Renew when connected, otherwise "See front desk" (opens `{components.sheet-front-desk}`) | Check in is not offered; the front-desk action stands in its place and the tab stays navigable. At-risk hint and N-08 are hidden; no celebration is shown |
  | No plan | neutral | No-plan headline at `{typography.headline}` | Check in `[ASSUMPTION]` | The line from the plan read; View plan |
  | Guest (charged gym, pay-per-session) | success "Today covered"; neutral "Pay per session" when usable sessions exist; info when none | Usable-session count when above 0; otherwise the headline "Pay per session" | "Pay for a session" only when there is no usable session and Mobile Money is connected; otherwise Check in | The sessions line replaces the expiry line; the lapse caption ("An unused paid session lapses after N days") sits under it |

  The guest block applies to charged guests only. Guests on exempt cases (charging off, not a pay-per-session plan, price 0) see Home as a member does. Free sessions are never shown as payments, and lapsed sessions drop silently.
- **Actions.** Unchanged: bell, avatar, hero, Renew, Check in, View plan, streak numeral to MA-24, workout row, class rows, activity rows, Got it, Try again, pull to refresh (and the inline Refresh row).
- **States.** First-load skeleton (today a spinner); trust-critical error face; no-plan status; no recent activity; Upcoming classes and the workout row absent when none; offline pending banner; offline cold start (error face plus "You're offline. Check-in still works." and the tab bar); secondary reads silent.
- **RTL.** The bell badge sits at the end corner by logical offset, chevrons mirror, branding at the start.
- **Must not break.** Focus refetch with request-id guard and `hasLoadedOnce`, subscription failure keeps the error, `useHomeCelebration` and `useHomeEngagement` stay mounted, Renew versus front-desk by Tara status, pay-session gating, status never colour alone, bottom inset, Check in absent when expired.
- **Logic and notes.** `[NOTE FOR UX]` A Gymnation-style 3-up stat strip or 2-up tile pair on Home was considered and left out: Profile already carries the stat strip; variety on Home comes from the hero, the meter and the three section shapes.

**MA-10 Check In** `/checkin`
- **Archetype.** Scanner.
- **Dominant.** The viewfinder: full-bleed camera with four corner brackets in `{colors.scanner-frame}` marking a 220 pt target (a visual guide; the whole frame is decoded). The brackets pulse per Interaction Primitives (Finite pulses), re-armed per scanning session.
- **Sections.** Title row (title at the start, close glyph at the end returning Home) in `{colors.scanner-text}` over a `{colors.scanner-scrim}` band, light status bar in both themes; offline banner when offline (warning tone, below the title row so the close stays tappable); camera; instruction line 16 pt above the tab bar; after 15 s of scanning "Move closer" replaces it.
- **Result overlays** (mutually exclusive, filling the screen below the title row and above the tab bar; start-aligned at `{spacing.hero-top}`: a 48 pt glyph, the title in `{typography.title}`, a sub-line in `{typography.body}`, time or price in `{typography.body-strong}` or `{typography.heading}`, and `{components.overlay-button}` pinned 24 pt above the bottom; fills are the active theme's status fill with its on-fill colour):
  - success online: `{colors.status-success-fill}`, "Checked in", the time (Time pattern), auto-dismiss 2.5 s (tap or 5 s with a screen reader).
  - success offline: "Checked in, 8:14 AM, Syncing", 2.5 s.
  - free session used: the green plus a sub-line.
  - denied, expired: `{colors.status-danger-fill}`, "Access denied", "See front desk", no auto-dismiss.
  - already checked in: `{colors.status-warning-fill}`, OK, no auto-dismiss.
  - wrong QR or network: warning, Try again, no auto-dismiss.
  - gym suspended: `{colors.status-neutral-fill}`, the neutral "temporarily unavailable" sentence.
  - session required: `{colors.status-action-fill}`, ticket glyph, price, "Pay now" only if Tara is connected, "See the front desk", error haptic, no auto-dismiss (never danger).
  - offline verify: `{colors.status-info-fill}`, hourglass glyph, "Check-in saved. Your session will be verified", OK, warning haptic.
- **Permission-denied face.** Replaces the viewfinder on the scanner ground: `lock-simple` glyph 48 and one `{typography.body}` sentence in `{colors.scanner-text}`, and "Open settings" as an outline button in `{colors.scanner-frame}`.
- **Actions.** Close to Home; scan (automatic); the overlay actions above.
- **States.** Permission pending; scanning; validating (spinner under the target, no accent flash); every overlay above; permission denied; offline. Emoji glyphs in the overlays become icons, and the two overlay colours that drifted from the status palette (warning, denied) become status tokens.
- **Non-visual use.** Labels, live announcements and the focus move are specified in the Accessibility Floor (Check In without sight).
- **RTL.** The bracket set is symmetric; the camera is never mirrored; the title row mirrors (title at the start edge).
- **Must not break.** Processing debounce, 400 ms camera deferral and `onLayout` keyed remount, auto-request permission and re-request on app foreground, offline queue and `shouldShowOfflineVerify`, result reset on focus, the expired overlay deliberately does not rescan, QR-only scanning, no member QR.
- **Logic and notes.** Camera hardware failure is not handled today (`onMountError`) and stays so: `needs a logic change (follow-up)`. A non-visual way to check in is `needs a logic change (follow-up)` (item 7).

**MA-16 Classes** `/classes`
- **Archetype.** Day strip and divided list.
- **Dominant.** The hero photo card (your next booked class, or the selected day's header and class count), with the `{components.day-strip}` pinned above it and the day-grouped schedule, one card per day, under it.
- **Sections.** Title; segmented control (Available, My bookings); offline banner; under Available, the day strip (pinned under the segmented control) then the hero photo card (your next booked class, or with none the selected day's header and its class count) and, under each day header (relative day plus short date), that day's divided rows in one card; under My bookings the same cards under a hero for the next booking, without the strip (2026-12-06). Each empty state carries an icon; Available has one of the three stock images.
- **Class row** (a divided row, at least 72 high): the time at the start as a numeral in `{typography.heading}`; class name `{typography.body-strong}` and "coach · spots left" `{typography.body-small}` (both essential); at the end the state element: Book = the compact pill filled in the gym colour (36 high, 48 to touch); Booked = success `{components.status-chip}` "Booked"; Full = neutral chip "Full"; Cancel = the compact pill outlined in the danger colour; "Cancellation closed" = `{typography.body-small}` text; Cancelled = neutral chip. Tapping the row expands its description inline.
- **Actions.** Unchanged: Book (optimistic), Cancel (confirm alert, destructive style), pull to refresh (and the Refresh row), Try again, "Browse available". A guest books for free: no price or payment step (old rule). Tapping a day-strip cell jumps the list.
- **States.** Loading skeleton per sub-tab; error face (only when empty, otherwise a toast); offline (Book and Cancel disabled with an inline line); suspended (neutral toast); pending (row spinner); full; already booked; cutoff passed (refetch).
- **RTL.** `marginStart`, not `marginLeft`; the day strip's first cell (Monday) sits at the start edge; time numerals and "coach · spots" separators isolated.
- **Must not break.** Per-sub-tab request guards and lazy first load, `?tab=bookings` re-sync, Book disabled when offline or busy, result mapping (success, already_booked, full, gym_suspended, ineligible), `cutoff_passed` refetch, refresh failure keeps rows.
- **Logic and notes.** A waitlist and filters are not in scope. The list today is the member's upcoming bookable sessions; the strip adds no query.

**MA-24 Streak** `/streak`
- **Archetype.** Numeral hero.
- **Dominant.** The streak numeral at `{typography.display-numeral}` on a photo card (`sprint`) with "weeks in a row" under it; with no streak yet, the week's sentence ("1 of 3 this week"), never "0". Under it the week card: the flame, this week's count, the caption and the week bars (`{components.week-bars}`). The streak counts consecutive met weeks, not days (verified). The photo card and week card are one button that opens MA-18.
- **Sections.** Header bar; a goal row ("Weekly goal: 3 days" with a pencil, to MA-23); the one-time goal hint; the streak block (photo card, week card with the first-week chip or the best line, pending-sync note, at-risk hint with a `clock` glyph and the hours left as a sentence); Shield row (the Shield chip at the start, "{n} more weeks to your next Shield" beside it; opens `{components.sheet-shield}`); notice row (`{components.banner}` info, with "Got it"); comeback card (`{components.notice-card}`, only while a comeback window is active); **badge strip** (`{components.badge-strip}`: "5 of 5 badges" with a caret and the five badges as round medals, earned in `accent-fill`, to MA-21); **calendar block** (`{components.month-bar}`, a summary sentence, the grid, the legend, the day detail); leaderboard standing row. The strip and the calendar come straight after the hero block because they are the two things a member comes back to look at (owner, 2026-12-15: the badges were "down there, just odd, meanwhile it is something important" and the calendar must be "among the first things"); the standing row, one line, follows them. Gate off or unknown: one calm line only (loaders still run).
- **Actions.** Unchanged.
- **States.** Loading (one skeleton shaped like the block: the photo block, two lines and the week bars); per-section error and offline faces; waiting-to-sync bar and pending dashed cell.
- **RTL.** Month chevrons mirror, swipe sense inverts, cell corner glyphs by start/end, the week bars fill from the start edge. The week starts on Monday in every locale, so Monday sits at the start edge in RTL. `[NOTE FOR UX]` This deviates from FR-262's "the start of the week read correctly": the weekly goal counts Monday to Sunday on the server, so a locale-driven first day would show a calendar that disagrees with the week.
- **Must not break.** Gate binding, one shared engagement read, `loadSeq` guard and `recordRestoredCard`, pull-to-refresh reloads four things, the streak block is a separate target from the Shield chip, the at-risk pulse runs once per focus (finite, static under reduce motion), swipe disabled with a screen reader.

**MA-12 Profile** `/profile`
- **Archetype.** Identity, stat strip, grouped list.
- **Dominant.** The identity block: a photo cover with a round edit pencil, the 96 avatar overlapping it, the member's name in uppercase `{typography.headline}`, the gym logo beside the gym name, and the plan in a chip ("No active plan" when there is none).
- **Sections.** Header bar; identity; stat rings (`{components.stat-ring}`: streak weeks, weekly goal, badges; values that do not exist are left out); rows grouped in cards under section headers, each row with a glyph tile and a caret: Account (Edit profile, History), Training (Weekly goal, My visits, Badges, Anonymous leaderboard `{components.switch}` with the leaderboard link, Progress, Body profile, Log progress entry which opens `{components.sheet-log-entry}`), Preferences (Language and Appearance, each a label with a compact `{components.segmented-control}`, then Text size, a stepped slider with a preview), Notifications (three `{components.switch}` rows with helpers); Log out (`{components.button-destructive}`, confirm alert); footer (app mark, name and version, privacy policy link). Edit profile opens the drawer (Sheets and Notices). Settings stay inline: no gear, no new surface.
- **Actions.** Unchanged plus the two preference controls (FR-259, FR-262).
- **States.** Loading skeleton (today the whole screen blanks on every load); error card; notifications inline retry; no-plan line; avatar placeholder; Anonymous switch disabled offline; photo permission denied (the same inline line and Open settings as MA-05); OS push permission denied (the switches keep the account setting and a one-line note with "Open settings" appears under the Notifications header `[ASSUMPTION: copy]`; no priming screen is added).
- **RTL.** Carets mirror, the phone number is shown only in the edit drawer and isolated, switches at the end edge.
- **Must not break.** Language switch optimistic with rollback and `noteLanguageSynced`, logout cache-clearing list, edit dirty check and row-count check, anonymous toggle with `anonymousPendingRef` and the first-open notice, engagement rows from device cache first, switch semantics (`!optedOut`), `LogEntrySheet` and body-profile reuse.
- **Logic and notes.** Version and privacy ship in the footer; support, terms and delete-account rows are not added (new features).

### Pushed and modal screens

**MA-11 History** `/history`
- **Archetype.** Divided list with summary line.
- **Dominant.** The photo hero card: this month's check-ins as the display numeral and, once Payments has loaded, the last-payment line as its subtitle (it is empty on the default Check-ins tab until Payments has been opened). The title is the header bar's `{typography.heading}`. Rows follow in one card per month.
- **Sections.** Back; title and summary line; segmented control (Check-ins default, Payments); month headers (Month and year pattern); rows.
- **Ladder cards (2026-12-06).** The list opens on a photo card (the `dumbbell` photo): "check-ins this month" as its tag, the count as the display numeral and the last-payment line as its subtitle, with "View Plan" as a text action under it; the summary line moves into the card. Each month's rows sit in one `Card` on the 20 margin.
- **Row.** Line one: the title at the start in `{typography.body-strong}` (payments: the amount; check-ins: "Checked in"), a `{components.status-chip}` at the end (payments always; check-ins only when pending sync). Line two in `{typography.body-small}`: date and time, then "plan · method". A payment not approved or flagged shows a danger chip ("Failed" for a session payment, "Flagged" for a subscription payment).
- **Actions.** Open a row (check-ins have no detail, payments go to MA-14); pull to refresh (and the Refresh row); pagination of 20.
- **States.** Skeleton; empty per segment with one sentence; error face; offline. Free sessions never appear in Payments (old rule), only paid session payments do.
- **RTL.** No `textAlign: right`; amounts isolated; chevrons mirror.
- **Must not break.** Segment default, pagination, payment status colours via status tokens, no billing language.

**MA-14 Payment receipt** `/history/payment/[id]`
- **Archetype.** Amount and status timeline (a read-only receipt, no timeline shown).
- **Dominant.** The amount at `{typography.display-numeral}` (formatted FCFA, the fit rule in `DESIGN.md.Typography`) with the status chip under it; one plain `surface` card (no photo) holding the logo, name, amount and chip (2026-12-06).
- **Sections.** Back; the hero card (gym logo and name, the amount block); the detail rows in one `Card` on the margin (Plan, or "Paid session: plan"; Method; Date and time; Reference, isolated; Recorded by; Use by or Used on; Member), each shown only when the record has the field. A scroll wrapper (restyle only).
- **Actions.** Back only. No share, copy or refund actions.
- **States.** Skeleton; load error (one undistinguished error today); loaded.
- **RTL.** Reference and amount isolated; labels and values mirror; no ": " joins.
- **Must not break.** Member-scoped, voided hidden, the actor shows the gym name for support records (FR-195), a flagged session payment reads "Failed" while a flagged subscription payment reads "Flagged" (both danger chips), no billing language. A free session has no receipt.

**MA-13 Plan** `/plan` (modal)
- **Archetype.** Summary.
- **Dominant.** The plan name at `{typography.headline}`, the status chip on the line under it (never beside it, so a long name wraps cleanly), and one summary line (the price per period). Since 2026-12-06 these are a photo card (the `rack` photo; the status word is its tag, the name its title, the price its subtitle) above the detail rows in one `Card` on the margin.
- **Sections.** Close (end edge); plan name; status word as the photo card's tag (words only, no colour or icon; grace and expired read as their word); summary line; detail rows (Price per period, Duration, Active from, Expires, Access). A guest on a pay-per-session plan sees the price per day, "Covers the whole day" and the lapse caption in place of Expires and Duration. No row is labelled "billing" (Voice: no billing words to a member). A scroll wrapper (restyle only). Read-only; no actions.
- **Actions.** Close.
- **States.** Skeleton; error face; no subscription (neutral, not red); offline falls to the error face today.
- **RTL.** Price one isolated run; dates per the Date patterns.
- **Must not break.** Query not filtered to active (expiring, grace and expired members still see their plan), status label with colour, a malformed join falls to the error face.

**MA-30 Renew** `/renew` (modal)
- **Archetype.** Amount and status timeline.
- **Dominant.** The plan price at `{typography.display-numeral}` (formatted FCFA, one line, the fit rule in `DESIGN.md.Typography`); a type-only block, not a card.
- **Sections.** Close (end edge); title; amount block (amount, plan name); payer phone row (idle and sending); the primary action (pinned above the keyboard); the `{components.timeline}` from Sending onward (steps in Payments); the phase message. Scrollable. Expiry date and status are not shown today and are not added.
- **Actions.** Pay (primary), Try again after not approved, Done after verified, close. Phases and copy are in the Payments table. Pay, Try again and Done are the `{components.pill-button}`. The face for a load failure or "See the front desk" (`PaymentErrorFace`, also on Pay for session) ends in a pill Back when Back is its only action; with a Try again showing it keeps its secondary Back and has no pill.
- **States.** The phases of the Payments table, each with its timeline node states and announcement. Offline: the idle phase says a connection is needed `[ASSUMPTION]`; offline-while-waiting is `needs a logic change (follow-up)`. Suspended: neutral line (initiate error `gym_suspended`).
- **RTL.** Phone row forced LTR; the amount is one isolated run; the timeline reads top to bottom with nodes at the start edge.
- **Must not break.** Realtime plus 5 s poll, resume of pending, loading button and the `payment_already_pending` guard, payer phone defaults to the member phone, Done refreshes Home on focus, `getGymTaraMoneyConnectionStatus` stays unused here (Home gates entry).
- **Logic and notes.** The proposed unknown, blocked and fallback states are `needs a logic change (follow-up)`: this screen keeps today's phases, restyled.

**MA-17 Pay for Session** `/pay-session` (modal)
- **Archetype.** Amount and status timeline.
- **Dominant.** The session price at `{typography.display-numeral}` (same fit rule).
- **Sections.** Close (end edge); title; amount block ("Covers the whole day", the lapse caption); payer phone; primary action; timeline and phase message as MA-30.
- **Actions.** Pay; Try again and Back after not approved (error haptic); after verified "Scan now" replaces to MA-10 with a success haptic. Own copy keys (not `renew.*`).
- **States.** The same phases as MA-30. Not eligible (expired or no plan, computed client side) shows the info-tone "See the front desk" face. Free sessions are never a payment here.
- **RTL.** As MA-30.
- **Must not break.** Pending purpose filter so renew and session never resume each other, client-side `resolveRefusal` eligibility, one-shot status read on subscribe, `active` guard, `router.replace('/checkin')`.
- **Logic and notes.** The proposed states, and "Use by" on the success view, are `needs a logic change (follow-up)`.

**MA-25 Notifications** `/notifications` (modal)
- **Archetype.** Divided list with summary line.
- **Dominant.** The surface hero card: the unread count as the display numeral with the summary line ("3 unread" or "You're all caught up") under it. The title is the header bar's `{typography.heading}`. Rows follow in one card per day.
- **Sections.** Close (end edge); title and summary; day headers (Relative day pattern); rows.
- **Ladder cards (2026-12-06).** The list opens on a plain `surface` card (no photo) with the unread count as the display numeral and the summary line; each day's rows sit in one `Card` on the 20 margin and the unread dot is inside the card's padding.
- **Row.** From the start edge: an 8 pt unread dot gutter (empty for read rows), the 36 pt type icon, then the text column: title (`{typography.body-strong}` and `{colors.text-primary}` when unread; `{typography.body}` and `{colors.text-secondary}` when read), a two-line body (`{typography.body-small}`), and the time at the end edge (`{typography.body-small}`). Type icons follow `{components.notification-icon}` for N-01 to N-08 (status tint, never the accent): N-01 and N-02 expiry reminders warning, N-03 membership expired danger, N-04 payment confirmed success, N-05 payment failed danger, N-06 to N-08 neutral so a quiet-gym or streak reminder never pressures. Scrolls (one scroll container, built in Story 36.12).
- **Actions.** A row tap marks it read only, optimistic with rollback (silent today; a toast on failure `[ASSUMPTION]`). Push deep link and by-type navigation are `needs a logic change (follow-up)` (no `addNotificationResponseReceivedListener` today). Close.
- **States.** Skeleton; error face; empty ("No notifications yet. Class reminders and payment updates appear here."); 50-row cap noted. Offline: error face on first load, read rows stay.
- **RTL.** Time at the end edge, unread dot at the start. Server text is shown as stored; Arabic requires the FR-270 templates, `needs a logic change (revamp)`.
- **Must not break.** `markNotificationRead` row-count guard, Home bell badge refreshes on Home focus.

**MA-23 Weekly goal** `/goal` (form sheet, 60% detent)
- **Archetype.** Single-question step (sheet).
- **Dominant.** The row of pills 1 to 7 (`{components.goal-option}`, minimum 44 each, gap 8, sheet padding 24): one row at a window width of 404 or more, otherwise 1 to 4 then 5 to 7 (the code's own threshold, 7 x 44 + 6 x 8 + 2 x 24).
- **Sections.** Grabber (labelled "Close, drag handle"); title "Weekly goal"; prompt "How many days a week do you want to come?"; the default hint when shown; the pills (the chosen pill and the goal in force each carry a check glyph); the effect line (a live region): "Starts Monday {date}. This week stays at {current}.", "This is your current goal." or "Your goal changes to {n} on {date}."; the "why" line "A change starts next Monday, so this week's result stays fair."; error; offline line; "Save goal" (`{components.button-primary}`); the Close control at the end of the title row. Strings are `engage.goal.*` in the catalog.
- **Actions.** Pick a pill; Save (success toast "Goal saved. Starts {date}.", light haptic); Close, swipe down, scrim tap or Android back to dismiss without saving.
- **States.** Loading; error with retry ("Couldn't save your goal. Try again."); saving; save failed; offline ("You're offline. Connect to change your goal.", Save disabled); suspended collapses to save-failed (stays).
- **RTL.** Pill numerals read start to end in Western digits; "next Monday" copy keeps Monday.
- **Must not break.** Dismiss without saving, Save disabled when offline or unchanged or saving, `markGoalHintSeen` on mount, `setPendingToast` plus `router.back()`, live region on the effect line, a check accompanies colour, 44 pt targets, every string from the `engage.goal.*` keys (`lib/weeklyGoalSheet.ts`).

**MA-26 Workout plan** `/workout-plan`
- **Archetype.** Photo hero over a card of divided rows (Ladder look, 2026-12-06).
- **Dominant.** A `headphones` photo card: the summary line ("4 exercises") as its tag, the plan name at `{typography.headline}` in capitals as its title and "done of total" ("1/4", the exercises with at least one completion) at `{typography.display-numeral}`; "Mark all complete" is a compact pill inside the card.
- **Sections.** Back; cached banner; the photo card; the exercises as divided rows in one card.
- **Row.** The ordinal numeral at the start (`{typography.heading}`, via the formatter); exercise name `{typography.body-strong}`; sets and reps `{typography.body-small}`; the coach note `{typography.body-small}` in `{colors.text-secondary}`; "completed N times, last {date}" `{typography.body-small}` in `{colors.status-success-text}`; a round check control (40, 48 touch; the words "Mark complete" are only spoken, e.g. "Mark Squat complete") at the end, an unfilled `border-strong` outline until the exercise has been completed, then filled in the gym colour (spoken as checked). The screen scrolls.
- **Actions.** Mark complete (one at a time); Mark all complete; pull to refresh `[ASSUMPTION]`.
- **States.** Skeleton; error face; empty card; cached banner; suspended neutral card (the only explicit one today); per-button loading.
- **RTL.** Ordinals use a localised separator via the formatter, not a hard-coded ". ".
- **Must not break.** Offline queue via SQLite with `client_completion_id`, never "check your connection" for suspension, Mark all stops on the first suspension refusal, one action at a time, refetch on focus.

**MA-18 Calendar** `/calendar`
- **Archetype.** Numeral hero.
- **Dominant.** "N visit days" for the month: the numeral at `{typography.hero-numeral}` with its label under it. Never "0": an empty month shows the empty-month sentence instead.
- **Sections.** Back; title; month bar; the numeral and label; the grid, plain (no card), inset by `{spacing.calendar-grid-inset}`, with the offline banner above it; weekday header (Monday first in every locale); week rows; at-risk hint; legend (the cell states as small samples with `{typography.body-small}` words); day detail (a divided row: the date and "Visited at 8:14 AM", shown on tapping a past day). Same calendar block as MA-24, including the cell arithmetic in DESIGN.
- **Actions.** Month chevrons and swipe; tap a past day for the day detail; back.
- **States.** Skeleton (5 by 7); grid; error; offlineNone with Try again; offline banner on cache; pending dashed; empty month sentence. The dark engagement area collapses to error today `[ASSUMPTION: stays]`.
- **RTL.** Month chevrons mirror and the swipe sense inverts as on MA-24; the weekday header starts with Monday at the start edge; cell corner glyphs by start and end; the day detail and legend lines are start-aligned and not clamped at large type; numerals in Western digits.
- **Must not break.** Opens on the gym's current month, dates from server `gymToday`, `Intl` pinned to UTC, future days not tappable, cell labels carry full dates, swipe off with a screen reader, earliest month capped by the first visit.

**MA-19 Leaderboard** `/leaderboard`
- **Archetype.** Numeral hero (own rank).
- **Dominant.** The own-rank card (a plain surface card, Ladder look 2026-12-06) above the list: the rank numeral at `{typography.hero-numeral}` with one sentence under it (`{typography.body}`: "You're leading this month.", "Level with the member above" or "N visits behind the member above"). It is its own block, so the 48 pt numeral never has to fit the list row's rank column; that column is 40 wide so three digits fit (`{components.leaderboard-row}`) and the member's own row in the list keeps `{typography.body-strong}` with the wash and "You" tag. Unranked: the block shows the sentence "Visit once this month to join the board." and no numeral.
- **Sections.** Back; title; gym name; segmented control (This month, Last month); then either `{components.notice-first-open}` (see Sheets and Notices) or: stale or offline banner; the own-rank card; the list in one card (rank column, a neutral person glyph or the visibility-off glyph, label, "You" and "Tied" tags, visit count); between non-adjacent rows the line "Rows between are not shown" (`{typography.body-small}`); footnote ("Each day you visit counts once. The board resets on the 1st. Just for fun: rank earns no prizes."); visibility switch row in its own card. No crowns or medals for ranks 1 to 3 (FR-228).
- **Actions.** Segment switch; visibility switch; the notice's two choices; back.
- **States.** Skeleton (six rows); notice; list; not enough, with four sub-copies from the catalog: "Not enough members yet" ("The leaderboard appears once {min} members have visited this month."), "You're the only member on the board so far.", "No visits at {gym} yet this month. Be the first on the board." and the unranked sentence above; error (alert role); offline banner ("You're offline. Showing the last board saved on your phone.", choice buttons disabled); switch pending.
- **RTL.** Rank column at the start, visits at the end, no physical padding.
- **Must not break.** NFR-027 (the server decides who is Anonymous, a row never carries an identifier, the client renders the translated "Anonymous"), fewer than three ranked is one nameless row, no sorting on the client, no call and no cache shown before the notice is chosen, the notice has no swipe or scrim dismissal and only back exits without marking anything, hide written before mark-seen, dark or unknown gate calls nothing, cache written only after the notice.

**MA-21 Badges** `/badges`
- **Archetype.** Badge shelf.
- **Dominant.** A hero tile on the first row: the latest earned badge, full width, at least 160 high, the badge glyph at 72 `[ASSUMPTION]`, its name at `{typography.headline}` and "Earned {date}" under it. When none is earned, the hero is the badge nearest to being earned, with its progress sentence ("One visit to your first badge"). The hero is not repeated in the grid.
- **Sections.** Back; title; summary sentence ("2 of 5 earned" only once one is earned); the hero tile; a two-column grid of the other four badges in fixed order (first visit, 7, 30, 100 visits, four weeks); footnote ("Badges are just for you. They don't unlock anything."). Locked tiles recede (border only, neutral foreground, a progress sentence). Never an "n of 5" numeral and never "0 of N". Tile tap opens the detail sheet (badge glyph, name, line, Share if earned and available, Close).
- **Actions.** Open a tile; Share; Close; Try again; pull to refresh (and the Refresh row).
- **States.** Skeleton tiles; error card with a Try again (today none); device copy offline with a cached note `[ASSUMPTION]`; share error with Retry.
- **RTL.** The check dot on the corner uses start/end; the grid fills from the start edge.
- **Must not break.** `get_my_badges` never awards, a locked tile never says "locked" alone, never a padlock, shape accompanies colour, rows kept per member and gym, share image from local data only (no name, phone, payment), iPad share anchor, Android back closes the sheet.

**MA-20 Milestone celebration** `/celebration/[milestoneId]`
- **Archetype.** Celebration full-bleed, on `{colors.background}` with no card `[NOTE FOR UX]` the old spine put one r24 card on `surface` here; the screen is full-bleed, so this is a change for the owner to confirm, not a carry-over.
- **Dominant.** The milestone numeral at `{typography.celebration-numeral}`, counting up over `{motion.duration-count-up}`; centred, the second centred screen.
- **Sections.** The backdrop (since 2026-12-06 the bundled `sprint` photo under the scrim, no duotone); gym logo and name; numeral; unit label (`{typography.label}`); headline (`{typography.title}`); sub line (`{typography.body}`); optional mini month (only at height 640 or more and font scale under 1.3); inline share status; Share (primary, if available), Keep going (secondary, or primary when Share is unavailable), "See your badges" link (`{components.button-tertiary}`). The zero-height mascot slots stay in the layout, empty.
- **Backdrop contrast rule.** Text over the image sits on DESIGN's celebration scrim (75% over the full image; the scrim tokens, not exactly `{colors.background}`). The figures of 9.57 and 16.78 were for a duotone that is no longer used. For the `sprint` photo the bounds are worked in DESIGN's Celebration paragraph: `{colors.text-primary}` is at least 8.10:1 (dark, over a white pixel) and 8.59:1 (light, over a black pixel), but `{colors.text-secondary}`, which is the gym name and the unit label, is 3.50:1 and 4.00:1 at those extremes, under 4.5. They are bounds, not measurements of the photo, and a phone check with the real photo is still owed. Emptying the image slot still gives the same screen on plain `{colors.background}`, with no layout change.
- **Actions.** Share; Keep going; See your badges (`replace`); Android back equals Keep going. Share is the `{components.pill-button}` (Keep going when sharing is unavailable); Keep going beside it, the share error's Try again (moved from secondary to tertiary on 2026-12-06) and See your badges are `{components.button-tertiary}`.
- **States.** Pre-visible frame (background colour only until the device store, reduce-motion and view are known; held to the first frame, never a spinner); already shown closes straight to Home; share error.
- **RTL.** Numeral and unit line centred, the gym name takes first-strong direction, buttons stacked. The share image keeps the numeral in Western digits, the text block in the device language's direction and the logo at the top centre.
- **Must not break.** Record then acknowledge, a shown number goes Home, `gestureEnabled: false` and Android back equals Keep going, haptic once also under reduce motion, reduce motion read before the first frame, one announcement as an alert with focus on the headline, the share image has gym name and logo, milestone and lit days only (the gym's own dark-adjusted accent, not the platform accent), numeral hidden from accessibility, back before visible records nothing, See your badges uses `replace`, the milestone is the server's `pending_milestone`.

**MA-15 Progress** `/progress`
- **Archetype.** Weight line.
- **Dominant.** The weight line: the chart drawn full width at 160 high, with the current weight stated directly above it at `{typography.hero-numeral}` as its value (the numeral is the chart's caption, not a second dominant).
- **Sections.** Back; title; offline-sync-pending banner; cached banner; the weight card (a plain surface card: current weight, "since start" delta with no change line for a single weight, "Log" as a compact pill); the chart (accent progress role, tooltip "date · N kg"); measurements as divided rows in one card (latest cm and delta, shown only with two or more values); photos grid (72 pt thumbs, lock badge when not shared, failed and loading states with icons, not emoji); "View all entries" link. Progress data, including photos, is visible to the member and their assigned coach only.
- **Actions.** Log (opens `{components.sheet-log-entry}`); open a photo; View all entries; back; touch the chart to pick the nearest point (each point has a 44 pt hit area).
- **States.** Skeleton; error card; empty with a Log button and one of the three stock images; chart empty (fewer than two points); per-photo failure; photo permission denied (inline line and Open settings in the log sheet). The chart has one sentence label.
- **RTL.** Chart time axis mirrored (oldest at the start edge) `[ASSUMPTION]`, lock badge at the end corner, units isolated, decimal separator by locale (comma in French is `needs a logic change (revamp)` in `formatDelta`, which uses `toFixed(1)`). The delta is never red: toward the goal uses `{colors.status-success-text}`, otherwise neutral. Verified rule: "toward" means a falling weight for a `lose_weight` goal and a rising weight for `build_muscle`; any other goal is neutral.
- **Must not break.** Signed URLs 1 h, never a raw public URL, cache keyed by member and cleared at sign-out, soft-deleted entries filtered, a failed secondary read degrades to empty, refetch on focus, request-id guard, point reset on new payload.

**MA-28 Progress entries** `/progress/entries`
- **Archetype.** Numeral card over month cards of divided rows (Ladder look, 2026-12-06).
- **Dominant.** A small surface card: the entry count as a numeral, the summary line ("14 entries, newest first") and the span of dates.
- **Sections.** Back (44 pt, today smaller); connectivity banner; the numeral card; one card of rows per month under a month header (the date at the start, the field names only, and "Delete" at the end as a compact destructive pill, confirmed by an alert).
- **Actions.** Delete confirms with a destructive alert and then removes locally; back.
- **States.** Skeleton; error face; empty; offline (Delete disabled); per-row deleting. Wording stays "delete", never "permanently" (soft delete).
- **RTL.** Delete at the end edge, date at the start.
- **Must not break.** Confirmation, soft delete, delete disabled offline or while another runs, newest first, field names without values.

**MA-29 Progress photo** `/progress/photo/[id]`
- **Archetype.** Photo viewer.
- **Dominant.** The photo, contained (letterboxed) on `{colors.surface}` in a box the full content width and at most 60% of the screen height; no zoom.
- **Sections.** Back (in the title row above the photo, never over it); the photo; "Share with coach" `{components.switch}` row with its helper; error line under the row. Private by default; visible to the member and the assigned coach only once shared.
- **Actions.** Toggle share (immediate write with revert); back.
- **States.** Loading (a framed spinner centred in the photo box, size and colour per DESIGN, the one accepted non-skeleton load, because the content is one image); image error; toggle pending or failed with revert; offline not handled today: a banner and a disabled switch only if the screen already reads connectivity, otherwise this joins the follow-up `[ASSUMPTION]`.
- **RTL.** Switch at the end edge.
- **Must not break.** Signed URL never persisted or logged, sharing defaults to private, immediate write with revert, `sharedWithCoach` arrives by params and must not change shape, Progress refetches on focus so the lock badge updates.

## Screen Migration Notes

Delivery order within the single native build (NFR-035; PRD open question 4 is the epics step's call). This section tells the build which presentation can move and what is frozen.

1. **Extract presentation first (FR-257).** For each large file (Home 981 lines, Profile 1073, Check In 738) the split lands, with existing tests green before and after, before that screen is restyled. Suggested seams: Home into hero, quick actions, rewards, workout row, classes list, activity list; Profile into identity, stat strip, section groups, preference controls; Check In into viewfinder, permission face, result overlay, and a hook that owns scanning, offline queue and permission. A restyle never edits logic.
2. **Foundation before screens.**
   - First, the decision to keep the native tab bar is logged in `docs/decisions.md` before any tab bar work (FR-268); the owner decision of 2026-11-28 is the source.
   - Then tokens (FR-252), `useTheme` reading a scheme with the stored preference, status palette to tokens, one error, toast, banner, empty, skeleton, sheet and back component, Phosphor set and tab PNGs, Barlow plus Tajawal loaded, i18n catalogs for Arabic with the six plural categories, shared FCFA and date formatters, and bidi isolation helpers. Starter leftovers removed.
   - **Arabic acceptance (FR-262).** The key-completeness check is the existing `scripts/check-i18n-key-parity.mjs`, extended from the EN and FR pair to EN, FR and AR for the mobile catalog (and run on every pull request, as today), plus a check that every plural message has the Arabic categories it needs. Translation source `[ASSUMPTION]`: the owner commissions or supplies a human Arabic translation of the English catalog; any machine draft is a placeholder and never ships unreviewed. A native Arabic reader, named by the owner, passes the Arabic copy and the mirrored screens as part of sign-off (FR-262, FR-269); until a reader is named the Arabic work is not accepted.
3. **Suggested screen order** `[ASSUMPTION]`: Home, Check In, Profile; then Streak and its pushed screens; Classes; payments and receipt; remaining stack; onboarding and gates last (they are platform-accent and depend on the persistence work). Arabic and RTL are costed as their own epic after the restyle (NFR-035) but every new screen is written with logical start and end from day one so the RTL epic is verification and fixes, not a rewrite.
4. **Logic-frozen (do not touch while restyling).**
   - Check-in: scan guards, 400 ms deferral, permission flow, offline queue, overlay rules, `shouldShowOfflineVerify`.
   - Payments: phase machine, realtime plus 5 s poll, resume, double-submit guards, amount derivation, `resolveRefusal`.
   - Engagement: counting, gate, `loadSeq`, one shared read, week and month boundaries, at-risk windows, shield rules, `get_my_badges`, milestone record-then-acknowledge.
   - Privacy: leaderboard (NFR-027, FR-228), progress photos (signed URLs, default private).
   - Onboarding: write order in MA-08, `isOnboarded` wait in MA-27, gate precedence, OTP digit filter and single hidden input.
   - Auth and caches: log-out cache clearing, member-scoped caches.
5. **Not logic, but easy to break.** Hard-coded colours (about 105 hex in about 35 files; error red in about 17) become tokens; status palettes become paired dark and light sets; `Colors.light` placeholders are replaced; `ThemeProvider` forced to dark, `StatusBar light`, splash and adaptive icon colours and the share image background are reviewed; the string concatenations listed under Voice become ICU messages; physical `left`, `right`, `marginLeft`, `paddingLeft`, `textAlign: right` (about 29 absolute offsets, 6 margins, 2 alignments) become logical; hard-coded back glyph arrows become the mirrored component; ListItem's string-sniffed `'→'` and `'×'` meta go; four hand-rolled toasts and 13 error styles collapse into shared components.
6. **Dead code.** `StatTile`, `collapsible`, `hint-row`, `external-link`, `web-badge`, `animated-icon` logo parts and web variants, starter `Fonts` map, the `global.css` web fonts and `scripts/reset-project.js` are unreferenced on native and removed with FR-255.
7. **Performance guard (NFR-032).**
   - Measure Home and Check In before and after on a mid-range Android on 4G; set the install-size budget at the start (adds: Tajawal, Phosphor, light-theme assets; removes: Material Icons font about 357 KB, starter images about 348 KB). Prefer one variable Arabic font if it renders correctly. Bundle cost is an estimate until measured.
   - **Budget `[ASSUMPTION]`, to be confirmed against the measured baseline before the first screen is restyled:** installed size at most 1.5 MB above the baseline after the removals above, and Home and Check In time to interactive on the reference mid-range Android on 4G no more than 10% slower than the baseline.
   - Per-screen guards: the skeleton pulse is one shared opacity value per screen on the native driver, not one animation per block; count-up runs once per first appearance, on numerals only; the gym accent adjustment runs once per gym colour per theme and is cached with the 24 h branding cache, not per render; the Arabic font files load only when Arabic is the active locale `[ASSUMPTION]` (four static weights, or one variable file); tab icons are ten small template images (five pairs), not a font.
8. **Owner review (FR-269).** A route checklist (the 31 rows) with pass or fail per theme and language, plus the hard-state setups and the Western digit risks. Flow 23 gives the walk (six walks of all 31 routes), the state setups, the existing QA kits by name and the limit of three review rounds per screen before the design is revisited. Sign-off also needs the native Arabic reader (item 2).

## Needs a logic change

Every item here is outside what presentation work can deliver (NFR-030). The owner accepted this split on 2026-11-28: eleven items are in the revamp, each needing its own story and a regression check on the screens it touches; six are a separate follow-up, and a seventh follow-up item (non-visual check-in) was added by the accessibility review and is awaiting the owner's confirmation. A follow-up item stays designed in this spine so the epics can cost it, but the revamp does not ship it and its screens keep today's behaviour. Inline mentions elsewhere say `(revamp)` or `(follow-up)`.

### In the revamp (11)

| Item | Why it cannot be presentation-only | Where it shows |
|---|---|---|
| Onboarding persistence across a language restart | Onboarding state is `useState`, nothing is persisted; the entered code, step and language are lost. FR-263 requires survival | MA-01 to MA-08, Flow 19 |
| Language source of truth | `users.preferred_language` is never read back into i18n; cold start uses device locale; `languageSync` can overwrite the server value with the device language | MA-01, MA-12 |
| Arabic accepted as a language value on the server, and as a client locale | `MobileLocale` is `en or fr`; hard-coded `'fr' ? 'fr' : 'en'` in several places; device detection maps all non-FR to EN; root maps anything else to `en`; `intlLocale` | MA-01, MA-12, every formatted date |
| Arabic notification templates (FR-270) | Server templates fall back to English for any language but French | MA-25, push, emails |
| Theme preference store | New persisted setting and `useTheme` reading it; required by FR-259, not a payment or check-in change | MA-12, all screens |
| Gym accent contrast against the theme background | `color-contrast.ts` only picks text on accent; no background check | All accent roles (FR-260) |
| Restart blocked while a payment is in flight | Needs a read of pending payment before the restart prompt | MA-12 language, FR-263 |
| Decimal separator by locale | `formatDelta` and body-profile schema assume a dot | MA-15, MA-27 |
| Gym name and logo on gate screens | MA-31 and MA-32 read no gym data | FR-261 |
| Workout plan scroll container | `workout-plan.tsx` has no ScrollView | MA-26 |
| Notifications scroll container | `notifications.tsx` has no scroll or list | MA-25 |

### Separate follow-up (6 accepted, plus 1 added)

None of these is delivered by the revamp. Each screen below keeps today's behaviour and gets only the restyle.

| Item | Why it cannot be presentation-only | Where it shows | What the revamp does meanwhile |
|---|---|---|---|
| Payment timeout (unknown), retry-blocked, fallback, differentiated failure, offline-while-waiting, success extras | The phase machine has no end-state after 45 s and one failure message; NFR-030 freezes it | MA-30, MA-17, Payments section | Restyles the phases that exist today; the proposed states stay as designed in the Payments section |
| Push deep linking | No notification-response listener; rows carry no route or payload | MA-25 | A row tap marks read only |
| Home tab status dot | Status is not available to the tab layout | Tab bar (optional) | No dot |
| Camera hardware failure state | `onMountError` not handled | MA-10 | Today's behaviour |
| OTP lockout dead end when resync fails | `expired` stays false with no countdown | MA-04 | Today's behaviour, restyled; no Try again affordance is added |
| Global offline signal | Offline is only reflected via pending-queue banners and per-screen `isConnected` | State Patterns | Per-screen banners only, as State Patterns says |
| Non-visual way to check in when the camera view cannot be used (added by the accessibility review) | The app has only QR scanning and check-in logic is frozen (NFR-030); a front-desk-assisted or manual path needs a new check-in path, and a haptic on first detection may touch the scan handler | MA-10 | Scanner labels, live announcements, labelled permission and unavailable faces, no auto-dismiss of the success overlay with a screen reader, and an instruction line that names the front desk; no alternative path |

`[NOTE FOR UX]` PRD FR-256 asks for the payment unknown, retry-blocked and fallback states. Deferring them means FR-256 is only partly met by the revamp (the existing phases, restyled, with the honest wording that already exists). The PRD should be amended to move the new states to the follow-up when the epics are cut; this spine does not edit the PRD.

### Unverified existing behaviour, check in code at story time

These are assumed to exist today and were not confirmed. Each is checked in the story that touches it; if a check fails, the item joins the follow-up and the screen drops the behaviour.

| Behaviour | Where it shows | Note |
|---|---|---|
| Session-expired redirect to MA-01 with the banner | Information Architecture, MA-01 | No string or code path for it was found in `apps/mobile/src`, so the banner copy would also be new |
| Offline cold launch with a stored session lands on Home with the offline banner, not on a login screen | State Patterns (Launch resolve) | Changing the guard is a logic change |
| Neutral suspended wording on MA-13, MA-15, MA-28, MA-29, MA-23 | State Patterns (Suspended) | These collapse to a generic error today and stay generic; neutral wording only on MA-10, MA-16, MA-26, MA-17, MA-30 |
| MA-29 offline banner and disabled switch | MA-29 | Needs the screen to already read connectivity |

## Assumptions at a glance

All `[ASSUMPTION]` tags above are proposals for the owner. The ones most likely to need a decision on a device:
- **Structure.** One distinct device per screen (language buttons, goal tiles, experience cards, the awaiting-registration diagram, the badge hero tile, the plain Streak blocks, the own-rank block on the leaderboard); outline-only in-row buttons; the day strip as a jump control; `headline` (32) as the FR-253 answer on title-led screens.
- **Colour and status.** One danger rule (expired or suspended membership, denied, destructive, payment refused or flagged, field error); action-required violet for session-required; the neutral unread badge; an unknown payment is never red (follow-up).
- **Accessibility.** Portrait-only as a recorded exception; the 200% font-scale test with a 130% numeral cap; the text-primary focus ring; an opaque tab bar; finite pulses; the Refresh row; toast durations; the scanner scrim at 65% (a 40% scrim computes to 2.85:1).
- **Locale.** FCFA as the label; Monday-first in Arabic (a recorded deviation from FR-262); the Date and time patterns; Western digits; first-strong direction for gym-authored text; OTP boxes always LTR.
- **Forms.** The validation timing rule; autofill hints on OTP, phone and name (none exist today).
- **Platform.** Three stock images and the brand mark (FR-266); the Tajawal pairing and bundle cost; Phosphor with PNG tab templates; the single launch-safe dark splash; the install-size budget; the restart sheet wording; the three-option Language and Appearance controls.
- **Open question carried.** The follow-up payment thresholds (120 s to unknown, 300 s to retry blocked, a 10 min window, tied to the existing 45 s and 5 s clocks) stay proposals; PRD open question 8 (MTN and Orange timeout behaviour) is open.
