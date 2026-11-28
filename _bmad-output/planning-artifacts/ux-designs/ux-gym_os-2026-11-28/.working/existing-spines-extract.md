# Extract: existing UX spines, Member App only

Source: `ux-gym_os-2026-07-04/DESIGN.md` and `EXPERIENCE.md` (both status final, updated 2026-11-15). Read-only extract; section names are the old spines' own. Line refs are to EXPERIENCE.md (E) and DESIGN.md (D).

## 1. Member-app screens and cross-cutting components

Runtime: React Native + Expo, iOS + Android, Android portrait primary (E Foundation). Min width cases: <360, 360-430, >600 (content max 480, centred).

| ID | Title | Route | One-line purpose |
|---|---|---|---|
| MA-01 | Language Selection | /onboarding/language | Pick EN or FR before any data is collected; two cards, tap = action, bilingual heading |
| MA-02 | Phone Number Entry | /onboarding/phone | Collect phone (+237 default, country sheet) to send OTP |
| MA-03 | OTP Verification | /onboarding/otp | 6-box code, auto-advance, paste, auto-submit on 6th digit, 60 s resend |
| MA-04 | OTP Lockout | /onboarding/lockout | 5-min lockout after 3 resends; back intercepted; live countdown |
| MA-05 | Profile Setup | /onboarding/profile | Name (required) + optional photo, step 1 of 4 |
| MA-06 | Goal Selection | /onboarding/goal | Pick fitness goal (4 cards), shown to coach |
| MA-07 | Experience Level | /onboarding/experience | Beginner/Intermediate/Advanced, same pattern as MA-06 |
| MA-08 | Plan Confirmation | /onboarding/plan | Read-only pre-assigned plan; "Confirm and start" saves all |
| MA-09 | Home | /home (tab) | Hub: status card, quick actions, This week ring, leaderboard, rewards, classes, activity |
| MA-10 | Check-In (+ result states) | /checkin (tab) | Scan gym QR; full-screen result overlays |
| MA-11 | History | /profile/history | Payments / Check-ins segmented list, pushed from Profile |
| MA-12 | Profile | /profile (tab) | Account, Training, Notifications, language, log out |
| MA-13 | Plan Details | /plan | Read-only plan card (+ Pay-per-session variant) |
| MA-14 | Payment Detail | /profile/history/payment/:id | Read-only receipt |
| MA-15 | Progress | /progress (tab) | Private weight trend, measurements, photo timeline, Log Entry sheet |
| MA-16 | Classes | /classes (tab) | Available / My Bookings; book/cancel; needs connectivity |
| MA-17 | Pay for Session | /pay-session | Guest pays one session by Tara Money (mirrors /renew phases) |
| MA-18 | Attendance Calendar | /calendar | Month grid of visit days, at-risk today cell, legend, day detail |
| MA-19 | Gym Leaderboard (+ first-open notice) | /leaderboard | Monthly rank among gym members; consent notice sheet before list |
| MA-20 | Milestone Celebration | /celebration/:id | 7th/30th/100th visit day, once, restrained; Share (Should) |
| MA-21 | Badge Shelf | /badges | Earned/locked badge tiles, detail sheet (Should) |
| MA-22 | Your Month | /month/:yyyy-mm | Look-back on month just ended (Could) |
| MA-23 | Weekly Goal (sheet) | /goal (modal) | Pick 1-7 days/week; applies next Monday |
| (unnumbered) | In-app Renewal | /renew | Subscriber renews by Tara Money; phases idle > sending > pending > stillWaiting 45 s > verified/flagged |
| (unnumbered) | Awaiting Registration | /awaiting-registration | Root guard replacing all tabs while registration fee unsettled; no payment, no billing language |
| (unnumbered) | Gym suspended | /suspended | Root guard: "GymOS is temporarily unavailable for this gym. Please check back later." No billing language ever |

Count: 23 numbered MA screens (MA-01..MA-23) plus 3 unnumbered (renew, awaiting-registration, suspended).

Tab bar (E Navigation Structure), 5 tabs: Home, Check In, Classes, Progress, Profile. Home badge: red dot if expired, orange dot if expiring_soon/grace_period; none elsewhere. Pushed full-screen routes (back arrow, no tab bar): MA-11, 13, 14, 17, 18, 19, 21, 22, /renew. MA-20 is a fade-in full-screen overlay; MA-23 and detail sheets are bottom sheets. No tab added, no engagement dot ("a dot would turn a streak into an obligation").

Cross-cutting components (E Member App Component Library; D Components):
- Card flat (1px border, r16, no shadow) vs raised (shadow, no border); at most ONE raised card per screen (Home: status card).
- Icon Chip: 36pt, r8 or circle, 1px border, MaterialIcons glyph; semantic tint (status colours for status items, accent/primary otherwise).
- List Item: Icon Chip + title + trailing meta, whole group inside one flat Card (no bare hairline rows).
- Stat Tile: statNumeral + small caption in raised Card; only for data already shown in prose.
- Status Badge: pill, 1px border, paddingH 10; colour + label + icon.
- Button: pill, height 52, primary/secondary.
- Loyalty Progress: "n / N" numeral + N pill segments (8h, 4 gap, max 12, else continuous bar); accent fill, border track; flat Card (Rewards); label is a sentence.
- Session Chip: List Item keyed to session source (paid ticket/accent, free gift/success, dormant neutral).
- Goal Ring: 120pt, 12 stroke, N arc segments (1-7), accent fill, all-success + check when met; one progressbar element for a11y.
- Streak Chip / Shield Chip: Icon Chip + smallBold line; never drawn at 0; Shield chip 44pt hit, opens explainer sheet.
- Calendar Day Cell: 44pt, r8, 6 gap; states empty/lit/today/at-risk/milestone/shield-saved/pending(dashed)/future; 28pt mini variant.
- At-Risk Pulse: opacity 1 to 0.45, 1.6 s, max 3 cycles on focus then static; reduced motion = static outline.
- Leaderboard Row: 56pt min, rank, neutral person / visibility_off chip, never a photo, own row 2pt accent border + "You", no rank styling.
- Badge Tile: 2-column, earned accent+check+date; locked neutral + progress words, never a padlock.
- Goal Option: 44pt pill 1-7; two rows under 360.
- Celebration Overlay / Share Image: `background` surface, one r24 card on `surface`, 96/104 numeral, 700 ms count-up, 400 ms fade/scale, no confetti, no sound; share image 1080x1920 built on device, gym name+logo only (no GymOS wordmark, no member name, no other member data).
- Check-in result overlays: full-screen, fade in, alert role, colour + icon + title.
- App Launch splash: background `#0A0F17`, orange bar-glyph mark, no gym branding, default cross-fade only.
- Reserved mascot slots: zero-height when keys empty (`engage.*.mascot`); no mascot in V1.8.

## 2. Behavioural rules that must survive a visual revamp

**MA-10 gate and result states (E MA-10).** Camera auto-activates on tab entry; QR only, no manual input; camera + decode work offline; permission-denied replaces viewfinder (lock + "Camera access needed" + [Open Settings]); 15 s nudge "Move closer".
- Success online: green, "Checked in" + time, auto-dismiss 2.5 s, haptic medium impact.
- Success offline: green, "Checked in / 08:14 AM . Syncing...", 2.5 s; recorded to local SQLite immediately, syncs on reconnect.
- Free session used: same green + sub-line "Free session used".
- Denied Expired: red, "Access denied", [See front desk], NO auto-dismiss, haptic error. Red is reserved for expired membership.
- Already checked in: amber, [OK], no auto-dismiss. Wrong QR: amber, [Try again], no auto-dismiss.
- Session-required (guest, charging gym): `info` blue overlay, ticket icon, "Pay for your session", [Pay now] (only if Tara connected) to MA-17, [See the front desk]; no auto-dismiss; haptic error. Never `danger`.
- Offline guest at charging gym: `info` overlay, hourglass, "Check-in saved - your session will be verified", [OK], no auto-dismiss, haptic warning (not green: not yet a confirmed visit).
- Post-sync denial: dismissible `info` notice card on Home under header ("wasn't counted"), stays until [Got it]; a denial must never be silent. Verified-on-sync = no notice.
- Offline banner (everywhere, persistent amber, under branded header): "You're offline - check-in still works." Home queued banner: "Offline check-in pending sync..." (guest at charging gym: "...waiting to be verified...").

**Home gate/status (E MA-09).** Status badge: active green, expiring_soon orange, grace_period orange + warning icon ("you can still check in"), expired red ("See front desk to renew"), no plan gray. Expired: Check In quick action becomes "See front desk" (info bottom sheet); tab still navigable; at-risk hint and N-08 hidden for expired. [Renew] first in quick actions for expiring/grace/expired when Tara connected, else "See front desk" sheet. Guest status card swaps expiry for sessions line: "Today covered" success, "Pay per session" neutral (usable sessions) / info (none). [Pay for a session] only when no usable session AND Tara connected. Guest exempt cases (charging off, not Pay-per-session, price 0) see Home as shipped.
- Root guards replace the whole tab app: Awaiting Registration, Gym suspended (neutral, no billing words). Session expired: redirect to login + toast "Your session expired. Please log in again." (this is the session-required/auth rule).

**Guest handling.** Charging is per-gym switch; guests book classes free; session consumed when staff mark attended. Rewards card on Home (flat, never raised), absent not empty when off. Free sessions never appear as payments. Lapsed sessions drop silently. Engagement features apply to guests too (FR-225).

**Status colours (D Colors, Do's).** success `#1E8E3E`, warning `#D97706`, danger `#DC2626`, neutral `#6B7280`, info `#2563EB` are PLATFORM-FIXED, never take gym colour. Every status = colour AND label AND icon. `info` = recoverable act-now (not danger, not warning). warning also = at-risk (outline+glyph only, words in body colour). Never red for at-risk/missed/ended streak. Locked/disabled = neutral only.

**Accent rules (D frontmatter, Brand).** Platform shell (onboarding MA-01..08, auth, splash) ALWAYS platform accent `#E0971F`. After gym branding cache loads (24 h cache; header loads from cache with no skeleton), gym `primary_color` replaces `accent` on authenticated member surfaces (header, buttons, nav highlights, ring/loyalty fill, lit cells). Accent is the only token a gym overrides. Known gap: no mobile contrast guard on gym accent (recommended follow-up).

**Accessibility floor (E Accessibility Floor, Member App).** Labels on all interactives; colour never the only signal; result overlays use `alert` role; touch targets min 44x44pt; text scaling to +2 steps without clipping (ring card stacks at >130% or <360 wide; calendar numerals clamp at 130%, legend/day-detail lines not clamped); OTP boxes "Digit n of 6"; language switch re-announces title; toggle labels state their state; charts/stamp rows/arcs decorative with sentence labels; ring = one progressbar; calendar cell labels full sentences with weekday+date, never "12/11"; leaderboard rows one element, "Rank 4, Chantal N., 11 visits"; first-open notice is a focus-trapped modal; reduce-motion removes pulse/count-up (haptic stays); nothing flashes >1/s; at-risk hint polite live region, not `alert`.

**Voice and tone (E Voice and Tone).** Short, plain, factual; no hype, no exclamation marks, no codes ("Error 403"), no game words (unlock, level up); say what the member built / what is in reach, never what was lost or missed; no countdown pressure ("last chance"); never "0 weeks"/"Streak: 0"/"0 Shields"; no billing words to members; no individual named in comparison lines; leaderboard consent wording offers a real choice; microcopy is catalog-keyed (`engage.*`), speaker-neutral (no "I"). Vocabulary: visit, weekly goal, ring, streak, Shield, comeback, leaderboard, Anonymous, badge (never trophy/prize), gym challenge, Your month. Session (paid day-visit, EN) vs class; FR "séance" vs "cours". The apps say "gym" for every category.

**i18n rules (E Foundation, Voice).** EN + FR only today. Resolution: saved account preference > device locale > EN. No hardcoded strings; plural-aware ICU keys (one/other); EN and FR key counts must match on every PR; FR reviewed together, equivalent in tone not literal. XAF integers only, no decimals: "25 000 XAF" (FR) / "25,000 XAF" (EN). Language switch immediate, no reload, saved to account. MA-01 shows both language names always, flag emoji + name in own language. Language chosen at MA-01 is provisional until MA-08.

**Other behavioural rules.** Onboarding linear, no skipping, no tab bar; validation on submit not per keystroke; button loading = spinner inside, width locked; MA-04 back swallowed. Privacy: Progress data/photos visible to member and assigned coach only (photos default NOT shared); leaderboard never shows photo/phone/identifier; unseen notice = member still shown Anonymous; no swipe-dismiss on that sheet. Offline: check-in and Progress logging queue (client_id); classes/goal save/leaderboard choices need connectivity; engagement counts only corrected after sync (dashed cell). Tab bar: active tab accent icon+label, re-tap scrolls to top, no indicator bar. Gym switch swaps everything to the active gym. Transitions: onboarding/pushed routes slide left/right, sheets slide up, overlays and tab switch fade/cross-fade. Haptics table (success medium, denied error, OTP warning, MA-20 success, goal light, none for passive notices).

## 3. Member-app key flows

| ID | Flow | Climax beat |
|---|---|---|
| Flow 1 (UJ-1) | Kwame's First Check-In (SMS > install > MA-01..08 > MA-09 > MA-10) | Scan-to-green-screen in under 2 seconds; no paperwork; works the first time |
| Flow 2 (UJ-2a) | Amara's Grace Period, the renewal moment (member side: green success, unaware) | 45 seconds; Amara never knows anything was wrong, money collected at the door |
| Flow 3 (UJ-2b) | Amara Returns Expired (MA-09 red, MA-10 red denied overlay) | System catches Amara at the door, not in an audit three days later |
| Flow 8 (UJ-7, V1.5) | Amara Tracks Her Progress (MA-15, rest-day evening) | The photo she uploaded is private by default; nobody, not even her coach, sees it until she shares |
| Flow 12 (UJ-11, V1.6) | Ange Pays Per Session (guest; pay-to-scan, offline variant) | The forgotten-payment Thursday costs one extra scan and the gym nothing; the app never pretended she was checked in |
| Flow 16 (UJ-15, V1.8) | Mireille Keeps Her Week (ring, streak, Shield, at-risk reminder, calendar, 30th-visit celebration) | Saturday evening: one calm reminder, one amber cell with hours left; she goes because the week she built is worth protecting, not because anything scolded her |

Count: 6 member-facing flows of 18 total (others: Flows 4-7, 9-11, 13-15, 17-18 are staff/admin/public). Flow 12 and 16 also touch admin screens.

## 4. Current member-app tokens (D)

Colours (mobile dark theme; values from `theme.ts` dark palette as cited in D Brand & Style):
- background `#0A0F17` (navy near-black); surface `#141F30`; elevated surfaces `Brand.primary`; border = existing dark `border` token (hex NOT stated in the spine).
- Platform light tokens exist but the member app is dark: primary `#1B2A41`, accent `#E0971F`, background `#FAFAF7` (light, used for platform shell/dashboard).
- success `#1E8E3E` (on dark ~4.6:1), warning `#D97706` (~5.0 on `#0A0F17`, ~4.3 on `#141F30`), danger `#DC2626` (3.98:1 on dark), neutral `#6B7280`, info `#2563EB` (white text 5.17:1; 3.72:1 on dark).
- Icon/splash fill `#1B2A41`, mark in accent orange.

Typography: Barlow (400/500/600/700/800), app-wide on member app (dashboards use system-ui).
| Style | Weight | Size/line | Case |
|---|---|---|---|
| title | 800 | 40/46 | UPPERCASE +0.5 tracking |
| subtitle | 700 | 26/32 | UPPERCASE +0.5 |
| statNumeral | 800 | 32/36 | as typed, tabular |
| celebrationNumeral | 800 | 96/104 | as typed, tabular |
| default | 400 | 16/24 | sentence |
| smallBold | 600 | 14/20 | sentence |
| small | 500 | 14/20 | sentence |
Min text 14sp.

Rounded: chip 8, card 16, hero 24, pill 999. Spacing: 2, 4, 8, 16, 24, 32, 64 (half/one/two/three/four/five/six). Elevation: flat = 1px border; raised = iOS shadow `#000` opacity 0.24 radius 8 offset y4, Android elevation 4, no border; "raised only reads on the dark theme: do not apply to light-mode tokens".

Components (frontmatter): card.flat {r16, border 1, pad 16}; card.raised; iconChip 36/r8/border 1; statNumeral; loyaltyProgress; sessionChip; goalRing {120, stroke 12, gap 8deg, max 7}; streakChip; shieldChip {hit 44}; calendarDayCell {44, gap 6, r8, mini 28}; leaderboardRow {min 56, rank col 32, self border 2}; badgeTile {r16, chip 48, 2 cols}; goalOption {44, pill}; atRiskPulse; celebrationOverlay; celebrationNumeral; shareImage {1080x1920, logo max 120}.

Platform-wide vs gym-overridable: ONLY `accent` is gym-overridable (member-facing, post-branding-cache). Platform-fixed: primary, background, surface, border, success, warning, danger, neutral, info, all typography, radii, spacing, status semantics, splash, onboarding shell. Gym name/logo appear in header, celebration card, share image.

## 5. Conflicts with the revamp decisions

1. **Dark only.** D Brand & Style: "Member App is dark-themed ... not being revisited"; `raised` explicitly "do not apply to light-mode"; all contrast figures, `background`/`surface`, splash, celebration background, share image background are dark-only. No light member palette, no `border` hex, no light status-colour contrast checks exist. The old light `#FAFAF7` is the platform/dashboard token, not a member theme.
2. **Arabic / RTL / Western digits.** Absent entirely. E Foundation Localization is EN + FR only; MA-01 has two language cards and a bilingual two-line heading (needs three); MA-12 language is a two-segment EN|FR toggle; "EN and FR counts must match", FR-specific vocabulary tables; ICU plurals use only one/other (Arabic needs zero/one/two/few/many/other); layouts assume LTR (top-left back arrow, "slide left forward / slide right back", chevrons, ring segment order, progress bar fill, month prev/next chevrons, rank column left, OTP boxes, calendar Monday-first); Barlow has no Arabic glyphs; UPPERCASE title/subtitle styles do not apply to Arabic; number format "25 000 / 25,000 XAF" says nothing on Arabic separators (Western digits requested). MA-01 flag emoji for languages: old spine's own public-surface rule says "No flags, ever: a flag stands for a country, not a language"; flags also clash with Arabic (no single country).
3. **Native tab bar kept.** Compatible: 5 tabs (Home, Check In, Classes, Progress, Profile) with icon + label, accent active colour, no indicator bar. Only tension: spine specifies badge dots on Home (red expired / orange expiring) and forbids engagement dots; keep.
4. **Photography-led design.** Compatible: D says GymOS stays "icon + data-forward rather than photography-heavy" (per-gym stock photography looks fake across tenants); reference kit `imports/gymnation-ui-kit-*.png` is inspiration only. Photography in the old spine is functional only (profile photo, progress photos, gym logo); leaderboard bans photos. The Public Page templates (Classic/Volt) are "bold and photographic" but are web, not member app.
5. **No HTML mocks.** Old spine cites six HTML mocks in `ux-gym_os-2026-07-04/mockups/` (`key-ma09-home.html`, `key-ma09-home-guest.html`, `key-ma10-session-required.html`, `key-ma12-profile.html`, `key-launch-splash.html`, plus template seeds) and says "mocks are references; spine wins". V1.8 screens (MA-18..23) say "Mock: none (text design)" and cite an "owner rule: no mock designs". The revamp must not reference or reproduce those mocks.
6. Other tension worth noting: gym-colour `accent` on a light background has no contrast guard (only flagged for dark); `celebrationNumeral` 96/104 and fixed 120pt ring/44pt cells assume LTR + dark; dark-only `border`/`surface` tokens have no light counterpart; "Barlow" + "Android portrait primary" assumptions untouched by the decisions.
