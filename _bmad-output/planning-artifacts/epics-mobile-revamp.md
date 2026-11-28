---
stepsCompleted: [1, 2, 3, 4]
status: draft  # validated by the checks in step 4 of bmad-create-epics-and-stories; stays draft until the owner approves the epic structure
scope: Member app revamp only (apps/mobile). Epics 32 to 38. Separate file from epics.md (Epics 1 to 31, unchanged) so the revamp stays on feat/mobile-revamp until the owner accepts it on a real device.
created: 2026-11-28
inputDocuments:
  - _bmad-output/planning-artifacts/prds/prd-gym_os-2026-11-28/prd.md (final; FR-252 to FR-270, NFR-030 to NFR-035; FR-256 amended 2026-11-28)
  - _bmad-output/planning-artifacts/ux-designs/ux-gym_os-2026-11-28/DESIGN.md (final)
  - _bmad-output/planning-artifacts/ux-designs/ux-gym_os-2026-11-28/EXPERIENCE.md (final)
  - _bmad-output/planning-artifacts/ux-designs/ux-gym_os-2026-11-28/.working/verified-facts.md
  - _bmad-output/planning-artifacts/architecture.md (master, mobile and i18n sections; no new architecture document for this revamp)
  - _bmad-output/planning-artifacts/architecture/architecture-gym_os-2026-08-11/ARCHITECTURE-SPINE.md
  - _bmad-output/planning-artifacts/epics.md (master, for numbering and story format)
---

# gym_os - Member App Revamp: Epic Breakdown

## Overview

This document breaks the mobile app revamp into epics and stories. It decomposes the revamp PRD (FR-252 to FR-270, NFR-030 to NFR-035) and the final UX spine pair (DESIGN.md and EXPERIENCE.md) into work a single dev agent can finish in one session. It continues the numbering of `epics.md`, whose last epic is 31.

Ground rules that apply to every story:

- **Branch and acceptance.** All work lands on `feat/mobile-revamp` (local, not pushed). Nothing merges to master until the owner accepts it on a real device in both themes and three languages (FR-269). The revamp starts after 1.8 is public.
- **Presentation only (NFR-030).** Check-in, payments, streaks, leaderboard privacy and counts, and authorization do not change. Eleven accepted logic changes are the only exceptions, each in its named story: onboarding persistence across a language restart, the saved language as source of truth, Arabic as a client and server language, Arabic notification templates, the theme preference store, gym accent contrast against the background, restart blocked while a payment is in flight, decimal separator by locale, gym name and logo on the gate screens, and scroll containers for the workout plan and notifications.
- **Follow-up, not built here (owner decision 2026-11-28).** The new payment states (unknown, retry blocked, fallback, offline while waiting), push deep linking, the Home tab status dot, the camera hardware failure state, the OTP lockout Try-again, a global offline signal, and a non-visual check-in alternative. They are designed in the spines and listed again at the end of this file.
- **Proof the repo can give.** The mobile test suite is node-only (vitest on `src/**/*.test.ts`, 39 files, no component renderer, no mobile end-to-end suite). A story is proven by pure-function and source-reading tests, typecheck, the i18n key-parity script, lint once story 32.2 adds it to the gate, and the owner's device check. The PRD's SM-2 ("existing end-to-end flows pass") therefore rests on the existing 39 test files plus the device checklist, not on a mobile end-to-end suite.
- **One native build.** Right-to-left, the tab bar icons, the splash and the app icon change native configuration. They ship as one native build with a staged rollout and the previous build as rollback (NFR-035). They cannot ship over the air.
- **Delivery order (PRD open question 4).** Foundations first (they gate every screen), then Arabic and right-to-left infrastructure (its own epic, NFR-035) so every screen restyled afterwards is built right-to-left ready, then screens in the order members use them (daily path, engagement, the rest, onboarding and gates), then acceptance and release.
- **Extraction before restyle (FR-257).** Every large screen gets a story that separates presentation from logic, proven by the existing tests passing before and after, ahead of the story that restyles it.

## Requirements Inventory

### Functional Requirements

FR-252: The member app draws colour, type, spacing, radius, elevation and motion from design tokens in one place (UJ-3).
- No screen contains a hard-coded colour hex; a lint or test fails when one is introduced.
- The existing literals in `IconChip.tsx`, `subscription-status.ts` and the Home occupancy colours are moved to tokens.
- Tokens exist for both themes and for the gym accent.

FR-253: The type scale has distinct display, heading, body, label and numeral styles with visibly different size and weight (UJ-3).
- At least one style on each screen is a display or numeral style at least twice the body size `[ASSUMPTION: ratio to be set by the UX pass]`.
- Tab labels, headings and all copy go through i18n; no hard-coded English remains.

FR-254: The component library offers at least these distinct patterns: hero module, plain list row with divider, stat numeral, tile, bottom sheet, segmented control. No screen is a vertical stack of identical cards (UJ-3).
- Each screen's specification names its dominant element.
- A card is allowed, but not as the default container for lists.

FR-255: Expo starter assets and comments are removed or replaced: the Profile tab's `explore` icon, `animated-icon`, `web-badge`, the starter header comment in `theme.ts` (UJ-3).
- A search for those files and strings in `apps/mobile` returns nothing.

FR-256: Each screen is redesigned with a dominant element and a documented hierarchy, with no loss of action, state or data (UJ-3). Out of scope: new features, new data, new navigation structure, new routes.
- The 5 tabs, 8 onboarding steps plus lockout, all stack screens and both gate states are covered; a coverage list in the UX document maps each route to its redesigned specification.
- Each screen's loading, empty, error, offline and suspended states are designed, not left as defaults.
- Payment screens also design the mobile-money states: waiting for approval, timeout with unknown status, retry blocked, and the fallback to another method. A timeout is shown as "unknown", never as failed.
- Where a screen shows the streak, the streak number is its dominant element.
- No screen can show a blank screen while loading or on error.
- Existing end-to-end flows pass unchanged in behaviour.
- Deferred by owner decision (2026-11-28): the mobile-money unknown (timeout), retry-blocked and fallback payment states (with differentiated failure, offline-while-waiting and success extras) move to a separate follow-up and are not shipped by the revamp; MA-30 and MA-17 keep today's phases, restyled (waiting for approval, "still waiting" after 45 s, verified, flagged/not approved).

FR-257: Large screen files (Home 981, Profile 1073, Check In 738 lines) are split so presentation components can change without touching business logic (UJ-3).
- No behaviour change, proven by existing tests passing before and after each extraction.
- The split for a screen lands before that screen is restyled, so a restyle never edits business logic.

FR-258: The member app offers a light theme designed as its own, not an inverted dark one (UJ-1).
- Every screen is designed and verified in both themes.
- Status colours keep their meaning in both themes and meet the contrast rule in NFR-031.

FR-259: A member can follow the device theme or choose dark or light explicitly, and the choice persists (UJ-1).
- Default is follow-device `[ASSUMPTION: default is device theme, not forced dark]`.
- Changing the setting updates the visible screen without a restart.

FR-260: The gym accent applies to defined roles only (primary action, selection, progress), and a gym colour that fails contrast in the current theme is adjusted automatically for text and controls (UJ-1).
- Tested with at least one very pale and one very dark gym colour in each theme.
- Status colours and the platform shell (onboarding, auth) keep the platform accent, as in the existing UX rule.
- Uses the existing `lib/color-contrast.ts` where it fits.
- The UX pass decides, colour by colour, which hard-coded colours stay platform-fixed status colours and which take the gym accent; the occupancy colours are the open case.

FR-261: The gym's logo and name appear in defined places so two gyms' apps are distinguishable at a glance (UJ-1).
- Placement is specified per screen in the UX pass.
- `[ASSUMPTION: no per-gym layout or typeface in this revamp; competitors document only logo and one or two colours]`.
- If Apple rejects the shared app for being near-identical across gyms, the fallback is deeper per-gym identity (open question 3), not a revert.

FR-262: The member app is fully available in Arabic: every string, including onboarding and gate states (UJ-2).
- A key-completeness check proves Arabic has every key English has.
- The Arabic file has correct plural forms for every counted string (Arabic has six plural categories; English and French have two), and dates and the start of the week read correctly.
- Translations come from a stated source and are read by a native Arabic reader before acceptance `[ASSUMPTION: a human reviewer is named by the owner before acceptance]`.
- A language choice is offered in onboarding and in settings; these two controls and the theme control in FR-259 are the only settings added.
- Server-rendered content is covered by FR-270.

FR-263: When Arabic is active the whole app lays out right to left (UJ-2).
- Directional icons (back, chevrons, progress) mirror; non-directional icons (play, check) do not.
- Layouts use logical start and end, not left and right. Absolutely positioned elements and animations are checked in right-to-left. Progress bars and rings fill from the right.
- FCFA amounts, phone numbers and Latin gym names are isolated so they do not reorder inside Arabic text.
- Switching between a left-to-right and a right-to-left language prompts a restart; this is built into the flow, not a surprise.
- Onboarding progress and any entered code survive that restart. The restart is blocked while a payment is in flight.
- The native tab bar mirrors with the system layout direction (FR-268).

FR-264: Numbers display as Western digits (0-9) in the Arabic locale. Owner decision, 2026-11-28 (UJ-2).
- No Eastern Arabic digits (٠-٩) appear anywhere in the app, including dates, counts and prices.

FR-265: Icons come from one deliberate set chosen for the revamp, used the same way on iOS and Android, replacing the default Material Icons (UJ-3).
- Every icon on every screen comes from the chosen set or a bespoke one. No mixed families.

FR-266: Photography is not a structural device. A small number of stock images may appear where a screen would otherwise feel empty (empty states, celebration, splash) (UJ-3).
- The UX pass lists every image in the app `[ASSUMPTION: "very few" means a single-digit count in the whole app; the UX pass proposes the number and the owner approves it]`.
- The app has no upload, per-gym photo or image-heavy layout requirement.
- Each stock image has a verified licence.

FR-267: The splash screen and app icon are on-brand and consistent with the new look (UJ-3).
- The Expo starter background and icon are gone, as the Epic 15 UX pass already noted.

FR-268: The app keeps the OS native tab bar (`expo-router/unstable-native-tabs`). Owner decision, 2026-11-28. The revamp designs within it and does not build a custom tab bar (UJ-3). Out of scope: a custom tab bar shape; reopening it needs a new decision.
- The tab bar is still the native one after the revamp.
- Tab labels, icons and the active-tab tint follow the theme, the gym accent and the locale within what the native bar allows.
- The decision is logged in `docs/decisions.md` before any tab bar work.

FR-269: The revamp is accepted by the owner reviewing every screen on a real device in both themes and in English, French and Arabic (UJ-3). Out of scope: automated visual scoring; the owner's eye is the test.
- A review checklist lists every screen by route and records pass or fail with a note.
- A screen fails if the owner says it still reads as the same pattern as another screen, or if it breaks parity, contrast or right-to-left layout.
- Failed screens are reworked, not argued. A screen is reviewed at most three times before the owner and the UX pass revisit its design.
- Arabic is also passed by a native Arabic reader named by the owner (FR-262).

FR-270: Notifications and emails that the system sends to a member are available in Arabic when the member's language is Arabic. Owner decision, 2026-11-28: in scope. This is backend work, so the "no new data" line in PRD section 5 does not cover it (UJ-2).
- The language value Arabic is accepted and synced to the server.
- Notification and expiry templates that today fall back to English for any language but French have an Arabic version.
- Gym-authored content (plan names, class names, gym messages) is shown as the gym wrote it.

### NonFunctional Requirements

NFR-030: Behaviour parity. The revamp changes presentation only. Check-in, payments, streaks, leaderboard privacy (NFR-027) and counts (NFR-028) behave exactly as before.
- Payment screens are in scope for presentation; payment logic is frozen.
- Logic-frozen areas listed by E Screen Migration Notes item 4: check-in (scan guards, 400 ms deferral, permission flow, offline queue, overlay rules, `shouldShowOfflineVerify`); payments (phase machine, realtime plus 5 s poll, resume, double-submit guards, amount derivation, `resolveRefusal`); engagement (counting, gate, `loadSeq`, one shared read, week and month boundaries, at-risk windows, shield rules, `get_my_badges`, milestone record-then-acknowledge); privacy (leaderboard NFR-027 and FR-228, progress photos signed URLs and default private); onboarding (MA-08 write order, `isOnboarded` wait in MA-27, gate precedence, OTP digit filter and single hidden input); auth and caches (log-out cache clearing, member-scoped caches).

NFR-031: Contrast. Text is at least 4.5:1 and UI components at least 3:1 against their background, in both themes and with any gym accent after adjustment `[ASSUMPTION: AA is the bar]`.
- E states the standard as WCAG 2.2 AA with colour never the only signal.

NFR-032: Performance. No screen is slower than today on a mid-range Android phone on 4G.
- Home and the check-in screen are measured before and after `[ASSUMPTION: baseline to measure; master NFR-029 sets 2 seconds for ring, calendar and leaderboard]`.
- The install size does not grow beyond a budget set at the start of the UX pass, since the Arabic font and light theme add weight `[ASSUMPTION: budget not yet set; target device and data profile unmeasured]`. (E proposes the budget: see UX-DRs under Performance and install budget.)

NFR-033: Offline check-in unchanged. The offline check-in path (NFR-006) is designed and tested in the new look in both themes.

NFR-034: Locale readiness. Language and theme are chosen without breaking an in-progress flow such as onboarding or a payment.

NFR-035: Build and store. Right-to-left needs a new native build, with the supported locales declared, and cannot ship over the air.
- Arabic and right-to-left are costed as their own epic, apart from the restyle.
- Store review of the new build is planned for.
- Release default: one native build, released through the stores' staged rollout, with the previous build as the rollback `[ASSUMPTION: default, owner may change; right-to-left forces a native build either way]`.
- Apple may reject near-identical white-label apps, so identity beyond colour matters `[ASSUMPTION: from a Trainerize notice, unverified for gym apps]`.

#### Acceptance measures

- SM-1 (primary): Owner acceptance on a real device, every screen, both themes, three languages (FR-269). Validates FR-252 to FR-270.
- SM-2 (secondary): Parity. All existing end-to-end flows and unit tests pass with no behaviour change. Validates FR-256, FR-257.
- SM-3 (secondary): Arabic completeness. Zero missing keys, zero left-to-right screens. Validates FR-262, FR-263.
- SM-C1 (counter-metric, do not optimize): number of screens restyled. Counting screens rewards touching them, not making them good. Counterbalances SM-1.
- SM-C2 (counter-metric, do not optimize): crash and error rate in Sentry, unexpected logouts, check-in time and screen load time on a mid-range Android phone. A beautiful app that is slower or crashes more has failed. Counterbalances SM-1.

PRD constraints carried by the NFRs and not repeated as FRs: no new member features or data beyond Arabic on the server (FR-270); the theme and language controls are the only settings added; no streak or milestone sharing; no redesign of dashboard, coach portal, Super Admin or landing pages; no photography-led design or per-gym photo upload; no per-gym layout or typeface; no change to payments, check-in logic, engagement counting or authorization; no release before 1.8 is public.

### Additional Requirements

#### 1. Stack and tooling

- Installed stack is Expo SDK 58: `expo ~58.0.26`, `expo-router ~58.0.32`, `react-native 0.88.1`, `react 19.3.0`, `react-native-reanimated 4.7.1`, `react-native-svg 15.16.0`, `i18next ^26.3.6`, `react-i18next ^17.0.9`, TypeScript `~6.0.3`, vitest `^4.1.11` (`apps/mobile/package.json`). Experiments `typedRoutes` and `reactCompiler` are on (`apps/mobile/app.json`).
- `apps/mobile/AGENTS.md` tells agents to read the v57 docs; this is wrong (58 is installed). PRD open question 2 and ES Foundation say to correct it before the build epic. The architecture spine's stack table also still says SDK 57.0.20 (`_bmad-output/planning-artifacts/architecture/architecture-gym_os-2026-08-11/ARCHITECTURE-SPINE.md:427`). This is a one-line docs fix, needed as an early story.
- Expo and RN API drift already bit once: RN 0.88 removed `InteractionManager` (the check-in camera hold uses `requestIdleCallback` now), and `View`/`TextInput` are no longer instance types. Stories must read the v58 docs, not v57 (sprint-status.yaml, 2026-11-25 SDK 58 entry).
- Native tabs: `expo-router/unstable-native-tabs` in `apps/mobile/src/components/app-tabs.tsx` (kept by owner decision, FR-268). It uses `NativeTabs.Trigger.Icon` with `sf=`/`md=` symbols for Check In, Classes, Streak, and PNG template images for Home and Profile (`apps/mobile/assets/images/tabIcons/home.png`, `explore.png`, with @2x and @3x). Tab labels `Home`, `Check In`, `Classes`, `Profile` are hard-coded English; only Streak uses `t()`. Revamp needs five Phosphor PNG pairs (Regular and Fill) and localised labels. Allowed and forbidden tab bar changes are in ES "Responsive & Platform" (no custom shape, no raised button, five tabs max on Android, Streak never hidden).
- Fonts: Barlow only, via `@expo-google-fonts/barlow ^0.4.1` loaded at runtime with `useFonts` in `apps/mobile/src/app/_layout.tsx` (weights 400 to 800). The root gate returns `null` until fonts load, so Tajawal needs the same treatment. The `expo-font` plugin in `app.json` has no embedded font list, so runtime loading needs no native rebuild. Tajawal (`@expo-google-fonts/tajawal`, not installed; the Google set has no weight 600, DESIGN maps 600 to 700) is a JS dependency, so adding it alone needs no native build. Per ES Screen Migration Notes item 7, load it only when Arabic is active. Barlow digits are the numeral face in Arabic too (DESIGN.md:212 area).
- Icons: today `@react-native-vector-icons/material-icons ^13.1.2` is used in 24 files under `apps/mobile/src` (a native font, about 357 KB per ES). Phosphor is not installed. The package choice is open (a Phosphor React Native package renders over `react-native-svg`, already a dependency, so it adds no native module; confirm at story time, the spines name only "Phosphor"). Material Icons removal means all 24 files migrate in the same epic, or two icon systems coexist for a while.
- Other new native dependencies the spines need: none named. Everything in them (tokens, themes, components, skeleton pulse, count-up) maps to existing deps (`react-native-reanimated`, `expo-haptics`, `expo-symbols`, `expo-glass-effect` unused by design). Do not add a UI kit (ES Foundation: "No third-party component kit").
- Dead code to delete with FR-255 (ES Screen Migration item 6): `StatTile`, `collapsible`, `hint-row`, `external-link`, `web-badge`, `animated-icon` logo parts and web variants, starter `Fonts` map and `global.css` web fonts, `apps/mobile/scripts/reset-project.js`, `explore.png`. `constants/theme.ts` imports `@/global.css`.
- Docs rule: the tab-bar decision must be logged in `docs/decisions.md` (newest first, dated entry) before any tab bar work (FR-268, ES Migration item 2). `decisions.md` line citations rot; verify after adding an entry.

#### 2. Build and release

- EAS profiles (`apps/mobile/eas.json`): `development` (dev client, internal), `preview` (internal, `autoIncrement`), `production` (`autoIncrement`, env `production`). `appVersionSource: remote`, so build numbers are EAS-managed. Version today is `app.json` `"1.8"` and `package.json` `1.8.0`. Submit config: iOS `ascAppId 6798403711`; Android `track: "internal"` (the public listing is promoted by hand in Play Console). Android also needs `GOOGLE_SERVICES_JSON` EAS file variable or the local gitignored `google-services.json` (`apps/mobile/app.config.js`).
- 1.8 status: iOS build 23 finished and Android build 24 was queued from master `4644cb5` (sprint-status, 2026-11-25); the owner will publish 1.8 in both stores before Monday 2026-11-30 (engagement epoch). PRD section 5: "No release before 1.8 is public. The revamp starts after it." Stories must not assume the revamp ships before that.
- No OTA exists: `apps/mobile` has no `expo-updates`, no `runtimeVersion`, no `channel` (`docs/deploy-runbook.md` section 6, grep-confirmed again: no match in `app.json` or `package.json`). Every revamp change, including a fix, is a new store build. NFR-035 default: one native build, stage-rolled out by the stores, previous build is the rollback. Adopting `expo-updates` is an open decision in the runbook and is not in the revamp scope; do not add it silently.
- RTL needs a native build: nothing declares RTL today (`supportsRTL`, `I18nManager`, `forceRTL` have zero hits in `apps/mobile/src` and `app.json`). The `expo-localization` plugin in `app.json` has no `supportedLocales`. The story must declare supported locales (en, fr, ar) and RTL support in `app.json` and localise the permission strings (camera and photos strings are English literals in `app.json`). The direction flip also needs an app restart at runtime (FR-263, NFR-035).
- Splash and icons: splash plugin `backgroundColor #0A0F17`, adaptive icon background `#1B2A41`, `userInterfaceStyle: automatic` already. Splash and share-image colours must be reviewed for the light theme (ES Migration item 5); a dark/light split splash would need a second variant in native config.
- Release steps already used (`docs/deploy-runbook.md` section 5, `docs/production-readiness.md`): `eas build --profile production`, install from TestFlight and confirm launch, then `eas submit`; a zero exit from `eas submit` is not proof (poll `eas submit:list`); wrap `eas` commands in a retry; `--clear-cache` on the first build after a dependency change; Apple phased release can be paused within 7 days; Play staged rollout is set by hand in Play Console. Production deploy permission can be refused by the classifier; give the owner the `!` line (memory note).
- Sentry sourcemaps gap: mobile crashes are unsymbolicated (memory note), so Sentry counter-metric SM-C2 is read from breadcrumbs.
- Performance baseline (NFR-032): measure Home and Check In on a mid-range Android on 4G before the first screen is restyled; install-size budget `[ASSUMPTION]` of at most 1.5 MB above baseline after removals, TTI at most 10% slower (ES Migration item 7). The baseline measurement is an early story.

#### 3. Where the code lives today (apps/mobile/src)

- Theme: `constants/theme.ts` (`Colors.light` and `Colors.dark`, `Fonts` starter map, `Spacing`; `Colors.light` is placeholder, "not actually served"). `hooks/use-theme.ts` is literally `return Colors.dark` (device scheme ignored). `hooks/use-color-scheme.ts` re-exports RN's hook (web variant exists). Root `_layout.tsx` forces `ThemeProvider value={DarkTheme}` and `StatusBar style="light"`. `components/themed-text.tsx` and `themed-view.tsx` are starter leftovers. `constants/brand.ts` holds `Brand.primary #1B2A41`, `accent #E0971F`, `background #F4F4EF`.
- Gym accent: `hooks/use-gym-accent-color.tsx` (module-level cached fetch of `gyms.primary_color`, hex validated, falls back to `Brand.accent`; context default is the platform accent, which is how onboarding stays platform-coloured). `lib/color-contrast.ts` has only `getContrastTextColor` (YIQ, returns black or white); there is no background-contrast check (this is logic-change item 6). No test file for it today.
- Hard-coded hex: 134 literal hex values in 33 non-test files under `apps/mobile/src` (counted with grep; ES says "about 105 in about 35", so the count is higher now). Heaviest users: `app/(tabs)/index.tsx`, `profile.tsx`, `checkin.tsx`, `classes/index.tsx`, `pay-session.tsx`, `renew.tsx`, `plan.tsx`, `constants/payment-status.ts`, `subscription-status.ts`, `info-status.ts`, `lib/shareImage.ts`.
- Locales: `locales/en.json` and `fr.json`, 828 lines each, 42 `_other` plural keys in en. Only `en` and `fr` exist. `locales/engage.test.ts` asserts keys and placeholders for `engage.*` and `n08.*` using en/fr only (one and other plural forms); it will need an Arabic dimension.
- Key-parity script: `scripts/check-i18n-key-parity.mjs`, run as `pnpm run check:i18n`. It loops four hard-coded locale dirs and compares only `en.json` against `fr.json` (flattened keys, no plural check). The mobile dir is `apps/mobile/src/locales`. Arabic needs: add `ar.json` to the mobile dir only (the other three dirs stay en/fr, so the script needs per-dir locale lists), and a new check that every plural key has the six Arabic forms (zero, one, two, few, many, other). It runs in ci.yml `typecheck` job and in ci-local `static`.
- Language handling: `lib/i18n.ts` (`RESOURCES` en/fr, `MobileLocale = keyof RESOURCES`, `detectDeviceLocale()` returns fr only when device language is fr, else en, with `fallbackLng 'en'`; singleton instance initialised at import). The hard-coded `i18n.language === 'fr' ? 'fr' : 'en'` pattern appears in: `app/_layout.tsx:84`, `app/goal.tsx:78`, `app/(tabs)/profile.tsx:572`, `hooks/use-home-engagement.ts:46`, `use-badges.ts:23`, `use-leaderboard.ts:53`, `use-home-leaderboard.ts:37`, `use-calendar.ts:45`, `components/ui/PhoneInput.tsx:25,38,75,88`; `lib/weeklyGoalSheet.ts:63,80` (`intlLocale`: `fr-FR` else `en-GB`, month long vs short), `lib/streakReminder.ts:12` (`18 h` vs `6 pm`), and `lib/languageSync.ts:7` (`SyncedLanguage = 'en' | 'fr'`). `constants/countryNames.ts` is a generated en/fr table (`apps/mobile/scripts/generate-country-names.mjs`) and needs an Arabic column regenerated. 27 other `toLocaleDateString`/`Intl` call sites format dates and need Western digits (`numberingSystem: 'latn'`, FR-264).
- Language sync: `lib/languageSync.ts` (`syncPreferredLanguage`, per-member AsyncStorage note `gymos.preferredLanguageSynced.<userId>`) with `lib/languageSyncDefaults.ts`; called from the root `_layout.tsx` effect. It writes the displayed language, so it can overwrite the server value (logic-change item 2). `app/onboarding/plan.tsx:185-192` writes `users.preferred_language` at MA-08. Profile switcher: `profile.tsx` `handleLanguageChange` (line 402, two hand-rolled en/fr buttons at about 700-730). Onboarding language screen: `app/onboarding/language.tsx` (two cards). Tests: `lib/languageSync.test.ts`.
- Onboarding state: `lib/onboarding-context.tsx` is plain `useState` (language, phone, otpVerified, goal, experienceLevel); nothing is persisted (logic-change item 1). Gate sequencing guard lives in `app/onboarding/_layout.tsx`. Root gate precedence (suspended, awaiting-registration, onboarding, tabs) is in `app/_layout.tsx` `RootNavigator` and is frozen.
- Notifications and push, client: `services/pushTokens.ts` (registration, token change listener), `services/notificationHistory.ts` (reads `notifications` table; types N-01 to N-08), `services/notificationPreferences.ts`, `app/notifications.tsx` (252 lines, no scroll container; tap marks read, no deep link; both frozen or follow-up). Client-composed text: `lib/streakReminder.ts`, `n08.*` keys.
- Notifications and push, server: no edge function builds push text (AD-25: DB-triggered, `pg_net` to Expo Push). The text is hard-coded per language inside plpgsql functions, each normalising `lower(coalesce(u.preferred_language,'en')) = 'fr' then 'fr' else 'en'`. Current live definitions: `private.send_push_notification` (N-01 to N-03, latest 0194 `supabase/migrations/0194_no_expiry_notifications_for_inactive_gyms.sql`), `private.send_payment_push_notification` (N-04, N-05, latest 0084), `private.send_quiet_gym_alert` (N-06, 0084), `private.send_class_reminder` (N-07, 0084), `private.engagement_reminder_text` and `send_engagement_reminder` (N-08, 0191, takes `p_language = 'fr'`). Also check `0181_class_slot_editor_and_cancel.sql:1123` (a language CASE) and whether the shield, milestone and badge notices write text server-side (not verified here). The history rows store the already-rendered title and body, so old rows stay as written.
- Large screens: `app/(tabs)/index.tsx` 981 lines (Home), `app/(tabs)/profile.tsx` 1073, `app/(tabs)/checkin.tsx` 738, plus `app/workout-plan.tsx` 405 (no ScrollView) and `app/notifications.tsx` 252 (no list). Home, Profile and Check In must be split into presentation parts before restyle (FR-257; suggested seams in ES Migration item 1), with existing tests green before and after.
- Shared UI today (`components/ui/`): `Badge`, `Button`, `Card`, `IconChip`, `ListItem` (string-sniffs `'→'`/`'×'` meta), `OtpInput`, `PhoneInput`, `ProgressSteps`, `SegmentedControl`, `StatTile` (dead), `collapsible` (dead), `CountryPickerModal`. Feature components are flat in `components/` (about 30 files: `GoalRing`, `WeeklyRingCard`, `RewardsCard`, `LogEntrySheet`, `ShieldExplainerSheet`, `LeaderboardNotice`, `ShareImageComposition`, `app-tabs.tsx` and `.web.tsx`, and others). The four hand-rolled toasts and 13 error styles collapse into shared components (ES Migration item 5).
- Physical-direction styles to convert to logical: about 29 absolute offsets, 6 margins, 2 `textAlign: right` (ES Migration item 5); not re-counted here. Hard-coded back-arrow glyphs and `'✓'`/`'⚠'` text glyphs in Check In become icon components.

#### 4. Server-side work needed

- `users.preferred_language` is `text not null default 'en'` with no CHECK constraint (`supabase/migrations/0003_members_and_users.sql:11`; `0015_users_self_service_language_preference.sql:52` states the no-constraint choice on purpose so a third language needs no migration). So the value `ar` can already be written by a member (own-row update; trigger `protect_self_managed_user_columns` leaves `preferred_language` writable). No schema change is required for storing Arabic. The hard-coded app-layer enums are the real gate: `packages/types/src/schemas/locale.ts` and `schemas/gym.ts` (`z.enum(["en","fr"])`, used by the dashboards for gym `default_language` and staff language, out of scope for the member app) and `SyncedLanguage` in the mobile client.
- The server work for FR-270 is a migration that re-creates the eight sender functions listed in section 3 with an Arabic branch (title and body for N-01 to N-08), plus new tests. Today any language but `fr` falls back to English. The next migration number is **0196** (production head 0195, applied 2026-11-25; `supabase/migrations/` tops out at `0195_subsaharan_main_towns.sql`; sprint-status 2026-11-25 entries). Re-check the head in `sprint-status.yaml` `last_updated` just before writing it, because other work can claim numbers (an earlier 6-6 claim bumped 9-1 to 0060/0061). Every `CREATE OR REPLACE` of the existing senders must copy the latest body (0194 for N-01 to N-03, 0084 for N-04 to N-07, 0191 for N-08) and carry the gym-status guard from 0194.
- Migration conventions a story must satisfy: file `NNNN_snake_name.sql`; `set local lock_timeout`; no bare `LOCK TABLE` (fails on from-scratch replay, see the 0180 incident); `check:migrations` guardrails (revoke execute from `public` and `anon` in the same file for every new function, no new `auth.jwt() ->> 'app_role'` reads; baseline `scripts/migration-guardrails.grandfather.json`); `check:credentials-id`; a `scripts/rollback-NNNN-<name>.sql` file (there is one for every migration up to 0195); header comment with rationale and rollback pointer; the hosted default privileges give `anon` EXECUTE, so revoke explicitly.
- Existing pgTAP files that cover the senders and must gain Arabic cases (`supabase/tests/`): `subscription_lifecycle_notifications(.negative).test.sql`, `payment_notifications(.negative).test.sql`, `class_reminder_notification(.negative).test.sql`, `engagement_reminder.test.sql`, `notification_history(.negative).test.sql`, `no_expiry_notifications_for_inactive_gyms.test.sql`, `notification_preferences*.test.sql`, `users_self_service_rls.test.sql`. Prove SQL first in a rolled-back transaction on the local DB (memory note).
- "Emails" in FR-270: no member-facing email path was found. Members sign in by phone (`send-sms-hook`, OTP only, no template language beyond the provider chain). The email code that exists (`apps/super-admin/lib/admin-invite-mail.ts`, `recovery-mail.ts`, `support-invite.ts`, dashboard `saas-billing-reminders` cron) goes to owners, staff and support, not members. Treat "emails to members" as unconfirmed: the epic story must first verify whether any exists, and if not record that FR-270 is push-only (and OTP SMS wording, if the owner wants it, is a separate provider-template item).
- Gym-authored text (plan names, class names, messages) is shown as written; no translation work.
- Deploy rules a story must name (server side): production apply is one migration at a time with `bash scripts/deploy-readiness.sh <NNNN>` (read-only, all PASS; WARN for `prod_psql` and Vercel CLI are the known ones) then `bash scripts/deploy-migration.sh <NNNN>`, which refuses without a green `db-backup` run under 30 minutes old (it triggers one, writing the dump to R2) and checks the ledger head is exactly the previous version, running the file and the ledger insert in one transaction. `supabase db push` is not safe here (Docker has no network). Run from a checkout that contains the migration file. Read-only verification afterwards (anon cannot execute, grants intact). Do not run any of this against production from a story; the owner gives the go-ahead per migration (`docs/runbooks/deploy-epic-24.md` and the 0194 entry in `docs/decisions.md` show the pattern). Edge functions: none change for FR-270 (AD-25: no new Edge Function). Order from the rollout entries: migrations, then edge function, then the master PR, then the mobile build.
- Ordering inside the revamp: the Arabic push templates should be deployed before or with the Arabic build, since the client starts writing `ar` as soon as the Arabic build is live; with no template the server falls back to English, which is safe but wrong.

#### 5. Test and proof conventions (Definition of Done)

- The local gate is `scripts/ci-local.sh` (mirror of `.github/workflows/ci.yml`; `--fast` skips e2e, `--only <stage>`). Stages: `static` (typecheck, dashboard/super-admin/landing/page-templates lint, `check:i18n`, `check:migrations`, `check:credentials-id`, `check:reserved-labels`, `check:host-neutral-env`, `check:landing-no-supabase`, `check:client-boundary`, `check:attendance-readers`, `test:guardrails`, require-db-backup test, ci-local self-test), `deno` (payment-webhook, page-media-purge), `pgtap` (`supabase/tests/*.sql`, pristine local DB needed, serial), `unit` (`turbo run test` for dashboard, mobile, super-admin, then types, page-templates, landing; `--concurrency=1`), `layout` (page-template Chromium conformance), `e2e` (Playwright, dashboard and landing only). A story merges locally into the epic branch only after a green run; the stamp `.git/ci-local-pass` is tied to the exact HEAD sha; commit bookkeeping after the merge; do not edit the tree during the run; commit subjects carry the story id as `21-1` style tokens; unrelated UI asks go on their own branch. Never push or open a PR mid-epic (memory note). One epic-end push and master PR, one GitHub Actions run (`ci.yml` triggers only on PRs to master).
- Mobile tests: `apps/mobile/vitest.config.mjs` uses environment `node` and includes only `src/**/*.test.ts`. There are 39 `.test.ts` files (about 1258 tests at last count, sprint-status 2026-11-25) in `src/lib`, `src/services`, `src/locales`; zero `.test.tsx`. No jsdom, no React Native renderer, no jest-expo, no Maestro or Detox, and no screenshot test. Anything proved for a story must therefore be a pure function or service module, or a source-reading test (examples: `lib/phoneInputTargetCountries.source.test.ts`, `weeklyRing.source.test.ts`, `streakReminder.drift.test.ts`), with `react-native` and expo modules `vi.mock`'d. Token tables, contrast math, the accent adjustment, formatters (FCFA, date, decimal separator), plural-category checks and view-model modules are testable; component rendering and layout are proved on a device by the owner (FR-269).
- Mobile lint is NOT in the gate: ci.yml and ci-local `static` run `turbo run lint` for dashboard, super-admin, landing and page-templates only (mobile excluded). `apps/mobile/eslint.config.js` exists (`expo lint`; React Compiler rules `refs` and `immutability` are errors, `set-state-in-effect` is a warn with 12 known findings). Mobile typecheck IS in the gate (`pnpm run typecheck` runs `tsc --noEmit` through turbo). A revamp story should run `pnpm --filter @gymos/mobile lint` by hand (or the epic adds mobile lint to the gate, which is a CI change to name explicitly).
- There is no i18n hardcoded-string lint gate for mobile (the one named in ci.yml is for the dashboards). The revamp's string-concatenation to ICU conversion and the Arabic completeness rule therefore rest on the key-parity script plus new tests.
- SM-2 says "all existing end-to-end flows and unit tests pass". For mobile there are no end-to-end flows in CI (the Playwright suite is dashboard and landing only); the mobile equivalent is vitest plus the owner's manual QA kits. Existing QA kits: `scripts/epic19-qa`, `epic20-qa`, `epic23-qa`, `epic27-qa`, `epic28-29-qa`, `epic30-31-qa` (personas seed; teardown before ci-local; names stored uppercase locally). ES Flow 23 names which kit sets up each hard state.
- pgTAP: required for any SQL change (new or changed function, grants), including a negative file where the repo's pattern has one. A from-scratch replay (`supabase db reset` with CLI 2.109.0) is the CI rls-tests behaviour that ci-local does not do; a migration story should run it (0180 incident).
- Browser and device QA is the owner's, once, at the end of the epic (memory note); stories list the steps worth checking in their notes and do not claim missing automation as a gap. FR-269 sign-off: the 31-route checklist in both themes and three languages, at most three review rounds per screen, a named native Arabic reader.
- Local-gate traps: stale gitignored `playwright-report`/trace makes `static` lint report about 257 dashboard errors (rerun static after e2e); two page-templates conformance tests time out at 20 s under load; port 3200 can be a ghost (`E2E_LANDING_PORT=3220`).
- Docs: every story that decides something durable adds a dated `docs/decisions.md` entry (newest first) and a `last_updated` line to `_bmad-output/implementation-artifacts/sprint-status.yaml` (memory rule: record every pass, including ad-hoc ones). Branch `feat/mobile-revamp` is local only; nothing reaches master until the owner accepts on a device; docs-only commits about the revamp also stay on this branch.

#### 6. Dependencies and ordering constraints between areas

- 1.8 must be public first (PRD section 5; owner said before 2026-11-30). Do not start a native build for the revamp from a base that differs from the released 1.8 without noting it.
- Order (ES Screen Migration Notes): (1) presentation extraction of Home, Profile and Check In with tests green; (2) foundation: decisions.md tab-bar entry, tokens, `useTheme` with stored scheme, status palettes as paired tokens, shared error/toast/banner/empty/skeleton/sheet/back components, Phosphor set and tab PNGs, Barlow plus Tajawal loading, Arabic catalog with six plural categories and the extended parity script, FCFA and date formatters, bidi isolation helpers, starter leftovers removed; (3) screens in suggested order Home, Check In, Profile, Streak and pushed screens, Classes, payments and receipt, remaining stack, onboarding and gates last (they are platform-accent and depend on the persistence work); (4) Arabic and RTL as its own epic after the restyle, but every new screen uses logical start and end from the first commit so the RTL epic is verification and fixes.
- The 11 logic-change items each need their own story and a regression check on the screens they touch (ES "Needs a logic change"): onboarding persistence across restart; language source of truth (server value read back into i18n, `languageSync` no longer overwrites); Arabic as client locale and server value; Arabic notification templates; theme preference store; gym accent contrast against the theme background; restart blocked while a payment is in flight; decimal separator by locale; gym name and logo on gate screens (MA-31, MA-32); workout-plan scroll container; notifications scroll container. Dependencies among them: the theme store and `useTheme` must precede every screen restyle; the language source of truth and the `MobileLocale` widening (`ar`) must precede the language picker and any Arabic screen; onboarding persistence must precede the restart prompt in MA-01 and MA-12; the payment-in-flight check needs a read of pending payment (no payment logic change; payments phase machine, `resolveRefusal`, realtime plus 5 s poll stay frozen); the accent contrast work precedes any accent-role component; the two scroll-container fixes ride with the Workout plan and Notifications restyles.
- Logic-frozen areas (do not touch; ES Migration item 4): check-in guards, 400 ms deferral, permission flow, offline queue, `shouldShowOfflineVerify`; payments phase machine; engagement counting, gate, `loadSeq`, week and month boundaries, shield rules, `get_my_badges`, milestone record-then-acknowledge; leaderboard and progress-photo privacy; onboarding write order (MA-08), `isOnboarded` wait (MA-27), gate precedence, OTP digit filter and single hidden input; log-out cache clearing and member-scoped caches. Also frozen by the owner: payment states beyond today's phases (timeout, retry-blocked, fallback), push deep linking, Home tab dot, camera hardware failure state, OTP lockout dead end, global offline signal, non-visual check-in path (all follow-up; screens get restyle only).
- "Unverified existing behaviour" items must be checked in the story that touches them, and moved to follow-up if the check fails (session-expired redirect and banner; offline cold launch with stored session; neutral suspended wording on MA-10, MA-16, MA-26, MA-17, MA-30; MA-29 offline banner).
- Native build gate: any story that touches `app.json` (supported locales, RTL, localised permission strings, splash/icon, plugins) or adds a native module forces a new native build for device review; JS-only stories can be reviewed on a dev client or Expo Go only while no new native module is added (Expo Go SDK 58 was used for earlier QA). Plan one native build before the first owner review round and one for Arabic and RTL.
- PRD amendment owed: FR-256 new payment states move to the follow-up when epics are cut (ES `[NOTE FOR UX]` under "Separate follow-up"); the epics step should record that, or the PRD is edited.
- Epics also reuse the `apps/mobile` file layout (`src/components/ui`, `src/lib`, `src/services`, `src/hooks`); the architecture's convention is feature-organised components, tests co-located as `*.test.ts(x)`, `services/<domain>.ts` per app, and "Components never hand-write error copy" (error messages come through the centralised mapper).

#### 7. Risks and open questions the PRD lists

- Apple duplicate-app risk (PRD open question 3, NFR-035): Apple may reject near-identical white-label apps; one shared app for all gyms is the shipping model. Identity beyond colour (FR-261 logo and name) is the mitigation; unverified for gym apps (from a Trainerize notice). Owner: platform owner with the architect, before the first store submission. Stories on gym identity (Home header, gate screens, receipt, celebration) are part of the mitigation.
- Install-size budget (NFR-032): not yet set; ES proposes at most 1.5 MB above baseline after removing Material Icons (about 357 KB) and starter images (about 348 KB) and adding Tajawal, Phosphor and light-theme assets; the baseline is unmeasured. Needs a measurement story first.
- Tajawal bundle cost: four static weights (400, 500, 700, 800) or one variable file; estimate of about four files, unmeasured (DESIGN.md:1044). Arabic font loaded only when Arabic is active `[ASSUMPTION]`. Noto Naskh (Android) and SF Arabic (iOS) are the fallbacks and have different vertical metrics; on-device check by the native reader is required.
- Mobile-money operator behaviour (PRD open question 8): MTN and Orange timeout and pending behaviour not verified; the proposed thresholds (120 s unknown, 300 s retry-blocked, 10 min window) stay proposals and are not shipped.
- Other open questions: typography final choice (question 1, ES now proposes Barlow plus Tajawal), delivery order (question 4, the epics step decides), stock images and licences (question 5; three images plus the brand mark, each needs a verified licence), Arabic scope at first release (question 6, confirm onboarding and gates are included, ES says whole app), reference coverage for onboarding, profile, check-in, payments, notifications and RTL (question 7).
- Arabic translation source `[ASSUMPTION]`: the owner commissions or supplies a human translation; a machine draft is only a placeholder and never ships unreviewed. A native Arabic reader must be named by the owner or Arabic work is not accepted (FR-262, FR-269). ES sheet copy for Arabic is a draft for that reader.
- Locale risks: Western digits only (FR-264) must be enforced through `numberingSystem: 'latn'` or equivalent in every `Intl` call, because Hermes can emit Eastern digits for `ar` locales; Monday-first week in Arabic is a recorded deviation from FR-262; FCFA, phone numbers and Latin gym names need bidi isolation; OTP boxes always LTR; first-strong direction for gym-authored text. Hermes `Intl.PluralRules` behaviour for `ar` and `Intl.DateTimeFormat` for `ar` should be confirmed on device (not verified here).
- Contrast headroom is thin (NFR-031, 4.5:1 text and 3:1 UI, any gym accent after adjustment; the 40% scanner scrim computes to 2.85:1 so 65% is used). Accent adjustment cost and caching (once per gym colour per theme, tied to the 24 h branding cache) are a performance guard.
- Staged rollout default `[ASSUMPTION]`: iOS phased release and Play staged rollout, previous build as rollback; owner may change. With no OTA, a revamp bug costs a store review cycle; the runbook leaves the `expo-updates` decision open.
- Behaviour parity risk (NFR-030, SM-C2): crash and error rate, unexpected logouts, check-in time and screen load on a mid-range Android are counter-metrics; offline check-in must be designed and tested in both themes (NFR-033); language and theme changes must not break an in-progress onboarding or payment (NFR-034).
- Branch risk: `feat/mobile-revamp` forks master at `b133dc0` and will drift; master keeps receiving fixes (for example 1.8 hotfixes). The rebase or merge plan for `apps/mobile` is not defined. The epic-end gate runs on the revamp branch only after the owner accepts.

### UX Design Requirements

Notation: D = DESIGN.md, E = EXPERIENCE.md. Token names are the D frontmatter names. All values are React Native density-independent points.

#### Tokens and theme

UX-DR1: Every colour role exists twice, suffixed `-dark` and `-light`; `{colors.X}` means the active theme's value; unsuffixed colours (`platform-accent`, `brand-navy`, `scanner-*`) are theme-invariant; `{typography.X}` means `X-ar` when the Arabic font is active and `X-ar` exists (D Colors, "How tokens resolve"). A resolver reading the frontmatter alone must apply these three rules.
UX-DR2: Dark neutrals: background `#0A0F17`, surface `#141F30`, surface-raised `#1B2A41`, text-primary `#F5F6F7`, text-secondary `#9AA5B1`, text-tertiary `#8794A5`, border `#26374F`, border-strong `#6B7F9B`, inverse-surface `#F5F6F7`, inverse-text `#0A0F17`, scrim `rgba(0,0,0,0.60)`, celebration-scrim `rgba(10,15,23,0.75)` (D frontmatter).
UX-DR3: Light neutrals: background `#FAFAF7` (warm paper), surface `#F0F0EA`, surface-raised `#FFFFFF`, text-primary `#14202F`, text-secondary `#485468`, text-tertiary `#5B6779`, border `#DEDFE3`, border-strong `#7C8696`, inverse-surface `#14202F`, inverse-text `#F5F6F7`, scrim `rgba(20,32,47,0.45)`, celebration-scrim `rgba(250,250,247,0.75)`; the light set is designed, not an inversion (FR-258).
UX-DR4: Neutral usage: `text-tertiary` only for placeholders, disabled labels, captions and future calendar numerals, never an essential fact; `border` is a decorative hairline (deliberately below 3:1); `border-strong` borders every control a member must find (input, secondary button, unselected tile) and passes 3:1 (D Colors, Neutrals).
UX-DR5: Status colours are platform-fixed, never take the gym accent, keep meaning in both themes. Six roles (success, warning, danger, info, action-required `status-action-*`, neutral), each with four values per theme: `text` (4.5:1+), `fill` (3:1+ vs background), `on-fill` (4.5:1+ on fill), `tint` (chip background with `text` at 4.5:1+). Every status is colour plus label plus icon, never colour alone (D Colors; E Foundation, Status semantics).
UX-DR6: Status meanings (E Status semantics): success = checked in, active, verified, paid, today covered, met goal; warning = expiring, grace, at-risk, already done, wrong QR, recoverable load error, offline, pending sync, failed save; info = recoverable step or acknowledged notice (offline-verify overlay, post-sync denial notice, guest with no paid session); action-required = member's own next step (session-required overlay, active "Approve on your phone" step); neutral = no plan, locked, gate screens, suspended gym, secondary people chips.
UX-DR7: The one red rule: danger is used exactly for an expired membership, a suspended membership (member status; a suspended gym is neutral), access denied (check-in denial overlay, front-desk denied alert), a destructive action and its confirmation (Log out, Cancel booking, Delete), a payment refused or flagged (failure timeline node, N-05, flagged chip), and a field validation error (text and stroke, always with icon and words). Nothing else is red (D Colors; E Status semantics). Owner to approve widening to payment refused/flagged and field validation; if cut, those move to `status-warning-text`.
UX-DR8: Never red: a recoverable load error (error face uses warning tone), offline, pending, an unknown payment result, a missed/at-risk/ended streak, a suspended gym, the bell unread count (D Colors note; E Status semantics).
UX-DR9: Action-required violet is a new token split from the old blue `info`: session-required overlay and payment waiting for the member's approval use `status-action-*` (hue change from blue to violet; reverting is one token swap in MA-10 and Flow 12). Info blue stays for "pending verification" (D Colors note; E Foundation).
UX-DR10: Occupancy is information, not status or progress: three-segment neutral meter plus a word; no traffic-light colours, no accent (D Colors `[ASSUMPTION]`; resolves the FR-260 open case).
UX-DR11: No hex literal in `apps/mobile/src` outside the token file; a lint rule fails the build `[ASSUMPTION]` (FR-252; D Colors). The migration table (D "Hard-coded colours today and where they go") maps each existing literal: `#F87171` error text (about 17 files) to `status-danger-text`; subscription/payment green, amber, red, neutral and blue palettes to the matching `status-*` tint/text/fill; `workout-plan` `#10B981` to `status-success-text`; check-in overlay `#4ADE80`, `#B8860B`, `#B3261E` to status fills with on-fill; toast `#1F2937`/`#F9FAFB` (4 copies) to `inverse-surface`/`inverse-text`; scrim `rgba(0,0,0,0.5)` to `scrim`; unused `linkPrimary` removed; off-palette greys to `surface-raised`/`accent-muted`; `Colors.light` placeholder replaced (background `#F4F4EF` to `#FAFAF7`); splash `#0A0F17` to `background-dark`, adaptive icon `#1B2A41` to `brand-navy`.
UX-DR12: Theme-invariant tokens: `platform-accent #E0971F`, `brand-navy #1B2A41`, `scanner-ground #000000`, `scanner-frame #FFFFFF`, `scanner-text #FFFFFF`, `scanner-scrim rgba(0,0,0,0.65)`.
UX-DR13: Elevation has three levels (D Elevation): flat (grouped content: `surface` with 1-pt `border` in both themes; lists plain on `background` with row dividers); raised (at most one raised element per screen, Home's hero: dark = `surface-raised` + `border`, no shadow; light = `surface-raised` white + soft shadow `0 1px 2px rgba(20,32,47,0.06), 0 4px 12px rgba(20,32,47,0.08)`, no border); sheet (on `surface-raised` over `scrim`: dark top border `border-strong`, light shadow `0 -8px 24px rgba(20,32,47,0.12)`). No drop shadow in dark, no gradients, no glass; the glass-effect package stays unused; pressed = `surface` background, never a shadow change.
UX-DR14: Radius scale: sm/chip 8, md/control 12, lg 16, xl/sheet 24, full/pill 9999, `hero-notch` 4. Every button is `{rounded.control}` (12); there is no pill button; pills only for status chips, segmented control, goal options, streak/session chips, count pills, the day-strip selected date and step-progress segments. The hero module is `xl` on three corners and `hero-notch` on the end-bottom corner (logical, flips in RTL), used on the hero only (D Shapes).
UX-DR15: Spacing scale `1..10` = 4, 8, 12, 16, 20, 24, 32, 40, 48, 64; `screen-margin` 20, `section-gap` 32, `hero-top` 48, `row-min-height` 56, `touch-min` 44, `touch-min-android` 48, `control-height` 52, `chip-height` 36, `option-row-height` 64, `touch-gap` 8, `calendar-grid-inset` 16, `content-max-width` 480. Content is one column capped at 480 and centred on wide screens; width cases tested: 280, 320, 360-430, over 600 (D Layout & Spacing).
UX-DR16: Theme selection (FR-259, E Interaction Primitives "Theme change"): options System (default), Light, Dark; applies at once with no restart via a one-frame cross-fade `duration-quick`; preference stored on the device only `[ASSUMPTION]`; `useTheme` reads the stored preference; `keyboardAppearance` and `userInterfaceStyle` follow the app theme, not the system. Native splash and the share image do not follow the theme; status bar and keyboard follow the theme except on MA-10. If the stored preference cannot be read the app follows the device theme (Flow 20).
UX-DR17: Share image and celebration stay on fixed rules: share image is fixed dark (`background-dark`, `text-primary-dark`, `accent-fill-dark` for lit days only) in both themes (D Components `share-image`).
UX-DR18: Computed contrast floors that must hold (D Colors, Computed contrast): lowest light-theme figures are 3.05 (platform `accent-fill`), 4.52 (tab label on a fixture colour) and 4.60 (`accent-text`); `border-strong` 3.53 dark / 3.22 light; status `text` lowest 5.22 dark / 6.03 light; status `fill` lowest 4.17 dark / 4.62 light; `on-fill` lowest 4.56 dark / 4.83 light; `text-primary` on `accent-muted` under any gym accent 8.56 dark / 10.41 light; focus ring at least 13.35. A bright-sun device check belongs on the owner's list.
UX-DR19: On `accent-muted` only `text-primary` text and glyphs are drawn (never `text-secondary`, `text-tertiary` or an accent colour); selection on a muted wash is an `accent-fill` border plus a `check` in `text-primary` (D Colors rules, Do's and Don'ts).

#### Typography and Arabic

UX-DR20: Latin type scale in Barlow (static weights 400 500 600 700 800): display-numeral 72/72 w800; hero-numeral 48/52 w800; celebration-numeral 96/104 w800 (milestone only); stat-numeral 32/36 w800; headline 32/38 w700; title 28/34 w700; heading 22/28 w700; subheading 18/24 w600; body 16/24 w400; body-strong 16/24 w600; body-small 14/20 w400; body-small-strong 14/20 w600; button 16/20 w700; label 14/20 w600 letter-spacing 0.06em; caption 12/16 w500; tab-label 12/16 w500 (D Typography). Barlow vs another face remains PRD open question 1; D proposes keeping Barlow.
UX-DR21: Numeral styles (display, hero, celebration, stat) use tabular figures, are always Barlow in every locale (no `-ar` variant), carry `maxFontScale` 1.3 and the fit rule: one line, `adjustsFontSizeToFit`, minimum scale 0.6. A payment amount is the number in `display-numeral` with its unit "FCFA" in `heading`, on the number's baseline if it fits, on its own line below if not ("120,000" fits at 72 on 360 wide; "25,000" sits inline at default scale) (D Typography Rules).
UX-DR22: Arabic type set in Tajawal (weights 400, 500, 700, 800; 600 maps to 700): headline-ar 32/44 w700; title-ar 28/40; heading-ar 22/32; subheading-ar 18/28 w700; body-ar 16/28 w400; body-strong-ar 16/28 w700; body-small-ar 15/24; body-small-strong-ar 15/24 w700; button-ar 16/24 w700; label-ar 15/24 w700; caption-ar 14/22 w500; tab-label-ar 14/20 w500. Line heights about 1.15x Latin and are minimums so the Noto Naskh fallback does not clip. `[ASSUMPTION]` If Tajawal reads small on device, the fix is 16-17 in the `-ar` body set only.
UX-DR23: Arabic has no uppercase and no letter spacing: `textTransform` and `letterSpacing` forced off whenever the Arabic font is active. `label` is uppercase in Latin on section headers and stat captions only; chips, field labels and eyebrows are sentence case (D Typography Rules, Casing).
UX-DR24: FR-253 coverage: numeral screens meet "at least twice body" outright (72, 48, 96, 32 vs body 16); title-led screens with no honest numeral (onboarding questions, gates, History, Classes, Notifications, Workout plan, plan details, entries, payment-state sentences) use `headline` at exactly 2x body; Check In idle's dominant is the viewfinder (title row stays `title`); MA-29's dominant is the photo (D Typography; E FR-253 coverage table).
CONFLICT: PRD FR-253 asks for "a display or numeral style" at least twice body on each screen; D/E satisfy it on title-led screens with `headline` (not a numeral) and on MA-10 and MA-29 with the viewfinder and the photo. D and E both tag this `[NOTE FOR UX]`/`[ASSUMPTION]` for owner confirmation on a device; the alternative (a numeral on each of those screens) would invent content.
UX-DR25: Size floors: essential text at least 14 (Arabic 15 via the `-ar` set); `caption` (12, Arabic 14) is for non-essential meta only (chart axis, in-cell hours repeated by a sentence, bell badge count) and a fact appearing only at caption size must move to `body-small`; `tab-label` (12, Arabic 14) is the one documented exception to the 14 floor.
UX-DR26: Truncation: essential facts (status, dates, amounts, class time, coach, capacity) wrap and are never ellipsised; non-essential gym-authored text (class and plan names in lists) ellipsises at two lines with the full text in the row detail; chips and segment labels wrap; headings wrap to at most two lines on a 360-wide screen at default scale, `headline` to three.
UX-DR27: Bold Text (system setting) maps weights up one step (400 to 600, 500 to 700; Tajawal 500 to 700) (D Components, system accessibility settings; E Interaction Primitives).
UX-DR28: Fonts load: Barlow in five static weights; Tajawal four static files (or one variable file if it renders correctly); Arabic font files load only when Arabic is the active locale `[ASSUMPTION]`; Arabic falls back to SF Arabic on iOS and Noto Naskh on Android if Tajawal fails to load; glyph rendering and size-for-size look to be checked on a device before the `-ar` sizes are accepted.

#### Iconography and imagery

UX-DR29: One icon set, Phosphor: Regular by default, Fill for the selected or active state `[ASSUMPTION]`; sizes xs 16, sm 20, md 24, lg 32, xl 48. Material Icons and Expo starter glyphs removed; no mixed families (FR-265). Same set and weights on iOS and Android.
UX-DR30: Phosphor glyph map (D Components, Icons): tabs house, scan, calendar-blank, flame, user; navigation arrow-left, caret-left, caret-right, x, dots-three; status check, check-circle, warning, warning-circle, info, clock, hourglass, ticket, gift, question, prohibit, x-circle, lock-simple, pause; domain bell, bell-ringing, barbell, users-three, ranking, medal, trophy, shield, star, flag, scales, chart-line, wallet, globe, clock-counter-clockwise, sign-out, eye-slash, arrows-clockwise, pencil-simple, plus-circle, camera, trash, user, calendar-blank, flame.
UX-DR31: Badge glyphs for the five `BadgeCode`s `[ASSUMPTION]`: `first_visit` flag, `visits_7` star, `visits_30` medal, `visits_100` trophy, `four_weeks` shield. Goal glyphs MA-06 `[ASSUMPTION]`: scales, barbell, chart-line, star (E MA-06).
UX-DR32: Mirroring in RTL: mirror back arrow, caret-left/right, any forward arrow, progress arrows, sign-out, and the chart's time axis `[ASSUMPTION]` (verify with the native Arabic reader); do not mirror check, check-circle, play, clock, clock-counter-clockwise, arrows-clockwise, hourglass, scan and QR, warning, info, bell, flame, camera, plus, x, medal, logos, any glyph depicting a real object. Glyphs beside words (chip icon, row icon, notification type, occupancy segments, logos, avatars, flag emoji) are hidden from assistive tech.
UX-DR33: Emoji as icons are removed: overlay glyphs, the photo-state emoji and the flag emoji used as language marks are replaced by Phosphor icons (the flag emoji stay only, decorative and hidden from assistive tech, in the country picker rows). Language rows show no flags (E Voice; Anti-patterns).
UX-DR34: Tab icons are the same Phosphor glyphs exported as template images, a Regular and Fill pair for each of the five tabs (ten small images), PNG on iOS; Android per E is PNG templates `[ASSUMPTION]` with drawable swap possible per state (D: drawable on Android); not SF Symbols and not an icon font.
CONFLICT: tab icon format on Android: D Components says "PNG on iOS, drawable on Android"; E Responsive & Platform says "Same PNG templates [ASSUMPTION]; drawable swap is possible per state". To be settled when the tab bar is built.
UX-DR35: Imagery list is closed (D Imagery; E Responsive & Platform): (1) launch brand mark (vector GymOS bar-glyph, not stock); (2) milestone backdrop on MA-20, one stock image as a single-colour duotone in `brand-navy` under the 75% celebration scrim (if its licence is not cleared the screen ships on plain `background`); (3) Classes empty state (MA-16); (4) Progress photos empty state (MA-15). Three stock images plus one brand mark; each stock image needs a verified licence; owner approves the count (FR-266). Profile photos, progress photos and gym logos are member/gym content, never on the leaderboard.
UX-DR36: Starter leftovers removed (FR-255, E Screen Migration Notes items 5-6): Profile tab `explore` icon, `animated-icon` logo parts and web variants, `web-badge`, `external-link`, `hint-row`, `collapsible`, `StatTile`, starter `Fonts` map, `global.css` web fonts, `scripts/reset-project.js`, starter header comment in `theme.ts`, Expo starter splash and icon images; a repo search for them returns nothing.
UX-DR37: Branded launch (FR-267, D "Gate and launch"): native splash is one launch-safe colour `background-dark` in both themes (a themed split is an optional `[ASSUMPTION]`); the `launch-mark` is the existing GymOS bar-glyph in `platform-accent`, 96 wide, centred, no gym branding, no animation beyond the default cross-fade; app icon is the same mark on `brand-navy`; artwork is a vector asset for the owner to approve.

#### Components

UX-DR38: `focus-ring`: 2-pt ring in `text-primary` drawn 2 pt outside the control on every focusable element; never the accent; selection is never a ring (fill or border plus `check`); ratio 13.35+ in both themes (D Components).
UX-DR39: `hero-module`: Home (MA-09) only, one per screen; `surface-raised`, `xl` radius with `hero-notch` end-bottom, padding 24, top space 48 (24 when viewport under 700 high). Anatomy in order: status-chip, plan name (`body-strong`), one sentence (`body`), numeral in `hero-numeral` with a `body-small` `text-secondary` unit caption ("weeks in a row", "days left", "sessions"), one primary button, at most two quieter text actions. Numeral counts up once on first appearance; states without a numeral use a `headline` status headline; never holds a list. Every other dominant numeral is a type block on `background` with no container and no notch.
UX-DR40: `list-row`: min height 56, content inset by `screen-margin`, divider `border` starting at the content edge (flips in RTL), optional 24-pt `text-secondary` icon only where a spec names it, `body-strong` title, optional `body-small` `text-secondary` meta, trailing value or `caret-right` (mirrors), pressed = `surface` background; no box, no icon chip. Whole row is the tap target. Row variants: label-and-value (MA-08, MA-13, MA-14), class (MA-16), history (MA-11), notification (MA-25), workout (MA-26), standing (MA-24), calendar summary/legend/day detail, hint line (D Row anatomies).
UX-DR41: `section-header`: `label` type in `text-secondary`, uppercase in Latin, sentence case in Arabic and French not forced; `section-gap` 32 above, 8 below; optional "see all" at the end edge.
UX-DR42: `stat-numeral`: `stat-numeral` type with a `label` caption below, `heading` for name-valued stats (the plan, may wrap to two lines); up to three in a row on Profile (streak weeks, weekly goal, badges), equal width, no boxes; a value that does not exist is left out (never "0"); absent when the engagement gate is off; only for data already shown elsewhere in words.
UX-DR43: `goal-ring`: 120 by 120, stroke 12, N arc segments (1-7), gap 8 degrees; track `border`, progress `accent-fill`, met = every segment `status-success-fill` with a check; centre `hero-numeral` "n" with `label` "of N"; exposed as one progressbar; fill animates `duration-slow` with `ease-enter`; fills from the start edge.
UX-DR44: `tile` (generic surface, no selection behaviour): `surface`, `border`, `lg` radius, padding 16, min size 44; `earned-border` `accent-fill`. Used for the badge shelf (see `badge-tile`).
UX-DR45: `bottom-sheet`: `surface-raised`, `xl` top radius, `scrim`, grabber `border-strong` (decoration labelled "Drag handle" with a dismiss action), title in `heading`, visible Close (`x`, `back-control`) at the end edge on every sheet except the first-open notice; slides up `duration-base` `ease-enter`, exits `duration-quick` `ease-exit`; focus trapped, moves to the title on open and returns to the trigger on close; background hidden from assistive tech; one level only (a sheet never opens over a sheet); dismiss by swipe, scrim tap, Android back and a visible control; uses the router form sheet where a detent is needed.
UX-DR46: `segmented-control`: pill track on `surface` with `border`, min height 44 (hit 48 on Android); selected segment is a `surface-raised` thumb with a 2-pt `accent-fill` border (outline, not accent fill) and `body-strong` `text-primary`; unselected `text-secondary`; slides `duration-quick`; labels wrap; stacks into radio rows above 130% font scale. Used for Classes view, History tabs, Leaderboard period, and Profile Language and Appearance (three options each); role `tab` or `radio` with "1 of 3".
CONFLICT: Profile language and theme choice control: D `option-row` says it serves "the language and theme choices in settings" and D `segmented-control` says it is "used for ... the theme choice in settings"; E MA-12 and Component Patterns specify Language and Appearance as full-width `segmented-control`s of three options. E's reading is the later and more specific one; confirm when building MA-12.
UX-DR47: `button-primary`: `accent-fill` background, `on-accent` label, `rounded.control`, min height 52, `button` type; one per screen section; disabled = `surface-raised` fill, 1-pt `border-strong` outline, `text-tertiary` label, no opacity change, and a visible reason next to its field (otherwise the button stays enabled and validates on press); loading = spinner inside with width locked; pressed 0.96 scale `duration-instant`; a long label wraps and the button grows.
UX-DR48: `button-secondary` (transparent, `border-strong` outline, `text-primary` label, min height 52), `button-tertiary` (no container, `accent-text` label, 44 high, underlined under Increase Contrast), `button-destructive` (transparent, `status-danger-text` outline and label, for Log out and Cancel booking; always goes through a confirm alert whose confirm button is destructive style). Delete on MA-28 is the destructive text action (`status-danger-text` label with a `trash` glyph, no container, 44 high).
UX-DR49: `button-compact`: min height 44 (hit 48 Android), padding 16, `button` type, default outline like secondary; used for Book, Cancel (destructive outline), Mark complete, Add photo; the filled `accent-fill` variant is allowed for at most one action per screen so a list never shows a column of accent pills.
UX-DR50: `input`: min height 52, `surface`, `border-strong`, `rounded.control`; focus = 2-pt `accent-fill` border plus the `focus-ring`; error = `status-danger-text` border plus an error line with a `warning-circle` icon and words, linked to the field for assistive tech; label above in `label` sentence case; placeholder `text-tertiary`. OTP: six boxes each at least 44 wide by 56 high from one hidden input, filled box gets `accent-fill` border, row is one target, shake on error `duration-quick`; boxes always LTR in every language. Phone content is always LTR-isolated.
UX-DR51: Validation timing rule (E Interaction Primitives; applies to MA-02, MA-05, MA-27 and every sheet field): validate on blur after an edit and on Continue/Save, never per keystroke; error under the field in danger tone with icon and words, announced, stays until an edit makes the value valid; Continue/Save disabled only while a required field is empty (or with a persistent helper line where the only rule is "at least one value"); a tap with an invalid field moves focus to the first invalid field and announces its error; OTP validates on the sixth digit.
UX-DR52: `switch`: platform native size (iOS 51x31, Android 52x32); on = `accent-fill` track and `on-accent` thumb; off = `border-strong` track and `surface-raised` thumb; disabled = `border` track and `text-tertiary` label; whole 56-min row is the target; the label is the setting name only and never contains "on" or "off"; optimistic with rollback and a visible failure line; disabled with a one-line reason when it needs a connection; thumb mirrors in RTL.
UX-DR53: `option-row`: min height 64, inset `screen-margin`, `subheading` title (`headline` for language names in their own script), optional `body-small` description, divider `border`; selected = `check` (24, `text-primary`) at the end edge plus a 2-pt `accent-fill` underline replacing the divider; a tap selects and never deselects; no layout shift; role `radio` in a group labelled by the question. Variants: row (MA-01, settings; at least 72 high on MA-01); ladder (MA-07: three rungs on a 2-pt `border-strong` line at the start edge, glyphs 24, 32, 40); grid (MA-06: two columns, min 112, 48-pt glyph, `border-strong` outline, `lg` radius, selected adds `accent-muted` wash, 2-pt `accent-fill` border and `check` at end-top corner).
UX-DR54: `step-progress`: onboarding MA-05 to MA-08 only; N=4 segments, height 4, gap 4, pill caps, filled `accent-fill`, empty `border-strong`, fills from the start edge; a `body-small` `text-secondary` ICU label "Step n of N" above it, which is also its accessibility value; not interactive; back decrements; never on MA-01 to MA-04, MA-27, gates.
UX-DR55: `day-strip`: MA-16; seven cells, Monday first (Monday at the start edge in both directions), each hit area at least 44 wide by 48 high; short weekday in `body-small` `text-secondary` over date in `body-strong`; a jump control, not a filter: tap scrolls the list to that day's header, the cell whose section is at the top is shown selected (scroll-synced, always a selection); selected = 36-pt `accent-fill` pill with `on-accent` numeral; today unselected = 2-pt `text-primary` ring; past days `text-secondary` (not opacity) and tappable; a day with no sessions scrolls to the next day that has sessions; the strip shows the week of the top section and re-targets on scroll; pinned above the list; at 130% font scale the cell does not grow.
UX-DR56: `status-chip`: pill, `status-*-tint` background, `status-*-text` label and 20-pt icon, `label` type sentence case, no border; colour plus icon plus word always; used for subscription, payment, class and session state; the occupancy word is not a chip.
UX-DR57: `toast`: `inverse-surface`/`inverse-text`, `rounded.control`, `body`, bottom above the tab bar, enters `duration-base`; stays for max(5 s, 0.4 s per word), extended to the platform's recommended accessibility timeout (Android `getRecommendedTimeoutMillis`) and paused while touched; one at a time; no status colour (an error toast carries a leading `warning-circle`); anything the member must act on is a banner. The four hand-rolled toasts collapse to this one.
UX-DR58: `scanner-viewfinder`: `scanner-ground` fills the screen; four corner brackets in `scanner-frame` (arm 32, stroke 3, radius `lg`) mark a 220x220 target and straddle the scrim edge; `scanner-scrim` outside the target; one hint line in `scanner-text` `body`; title row and close glyph on a `scanner-scrim` band with a light status bar in both themes (7.00:1); brackets pulse opacity 1 to 0.6 over `duration-pulse` for 3 cycles or 5 s then hold; viewfinder has an accessibility label; detect fires a haptic `[ASSUMPTION]`; permission-denied replaces the viewfinder with `lock-simple` 48, one sentence and a secondary settings button on `scanner-ground`; the 15 s "move closer" nudge replaces the hint line. The camera is never mirrored.
UX-DR59: Scanner result overlays (D table): full screen below the title row, tab bar visible `[ASSUMPTION]`, start-aligned, 48-pt glyph, `title`, one `body` line, `overlay-button`; theme-following status `fill`/`on-fill`; fades in `duration-base`, announced, existing haptics kept. Success (online, offline "syncing", free session used) `status-success-fill`, auto 2.5 s; already checked in and wrong QR/network `status-warning-fill`, stays; denied/expired `status-danger-fill`, stays; session required `status-action-fill`, stays; offline guest "saved, will be verified" `status-info-fill`, stays; gym suspended `status-neutral-fill`, stays.
CONFLICT: success-overlay dismissal with a screen reader on: D Scanner viewfinder table says "stays until tapped when a screen reader is on"; E MA-10 and Accessibility Floor say "tap to dismiss, or at least 5 s" with a screen reader. Settle in the story (E is the behavioural owner).
UX-DR60: `overlay-button`: background = the overlay's `on-fill`, label = the overlay's status `fill`, `rounded.control`, min height 52, `button` type; both pairs at least 4.56:1 in both themes; pinned 24 pt above the bottom (E MA-10).
UX-DR61: `timeline`: vertical steps, node 24 with 2-pt `border-strong` line, 16-pt glyph in each reached node; step title `body-strong`, step line `body-small`; accessible label = step title plus state word ("Request sent, done"; "Approve on your phone, waiting for you"; "Confirmed, not yet"). Node states that ship: pending (outline, no glyph), active (`status-action-fill`, `hourglass`, finite pulse), success (`status-success-fill`, `check`), failure (`status-danger-fill`, `x`); `node-neutral` variant (`status-neutral-fill`) for the MA-31 gate diagram. Absent while Idle; appears when the request is sent. (Unknown and blocked node states are follow-up: see Excluded.)
UX-DR62: `tab-bar` tokens: background `surface`, opaque, no blur (Reduce Transparency holds by construction); unselected tint `text-secondary`; selected icon Fill variant; label `tab-label` not uppercase. iOS: icon `accent-fill`, label `accent-text` (if the native bar takes one tint, both `accent-text`). Android: solid indicator pill `accent-fill`, selected icon `on-accent`, label `accent-text`. Contrast: platform accent 6.79 dark / 4.60 light for label; lowest across the ten fixture colours 5.18 / 4.52 (label), 3.46 / 3.00 (icon/indicator), 4.74 / 4.95 (Android icon on indicator).
UX-DR63: `occupancy-meter`: three segments, height 8, gap 4, round caps; filled `text-primary`, empty `border-strong`, fills from the start edge (mirrors); quiet fills one, moderate two, busy three; the word in `body-small-strong` `text-primary` beside it; shown only when the server returns a band (`low`, `medium`, `busy` from `member_occupancy_band()`), else absent; never accent or status colour.
UX-DR64: `avatar`: 72 on Profile, 36 in the Home header, 96 on MA-05; circle on `surface-raised` with `border` hairline; photo (cover) or first letter of the first name in `heading` `text-primary`, or a `user` silhouette in `text-secondary` while no name exists; on Profile the 24-pt gym mark (`sm` radius, `surface-raised`, hairline) sits on the end-bottom corner; the header avatar shows no mark.
UX-DR65: `calendar-day-cell`: grid inset 16; 44x44 hit area, 40x40 visual, `sm` radius, column gap 3 (7x44+6x3=326 fits 328 at 360); numeral `body-small-strong`; states each distinct by shape as well as colour: empty (`border` outline), lit (`accent-fill` + `on-accent`), today (2-pt `text-primary` outline), at-risk (2-pt `status-warning-fill` outline + 12-pt `clock` at the start-top corner + hours in `caption`, pulses finitely), milestone (lit + 14-pt `star` in `on-accent`), shield-saved (12-pt `shield` in `text-secondary`, `surface` fill), pending (2-pt dashed `border-strong`), future (`text-tertiary`, no outline); 28-pt mini variant (celebration) hides the numeral; corner glyphs use start/end; below 360 wide cells shrink under 44 (about 38 at 320, 36 at 290), a recorded exception on both platforms; numeral caps at 130% and above that the month shows as the day list.
UX-DR66: `streak-chip` and Shield chip: 36 min-height pills on `surface` with `border`; streak chip has a `flame` in `accent-fill` plus one line; Shield chip has a `shield` in `text-secondary`, a 44 hit area, opens `sheet-shield`, sits beside the ring block never inside it; neither is drawn at zero.
UX-DR67: `session-chip`: 36 min-height pill, `body-small-strong`; paid = `ticket` glyph on `status-neutral-tint`/`status-neutral-text`; free = `gift` glyph and the word "Free" on `status-success-tint`/`status-success-text`; dormant = `surface`/`text-secondary`; always a word; lapsed sessions disappear silently; a free session is never listed as a payment.
UX-DR68: `loyalty-progress`: "n / N" in `stat-numeral`, then N segments height 8 gap 4 (up to 12, above that a continuous 8-high bar), fill `accent-fill`, track `border`; the block is one accessibility element with a sentence label; flat never raised; absent (not empty) when the programme is off.
UX-DR69: `leaderboard-row`: min height 56; 40-wide rank column at the start (`body-strong`, three digits); `status-neutral-tint` person chip (never a photo; `eye-slash` for an anonymous row); name and visits; own row = `accent-muted` wash, 2-pt `accent-fill` border, `text-primary` content and a "You" tag, no rank styling or crowns/medals for anyone (FR-228); one accessibility element ("Rank 4, name, 11 visits"); "Tied" tag where applicable.
UX-DR70: `badge-tile`: `surface`, `border`, `lg` radius; chip 48 in the grid, 72 featured; two columns; earned = 2-pt `accent-fill` border plus a `check` and the earned date in `body-small`; locked = `border` only, glyph and text recede in `text-secondary`, progress in words, never a padlock; an odd last tile stays in the first column; the latest badge is the full-width featured tile on top.
UX-DR71: `goal-option`: min height 44 (hit 48 Android), pill, `surface` with `border-strong`; selected = `accent-muted` wash, 2-pt `accent-fill` border and a `check` in `text-primary`; the current goal in force also carries a check glyph; one row at window width 404 or more, otherwise 1-4 then 5-7; pills wrap to two rows at large type.
UX-DR72: `celebration`: full-bleed `background`, no card; gym logo (max 120) and name, `celebration-numeral` in `text-primary` counting up over `duration-count-up` (700 ms), one line, one primary button; duotone backdrop under the 75% `celebration-scrim` so text is at least 9.57 (light) and 16.78 (dark) over the brightest duotone pixel; enter fades `duration-base`; no confetti, no sound; zero-height mascot slots stay empty. E keeps the celebration's own precomputed motion plan (700 ms count-up, 400 ms fade and 0.96 scale, 150 ms reduced) because it is logic-frozen.
UX-DR73: `share-image`: 1080x1920, built on the device, fixed dark, gym logo (max 120) and name, milestone numeral in `celebration-numeral`, lit days in the gym's accent as adjusted for dark (platform `accent-fill-dark` when no gym colour); no GymOS wordmark, no member name or other member data; in Arabic the milestone line reads RTL and aligns to the start while logo and numeral stay centred.
UX-DR74: `banner`: inline under the title row, never over content, never a toast; `status-warning-tint`/`status-warning-text` for offline and pending, `status-info-tint`/`status-info-text` for notices; `md` radius, padding 12x16, 20-pt glyph, `body-small`; persistent until the condition ends or the member taps "Got it" (tertiary).
UX-DR75: `notice-card`: `surface`, `border`, `lg` radius, padding 16, `subheading` title, `body` text, one tertiary action; tone only in a leading 20-pt glyph (`status-info-text` for the post-sync denial notice); never raised; at most one per screen block (also the comeback card).
UX-DR76: `month-bar`: min height 44; previous/next carets at the ends (44 hit each, mirrored in RTL), month and year in `subheading`; disabled caret `text-tertiary`.
UX-DR77: `weight-chart`: 160 high, one `accent-fill` line 2.5 stroke round joins, 8-pt dots each with a 44 hit area (nearest point), gridlines `border`, axis labels `caption` `text-secondary`, tooltip `inverse-surface`/`inverse-text` `sm` radius `body-small` ("date · N kg"), one sentence label for assistive tech (first value, latest value, change); photo thumbnails 72 `sm` radius; time axis mirrors in RTL `[ASSUMPTION]`.
UX-DR78: `skeleton`: block of `surface` (`surface-raised` on a `surface` parent), `sm` radius for text lines and `lg` for blocks, shaped like the final layout; pulses opacity 1 to 0.5 over `duration-skeleton` 1200 ms (full cycle at least 1000 ms), one shared native-driver opacity value per screen, static at full opacity under reduced motion; used on every first load.
UX-DR79: `empty-state`: start-aligned, not centred; optional stock image (Classes, Progress photos only) or a 48-pt `text-secondary` glyph, a `heading`, one `body` `text-secondary` sentence, at most one secondary action; top space `hero-top`; says what will appear and what to do; no jokes.
UX-DR80: `error-face`: 32-pt `warning-circle` in `status-warning-text` (recoverable, never red), `heading`, one `body` sentence, secondary "Try again"; replaces only the failed block; used only where the screen's core data failed to load; secondary reads fail silently as today.
UX-DR81: `back-control`: 44x44 hit (48 Android), 24-pt `text-primary` glyph; back = `arrow-left` at the start of the title row (mirrors) on a pushed route, labelled "Back"; close = `x` at the end of the title row on a modal or sheet, labelled "Close"; replaces the three text arrows and the bare close glyph; one pattern per presentation; ListItem's string-sniffed arrow and times meta removed.
UX-DR82: `notification-icon`: 36 circle in a status tint with a 20-pt glyph in the matching status text, never accent: N-01 expiry reminder `clock` warning; N-02 expiry soon `warning` warning; N-03 membership expired `warning-circle` danger; N-04 payment confirmed `wallet` success; N-05 payment failed `wallet` danger; N-06 quiet-gym alert `barbell` neutral; N-07 class reminder `calendar-blank` neutral; N-08 streak reminder `bell-ringing` neutral. Unread = 8-pt `text-primary` dot at the start edge plus heavier title.
UX-DR83: `bell-badge`: min 20x20 circle on the end-top corner of the bell, `inverse-surface` fill with `inverse-text`, count in `caption` capped at "9+"; neutral, not red and not accent; the bell's accessibility label carries the number.
CONFLICT: bell badge fill: D (`bell-badge`, Colors) specifies `inverse-surface` with `inverse-text`; E Foundation says the unread count "takes `{colors.text-primary}` fill with its contrasting glyph (DESIGN `bell-badge`)". D owns tokens; build to D.
UX-DR84: `sheet-log-entry` (MA-15, MA-12, MA-27): full-height scrolling sheet, title "Log progress" `heading`, Close at the end. Fields in order: Weight (kg) full width; section header "Measurements" with Waist, Chest, Hips, Arms, Thighs (cm) in two columns with 12 gap (two columns above 360 pt and 130% font scale, else one); Note (multiline, three lines, placeholder "How are you feeling?"); Photo ("Add photo" `button-compact`; with a photo a 72 thumbnail plus "Change photo"/"Remove photo" tertiary). Decimal keypad on numerics; visible label above each field with the unit in the label. No date field. "Save entry" primary pinned above the keyboard, disabled until at least one value, note or photo with helper "Add at least one value or a photo"; spinner while saving, Close inert while saving; Cancel and Close discard typed values. Errors: invalid values (danger field error, "Check the values you entered and try again."), save failed (warning banner, values kept). Online success closes, toast "Entry saved" `[ASSUMPTION]`; offline queues, sheet closes, host shows its pending-sync banner. Logic (client entry id stable across retries, offline queue) unchanged.
UX-DR85: `sheet-shield` (MA-24): `shield` glyph 32 `text-secondary`, title "Streak Shield" `heading`, "You hold {n} of {max}." `[ASSUMPTION: new text]`, the rule body from the server's N and cap (defaults 4 and 2; never hard-coded), next-Shield line "{count} more weeks to your next Shield" or "You're holding the maximum of {max} Shields.", one primary "Got it"; scrim tap, swipe and Android back also close. French "Bouclier de série"; Arabic title draft "درع السلسلة" pending the native reader. Opens only when the member holds at least one.
UX-DR86: `sheet-front-desk` (MA-09): content-height sheet replacing today's native alert; `info` glyph 32 `text-secondary`, title `heading`, one `body` paragraph (today "Your gym's mobile money payment isn't available right now. See front desk to renew with cash."), a "Show this at the desk" block with the gym name (and 40-pt logo when present) and the member's name in `body-strong` (first-strong direction), no payment methods named, no billing words, no member ID; one secondary "Close". Opened by the front-desk action of an expired member, a grace member without Mobile Money, and a member whose gym has not connected Mobile Money.
CONFLICT: front-desk sheet title: D says the title is "today 'Renew with cash'"; E says the title is "See the front desk" with today's body kept verbatim. E (copy owner) wins unless the owner decides otherwise.
UX-DR87: `sheet-country-picker` (MA-02): full-height sheet; search `input` first (ignores accents, matches name or dial code); divided rows with a 24-pt flag emoji (decorative, hidden from AT), country name `body-strong`, dial code `body-small` at the end, selected row has a `check` in `text-primary`; alphabetical by displayed name `[ASSUMPTION]`; empty result "No country matches"; tapping a row selects, closes and clears the query; Close control like every sheet.
UX-DR88: `notice-first-open` (MA-19): full-height opaque body, not a sheet, shown in place of the list and as a full-screen modal from Profile; no swipe or scrim dismissal; only the Back control and Android back leave and record nothing; `eye-slash` glyph 48, title "You're on your gym's leaderboard" in `headline` (up to three lines), body with `{gym}` and `{label}` placeholders, two `body-small` `text-secondary` lines; two stacked full-width buttons pinned to the bottom, "Show my name" primary and "Appear as Anonymous" secondary, neither preselected, both disabled while saving, both visible without scrolling at 360x640 `[ASSUMPTION]`; failed save "Couldn't save your choice. You still appear as Anonymous."; offline "Connect to the internet to choose."; hide written before the notice is marked seen. French and Arabic ("مجهول" draft) strings per E.
UX-DR89: `launch-mark`: 96 wide, `platform-accent` mark on `background-dark` splash ground, `brand-navy` icon ground; also the branded wait on MA-27 and the launch resolve (no spinner, no extra element).
CONFLICT: E MA-29 note says the archetype "Photo viewer ... DESIGN's table does not yet list"; D's Layout archetypes table does list "Photo viewer, MA-29 Photo". Stale E note; D wins.
UX-DR90: Components shape rule (FR-254): hero module, plain list row, stat numeral, tile, bottom sheet and segmented control all exist as distinct patterns; cards survive only where a self-contained unit helps (plan card on onboarding, rewards, notice and comeback card); lists are divided rows under section headers; the AI-tells list (identical bordered cards with an icon chip on every list, a tinted-square icon on every row, heavy uppercase titles, one accent pill per card, three equal-button action rows, gradient hero or glow, emoji as icons, a coloured box around every text block, two text sizes app-wide, centred layouts everywhere) is the review lens (E Inspiration & Anti-patterns).
UX-DR91: Every interactive component has default, pressed, focused, disabled, and loading (where it triggers work) states (D Components preamble); heights are minimums and labels wrap.

#### Navigation and tab bar

UX-DR92: The native tab bar (`expo-router/unstable-native-tabs`) is kept; no custom tab bar shape; the decision is logged in `docs/decisions.md` before any tab bar work (FR-268). Five tabs only: Home, Check In, Classes, Streak, Profile; Streak is never hidden; Progress is pushed from Profile (not a tab). Allowed by the bar: icon swap, label text and style, bar background, selected tint, badge, blur. Not allowed: custom shape, raised centre button, per-tab React components, per-gym animated indicator on iOS.
UX-DR93: Tab labels and icons: all labels come from the i18n catalogs (the four hard-coded English labels removed); every tab has an icon and an accessibility label; label budget 8 Latin or 7 Arabic characters, tested at 200% on a 360-wide Android bar (check "Check In", "Classes", "Streak", "Cours", "Série" and the Arabic labels); all five labels show on Android; selected icon uses the Fill variant (whether the Fill swap and a separate label tint are possible on both platforms is to be verified on a device).
UX-DR94: The tab bar is opaque `surface` in every case (no blur or glass, iOS 26 glass and `minimizeBehavior` not used `[ASSUMPTION]`), so the contrast figures hold; the screen frame reserves the bottom inset (iOS about 50, Android about 80 today; confirm per device); tab bar and its mirroring follow the system layout direction.
UX-DR95: The tab bar shows on the five tabs only; never on onboarding, gates, modals, pushed routes or celebration. Re-tapping the active tab scrolls its content to the top (native on iOS, verify on Android). No drawer, no new tab, no engagement dot, no tab badge ships.
UX-DR96: Route inventory: 31 routes in IA order (E Information Architecture); MA-22 "Your Month" is reserved, not built and not specified. IDs MA-24 to MA-32 were assigned to routes that had none `[ASSUMPTION: stable]`. Presentation: modals MA-13, MA-30, MA-17, MA-25; form sheet MA-23 (60% detent, grabber); pushed MA-11, MA-14, MA-26, MA-18, MA-19, MA-21, MA-15, MA-28, MA-29; fade overlay MA-20 (no swipe); `/history` lives in the `(tabs)` folder but is not a bar tab.
UX-DR97: Gate precedence (logic-frozen): no session over everything, then suspended over awaiting-registration over onboarding over tabs. MA-31 and MA-32 have no back and no tab bar; a member with an unsettled fee lands on MA-31 straight after OTP and never sees MA-05 to MA-08.
UX-DR98: Navigation rules: modal stack at most one level deep; sheets open over a screen never over another sheet; directional wording in specs and copy is logical ("start", "end", "forward", "back"), never "left" or "right"; Android hardware back follows the stack (predictive back disabled today). Intercepted and must not change: MA-04 (back swallowed, swipe disabled); MA-20 (Android back = "Keep going", swipe does nothing); MA-19 first-open notice (only Back control and Android back exit, recording nothing); MA-03 reached by `replace`; MA-31/MA-32 no back. Onboarding back from MA-05 returns to MA-02; MA-27 has no visible back (system gesture returns to MA-08).
UX-DR99: Session-expired rule: when the session is gone the member goes to MA-01 with a persistent info banner "Your session expired. Please log in again." (not a toast, not an error face), kept until dismissed or a language is picked. The redirect and its string are unverified in code: check at story time; if it fails the item joins the follow-up (E "Unverified existing behaviour").
UX-DR100: Transitions: pushed screens and onboarding slide on the start-to-end axis (flipped in RTL); sheets slide up; overlays, tab changes and state changes cross-fade; tab-content fade.

#### Motion

UX-DR101: Duration tokens: instant 100 (press), quick 180 (selection, small fades, sheet exit), base 280 (sheet enter, overlay fade, toast), slow 480 (ring fill), skeleton 1200 (full pulse cycle), count-up 700, pulse 1600. Easings: standard `cubic-bezier(0.2,0,0,1)` for state changes, enter `cubic-bezier(0,0,0,1)` for things appearing, exit `cubic-bezier(0.3,0,1,1)` for things leaving. Motion is used for count-up numerals, ring fill, status crossfade and sheet slide.
UX-DR102: Finite pulses: the at-risk cell outline (opacity 1 to 0.45), the scanner brackets (1 to 0.6) and the active timeline node run at most three cycles or 5 s, then hold static; re-armed on a state change (new scan session, new payment phase, new focus). No animation runs indefinitely (WCAG 2.2.2). Nothing flashes more than once per second.
UX-DR103: Reduced motion (system setting read before the first frame and re-read when it changes while the app is open): every transition becomes an opacity fade at `duration-quick`; count-up, ring animation, pulses, skeleton pulse and slide are replaced by the final or static state; the OTP shake becomes the static error line; haptics remain. Android "Remove animations" honoured.
UX-DR104: Count-up numerals update one text node (not layout), run once per first appearance on numerals only, carry a static accessibility label with the final value; ring fill uses `duration-slow` with `ease-enter`.
UX-DR105: Haptics (E Interaction Primitives): verified today are Warning on the offline-verify overlay, Error on the session-required overlay, goal save Light, pay-session Success and Error, milestone Success (also under reduce motion). Proposed `[ASSUMPTION]`: a Warning haptic on a wrong OTP code. Nothing on tab switches, buttons or passive notices. (A tick on first QR detection is held for follow-up item 7 if it touches frozen check-in code.)
UX-DR106: Banned: carousels as navigation, confetti, sound, hero animation on cold open, engagement dots, countdown pressure, drag-to-reorder, custom tab bar, per-screen back affordances other than the two patterns.

#### Per-screen dominant element and structure

UX-DR107: MA-01 Language `/onboarding/language`: archetype Single-question step (D archetype "Language rows"); dominant = three full-width `option-row` rows, each language name in its own script at `headline` (English, Français, العربية), no card chrome, no flags, each at least 72 high; device-locale row preselected (check plus accent underline, nothing happens until a tap); tap a row chooses and continues (no Continue button); a direction change (Arabic) opens the restart sheet first; session-expired banner when redirected; platform accent.
UX-DR108: MA-02 Phone `/onboarding/phone`: archetype Single-question step; dominant = the phone field under a `headline` title; phone row (country-code button then number) forced LTR; helper example `+237 6 XX XX XX XX` isolated and derived from the selected country `[ASSUMPTION]`; country picker is `sheet-country-picker`; Continue pinned above the keyboard, disabled while empty; states: submitting, invalid format, not registered ("Contact your gym to get an invite"), network, offline line "You're offline. Connect to continue." `[ASSUMPTION]`; autofill hints `telephoneNumber`/`tel`.
UX-DR109: MA-03 OTP `/onboarding/otp`: archetype Single-question step; dominant = the six code boxes under a `headline` title; boxes 44x56 gap 8 (40 wide under 360), always filled left to right and not mirrored; masked phone line and MM:SS isolated; 24-high spinner/error line; resend row ("Resend code" tertiary with "Resend in 0:42" `body-small`); auto-submit on the sixth digit (typed or pasted); states verifying, wrong code (shake plus static danger line "That code isn't right. Try again." with the code cleared), network, resend in flight, offline; autofill `oneTimeCode`/`sms-otp`; one field labelled "Verification code, 6 digits".
UX-DR110: MA-04 Lockout `/onboarding/lockout`: dominant = the "MM:SS" countdown at `hero-numeral`; one of two centred screens (block centred horizontally, vertical centre at 40% of free height); `lock-simple` 48, `heading` title, one sentence, countdown, primary "Try again" disabled until expired; back swallowed; wall-clock `lockedUntil`; announced once at start and once at expiry.
CONFLICT: MA-04 archetype is "Gate (a blocking notice with one action)" in E but "Numeral hero" in D's archetype table; both agree the dominant is the countdown.
UX-DR111: MA-05 Profile `/onboarding/profile`: archetype Single-question step (photo and name); dominant = the 96-pt avatar circle with the name field under it; step-progress "Step 1 of 4"; "Add photo" tertiary ("Change photo"/"Remove" once set); Continue disabled only while the name is empty; states submitting, photo permission denied (inline line plus "Open settings" `[ASSUMPTION]`), too large, upload failed, name too long, save failed (warning); autofill `name`; writes `users` not `members`, 5 MB cap.
UX-DR112: MA-06 Goal `/onboarding/goal`: archetype Single-question step (glyph grid); dominant = two-column grid of four large goal options (Lose weight, Build muscle, Improve fitness, General wellness, fixed order), selected one Fill glyph plus accent wash, border and check at its end-top corner; step-progress "Step 2 of 4"; Continue disabled until a goal is set; values `lose_weight`, `build_muscle`, `improve_fitness`, `general_wellness`; nothing written until MA-08.
UX-DR113: MA-07 Experience `/onboarding/experience`: archetype Single-question step (ladder); dominant = vertical ladder of three rungs (Beginner, Intermediate, Advanced) on a start-side line, `barbell` glyph growing with level, each with a label and one-line description `[ASSUMPTION]`; own helper "This helps your coach pick the right starting load"; "Step 3 of 4"; Continue disabled until selected; values `beginner`, `intermediate`, `advanced`; back keeps the choice in memory.
UX-DR114: MA-08 Plan `/onboarding/plan`: archetype Summary (D) / Single-question step with a summary (E); dominant = price at `hero-numeral` (one ICU message, "per month" under it) under the plan name at `title`; summary as plain detail rows (Duration, Active from, Expires or "No expiry") not a card; note "This plan was set by your gym. Contact them to make changes."; "Confirm and start"; states loading, load error with retry, no plan (add a Log out link), submitting, submit error; write order `preferred_language` first, `onboarding_completed_at` last; pushes (not replaces) to MA-27; never call `refreshSession` here.
CONFLICT: MA-08 archetype name differs: D "Summary", E "Single-question step with a summary"; both give the plan price as the dominant.
UX-DR115: MA-27 Body profile `/onboarding/body-profile` (also `?from=profile`): archetype Single-question step, optional; dominant = the two stacked numeric fields (Height (cm), Starting weight (kg)) under a `headline` title; "Log your first progress entry" tertiary opens `sheet-log-entry`; Save, Skip as a 44-pt text link; no back and no progress bar; redirecting state = branded wait (`launch-mark` on `background-dark`, no spinner) with an 8 s timeout and a secondary "Try again"; from Profile it takes the gym accent and shows a back control instead of redirecting; waits for the `isOnboarded` flip after `refreshSession`.
UX-DR116: MA-32 Gym suspended `/suspended`: archetype Gate; dominant = the statement "GymOS is temporarily unavailable for this gym. Please check back later." at `headline` verbatim, over a large 48-pt `pause` glyph, anchored by gym logo and name above (start-aligned, `hero-top`); only action Log out (secondary, spinner while signing out `[ASSUMPTION]`); no steps, no Check again, no billing language ever; platform accent.
UX-DR117: MA-31 Awaiting registration `/awaiting-registration`: archetype Gate; dominant = a three-step "you are here" `timeline` in neutral nodes ("Phone verified" reached, "Registration with your gym" current with the words "You are here", "Your membership" next; no numbers or "step" words) under a `headline` "Registration not complete"; gym logo and name; `body` message `[ASSUMPTION]`; optional status note with `alert` role; "Check again" primary in the platform accent (states checking with spinner, still awaiting, refresh failed warning "couldn't check") and a 44-pt Log out link; foreground refresh automatic; no payment or billing words (FR-148, FR-155).
UX-DR118: MA-09 Home `/`: archetype Hero and stack; dominant = the `hero-module` whose largest element depends on member state: streak numeral (`hero-numeral`) when gate on and streak above 0, else days-left numeral, else the status headline; never a streak numeral at zero or with the gate off, never "0". Section order: header (logo 40 + name at start; bell with badge and avatar at end); banners; hero; occupancy row; guest sessions block; rewards block; My workout plan (one row); Upcoming classes (up to 2 rows, "See all"); Recent activity (up to 3 rows, "No recent activity" when none); everything below the hero is plain divided rows or whitespace, never a card.
UX-DR119: MA-09 hero by member state (E table): Active gate on streak>0 = success chip, streak numeral, primary Check in, quiet View plan; Active gate off/no streak = success chip, days-left numeral (or plan name at `headline`), Check in; Expiring soon = warning chip, days-left numeral, Renew when Mobile Money connected else Check in; Grace = warning chip with warning icon, headline "You can still check in", Renew when connected else "See front desk" (opens `sheet-front-desk`), Check in stays; Expired = danger chip, headline "See front desk to renew", Renew when connected else "See front desk", Check in not offered, no celebration; No plan = neutral chip, no-plan headline, Check in; Guest = success "Today covered" / neutral "Pay per session" / info when none, usable-session count or headline "Pay per session", "Pay for a session" only when no usable session and Mobile Money connected. Renew is offered only when Mobile Money (Tara) is connected.
UX-DR120: MA-09 fold rule: at 360x640 the primary action is visible without scrolling in every member state (about 420 pt stack vs about 560 pt visible above the tab bar; hero top space halves to 24 under 700 high) `[ASSUMPTION: verify on device]`; first load is a skeleton (today a spinner); offline cold start (no cached data) shows the error face plus "You're offline. Check-in still works." with the tab bar kept; trust-critical subscription error stays after first load; secondary reads fail silently; focus refetch with request-id guard and `hasLoadedOnce`, `useHomeCelebration` and `useHomeEngagement` stay mounted.
UX-DR121: MA-10 Check In `/checkin`: archetype Scanner; dominant = the viewfinder (full-bleed camera, four brackets, 220-pt target as a visual guide while the whole frame is decoded); title row (title at start, close at end returning Home) on a `scanner-scrim` band, light status bar both themes; offline warning banner below the title row; instruction line 16 pt above the tab bar naming the front desk as the alternative `[ASSUMPTION: copy]`; result overlays and the permission-denied face as specified in Components; validating state = spinner under the target with no accent flash; frozen: processing debounce, 400 ms camera deferral, `onLayout` keyed remount, permission re-request on foreground, offline queue, `shouldShowOfflineVerify`, result reset on focus, expired overlay does not rescan, QR-only, no member QR.
UX-DR122: MA-16 Classes `/classes`: archetype Day strip and divided list; dominant = the day-grouped schedule with the `day-strip` above it; title, segmented control (Available, My bookings), offline banner, then under Available the pinned strip and day-grouped rows under day headers (relative day plus short date), under My bookings the same rows without the strip; class row at least 72 high: time at the start in `heading`, name `body-strong`, "coach · spots left" `body-small`, end element Book (compact outline) / Booked (success chip) / Full (neutral chip) / Cancel (destructive compact) / "Cancellation closed" text / Cancelled (neutral chip); tapping a row expands its description; states skeleton per sub-tab, error face only when empty (else toast), offline (Book and Cancel disabled with an inline line), neutral suspended toast, pending row spinner; Available empty state uses a stock image; guest books free.
UX-DR123: MA-24 Streak `/streak`: archetype Numeral hero; dominant = the streak numeral at `display-numeral` with the flame glyph and caption "weeks in a row" at the start and the `goal-ring` at the end (no streak yet: the ring around the visit count carries the block, "1 of 3 this week", never "0"); plain type on `background`, not a card; stacks (ring under numeral) at large type or narrow width; tapping opens MA-18. Section order: title; goal row ("Weekly goal: 3 days" with pencil to MA-23); hero block; hints; Shield row (chip + "{n} more weeks to your next Shield"); notice banner; comeback card (the only card, only while a comeback window is active); leaderboard standing row (own rank in `stat-numeral`, "Rank 4 of 12 this month", chevron to MA-19); calendar block (month bar, summary sentence, grid, legend, day detail); badges row ("2 of 5 badges" or "Your first badge is one visit away"). Gate off/unknown: one calm line. Streak counts consecutive met weeks, not days.
UX-DR124: MA-12 Profile `/profile`: archetype Identity, stat strip, grouped list; dominant = identity block (72 avatar with gym mark, member name at `headline`, "gym · plan" line); then stat strip; grouped divided lists with no leading icons `[ASSUMPTION]`: Account (Edit profile, History), Training (Weekly goal, My visits, Badges, Anonymous leaderboard switch, Progress, Body profile, Log progress entry), Preferences (Language and Appearance as full-width segmented controls of three options, language names in their own script), Notifications (three switches with helpers); Log out destructive with confirm alert. Edit profile expands in place (name, photo, Save, Cancel, dirty check). No gear, no new route, no version/support/privacy/terms/delete-account rows. States: skeleton (today the whole screen blanks), error card, notifications inline retry, no-plan line, Anonymous switch disabled offline, photo-permission-denied line, OS push permission denied note with "Open settings" `[ASSUMPTION: copy]`.
UX-DR125: MA-11 History `/history`: archetype Divided list with summary line (E: "Divided list with section headers"); dominant = the `headline` title with one `body` summary line ("12 check-ins this month" / "Last payment 25,000 FCFA on 12 Oct") above plain divided rows; segmented control (Check-ins default, Payments); month headers; row = title (amount or "Checked in") with a status chip at the end (payments always; check-ins only when pending sync), line two date/time then "plan · method"; danger chip "Failed" (session payment) or "Flagged" (subscription payment); pagination 20; free sessions never appear in Payments.
UX-DR126: MA-14 Payment receipt `/history/payment/[id]`: archetype Amount and status timeline (read-only, no timeline); dominant = the amount at `display-numeral` (FCFA, fit rule) with the status chip under it, a type-only block on `background`; gym logo and name above; plain label/value detail rows (Plan or "Paid session: plan", Method, Date and time, Reference isolated, Recorded by, Use by or Used on, Member), each only when the record has the field; plain scroll wrapper; Back only (no share, copy or refund); a free session has no receipt; voided hidden; actor shows the gym name for support records (FR-195).
UX-DR127: MA-13 Plan `/plan` (modal): archetype Summary (D) / Divided list with section headers (E); dominant = plan name at `headline` with the status chip on the line under it and one summary line (price per period) above divided rows (Price per period, Duration, Active from, Expires, Access); guest on a pay-per-session plan sees price per day, "Covers the whole day" and the lapse caption instead of Expires/Duration; no row labelled "billing"; plain scroll wrapper; Close at the end edge; query not filtered to active.
CONFLICT: MA-13 archetype name differs: D "Summary", E "Divided list with section headers"; both give the plan name with its status chip as the dominant. Likewise MA-11, MA-25, MA-26, MA-28: D names the archetype "Divided list with summary line", E "Divided list with section headers" (same screens, same dominant: title plus one summary line).
UX-DR128: MA-30 Renew `/renew` (modal): archetype Amount and status timeline; dominant = the plan price at `display-numeral` (FCFA, one line, fit rule), a type-only block not the hero module; Close at end edge, title, amount block, payer phone row (idle and sending), primary action pinned above the keyboard, the `timeline` from Sending onward, the phase message; scrollable; expiry date and status not shown and not added; own copy keys.
UX-DR129: MA-17 Pay for Session `/pay-session` (modal): archetype Amount and status timeline; dominant = the session price at `display-numeral`; amount block ("Covers the whole day", lapse caption), payer phone, primary action, timeline and phase message as MA-30; after verified "Scan now" replaces to MA-10 with a success haptic; Try again and Back after not approved with an error haptic; not eligible (expired or no plan) shows the info-tone "See the front desk" face; own copy keys (today it borrows `renew.*`, split in the extract-presentation step).
UX-DR130: MA-25 Notifications `/notifications` (modal): archetype Divided list with summary line (E: "with section headers"); dominant = `headline` title with one summary line ("3 unread" or "You're all caught up") above divided rows; day headers (relative-day pattern); row = 8-pt unread dot gutter, 36 `notification-icon`, text column (title `body-strong`/`text-primary` unread, `body`/`text-secondary` read; two-line `body-small` body; time at the end edge); tap marks read only (optimistic with rollback, toast on failure `[ASSUMPTION]`); empty "No notifications yet. Class reminders and payment updates appear here."; 50-row cap noted; needs a scroll container (logic change item); server text as stored, Arabic via FR-270 templates.
UX-DR131: MA-23 Weekly goal `/goal` (form sheet, 60% detent): archetype Single-question step (sheet); dominant = the row of pills 1 to 7 (`goal-option`, min 44, gap 8, sheet padding 24); grabber labelled "Close, drag handle"; title "Weekly goal"; prompt "How many days a week do you want to come?"; effect line as a live region ("Starts Monday {date}. This week stays at {current}." / "This is your current goal." / "Your goal changes to {n} on {date}."); "why" line; error and offline lines; "Save goal" primary disabled when offline, unchanged or saving; success toast "Goal saved. Starts {date}." with light haptic; strings are the `engage.goal.*` keys.
UX-DR132: MA-26 Workout plan `/workout-plan`: archetype Divided list with summary line (E: "with section headers"); dominant = plan name at `headline` with one summary line ("6 exercises") above numbered rows; "Mark all complete" tertiary on its own line under the summary; row = ordinal in `heading` via formatter, name `body-strong`, sets/reps `body-small`, coach note `body-small` `text-secondary`, "completed N times, last {date}" `body-small` `status-success-text`, "Mark complete" compact outline at the end; needs a scroll container; cached banner; neutral suspended card; per-button loading; offline completions queue via SQLite `client_completion_id`.
UX-DR133: MA-18 Calendar `/calendar`: archetype Numeral hero; dominant = "N visit days" for the month at `hero-numeral` with its label (never "0"; an empty month shows the empty-month sentence); month bar; plain grid (no card) inset 16 with the offline banner above it; Monday-first weekday header; at-risk hint; legend (cell-state samples plus `body-small` words); day detail row on tapping a past day ("Visited at 8:14 AM"); skeleton 5x7; offlineNone with Try again; same calendar block as MA-24; future days not tappable; opens on the gym's current month, dates from server `gymToday`, `Intl` pinned to UTC.
UX-DR134: MA-19 Leaderboard `/leaderboard`: archetype Numeral hero (own rank); dominant = the own-rank block above the list: rank at `hero-numeral` with one `body` sentence ("You're leading this month." / "Level with the member above" / "N visits behind the member above"); unranked shows "Visit once this month to join the board." and no numeral; segmented control (This month, Last month); first-open notice else stale/offline banner, own-rank block, list, "Rows between are not shown" line, footnote, visibility switch row; no crowns or medals (FR-228); states skeleton (six rows), notice, list, four "not enough" sub-copies, error (alert role), offline banner with choice buttons disabled; NFR-027: server decides who is Anonymous, no client sorting, no call or cache before the notice is chosen.
UX-DR135: MA-21 Badges `/badges`: archetype Badge shelf; dominant = the latest earned badge as a hero tile on the first row (full width, at least 160 high, 72-pt glyph `[ASSUMPTION]`, name at `headline`, "Earned {date}"); when none earned the hero is the nearest badge with its progress sentence; hero not repeated in the grid; summary "2 of 5 earned" only once one is earned; two-column grid of the other four in fixed order (first visit, 7, 30, 100 visits, four weeks); footnote "Badges are just for you. They don't unlock anything."; never "n of 5" as a numeral or "0 of N"; tile tap opens the badge detail sheet (glyph, name, line, Share if earned and available, Close); error card with Try again; `get_my_badges` never awards; share image from local data only.
UX-DR136: MA-20 Milestone celebration `/celebration/[milestoneId]`: archetype Celebration full-bleed on `background`, no card (change from the old spine, owner to confirm on device); dominant = the milestone numeral at `celebration-numeral` counting up over 700 ms; centred (the second centred screen); backdrop, gym logo and name, numeral, unit `label`, `title` headline, `body` sub line, optional mini month (only at height 640+ and font scale under 1.3), share status, Share primary (Keep going primary when Share unavailable), "See your badges" tertiary (`replace`); Android back = Keep going; reads reduce-motion before the first frame; one alert announcement with focus on the headline; milestone is the server's `pending_milestone`, record-then-acknowledge.
UX-DR137: MA-15 Progress `/progress`: archetype Weight line; dominant = the weight chart (full width, 160 high) with the current weight at `hero-numeral` as its caption (not a second dominant); offline-sync-pending and cached banners; weight block (current weight, "since start" delta, "Log" primary); chart tooltip "date · N kg"; measurements as divided rows (only with two or more values); photos grid (72-pt thumbs, lock badge at the end corner when not shared, failure/loading states with icons); "View all entries"; empty state with a Log button and a stock image; delta never red (toward goal `status-success-text`, else neutral; falling weight for `lose_weight`, rising for `build_muscle`, other goals neutral); progress data visible to the member and assigned coach only.
UX-DR138: MA-28 Progress entries `/progress/entries`: archetype Divided list with summary line; dominant = `headline` title with one summary line ("14 entries, newest first") above divided rows (date at start, field names only, "Delete" at the end as the destructive text action with a `trash` glyph, confirmed by an alert); back control 44 pt (smaller today); connectivity banner; Delete disabled offline or while another runs; wording stays "delete" never "permanently"; soft delete.
UX-DR139: MA-29 Progress photo `/progress/photo/[id]`: archetype Photo viewer; dominant = the photo, contained on `surface` in a box full content width and at most 60% screen height, no zoom; back in the title row above the photo (never over it); "Share with coach" switch row with helper; error line under the row; loading = a framed 24-pt `text-secondary` spinner centred in the photo box (the one accepted non-skeleton load); toggle is an immediate write with revert; private by default; signed URL never persisted or logged; offline banner and disabled switch only if the screen already reads connectivity.

#### States (empty, loading, error, offline, suspended, payments existing phases)

UX-DR140: Every screen specifies loading, empty, error, offline and suspended states; none is left to a default and no screen is ever blank (FR-256). First load = skeleton matching the layout; later loads are silent. Accepted non-skeleton loads: gate screens (nothing loads), celebration (background-coloured pre-visible frame, never a spinner), MA-27 (branded wait), MA-29 (framed spinner).
UX-DR141: Action loading: spinner inside the triggering control, control keeps its width, other controls stay enabled unless they conflict.
UX-DR142: Empty states: one sentence plus at most one action with a list-specific icon, using the three allowed stock images only on MA-20, MA-16, MA-15; text for empties includes "No recent activity" (Home), "No notifications yet..." (MA-25), "No country matches" (MA-02).
UX-DR143: Error states: whole screen = error face with "Try again" (trust-critical reads such as subscription status on Home keep the error even after a first load); section = that section's own error face with the rest unaffected; secondary Home reads that fail silently today stay silent `[ASSUMPTION]`; warning tone, never red, never "Network error".
UX-DR144: Offline: Check In and Progress logging keep working and queue; Classes, goal save, leaderboard choices, photo sharing need connectivity and say so inline; a persistent warning banner under the title row per screen where `isConnected` is already read. Per-screen offline cells (E State Patterns table): MA-09 pending banner or cold-start error face plus check-in line; MA-10 banner over the camera and offline result variants; MA-11, MA-25 error face on first load, loaded rows stay; MA-12 Anonymous switch disabled with a line (language and theme still work); MA-13 error face with the offline sentence when `isConnected` is known; MA-14 single load error; MA-15 logging queues with pending and cached banners; MA-16 Book/Cancel disabled with an inline line; MA-18 cached month with banner or "not saved on your phone yet" with Try again; MA-19 stale/offline banner and disabled choices; MA-20 needs no network; MA-21 device copy with cached note; MA-23 Save disabled with offline line; MA-24 per-section offline faces and pending dashed cell; MA-26 cached banner and queued completions; MA-27 save error with Skip available; MA-28 Delete disabled with banner; MA-29 banner and disabled switch only if connectivity is already read; MA-02/MA-03 "You're offline. Connect to continue." `[ASSUMPTION]`; MA-05/MA-08 inline save error; MA-31 "couldn't check" note with Log out available; MA-32 Log out available.
UX-DR145: Suspended: `status-neutral-text` tone, "temporarily unavailable" wording, never billing words and never "check your connection". Full-app gate on MA-32; mid-session `gym_suspended` surfaces as a neutral line/overlay/toast on MA-10, MA-16, MA-17, MA-26, MA-30; on MA-13, MA-15, MA-28, MA-29, MA-23 the generic error stays (neutral wording there is not part of the revamp; on the unverified list). Per-screen suspended cells (E table): Home, History, Profile, Receipt, Leaderboard, Badges, Streak, Notifications, Body profile are "gate; until then" their generic error; MA-18 collapses to error; MA-31 yields to suspended.
UX-DR146: Pending: pending-sync banner (queued check-in, queued progress entry), dashed calendar cell, "Syncing" suffix on offline check-in success, pending payment.
UX-DR147: Privacy states: progress data (weight, measurements, photos) visible to the member and assigned coach only; leaderboard first-open notice before any list, unseen = Anonymous, own hidden state shown; progress photos private by default with a lock badge when not shared; signed URLs never persisted.
UX-DR148: Permission denied: camera (MA-10: `lock-simple`, one sentence, "Open settings"); photo (MA-05, MA-12, MA-15: same inline pattern; MA-05 gains the settings action `[ASSUMPTION]`); push: raw OS dialog after onboarding with no priming screen.
UX-DR149: Launch resolve: the native splash with its mark is held on screen until session, gym status and onboarding state resolve, then cross-fades to the resolved screen in `duration-base`; no blank frame and no spinner; if resolving takes over about 2 s the mark stays and nothing is added; offline cold launch with a stored session should land on Home with the offline banner `[ASSUMPTION]`, unverified (if the guard does not do this today it joins the follow-up).
UX-DR150: Payments existing phases (MA-30 and MA-17 share one phase machine and one component set; copy keys split): Loading = skeleton of amount and phone row; Load error / no active plan / not available = error face with Back (warning tone; "See the front desk" for not available in info tone, not red); Idle = amount block, plan line, payer phone (LTR, defaults to member phone, editable, existing schema validation), primary "Pay {amount}"; Sending = button spinner, "Sending payment request", phone disabled; Initiate errors = inline warning-tone alert above the button, return to idle, one message per code, cash-fallback wording as text for `gymCredentialsUnavailable` and `mobileMoneyDisabled`, `gym_suspended` neutral; Pending = timeline step 2 active, "Request sent. Approve the payment on your phone." plus "You can leave this screen; the payment continues." `[ASSUMPTION: copy]`; Still waiting (after 45 s) = one calm line "Still waiting for confirmation. This can take a minute." and nothing else changes, no timer; Verified = timeline complete, Renew "Renewal complete" + Done, pay-session "Paid session confirmed" + "Scan now"; Flagged = one failure state in danger tone, step-2 failure node with `x-circle`, "This payment wasn't approved. You can try again." with Try again (+ Back on MA-17).
UX-DR151: Payment timeline steps and per-phase node states: steps "Request sent" ("Sending to {phone}" then "Sent to {phone}"), "Approve on your phone" ("Confirm the payment in your mobile money prompt. You can leave this screen; the payment continues."), "Confirmed" (empty until done, then "Payment received"). Idle: timeline not shown; Sending: active/pending/pending; Pending: done/active (action-required violet, hourglass, finite pulse)/pending; Still waiting: done/active plus the calm line/pending; Verified: done/done/done; Flagged: done/failure (danger `x`, line "Not approved")/pending. The revamp draws the step-2 failure for every refusal (the step-3 failure for "flagged at verification" in D needs the reason, a follow-up). Unchanged behaviour: realtime channel plus 5 s safety-net poll always on, resume of an in-flight payment on mount, 45 s threshold, `payment_already_pending` guard, loading button blocks double submit, Done refreshes Home on focus.
UX-DR152: Payment copy rules: tell the member to approve on their phone and that they may leave the screen (never "Do not close this window"); a timeout is never shown as failed or in red (the unknown state itself is follow-up); each phase change is announced; amounts formatted by the FCFA formatter ("25,000 FCFA" EN, "25 000 FCFA" FR).
UX-DR153: Voice (E Voice and Tone): short, plain, factual; no exclamation marks, hype, game words, countdown pressure, loss language ("Streak lost", "0 weeks"), or billing/dunning words to a member; never red or scolding for a missed or at-risk streak; vocabulary visit, weekly goal, ring, streak, Shield, comeback, leaderboard, Anonymous, badge (never trophy), gym challenge; session (paid day-visit) is not class; copy is catalog-keyed and speaker-neutral; no prefix+numeral+suffix keys and no `label: value` joins: every sentence is one ICU message with placeholders; empty states say what will appear and what to do.

#### Accessibility

UX-DR154: Standard WCAG 2.2 AA (NFR-031): text at least 4.5:1, UI at least 3:1 in both themes and with any gym accent after adjustment; colour never the only signal. Declared deviations: 1.3.4 portrait only (config `orientation: portrait`; owner confirms on a device); 1.4.4 numerals cap at 130% and tab labels cap at the platform's largest accessibility size; 1.4.4/2.5.8 calendar cells under 44 below 360 wide (24 minimum holds; grid becomes a list above 130%); 2.1.1 Check In has no non-camera path (follow-up item 7); 14-sp essential floor with the 12-sp tab labels.
UX-DR155: Font scale 200% (WCAG 1.4.4): test matrix iOS accessibility size AX2 (about 195%) and Android 200% with Display size largest (effective width about 290) plus a 280 width, on Home, Check In, Classes, Streak, Profile, Renew, Pay for session and MA-03. Pass = no clipped, overlapping or ellipsised essential text and every action reachable by scrolling. Controls use `minHeight` and wrapping labels; segmented control stacks into radio rows above 130%; goal pills wrap to two rows; the ring block stacks above 130% or under 360 wide; numerals cap at 130% with the fit rule; the calendar grid becomes the list of the month's visit days above 130%; Arabic line heights are minimums.
UX-DR156: Touch targets: hit area is the larger of the visual size and 44 (iOS) or 48 (Android) via hit-slop on every control, with at least 8 between adjacent targets; includes today's offenders (class Book and Cancel about 28 high, the entries back control, awaiting-registration links, close glyphs, weight-chart points). Recorded exception on both platforms: the calendar cell (44 hit, 3 gap, shrinking below 360 wide, 24 minimum).
UX-DR157: Roles, labels, states (E table): screen title, section header and sheet title are `header` (focus lands on the screen title after navigation and on the headline after the celebration appears); standalone text action `button` (or `link`); option-row, segmented control, goal option and tile options are `radio`/`tab` "1 of 3" with the group labelled by the question; switch is the native `switch`; ring is one `progressbar` with min, max, now and a sentence; calendar cell is one full sentence (month summary sentence first in focus order, never "12/10"); leaderboard row one element ("Rank 4, Chantal N., 11 visits"); weight chart one sentence label with the entries list as the equivalent; timeline step label = title plus state word; OTP one field labelled "Verification code, 6 digits" with the six boxes hidden; decorative glyphs hidden; progress photos labelled by date; `accessibilityLanguage` per language row and per gym-authored string where the script is known (iOS).
UX-DR158: Announcements and focus: iOS uses `AccessibilityInfo.announceForAccessibility` and `setAccessibilityFocus`, Android `accessibilityLiveRegion`; applied to a result overlay arriving (focus to its title), a payment phase change, a form error (focus to the first invalid field), a sheet opening or closing. Overlays and sheets are modal (`accessibilityViewIsModal` on iOS, background hidden from TalkBack). The at-risk hint is polite, never `alert`. Language switch re-announces the title.
UX-DR159: Spoken forms: a formatter produces the spoken label of every numeral, unit and countdown per locale ("12 weeks in a row", "25,000 francs CFA", "4 minutes 59 seconds", "72.4 kilograms", "Rank 4 of 12"); count-up numerals carry a static final-value label; the MA-04 lockout is announced at start and expiry, never each second.
UX-DR160: Check In announcements (what ships): the camera container labelled "Camera. Point your phone at the QR code at the gym entrance."; "Scanning" announced when the camera starts; "Move closer" (15 s nudge), "Code not recognised, try again" (wrong QR) and "Checked in" announced as live messages; permission-denied and camera-unavailable faces labelled; the whole frame is decoded so the member need not centre the code; with a screen reader on the success overlay does not auto-dismiss at 2.5 s (tap to dismiss or at least 5 s) and focus moves to its title; instruction line names the front desk as the alternative. Not shipped: a non-camera way to check in (follow-up item 7).
UX-DR161: Focus: every focusable element shows the 2-pt `text-primary` ring with 2-pt offset (13.35:1 or better); focus order follows layout direction (in RTL start to end, right to left; sections and rows in visual order); switch access and a hardware keyboard reach every control.
UX-DR162: System accessibility settings: Increase Contrast (iOS) / high-contrast text (Android): `border` becomes `border-strong`, `text-tertiary` becomes `text-secondary`, tertiary buttons gain an underline; Reduce Transparency: only scrims are translucent and the tab bar is opaque; Bold Text steps weights up one; Reduce Motion as in Motion.
UX-DR163: No gesture-only action: every swipe and pull-to-refresh has a visible equivalent (Back/Close controls, month chevrons, a Close button and dismiss action on every sheet, a "Refresh" item in the title-row `dots-three` menu `[ASSUMPTION]` or the inline "Updated {time}. Refresh" row at the end of scroll content on Home, History, Classes, Streak, Badges, Leaderboard, Calendar and Entries, plus a "Refresh" accessibility action); no long-press anywhere; no swipe-to-delete; calendar month swipe is disabled with a screen reader.
UX-DR164: Timeouts: toast duration and banner rule as in `toast`/`banner`; success overlay tap-to-dismiss or at least 5 s with a screen reader; the payment waiting screen has no member-side time limit (the 45 s line is a hint).
UX-DR165: Keyboard and forms: forms scroll and keep the primary action reachable above the keyboard (today none of MA-02, MA-05, MA-27, MA-30, MA-17 is covered); `number-pad` for phone and OTP, `decimal-pad` for body fields; autofill hints `oneTimeCode`/`sms-otp` on OTP, `telephoneNumber`/`tel` on phone, `name` on MA-05 `[ASSUMPTION]`; the hidden-input pattern and digit filter stay.
UX-DR166: Contrast verification: gym accent checked against the active theme's background and surfaces for text, strokes and ring fills and adjusted when it fails; `text-tertiary` never carries an essential fact; run the fixture test colours in both themes; scripts `contrast.py`, `accent_test.py`, `tab_bar_check.py` in the UX `.working/` folder reproduce every quoted ratio (`uv run python`).
UX-DR167: Pass/fail Western-digit risks to verify on device (E Accessibility Floor, Flow 23): the number pad on a phone with an Arabic keyboard, an OS date picker if one is ever used, the share-sheet preview, and permission dialogs.

#### RTL and Arabic

UX-DR168: Layout uses logical start and end only: padding, margin, text alignment, absolutely positioned elements, swipe directions, `marginStart` not `marginLeft`; physical `left`, `right`, `marginLeft`, `paddingLeft` and `textAlign: right` in code (about 29 absolute offsets, 6 margins, 2 alignments) become logical. Progress, rings and bars fill from the start edge; horizontal transitions flip; calendar month swipe inverts (next month = finger toward the start edge); the camera preview is never mirrored.
UX-DR169: Bidi isolation: phone numbers, masked phone, OTP, FCFA amounts, times, countdowns, units (kg, cm), references, emails and Western-digit dates sit in an LTR isolate applied per text node by the formatter or component, not per screen; gym-authored and member-authored text (gym, plan and class names, member names, leaderboard labels such as "Chantal N.") uses first-strong direction and aligns to the start of its own direction, never forced LTR; inputs holding LTR content (phone, OTP, numeric body fields, reference) are laid out LTR and aligned to their own text start inside an RTL screen; mixed strings are single ICU messages.
UX-DR170: Western digits only (FR-264): Arabic formats numbers, dates, times, counts, prices and ranks with Latin numbering and the Gregorian calendar (pin the Latin numbering system `[ASSUMPTION]`); no Eastern Arabic digits anywhere; Arabic month and weekday names need an Arabic client locale that pins Latin numbering.
UX-DR171: Date and time patterns (one formatter call per locale; no string joins; no ordinal suffixes; never "12/10"): long date "Monday 12 October 2026" / "lundi 12 octobre 2026" / "الاثنين 12 أكتوبر 2026"; short date "12 Oct" / "12 octobre" / "12 أكتوبر" (year only when not the current year); weekday + short date; time 12-hour in English ("8:14 AM"), 24-hour in French and Arabic ("08:14"); relative day (Today, Yesterday / Aujourd'hui, Hier / اليوم، أمس); month and year; countdown "4:59". Monday-first week in every locale.
CONFLICT: FR-262 says "the start of the week read correctly" in Arabic; D Layout & Spacing and E MA-24 deliberately keep the week Monday-first in every locale (Monday at the start edge, i.e. on the right in RTL) because the server counts weeks Monday to Sunday and a locale-driven first day would disagree with the ring and streak counts. Recorded as a deliberate deviation for owner review.
UX-DR172: FCFA formatting: one shared formatter; integer, no decimals, grouped per locale ("25,000 FCFA" EN, "25 000 FCFA" FR; Arabic uses Western digits and English grouping `[ASSUMPTION]`), suffix "FCFA", the whole amount in one LTR isolate; the Latin "FCFA" inside Arabic is a recorded owner decision `[ASSUMPTION]`; no `{amount} {currency}` concatenation in screens; the old spine's "XAF" label is replaced by FCFA.
UX-DR173: Arabic catalogue (FR-262, E Screen Migration Notes step 2): extend `scripts/check-i18n-key-parity.mjs` from EN/FR to EN/FR/AR for the mobile catalog and run it on every pull request, plus a check that every plural message has the Arabic categories (zero, one, two, few, many, other); the owner commissions or supplies a human Arabic translation of the English catalog; any machine draft is a placeholder and never ships unreviewed; a native Arabic reader named by the owner passes strings, numerals and mirrored screens (sign-off role); until named, every Arabic string is a draft and the Arabic work is not accepted.
UX-DR174: Arabic voice: Modern Standard Arabic, neutral register, no dialect `[ASSUMPTION]`; avoid grammatical gender of the member where Arabic allows it; gym-authored content is never translated and keeps its own script and first-strong direction; native language names in the picker (English, Français, العربية) with no flags.
UX-DR175: Language and direction change (Profile and MA-01): English to French applies immediately with no reload and is saved to the account; a direction change (to or from Arabic) opens a sheet "The app will restart" naming the new language with buttons "Restart now" and "Cancel", blocked with a neutral line while a payment is in flight; after the restart the member lands where they were (the session survives). Language resolution order: saved account preference, then device locale, then English; the language picked at MA-01 is provisional until MA-08 writes it. Fallback if onboarding persistence slips: onboarding offers no language control after MA-01 so a direction change happens only when nothing has been entered (Flow 19).
UX-DR176: Platform RTL build: `supportsRTL` and supported locales declared on both platforms (native build, not over the air); Android also needs `forceRTL` and a relaunch; `app.json` permission strings localised (EN, FR, AR) `[ASSUMPTION]`; on a direction change the status bar, back arrows, chevrons, tab bar, progress, rings and switch thumbs mirror.
UX-DR177: RTL spot rules: occupancy meter, step-progress, goal ring, loyalty segments fill from the start edge; OTP row and phone field do not mirror; the "start" column holds the rank (leaderboard) and the time (class row); the bell badge sits at the end corner by logical offset; hero notch flips; lock badge and Delete at the end edge; chart time axis mirrored (oldest at the start edge) `[ASSUMPTION]`; calendar Monday column at the right.
UX-DR178: Arabic messages from the server (FR-270, accepted logic change): the Arabic language value is accepted and synced; notification and expiry templates have an Arabic version; MA-25 shows server text as stored.
UX-DR179: Tab label and heading i18n: tab labels, headings and all copy go through i18n catalogs (EN, FR, AR); no hard-coded English remains (FR-253); every string is a catalog key; string concatenations listed under Voice (e.g. the `expiresInDaysPrefix` prefix+numeral+suffix pattern) become single ICU messages.

#### Gym branding and accent

UX-DR180: The gym accent applies to three roles only (FR-260): primary action (`button-primary`, `button-tertiary` and link text), selection (segmented control, badge tile, goal option, option-row, switch, day strip, tab bar selected icon/label/Android indicator, input focus border and filled OTP box, leaderboard own row border plus wash) and progress (goal ring, step-progress, loyalty segments, weekly progress bars, lit calendar cell, milestone cell, streak flame, earned badge border and check, weight line and dots). Nothing else takes it: not status, headings, borders, icons in lists, notification icons, session chips, leaderboard person chip, status chips, occupancy meter, avatar, the bell badge or the focus ring.
UX-DR181: Gym accent adjustment algorithm (D Colors; replaces the YIQ pick in `lib/color-contrast.ts`; runs once per gym colour per theme when the branding cache loads and again on a theme change; cached with the 24 h branding cache): (1) input `primary_color` six-digit hex, malformed or missing falls back to the platform accent; (2) check against `background`, `surface`, `surface-raised` of the active theme; (3) `accent-fill`: keep if the lowest ratio is 3:1 or more, else convert to OKLCH, keep hue and chroma, move lightness in 0.005 steps (toward white in dark, toward black in light) until 3:1, lowering chroma if the colour leaves gamut; (4) `accent-text` the same with a 4.5:1 target and never closer to the background than `accent-fill`; (5) `on-accent` = whichever of pure white and pure black has higher contrast against the final `accent-fill` (at least 4.58:1 for any colour); (6) `accent-muted` = `accent-fill` at 14% over the surface it sits on. The platform accent also runs steps 3-5 in light (`#BC7C06` fill, `#956100` text, black on-accent).
UX-DR182: Accent test fixture covering FR-260 in both themes: very pale, very dark, near-black, pure white, mid green, red, hot pink, grey (ten fixture gym colours for the tab bar). Computed examples to reproduce: `#12122E` dark -> fill `#6D7093` (3.02), text `#8A8EB2` (4.53), on-accent white (4.78); `#FFF3B0` light -> fill `#978B4B` (3.00), text `#796D2D` (4.55), black (6.11); `#2E8B57` dark -> fill unchanged (3.40), text `#46A16B` (4.52), black (4.95); `#2E8B57` light -> fill unchanged (3.71), text `#197C49` (4.57).
UX-DR183: Accent scope by route: platform accent (never a gym colour) on MA-01 to MA-08, MA-04, MA-27 when reached from onboarding, auth, launch, branded wait, MA-31 and MA-32 (a gate shows the gym's logo and name but the accent stays the platform's); gym accent on the five tabs and every authenticated stack route (MA-09, MA-10, MA-16, MA-24, MA-12, MA-11, MA-13, MA-14, MA-15, MA-17 to MA-21, MA-23, MA-25, MA-26, MA-28, MA-29, MA-30), and MA-27 when opened with `?from=profile`. The gym-branding provider is mounted once at the root of the authenticated stack (today only in the tabs layout and the plan modal; per-route remount unverified, a build task) `[ASSUMPTION]`.
UX-DR184: Gym identity placement table (FR-261, D Layout & Spacing): Home header (MA-09) logo 40 plus name at the start, loaded from the 24 h branding cache with no skeleton; Profile (MA-12) member name, 24-pt gym mark on the avatar's end-bottom corner, gym name in the "gym, plan" line; Payment receipt (MA-14) logo and name above the rows (adds the logo to the existing gym-name row `[ASSUMPTION]`); gate screens (MA-31, MA-32) logo and name where the gym's data is available, platform accent; celebration (MA-20) logo (max 120) and name above the numeral, no card; share image logo (max 120) and name only, no GymOS wordmark, no member name; everywhere else none; the platform shell (MA-01 to MA-08, auth, launch) never shows gym identity. No per-gym layout or typeface.
UX-DR185: Gym logos are shown unclipped on `surface-raised` with `sm` radius and are never recoloured; when a gym is switched, every screen shows the active gym's data and identity with nothing left from the previous gym.
UX-DR186: Dashboard follow-on note (D Colors): the gym dashboard should preview the adjusted accent (a very pale yellow becomes olive, a white becomes grey); marked `[NOTE FOR UX]` and not part of the member-app scope. The cost is stated honestly to the owner.

#### Performance and install budget

UX-DR187: Install-size and speed budget `[ASSUMPTION]`, to be confirmed against the measured baseline before the first screen is restyled: installed size at most 1.5 MB above the baseline after removals, and Home and Check In time to interactive on the reference mid-range Android on 4G no more than 10% slower than baseline (E Screen Migration Notes step 7; NFR-032).
UX-DR188: Measure Home and Check In before and after on a mid-range Android on 4G; baseline captured before any restyle (NFR-032, SM-C2).
UX-DR189: Size items to be netted against the budget: adds four Tajawal files (estimate, not measured), the Phosphor subset, ten tab-icon template images (five pairs), light-theme assets; removes the Material Icons font (357 KB) and about 348 KB of starter assets. Prefer one variable Arabic font if it renders correctly; Arabic files load only when Arabic is active.
UX-DR190: Per-screen performance guards: skeleton pulse is one shared opacity value per screen on the native driver, not one animation per block; count-up runs once per first appearance on numerals only (one text node updated); the gym accent adjustment runs once per gym colour per theme and is cached with the 24 h branding cache, not per render; tab icons are small template images not a font.
UX-DR191: Build and release (NFR-035): one native build for RTL (supported locales declared), staged store rollout with the previous build as rollback `[ASSUMPTION]`; Arabic and RTL costed as their own epic after the restyle but every new screen is written with logical start/end from day one; store review of the new build planned for; the Apple duplicate-app rejection risk is unverified and the identity placements above are the mitigation.
UX-DR192: Delivery order guidance `[ASSUMPTION]` (E step 3): extract presentation first (FR-257; seams Home into hero, quick actions, rewards, workout row, classes list, activity list; Profile into identity, stat strip, section groups, preference controls; Check In into viewfinder, permission face, result overlay and a hook owning scanning, offline queue and permission), then foundation (log the tab-bar decision in `docs/decisions.md`, tokens, `useTheme` with the stored preference, status palette, shared error/toast/banner/empty/skeleton/sheet/back components, Phosphor set and tab PNGs, Barlow plus Tajawal, Arabic catalogue with six plural categories, FCFA and date formatters, bidi helpers, starter leftovers removed), then screens: Home, Check In, Profile; Streak and its pushed screens; Classes; payments and receipt; remaining stack; onboarding and gates last. PRD open question 4 leaves the final order to the epics step.

#### Owner review checklist

UX-DR193: A route checklist of the 31 routes (MA-01 to MA-32 except MA-22), one row per route, one column per walk, recording pass or fail with a note (FR-269).
UX-DR194: Six walks: two themes (Light, Dark, set from Profile, Appearance) times three languages (English, French, Arabic) each visiting all 31 routes in IA order (onboarding, gates, five tabs, pushed and modal screens); the Arabic walks include the restart sheet; real iOS or Android phone (Flow 23).
UX-DR195: Fail rule: a screen fails if it still reads as the same pattern as another screen, or if it breaks parity, contrast or right-to-left layout; at most three review rounds per screen before the design is revisited; failed screens are reworked, not argued; the owner signs off or lists failing routes with the walk (theme and language) where each failed.
UX-DR196: Hard states are reached with the named local QA kits (E Flow 23 table: fresh onboarding, wrong code/lockout, awaiting registration `scripts/epic18-qa/seed.mjs`, gym suspended via `scripts/epic23-qa/seed.mjs` plus one added member `[ASSUMPTION]`, active/expiring/grace/expired/no-plan `scripts/epic19-qa/state.mjs`, guest and session states, payment states `scripts/epic19-qa/fake-tara.mjs` or `tara.mjs`, check-in results, offline via airplane mode, error faces, empty states, streak/ring/at-risk/Shield/comeback/badges/leaderboard/celebration `scripts/epic30-31-qa`, session expired, permission denied). A state that cannot be reached on a device is marked "deferred", never silently skipped; local Supabase only, never production; run `teardown.mjs` before any CI run.
UX-DR197: Extra checks per walk: a very pale and a very dark gym colour in each theme (change the gym colour in the dashboard Settings); the Western-digit risks; the font-scale matrix; a VoiceOver and a TalkBack pass of Check In (labels, announcements, overlay focus) and of the OTP field; a bright-sun contrast check; the native Arabic reader signs off numerals as well as strings; hard states unreachable today (payment unknown, retry blocked, fallback, differentiated failure) are reviewed against the spine text and marked deferred.
UX-DR198: Items needing owner confirmation on a device (D open items, in order of risk): (1) action-required violet and the widened red rule; (2) `headline` as the title-led answer to FR-253; (3) the 14 floor against 12-pt tab labels and caption uses, and thin light-theme contrast headroom; (4) the iOS and Android selected-tab treatments, the opaque bar against iOS 26 glass, separate icon/label tints; (5) Tajawal bundle size, the Arabic 15-pt floor and glyph check; (6) the mirrored chart time axis and ring direction; (7) the adjusted-colour preview in the dashboard; (8) follow-up items; (9) calendar cells under 44 on narrow screens; (10) Monday-first week in Arabic against FR-262; (11) portrait-only against WCAG 1.3.4. Also the celebration with no card, three stock images, and the front-desk sheet.

#### Logic changes in the revamp

UX-DR199: Onboarding persistence across a language restart: onboarding state is `useState` and nothing persists, but FR-263 requires the step, entered values (including the code) and the language to survive the restart; the member returns to the step they left with no "welcome back" text (MA-01 to MA-08, Flow 19; fallback in Interaction Primitives).
UX-DR200: Language source of truth: `users.preferred_language` is never read back into i18n, cold start uses the device locale and `languageSync` can overwrite the server value with the device language; the account preference must win on cold start (MA-01, MA-12).
UX-DR201: Arabic accepted as a language value on the server and as a client locale: `MobileLocale` is `en or fr`, hard-coded `'fr' ? 'fr' : 'en'` in several places, device detection maps all non-FR to EN (so MA-01 can preselect Arabic from the device), root maps anything else to `en`, `intlLocale` pins Latin numbering for Arabic (MA-01, MA-12, every formatted date).
UX-DR202: Arabic notification templates (FR-270): server templates fall back to English for any language but French; add Arabic versions (MA-25, push, emails).
UX-DR203: Theme preference store: a new persisted setting and `useTheme` reading it (FR-259; MA-12 and all screens).
UX-DR204: Gym accent contrast against the theme background: extend `lib/color-contrast.ts`, which only picks text on accent, with the background check and OKLCH adjustment (all accent roles, FR-260).
UX-DR205: Restart blocked while a payment is in flight: read pending payment before showing the restart prompt (MA-12 language, FR-263, NFR-034).
UX-DR206: Decimal separator by locale: `formatDelta` (`toFixed(1)`) and the body-profile schema assume a dot; accept the comma on French keyboards (MA-15, MA-27, and the log-entry sheet keyboards).
UX-DR207: Gym name and logo on gate screens: MA-31 and MA-32 read no gym data today; supply it (FR-261; until then the gym line is absent and the screen reads the same).
UX-DR208: Workout plan scroll container: `workout-plan.tsx` has no ScrollView (MA-26).
UX-DR209: Notifications scroll container: `notifications.tsx` has no scroll or list (MA-25).
Note: Each of these 11 items needs its own story and a regression check on the screens it touches; items that fail an "unverified existing behaviour" check (session-expired redirect, offline cold launch with a stored session, neutral suspended wording on MA-13/15/28/29/23, MA-29 offline banner) join the follow-up and the screen drops the behaviour.

#### Excluded as follow-up (not shipped by the revamp; do not build)

- Payment timeout "unknown" state (info node, question glyph, "We haven't heard back from your operator", 120 s threshold), retry-blocked state (warning node, prohibit glyph, "Check payment history" replacing Pay/Try again, 300 s to 10 min window), fallback to another method ("Pay at the front desk" button), differentiated failure reasons, offline-while-waiting banner on the payment screens, and success extras ("View receipt" link, new expiry date, "Use by") on MA-30 and MA-17; the `timeline` node states `node-unknown` and `node-blocked` and the proposed "Check payment history" primary position stay unbuilt (FR-256 deferral by owner decision; PRD open question 8).
- Home tab status dot or any tab badge (the `tab-bar` `badge-*` tokens are reserved and unused).
- Push deep link (notification-response listener, by-type navigation from MA-25); a row tap marks read only.
- Camera hardware failure state (`onMountError`) on MA-10.
- OTP lockout "Try again" affordance when resync fails (MA-04 keeps today's behaviour, restyled).
- Global offline signal (per-screen banners only).
- Non-visual way to check in when the camera cannot be used (follow-up item 7; a possible haptic tick on first QR detection joins it if it touches frozen scan code).
- Also outside the revamp by PRD non-goals: streak or milestone sharing beyond today's share image, a custom tab bar, per-gym layout or typeface, per-gym photo upload, a waitlist and class filters, version/support/privacy/terms/delete-account rows, a priming screen for push permission, `MA-22` "Your Month".

### FR Coverage Map

NFR-030 (parity), NFR-031 (contrast) and NFR-034 (locale readiness) apply to every story. NFR-032 is set up in 32.1 and gated in 38.6. NFR-033 sits in 34.7. NFR-035 is Epic 33 and 38.

FR-252: Epic 32, 35, 37, 38 - The member app draws colour, type, spacing, radius, elevation and motion from design tokens in one place (UJ-3
FR-253: Epic 32, 35, 37 - The type scale has distinct display, heading, body, label and numeral styles with visibly different size and w
FR-254: Epic 32, 35, 37 - The component library offers at least these distinct patterns: hero module, plain list row with divider, stat
FR-255: Epic 32, 38 - Expo starter assets and comments are removed or replaced: the Profile tab's `explore` icon, `animated-icon`, `
FR-256: Epic 34, 35, 36, 37 - Each screen is redesigned with a dominant element and a documented hierarchy, with no loss of action, state or
FR-257: Epic 34, 35, 36 - Large screen files (Home 981, Profile 1073, Check In 738 lines) are split so presentation components can chang
FR-258: Epic 32, 35, 37 - The member app offers a light theme designed as its own, not an inverted dark one (UJ-1).
FR-259: Epic 32, 36 - A member can follow the device theme or choose dark or light explicitly, and the choice persists (UJ-1).
FR-260: Epic 32 - The gym accent applies to defined roles only (primary action, selection, progress), and a gym colour that fail
FR-261: Epic 34, 35, 36, 37 - The gym's logo and name appear in defined places so two gyms' apps are distinguishable at a glance (UJ-1).
FR-262: Epic 33, 36, 37, 38 - The member app is fully available in Arabic: every string, including onboarding and gate states (UJ-2).
FR-263: Epic 33, 35, 37, 38 - When Arabic is active the whole app lays out right to left (UJ-2).
FR-264: Epic 33, 35, 37, 38 - Numbers display as Western digits (0-9) in the Arabic locale. Owner decision, 2026-11-28 (UJ-2).
FR-265: Epic 32, 34, 35, 36, 37 - Icons come from one deliberate set chosen for the revamp, used the same way on iOS and Android, replacing the
FR-266: Epic 35 - Photography is not a structural device. A small number of stock images may appear where a screen would otherwi
FR-267: Epic 34 - The splash screen and app icon are on-brand and consistent with the new look (UJ-3).
FR-268: Epic 34 - The app keeps the OS native tab bar (`expo-router/unstable-native-tabs`). Owner decision, 2026-11-28. The reva
FR-269: Epic 38 - The revamp is accepted by the owner reviewing every screen on a real device in both themes and in English, Fre
FR-270: Epic 33 - Notifications and emails that the system sends to a member are available in Arabic when the member's language

## Epic List

### Epic 32: A look of its own: design system, light and dark themes, gym accent
The member app runs on one token system and one shared component library instead of per-screen hex values and hand-rolled cards. A member can choose Light, Dark or System (default System) and the choice applies at once. Whatever colour a gym picked, the app adjusts it so text and controls stay legible in both themes, and the same rules are proven once, here, so every later screen epic only uses them. The epic also fixes the performance and install-size baseline that the rest of the revamp is measured against, brings the mobile lint into the gate, replaces Material Icons with one deliberate icon set, and removes the Expo starter leftovers that are safe to remove now.
**FRs covered:** FR-252, FR-253 (Latin side), FR-254, FR-255 (all except the Profile tab `explore` icon, which Epic 34 replaces with the tab icons, and the starter splash and icon images, which Story 34.2 replaces), FR-258, FR-259, FR-260, FR-265 (in-app icons; tab icons are Epic 34)
**NFRs addressed:** NFR-030, NFR-031, NFR-032 (baseline and budget set here; the gate is Story 38.6), NFR-034 (a theme change never breaks a flow in progress)
**Stories (12):** 32.1 Baseline performance and install-size budget; 32.2 Token set, a theme-aware `useTheme` with dark parity, a hex-literal rule, and mobile lint in the gate; 32.3 Type scale with real range, Latin side; 32.4 Light theme goes live: scheme provider, status palettes, elevation, fixed-dark surfaces; 32.5 Theme preference store and the Appearance control; 32.6 Gym accent stays legible in both themes; 32.7 One icon set, Phosphor, in place of Material Icons; 32.8 Motion and accessibility foundation; 32.9 Actions and fields: buttons, input, validation timing, switch, segmented control, focus ring, form frame; 32.10 Feedback and state components: banner, toast, chips, error face, empty state, skeleton, notice card, refresh row; 32.11 Structure components: list row, section header, stat numeral, avatar, gym logo, back control, bottom sheet; 32.12 Starter-template leftovers removed

### Epic 33: Arabic and right-to-left
A member can use the whole app in Arabic, laid out right to left, with Western digits (0 to 9) everywhere, and the language they chose follows their account: the same language on a new phone, and the same language in the notifications the server sends. Changing between a left-to-right and a right-to-left language restarts the app on purpose, never during a payment, and never loses what a new member has already typed. Costed as its own epic (NFR-035) because it needs a new native build and a native Arabic reader's sign-off, not because it is a restyle.
**FRs covered:** FR-262, FR-263, FR-264, FR-270
**NFRs addressed:** NFR-030 (presentation parity outside the six accepted logic changes), NFR-034, NFR-035. Success measure SM-3 (zero missing keys, zero left-to-right screens) is proven in full by story 38.4; this epic delivers what it measures.
**Stories (13):** 33.1 The account's saved language is the source of truth; 33.2 Arabic as a language value on the client, verified on the server; 33.3 Western digits, the date and time patterns, Monday-first week, the FCFA formatter and bidi isolation; 33.4 The key-parity script learns Arabic; 33.5 The Arabic catalogue, Arabic country names and single-message sentences; 33.6 Tajawal and the Arabic type set; 33.7 Native right-to-left configuration and the direction mechanism; 33.8 The restart sheet and the Language control in Profile; 33.9 Restart blocked while a payment is in flight; 33.10 Onboarding survives a language restart, and Arabic at the first screen; 33.11 Logical layout in the shared components; 33.12 Decimal separator by locale; 33.13 Arabic in notifications, and the member-email question closed

### Epic 34: Daily path: Home, Check In, tabs and launch
The screens a member opens every day (the launch, the tab bar, Home and Check In) look and feel like a product of its own, in both themes and three languages. Home leads with one hero module whose largest element is the member's state (streak weeks, days left or a status headline) and one next action. Check In is a dark, full-bleed scanner whose result overlays use the platform status palette. Check-in, including the offline path, behaves exactly as before; only its presentation, its accessibility announcements and one screen-reader timing rule (named in 34.8) change.
**FRs covered:** FR-256 (Home and Check In), FR-257 (Home, Check In), FR-261 (gym identity on Home), FR-265 (tab icons), FR-267, FR-268.
**NFRs addressed:** NFR-030, NFR-031, NFR-032 (Home and Check In measured against the 32.1 baseline; the gate is 38.6), NFR-033, NFR-034 (theme and language change never break these screens).
**Stories (8):** 34.1 Native tab bar with its own icons; 34.2 Branded launch: splash, app icon and the resolve cross-fade; 34.3 Home: separate presentation from logic; 34.4 Home redesign: header, gym identity and the hero module (MA-09); 34.5 Home redesign: the stack below the hero and every state (MA-09); 34.6 Check In: separate presentation from logic; 34.7 Check In redesign: scanner, result overlays and the offline path (MA-10); 34.8 Check In: screen reader announcements, labels, live regions and focus (MA-10)

### Epic 35: Classes, streak and engagement screens
A member opens Classes and sees the schedule grouped by day under a week strip, opens Streak and sees the weeks-in-a-row numeral large beside the weekly ring, and moves from there to the calendar, the leaderboard, the weekly goal sheet, the badge shelf and the milestone celebration. Each screen has its own structure and one dominant element instead of a stack of identical cards, in both themes and in English, French and Arabic. Every number on these screens (streak weeks, visit days, goal, Shields, rank, visits, badges, milestone, spots left) is the number the app shows today for the same data, and nothing about who can see whom on the leaderboard changes.
**FRs covered:** FR-252, FR-253, FR-254, FR-256, FR-257, FR-258, FR-261, FR-263, FR-264, FR-265, FR-266
**NFRs addressed:** NFR-027 (leaderboard privacy, frozen), NFR-028 (engagement counts, frozen), NFR-030, NFR-031, NFR-032
**Stories (9):** 35.1 Classes: separate presentation from logic; 35.2 Classes: day strip, divided rows, bookings and states; 35.3 Calendar: month grid, month bar and the visits screen; 35.4 Streak tab: the streak numeral, the weekly ring and the goal row; 35.5 Streak tab: Shield row and sheet, comeback card, standing row, calendar block and badges row; 35.6 Leaderboard: own-rank block, rows and the first-open notice; 35.7 Weekly goal: the goal sheet; 35.8 Badges: hero tile, shelf and detail sheet; 35.9 Milestone celebration and the share image

### Epic 36: Profile, progress, plan, payments and notifications
A member opens Profile, Progress, the workout plan, the membership plan, History, a payment receipt, Renew, Pay for session and Notifications and finds each one built on its own structure in the new look, in light and dark and in English, French and Arabic, with nothing lost: every action, number and state they had before is still there. Profile gains the Language and Appearance choices in its Preferences group (the controls and their logic are built in Epics 32 and 33; this epic only gives them their place and look). Payments look right (a type-only amount block and a three-step timeline) while payment logic is untouched (NFR-030). Two screens that could not scroll now do (workout plan, notifications).
**FRs covered:** FR-256 (these screens), FR-257, FR-259 and FR-262 (placement of the controls on Profile), FR-261 (gym identity on Profile and the receipt), FR-265 (icons on these screens)
**NFRs addressed:** NFR-030 (payments, privacy and counting frozen), NFR-031, NFR-033 (offline progress logging unchanged), NFR-034 (language and theme choice never breaks a flow)
**Stories (12):** 36.1 Profile: separate presentation from logic; 36.2 Profile redesign: identity, stat strip, grouped lists, Language and Appearance; 36.3 Log entry sheet; 36.4 Progress: extract the pure view logic; 36.5 Progress redesign: weight line, measurements, photos; 36.6 Progress entries and photo viewer; 36.7 Workout plan with a scroll container; 36.8 Membership plan and payment receipt; 36.9 History; 36.10 Payments: separate presentation from the phase machine; 36.11 Renew and Pay for session: amount block and timeline; 36.12 Notifications with a scroll container and type icons

### Epic 37: Onboarding and gates
A new member's first minutes (language, phone, code, profile, goal, experience, plan, optional body profile) and the two gate screens (awaiting registration, gym suspended) look and read right in light and dark, in English, French and Arabic. Each screen has one dominant element, every state is designed, nothing the member could do before is lost, and the gate screens name the member's gym with its logo when that data can be read. The platform accent is used throughout; a gym colour is never shown before a gym is known.
**FRs covered:** FR-256 (these screens), FR-261 (gym name and logo on the gates), FR-263 (these screens laid out right to left, working with the restart sheet of 33.8 and the onboarding persistence of 33.10). Applied on these screens through the shared parts of earlier epics: FR-252, FR-253, FR-254, FR-258, FR-262, FR-264, FR-265.
**NFRs addressed:** NFR-030, NFR-031, NFR-034
**Stories (6):** 37.1 Language and phone, with the country picker; 37.2 Verification code and lockout; 37.3 Profile, goal and experience steps with step progress; 37.4 Plan step; 37.5 Body profile and the end of onboarding; 37.6 Gates: awaiting registration and gym suspended, with the gym's name and logo

### Epic 38: Acceptance and release
The owner can go through every screen of the member app on a real phone, in Light and Dark and in English, French and Arabic, write down pass or fail with a note for each, and sign off or send screens back. Before that, the sweeps that a developer can prove are finished (no colour literal outside the token file, no starter leftovers, no missing Arabic key, no Eastern Arabic digit, no physical left or right in the layout code), the numbers show the app is not slower or bigger than the 1.8 baseline, and one native build with a written release plan, a staged rollout and a rollback path is ready. Nothing merges to master or reaches a store until the owner accepts on a device. The epic is honest about the split: typecheck, tests, key parity, lint and source scans prove the rules a machine can read; whether a screen looks like a different screen with different text, reads right to left, and is legible in bright sun is only proven by the owner's eye and the named native Arabic reader.
**FRs covered:** FR-252, FR-255, FR-262, FR-263, FR-264, FR-269
**NFRs addressed:** NFR-030, NFR-031, NFR-032, NFR-035 (acceptance measures SM-1, SM-2, SM-3 and the counter-metric SM-C2)
**Stories (8):** 38.1 The owner review checklist; 38.2 The review set-up kit; 38.3 Hex literal and dead-code sweep to zero; 38.4 Arabic and Western-digit completeness sweep; 38.5 Release candidate: merge master, re-run the gate, cut the review build, write the release plan; 38.6 Performance and install-size gate against the Epic 32 baseline (SM-C2); 38.7 Owner review rounds, native Arabic reader sign-off and acceptance (the owner's story); 38.8 Production build, store submission and staged rollout



## Epic 32: A look of its own: design system, light and dark themes, gym accent

The member app runs on one token system and one shared component library instead of per-screen hex values and hand-rolled cards. A member can choose Light, Dark or System (default System) and the choice applies at once. Whatever colour a gym picked, the app adjusts it so text and controls stay legible in both themes, and the same rules are proven once, here, so every later screen epic only uses them. The epic also fixes the performance and install-size baseline that the rest of the revamp is measured against, brings the mobile lint into the gate, replaces Material Icons with one deliberate icon set, and removes the Expo starter leftovers that are safe to remove now.

**FRs covered:** FR-252, FR-253 (Latin side), FR-254, FR-255 (all except the Profile tab `explore` icon, which Epic 34 replaces with the tab icons, and the starter splash and icon images, which Story 34.2 replaces), FR-258, FR-259, FR-260, FR-265 (in-app icons; tab icons are Epic 34)
**NFRs addressed:** NFR-030, NFR-031, NFR-032 (baseline and budget set here; the gate is Story 38.6), NFR-034 (a theme change never breaks a flow in progress)
**UX-DRs covered:** UX-DR1, UX-DR2, UX-DR3, UX-DR4, UX-DR5, UX-DR6, UX-DR7, UX-DR8, UX-DR9, UX-DR11, UX-DR12, UX-DR13, UX-DR14, UX-DR15, UX-DR16, UX-DR17, UX-DR18, UX-DR19, UX-DR20, UX-DR21, UX-DR23 (Latin half), UX-DR24, UX-DR25, UX-DR26, UX-DR27, UX-DR29, UX-DR30, UX-DR31, UX-DR36 (except the explore tab icon and the starter splash and icon images), UX-DR38, UX-DR40, UX-DR41, UX-DR42, UX-DR45, UX-DR46, UX-DR47, UX-DR48, UX-DR49, UX-DR50 (without the OTP boxes), UX-DR51, UX-DR52, UX-DR56, UX-DR57, UX-DR64, UX-DR74, UX-DR75, UX-DR78, UX-DR79, UX-DR80, UX-DR81, UX-DR90, UX-DR91, UX-DR101, UX-DR102, UX-DR103, UX-DR104, UX-DR105 (existing haptics unchanged), UX-DR106, UX-DR140, UX-DR141, UX-DR142 (the component), UX-DR143, UX-DR144, UX-DR145, UX-DR146, UX-DR148, UX-DR153, UX-DR154, UX-DR155, UX-DR156, UX-DR157, UX-DR158, UX-DR159, UX-DR161, UX-DR162, UX-DR163, UX-DR164, UX-DR165, UX-DR166, UX-DR180, UX-DR181, UX-DR182, UX-DR183, UX-DR185, UX-DR186, UX-DR187, UX-DR188, UX-DR189, UX-DR190, UX-DR192 (delivery order: realised by the order of Epics 32 to 38, see the notes below), UX-DR203, UX-DR204, UX-DR32 (the hidden-from-assistive-tech half, Story 32.7), UX-DR37 (the splash and adaptive-icon colour drift test only, Story 32.4)
**Logic changes carried:** Theme preference store (Story 32.5, UX-DR203); gym accent contrast against the theme background (Story 32.6, UX-DR204)
**Depends on:** none (first epic of the revamp; it starts after 1.8 is public)

**Notes for the reader (decided while cutting this epic):**
- The epic plan listed nine stories; it is cut into twelve. Story 32.2 keeps token data for both themes (so the type is total) and Story 32.4 is where light goes live. The shared component library is split across 32.9, 32.10 and 32.11, and a motion and accessibility foundation (32.8) sits before them because the components need it. Ownership rule for the whole revamp: Stories 32.9, 32.10 and 32.11 build every shared component named in them (buttons, input, switch row, segmented control, focus ring and form frame; banner, toast, status chip, error face, empty state, permission notice, skeleton, notice card, refresh row; list row, section header, stat numeral, avatar, gym logo, back control, bottom sheet and sheet header), and Stories 32.8 and 32.3 build the motion, count-up, pulse, accessibility, spoken-form and numeral-fit helpers. Later epics reuse them by story id and never rebuild them; a later story that needs a variant extends the file and says so. UX-DR192 (delivery order: extract presentation, then foundation, then screens in the order members use them, Arabic and right to left as its own epic, then acceptance) is realised by the order of Epics 32 to 38 and is not a separate deliverable.
- UX-DR components left to the screen epic whose story first needs them (screen-specific parts only; every shared part is built in 32.9 to 32.11): hero-module (34.4), goal-ring (restyle of the existing `GoalRing.tsx`, 35.4), tile and badge-tile (35.8), option-row (37.1) and step-progress (37.3), day-strip (35.2), scanner-viewfinder and result overlays (extracted in 34.6, restyled in 34.7) and overlay-button (34.7), timeline (36.11, reused by 37.6), tab-bar (34.1), occupancy-meter, session-chip and loyalty-progress (34.5), calendar-day-cell and month-bar (35.3), streak-chip (35.4), leaderboard-row (35.6), goal-option (35.7), celebration and share-image composition (35.9), weight-chart (36.5), notification-icon (36.12), bell-badge (34.4), sheet-log-entry (36.3), sheet-shield (35.5), sheet-front-desk (34.4), sheet-country-picker (37.1), notice-first-open (35.6), launch-mark (34.2). The OTP boxes of UX-DR50 go to 37.2.
- The dev-only device check page is a development harness, not a member route: it is registered only when `__DEV__` is true, is not one of the 31 routes, and never appears in the owner review checklist.

### Story 32.1: Baseline performance and install-size budget

As the owner,
I want the speed and installed size of the app measured before any screen is restyled, with a script and a procedure I can run again,
So that "not slower and not bigger" is checked against numbers, not feelings.

*Delivers NFR-032, UX-DR187, UX-DR188, UX-DR189, UX-DR190 (the measuring side). Files: `apps/mobile/perf/baseline.json` (new), `apps/mobile/perf/README.md` (new), `apps/mobile/scripts/perf/measure-bundle.mjs` (new), `apps/mobile/scripts/perf/budget.mjs` (new), `apps/mobile/src/lib/perfMarks.ts` (new), `apps/mobile/src/lib/perfBudget.test.ts` (new), `apps/mobile/src/lib/perfMarks.test.ts` (new), `apps/mobile/src/app/(tabs)/index.tsx`, `apps/mobile/src/app/(tabs)/checkin.tsx`, `apps/mobile/package.json`, `apps/mobile/AGENTS.md`, `_bmad-output/planning-artifacts/architecture/architecture-gym_os-2026-08-11/ARCHITECTURE-SPINE.md`.*

**Acceptance Criteria:**

**1. The baseline file and the procedure**
**Given** the repo at the commit the revamp starts from (branch `feat/mobile-revamp`, forked from master at `b133dc0`)
**When** a developer opens `apps/mobile/perf/baseline.json`
**Then** it holds: schema version, date, commit sha, app version, the reference device (model, Android version, RAM), the network used and how it was confirmed as 4G, the number of cold runs, `bundle` (JS bytes, asset bytes by file type, the list of bundled fonts), `installed` (Android: the sum of the APK file sizes listed by `adb shell pm path com.smartsana.gymos`, each read with `adb shell stat -c %s`; iOS: the app size App Store Connect shows for the build, with the build number, or `null` plus the reason), `screens.home` and `screens.checkIn` (median and 90th percentile of milliseconds from process start to the screen's ready mark, with the run count), and a `budget` block
**And** `apps/mobile/perf/README.md` lists the steps in order: build with the EAS `preview` profile for Android from the named commit (wrapped in a retry, `--clear-cache` after a dependency change), install the APK, set the network, 10 cold starts per screen with `adb logcat -s ReactNativeJS`, read the `PERF` lines, and which file each number goes into
**And** the reference device is chosen by the owner and written down; "mid-range" is recorded as `[ASSUMPTION: about 4 GB RAM, Android 12 to 14]` until the owner names the phone.

**2. A script that can be re-run for the numbers a machine can read**
**Given** the branch tip
**When** `pnpm --filter @gymos/mobile run perf:bundle` is run (it calls `node scripts/perf/measure-bundle.mjs`, which runs `expo export --platform android` into a temporary directory outside the repo and sums the JS bundle and the assets by extension)
**Then** it prints and optionally writes (`--out <file>`) the same `bundle` block as `baseline.json`, and takes about one to three minutes
**And** `--check` compares the fresh numbers with `baseline.json` and exits non-zero when the bundle plus assets grew by more than `budget.installedBytesOverBaselineMax`, naming the largest growth
**And** the pure parts (summing by extension, the comparison, the budget verdict) live in `scripts/perf/budget.mjs` and are covered by `src/lib/perfBudget.test.ts`, including a known-bad input (growth of budget plus one byte exits non-zero) and a known-good input (growth of exactly the budget passes).

**3. Timing marks that change nothing**
**Given** `src/lib/perfMarks.ts` exporting `markScreenReady(name)`
**When** the environment variable `EXPO_PUBLIC_PERF_MARKS` is not `1` (every normal build)
**Then** the call does nothing and returns at once
**And** when it is `1`, the first call per screen name per process logs one line `PERF screen=<name> ms=<performance.now()>` and later calls log nothing
**And** Home calls it once when `hasLoadedOnce` first becomes true and Check In calls it once when `cameraReady` first becomes true; each is one added line in an existing effect, with no change to any state, guard, 400 ms deferral or request
**And** `src/lib/perfMarks.test.ts` proves the no-op without the flag, the once-only rule, and the line format.

**4. Numbers recorded**
**Given** the script and the procedure
**When** the dev runs `perf:bundle` and the owner (or the dev with the owner's phone) runs the device steps
**Then** `baseline.json` holds real numbers for the bundle and assets (by the dev), and for the installed size and the Home and Check In times on the reference device (by the owner), with no field left as a placeholder except the iOS size when it truly cannot be read, which carries a stated reason
**And** the story is not done until the owner has confirmed the device numbers.

**5. The budget and the netting table**
**Given** the measured baseline
**When** the budget is fixed
**Then** `budget` holds: installed size at most 1,500,000 bytes above baseline after removals (1.5 MB read as decimal bytes, `[ASSUMPTION]` carried from the spine), and Home and Check In time to ready at most 1.10 times baseline, both confirmed or changed by the owner and written as numbers
**And** a `plannedDeltas` list names the known weight changes with `measured` or `estimate` flagged: removals Material Icons font 356,840 bytes (measured) and the starter images `logo-glow.png`, `expo-badge.png`, `expo-badge-white.png`, `expo-logo.png` 343,207 bytes (measured; the spine says about 348 KB); additions the Phosphor subset (Story 32.7), the Tajawal files (Story 33.6), the tab-icon PNG pairs (Story 34.1) and any light-theme assets
**And** each later story that adds or removes weight appends its measured delta here (32.7, 32.12, 33.6, 34.1), which is how Story 38.6 can check the total.

**6. Documentation fixed**
**Given** `apps/mobile/AGENTS.md` points at the Expo v57 docs and the architecture spine stack table says Expo SDK 57.0.20, React Native 0.86.3, React 19.2.3
**When** this story lands
**Then** AGENTS.md points at `https://docs.expo.dev/versions/v58.0.0/` and the spine row says Expo SDK 58 (`~58.0.26`), React Native 0.88.1, React 19.3.0, matching `apps/mobile/package.json`, with no other text changed.

**7. Proof**
**Given** the story is done
**Then** `pnpm --filter @gymos/mobile test` passes with the two new test files and every existing file (39 before this story), `pnpm run typecheck` passes, and no existing test needed a change
**And** Device check: the owner reads the numbers in `baseline.json`, confirms the reference phone, and confirms the budget; nothing user-visible changed in either screen.

### Story 32.2: Token set, a theme-aware `useTheme` with dark parity, a hex-literal rule, and mobile lint in the gate

As a developer on the revamp,
I want every colour, radius, spacing and elevation value in one token file for both themes, a rule that fails the build when a screen adds a hex value, and the mobile lint run by the same gate as the other apps,
So that no later screen can drift back to hard-coded colours.

*Delivers FR-252, NFR-031, UX-DR1, UX-DR2, UX-DR3, UX-DR4, UX-DR12, UX-DR13 (token data), UX-DR14, UX-DR15, UX-DR18, UX-DR19 (the contrast figure), UX-DR11. Files: `apps/mobile/src/constants/tokens.ts` (new), `apps/mobile/src/lib/themeResolve.ts` (new), `apps/mobile/src/constants/theme.ts`, `apps/mobile/src/constants/brand.ts`, `apps/mobile/src/hooks/use-theme.ts`, `apps/mobile/src/lib/color-contrast.ts`, `apps/mobile/eslint.config.js`, `apps/mobile/eslint/hex-rule.js` (new), `apps/mobile/eslint/hex-allowlist.json` (new), `.github/workflows/ci.yml`, `scripts/ci-local.sh`, new tests under `apps/mobile/src/lib` and `apps/mobile/src/constants`.*

**Acceptance Criteria:**

**1. One token file, both themes, nothing else invented**
**Given** the DESIGN.md frontmatter (`_bmad-output/planning-artifacts/ux-designs/ux-gym_os-2026-11-28/DESIGN.md`, `colors`, `rounded`, `spacing`, `elevation`)
**When** `src/constants/tokens.ts` is read
**Then** it holds every colour role for dark and for light (dark neutrals UX-DR2, light neutrals UX-DR3, accent roles, `inverse-*`, `scrim`, `celebration-scrim`, the six status roles with `text`, `fill`, `on-fill` and `tint` each), the theme-invariant values (`platform-accent #E0971F`, `brand-navy #1B2A41`, `scanner-ground`, `scanner-frame`, `scanner-text`, `scanner-scrim`), the radius scale with its role names (sm and chip 8, md and control 12, lg 16, xl and sheet 24, full and pill 9999, hero-notch 4), the spacing scale 1 to 10 and the named spacing values (screen-margin 20, section-gap 32, hero-top 48, row-min-height 56, touch-min 44, touch-min-android 48, control-height 52, chip-height 36, option-row-height 64, touch-gap 8, calendar-grid-inset 16, content-max-width 480), and the elevation data (flat, raised dark, raised light shadow, sheet dark and light)
**And** a test parses the DESIGN.md frontmatter and fails if any colour, radius or spacing name or value there differs from the token file, so a value the owner changes after a device review reaches the app only by editing both on purpose
**And** this file is the one place hex and `rgba()` values live (UX-DR11); it is exempt from the rule in group 5.

**2. Resolution rules**
**Given** `src/lib/themeResolve.ts` exporting `resolveColors(scheme)`
**When** it is called with `'dark'` and with `'light'`
**Then** each result has every role under its unsuffixed name (`background`, `surface`, `surfaceRaised`, `textPrimary` and so on, the status roles grouped by role), no `-dark` or `-light` suffix leaks, and the theme-invariant values are identical in both results (UX-DR1 rules 1 and 2; rule 3, typography, is Story 32.3)
**And** the accent roles in this story are the platform accent (`accentFill`, `accentText`, `onAccent`, `accentMuted` from the frontmatter); the gym adjustment is Story 32.6
**And** the unit tests cover both schemes, the invariants, and that an unknown scheme throws a clear error.

**3. Contrast is computed, not asserted**
**Given** `src/lib/color-contrast.ts` gains `relativeLuminance`, `contrastRatio(a, b)` and `blend(foreground, background, alpha)` (WCAG formula, six-digit hex), keeping `getContrastTextColor` as it is for now
**When** the new test `src/constants/tokens.contrast.test.ts` runs
**Then** it reproduces the DESIGN.md "Computed contrast" rows to two decimals from the token values, at least: `text-primary` on `background` 17.75 dark and 15.72 light; `text-secondary` on `surface-raised` 5.77 dark; `border-strong` lowest of the three backgrounds 3.53 dark and 3.22 light; platform `accent-fill` lowest 5.93 dark and 3.05 light; `on-accent` on platform `accent-fill` 8.62 dark and 6.02 light; status `text` lowest 5.22 dark and 6.03 light; status `fill` against `background` lowest 4.17 dark and 4.62 light; status `on-fill` on `fill` lowest 4.56 dark and 4.83 light; `inverse-text` on `inverse-surface` 17.75 and 15.19; focus ring (`text-primary`) lowest 13.35 dark and 14.37 light; white on the 65% `scanner-scrim` over a white frame 7.00; `text-primary` on `accent-muted` under a white or a black gym accent at 14% 8.56 dark and 10.41 light
**And** it asserts the floors for every pair in both themes: text roles at least 4.5, `border-strong` and status `fill` at least 3, status `text` on its own `tint` at least 4.5, and it asserts `border` (the hairline) stays below 3, so nobody "fixes" the decorative line later.

**4. Dark parity for every existing screen**
**Given** 47 files call `useTheme()` today and read `text`, `textSecondary`, `background`, `surface`, `surfaceElevated`, `border`, `backgroundElement` and `backgroundSelected`
**When** `useTheme()` is rewritten to resolve from the token file (still dark only in this story, the scheme arrives in 32.4)
**Then** it returns the new resolved colours under `colors` and keeps those eight legacy keys as aliases (`text` = `textPrimary`, `surfaceElevated` = `surfaceRaised`, `backgroundElement` = `surfaceRaised`, `backgroundSelected` = `accentMuted`, the rest same name), so no screen file needs an edit
**And** every legacy key returns the same value as `Colors.dark` returned before, except `backgroundElement` (`#212225` becomes `#1B2A41`) and `backgroundSelected` (`#2E3135` becomes `#31302E`), the two off-palette greys the DESIGN migration table retires; a test pins this list of two
**And** `constants/theme.ts` derives `Colors` from the tokens, the placeholder light set (`Colors.light`, background `#F4F4EF`) is replaced by the real light roles (background `#FAFAF7`), `constants/brand.ts` takes `primary` and `accent` from `brand-navy` and `platform-accent`, and the starter header comment in `theme.ts` is gone
**And** the legacy `Spacing` export stays as it is (61 files import it); the new scale is additive.

**5. A hex literal fails the lint, and the list of exceptions can only shrink**
**Given** `apps/mobile/eslint/hex-rule.js` defines two `no-restricted-syntax` selectors (a string or template literal containing `#` followed by 3, 4, 6 or 8 hex digits, and one containing `rgb(` or `rgba(`) with a message that names `src/constants/tokens.ts`
**When** `apps/mobile/eslint.config.js` applies it to `src/**` except `*.test.ts(x)` and the token file
**Then** a file with a literal fails `npx turbo run lint --filter=@gymos/mobile` with an error, except the files in `apps/mobile/eslint/hex-allowlist.json`, which is generated by a one-off script from the files that carry literals today (about 100 six-digit values and three `rgba()` values in about 35 non-test files, recount at story time)
**And** a vitest test `src/lib/hexLiterals.test.ts` reads `src/**` and fails when a file outside the allowlist and the token file has a literal, and also fails when an allowlist entry no longer has one, so the list shrinks as screens move to tokens and cannot grow; Story 38.3 drives it to empty
**And** a second test builds an ESLint `Linter` with the same selectors and lints a known-bad snippet (`const c = '#FF00AA'` and `'rgba(0,0,0,0.5)'`, both must report) and a known-good snippet (a token reference, a `#` inside ordinary words), so the rule is shown capable of failing.

**6. Mobile lint joins the gate**
**Given** `.github/workflows/ci.yml` job `typecheck`, step "Lint (includes i18n hardcoded-string gate)", runs `npx turbo run lint --filter=@gymos/dashboard --filter=@gymos/super-admin --filter=@gymos/landing --filter=@gymos/page-templates` under a comment saying mobile has no runnable code, and `scripts/ci-local.sh` `stage_static` runs the same four filters on its second command line
**When** this story lands
**Then** both lines gain `--filter=@gymos/mobile`, the stale comment in `ci.yml` is replaced by one sentence saying mobile lint runs here (`expo lint`, errors fail, the 75 current warnings do not), and the header line of `ci-local.sh` that lists the `static` stage names mobile
**And** the new `stage_static` line still ends in `|| return 1` so `scripts/ci-local.selftest.sh` still passes
**And** on the branch tip `npx turbo run lint --filter=@gymos/mobile` exits 0 (0 errors, 75 warnings measured on 2026-11-28 in about 45 seconds), also with `CI=true` set so it cannot wait for a prompt
**And** the known-bad proof is run once by hand: a scratch file under `apps/mobile/src` with a literal not in the allowlist makes the same command exit non-zero, then the file is removed.

**7. Proof**
**Given** the story is done
**Then** `pnpm --filter @gymos/mobile test` passes (the new tests plus the existing 39 files unchanged), `pnpm run typecheck` passes, `pnpm run check:i18n` passes, and `scripts/ci-local.sh --only static` passes with the new lint line (expect about 45 seconds more than before)
**And** Device check: the app looks the same as before in dark on a real phone (the only visible difference is the two greys named in group 4); nothing is checked in light yet.

### Story 32.3: Type scale with real range, Latin side

As a member,
I want headings, numbers and body text to differ clearly in size and weight,
So that the one thing that matters on a screen is the first thing I read.

*Delivers FR-253 (Latin side), UX-DR1 (rule 3 mechanism), UX-DR20, UX-DR21, UX-DR23 (Latin half), UX-DR24, UX-DR25, UX-DR26, UX-DR27, UX-DR155 (the numeral and font-scale rules). Files: `apps/mobile/src/constants/typography.ts` (new), `apps/mobile/src/lib/typography.ts` (new), `apps/mobile/src/lib/numeralFit.ts` (new), `apps/mobile/src/components/ui/Text.tsx` (new), `apps/mobile/src/hooks/use-bold-text.ts` (new), `apps/mobile/src/app/dev/design-check.tsx` (new), `apps/mobile/src/app/_layout.tsx`, `apps/mobile/src/components/themed-text.tsx`, new tests under `apps/mobile/src/lib`.*

**Acceptance Criteria:**

**1. The scale as data, equal to the spine**
**Given** the DESIGN.md frontmatter `typography` block (Latin set)
**When** `src/constants/typography.ts` is read
**Then** it holds `display-numeral` 72/72 w800, `hero-numeral` 48/52 w800, `celebration-numeral` 96/104 w800, `stat-numeral` 32/36 w800, `headline` 32/38 w700, `title` 28/34 w700, `heading` 22/28 w700, `subheading` 18/24 w600, `body` 16/24 w400, `body-strong` 16/24 w600, `body-small` 14/20 w400, `body-small-strong` 14/20 w600, `button` 16/20 w700, `label` 14/20 w600 with 0.06em tracking, `caption` 12/16 w500, `tab-label` 12/16 w500, each with the flags the spine gives (numeral styles tabular and `maxFontScale` 1.3; `tab-label` capped at the platform's largest size; `caption` and `tab-label` marked non-essential)
**And** the weight maps to the Barlow family names the root layout already loads (`Barlow_400Regular`, `Barlow_500Medium`, `Barlow_600SemiBold`, `Barlow_700Bold`, `Barlow_800ExtraBold`), and em letter spacing converts to points (`label` 14 x 0.06 = 0.84; `display-numeral` 72 x -0.01 = -0.72)
**And** a test parses the DESIGN.md `typography` block and fails if a Latin style differs in size, line height, weight or tracking.

**2. The `-ar` rule has a seam, and numerals never use it**
**Given** `src/lib/typography.ts` exporting `resolveTypography(name, { arabic })`
**When** `arabic` is false, or true and no `<name>-ar` entry exists
**Then** the Latin style returns (this is UX-DR1 rule 3 and the `-ar` table itself is Story 33.6)
**And** with an injected test table that has `body-ar`, `arabic: true` returns the `-ar` style, and the four numeral styles return Latin even when an `-ar` entry is injected for them
**And** when Arabic is active `textTransform` is `none` and `letterSpacing` is 0 for every style (the Latin half of UX-DR23 is that `label` is uppercase only through the section-header and stat-caption callers, never on chips, field labels or eyebrows, which are sentence case).

**3. FR-253 and the size floors are tests, not intentions**
**Given** the resolved Latin table
**When** the new tests run
**Then** `headline` is exactly 2 times `body` (32 and 16), and each numeral style is at least 2 times `body` (72, 48, 96, 32)
**And** every style not flagged non-essential is at least 14, `caption` (12) and `tab-label` (12) are the only styles below 14 and both carry the non-essential flag (UX-DR25), with the Arabic floor of 15 left to Story 33.6
**And** the truncation rule is data (UX-DR26): `Text` accepts `truncate="none"` (default, essential facts wrap, never ellipsised) or `truncate="two-lines"` (non-essential gym-authored text only, `numberOfLines` 2), and `headline` documents at most three lines and `title`, `heading` two on a 360 wide screen at default scale.

**4. The numeral fit rule, with the spine's own numbers**
**Given** `src/lib/numeralFit.ts` exporting `amountFit({ digits, separators, fontScale, availableWidth })` with the Barlow 800 metrics from DESIGN.md (widest digit 0.624 em, separator 0.265 em, "FCFA" 2.42 em)
**When** it is called with the spine's cases
**Then** "120,000" at scale 1.0 on 320 available is 288.6 wide, fits on one line, and its unit goes below (288.6 + 8 + 53 exceeds 320); "25,000" at scale 1.0 is 243.7 wide and its unit sits inline (about 305); "120,000" at 1.3 shrinks to about 0.85 and its unit goes below
**And** `Text` with a numeral style renders one line, `adjustsFontSizeToFit`, `minimumFontScale` 0.6, `maxFontSizeMultiplier` 1.3, tabular figures (`fontVariant: ['tabular-nums']`), and a payment amount layout component uses `amountFit` to put "FCFA" in `heading` on the baseline or on its own line; the FCFA display formatter is not built here and this story does not depend on it: `amountFit` and the amount layout component take the already formatted digit string and its separator count as props, and `formatFcfa` of Story 33.3 supplies them once it exists (Epic 33 owns number and date formatting).

**5. Bold Text**
**Given** the member turned on Bold Text in the system settings
**When** `use-bold-text.ts` reads `AccessibilityInfo.isBoldTextEnabled()` and listens to `boldTextChanged`
**Then** `Text` maps weight 400 to 600 and 500 to 700 (UX-DR27; 600 to 700 and 700 to 800 are `[ASSUMPTION: the spine names only 400 and 500]`), proven by a pure mapping test
**And** on Android the dev checks, in the React Native 0.88 types and the Expo v58 docs, whether the setting can be read; if it cannot, the limitation is recorded in `docs/decisions.md` and no custom code is added.

**6. The component and the old text component live side by side**
**Given** `ThemedText` has 66 consumers and types `title` (40, uppercase) and `subtitle` (26, uppercase) that the old design used
**When** `components/ui/Text.tsx` is added with `variant` (the typography names), `themeColor` (token names) and the props above
**Then** `ThemedText` keeps its look and API so no screen changes; screen epics move screens to `Text` as they restyle, and Story 38.3 deletes what is left
**And** the unused `linkPrimary` type and its literal `#3c87f7` are removed from `ThemedText` now (the spine's migration table marks it removed).

**7. The device check page is created**
**Given** `src/app/dev/design-check.tsx` is added and registered in the root `Stack` only when `__DEV__` is true (the file returns `null` otherwise)
**When** the owner opens it on a development build (deep link `gymos://dev/design-check`)
**Then** a "Type" section shows every style with a sample line, the numerals with "120,000" and "25,000" amounts at the current font scale, and the Bold Text and font scale in effect
**And** a source-reading test asserts the `__DEV__` guard in both the route registration and the screen file, and that the route is not added to any Stack group for production.

**8. Proof**
**Given** the story is done
**Then** `pnpm --filter @gymos/mobile test` passes (new: typography table, `-ar` seam, floors, `amountFit`, bold mapping; existing 39 files unchanged), `pnpm run typecheck` and `pnpm --filter @gymos/mobile lint` pass
**And** Device check, dark theme, English: open the Type section at the default font scale and again at the largest Android Display Size and font scale 200%; the numeral rows stay on one line and shrink instead of clipping, and "25,000" shows its unit inline at default scale.

### Story 32.4: Light theme goes live: scheme provider, status palettes, elevation, fixed-dark surfaces

As a member,
I want the app to have a light look designed as its own, with status colours that keep their meaning,
So that I can use it in daylight without squinting and still read every state.

*Delivers FR-258, NFR-031, UX-DR5, UX-DR6, UX-DR7, UX-DR8, UX-DR9, UX-DR13, UX-DR17 (the fixed-dark rule), UX-DR18. Files: `apps/mobile/src/hooks/use-theme.ts`, `apps/mobile/src/hooks/use-color-scheme.ts`, `apps/mobile/src/lib/theme-context.tsx` (new), `apps/mobile/src/constants/status-roles.ts` (new), `apps/mobile/src/constants/subscription-status.ts`, `apps/mobile/src/constants/payment-status.ts`, `apps/mobile/src/constants/info-status.ts`, `apps/mobile/src/components/ui/IconChip.tsx`, `apps/mobile/src/components/ui/Card.tsx`, `apps/mobile/src/components/ShareImageHost.tsx`, `apps/mobile/src/components/ShareImageComposition.tsx`, `apps/mobile/src/lib/shareImage.ts`, `apps/mobile/src/app/_layout.tsx`, `apps/mobile/src/app/(tabs)/checkin.tsx` (one line), `apps/mobile/app.json` (read only), the screens that read `STATUS_COLORS`, `PAYMENT_STATUS_COLORS` or `INFO_STATUS` (`(tabs)/index.tsx`, `(tabs)/classes/index.tsx`, `(tabs)/history/index.tsx`, `(tabs)/history/payment/[id].tsx`, `(tabs)/checkin.tsx`, `plan.tsx`, `renew.tsx`, `pay-session.tsx`, `progress/index.tsx`, `components/GoalRing.tsx`: lookup lines only), `apps/mobile/src/app/dev/design-check.tsx`, new tests.*

**Acceptance Criteria:**

**1. The scheme reaches every component**
**Given** `lib/theme-context.tsx` provides `{ scheme }` and `useTheme()` reads it, and the root `_layout.tsx` wraps the app in it above `RootNavigator`
**When** the device is set to light, then dark
**Then** every `useTheme()` consumer re-renders with the other set, the React Navigation theme (card, background, text, border, primary) is built from the tokens instead of the forced `DarkTheme`, and `StatusBar` is `light` on dark and `dark` on light
**And** until Story 32.5 the scheme is the device's (`useColorScheme()`; an unknown device value resolves to dark `[ASSUMPTION: dark is today's shipped look]`)
**And** Check In keeps a light status bar in both themes through one added `<StatusBar style="light" />` line in `checkin.tsx` (UX-DR16: MA-10 is the exception), with no other edit to that file
**And** the native root view background follows the theme background (use `expo-system-ui`, which is installed; check its v58 API) so a keyboard resize or swipe never shows the wrong colour.

**2. Status colours are paired tokens, and the red rule is data**
**Given** `constants/status-roles.ts` maps every named state to one of the six roles (UX-DR6, UX-DR7, UX-DR8, UX-DR9): success for checked in, active, verified, paid, today covered, met goal; warning for expiring, grace, at-risk, already done, wrong QR, recoverable load error, offline, pending sync, failed save; info for offline-verify, post-sync denial notice, guest with no paid session, pending verification; action for session-required and the member's own "approve on your phone" step; neutral for no plan, locked, gate screens, suspended gym, secondary people chips; danger for exactly: expired membership, suspended membership, access denied, a destructive action and its confirmation, payment refused or flagged, field validation error
**When** the tests run
**Then** they assert each state's role, assert that `danger` appears only for that list, and assert that none of recoverable load error, offline, pending, unknown payment result, missed or ended streak, suspended gym, bell unread count maps to `danger`
**And** `STATUS_COLORS`, `PAYMENT_STATUS_COLORS` and `INFO_STATUS` hold no hex: they map each existing status to a role (subscription `active` success, `expiring_soon` and `grace_period` warning, `expired` danger, `no_plan` neutral; payment `pending` warning, `processing` action, `verified` success, `flagged` danger) and the screens that read them resolve the chip tint and text through `useTheme()` in both themes, changing only the lookup lines
**And** `IconChip` takes its status tints from the roles (the `primary` tint becomes `surfaceRaised` with `textPrimary` glyph and a `border` hairline) and contains no hex
**And** `payment processing` moves from info blue to the action-required violet as the spine decides (UX-DR9), which is the one deliberate hue change in this group.

**3. Elevation: dark is flat, light has a shadow**
**Given** `Card.tsx` uses a black shadow and a web `boxShadow` literal today
**When** the `raised` variant resolves its look from the elevation tokens
**Then** dark is `surface-raised` with a 1-pt `border` and no shadow, light is white `surface-raised` with the soft two-layer shadow and no border, `flat` is `surface` with a 1-pt `border` in both themes, and a pressed row is a `surface` background, never a shadow change (UX-DR13)
**And** the shadow values come from the token file and no `rgba()` literal remains in `Card.tsx`.

**4. Fixed-dark and invariant surfaces ignore the theme**
**Given** the share image is fixed dark in both themes (UX-DR17) and `SHARE_BACKGROUND` is a literal `#0A0F17`
**When** `ShareImageHost` renders `ShareImageComposition`
**Then** it does so inside a `ThemeScope scheme="dark"` (a nested provider that forces a scheme for its subtree) so the composition's text, glyph chip and mini month read the dark roles and, after Story 32.6, the accent adjusted for dark, whatever the device theme
**And** `SHARE_BACKGROUND` is the `background-dark` token, and `src/lib/shareImage.test.ts` still passes unchanged in what it asserts
**And** a test reads `app.json` and fails if the splash `backgroundColor` differs from `background-dark` or the Android adaptive icon `backgroundColor` differs from `brand-navy` (UX-DR37 keeps the splash one launch-safe dark colour in both themes; the branded launch itself is Story 34.2).

**5. Unconverted screens do not break**
**Given** screens still hold literals on the allowlist (for example the check-in overlays, Home occupancy colours, the four hand-rolled toasts)
**When** the app runs in light
**Then** those literals stay as they are until their screen story, the allowlist is not edited here except to remove files this story fully converts, and the interim state is recorded in the story's dev notes: until Story 38.3 empties the allowlist a light device can show part-converted screens, so the owner does not review before Epic 38
**And** the lookup edits in the consumer screens are mechanical (no state, effect, request, guard or navigation line changes) and the existing tests for Home, Check In and payments pass unchanged.

**6. The device check page shows both themes**
**Given** `design-check.tsx` gains a toggle that renders a section inside `ThemeScope` dark or light without touching the stored preference
**When** the owner opens it
**Then** "Colour" shows every role as a swatch with its name and measured ratio in both themes side by side, "Status" shows the six roles as chip, text, fill and on-fill in both themes, and "Elevation" shows flat, raised and sheet
**And** the owner can confirm light reads as its own warm-paper design, not an inversion (FR-258).

**7. Proof**
**Given** the story is done
**Then** `pnpm --filter @gymos/mobile test` passes (new: state-to-role registry, danger-list rule, scheme resolution, `app.json` drift, share-image still dark; existing files unchanged), typecheck and mobile lint pass
**And** Device check, both themes, English: switch the phone between light and dark and look at the check page, Home and Profile; text is readable, the chips keep their meaning, the status bar icons follow the theme, and Check In's status bar stays light.

### Story 32.5: Theme preference store and the Appearance control

As a member,
I want to choose Light, Dark or System in my Profile and have it stick,
So that the app looks the way I want, now and the next time I open it.

*Delivers FR-259, NFR-034, UX-DR16, UX-DR203. Files: `apps/mobile/src/lib/themePreference.ts` (new), `apps/mobile/src/lib/themePreference.test.ts` (new), `apps/mobile/src/lib/theme-context.tsx`, `apps/mobile/src/app/_layout.tsx`, `apps/mobile/src/components/AppearanceControl.tsx` (new), `apps/mobile/src/app/(tabs)/profile.tsx` (one render line), `apps/mobile/src/locales/en.json`, `apps/mobile/src/locales/fr.json`, `apps/mobile/src/app/dev/design-check.tsx`.*

**Acceptance Criteria:**

**1. The store (the logic change)**
**Given** `lib/themePreference.ts` exports the type `'system' | 'light' | 'dark'`, `parseThemePreference(raw)`, `resolveScheme(preference, deviceScheme)`, `loadThemePreference(deps)` and `saveThemePreference(value, deps)` with injected storage (the repo pattern of `languageSync.ts`)
**When** the tests run
**Then** `parseThemePreference` returns `system` for null, empty, unknown or corrupted text; `resolveScheme('system', 'light')` is light, `('system', null)` is dark `[ASSUMPTION]`, `('dark', 'light')` is dark; `loadThemePreference` returns `system` when the read rejects (UX-DR16 and Flow 20 failure: the app follows the device); `saveThemePreference` never throws and a rejected write still leaves the in-memory choice applied for this session
**And** the value is stored under one device-wide AsyncStorage key `gymos.themePreference`, not under a member id, so it survives log-out `[ASSUMPTION: device only, as the spine says]`; the three log-out clearers (`lib/badgesView.ts`, `lib/celebrationView.ts`, `services/shieldNotices.ts`) filter by member keys and are verified not to remove it, with a test that runs their key filters over `gymos.themePreference`.

**2. Applied at once, before the first frame, without restarting anything**
**Given** the provider reads the stored value at launch
**When** the app starts
**Then** the root gate that already returns `null` until the session and fonts are ready also waits for the preference read (success or failure), so the first rendered frame is already in the right theme and no light flash appears on a dark choice
**And** on a change the provider calls `Appearance.setColorScheme('light' | 'dark')` or `null` for System so keyboards, native alerts, the native tab bar and `useColorScheme()` follow the app theme (UX-DR16; check the React Native 0.88 typing), and the visible change is a cross-fade of `duration-quick` (180 ms) with no restart, no navigator remount and no loss of screen state (NFR-034)
**And** on Android the dev confirms on a device that `setColorScheme` does not recreate the Activity or drop the current screen; if it does, the provider keeps the native scheme untouched and records the fallback in `docs/decisions.md`.

**3. The Appearance control in Profile**
**Given** Profile today has a Preferences card with a hand-rolled language switcher and Profile is restyled later (Stories 36.1 and 36.2)
**When** `components/AppearanceControl.tsx` is added and rendered by one new line in `profile.tsx` under the language row
**Then** it shows a three-option segmented control System, Light, Dark with the current choice selected, using the existing `ui/SegmentedControl` (restyled in Story 32.9 under the same props), and a tap saves the preference and applies it at once
**And** new keys `profile.appearance.title`, `profile.appearance.system`, `profile.appearance.light`, `profile.appearance.dark` exist in `en.json` and `fr.json` and `pnpm run check:i18n` passes (Arabic arrives in Story 33.5)
**And** Story 36.2 later moves this control into the redesigned Preferences group; nothing else in `profile.tsx` changes here.

**4. Screen facts for the Profile addition (shared rules cited, not repeated)**
**Given** the control sits in Profile
**When** it is viewed
**Then** it reads in dark and light (UX-DR16), in English and French with Arabic and right-to-left deferred to Epic 33, at 200% font scale without clipping (the labels wrap, and above 130% the options stack as radio rows once Story 32.9 lands; until then the existing control must not clip), each option has a hit area of at least 44 on iOS and 48 on Android, and the options read to a screen reader as selected or not with "1 of 3"
**And** reduced motion turns the cross-fade into an instant swap
**And** behaviour parity holds: the language switcher, notification switches, log-out and every other Profile action work exactly as before, proven by the existing tests plus the device check below.

**5. The device check page uses the real control**
**Given** `design-check.tsx` has a text field and a counter held in local state
**When** the owner changes Appearance in Profile, comes back to the page, and changes it again
**Then** the typed text and counter are still there (no remount), and the page shows the stored preference and the resolved scheme as text.

**6. Proof**
**Given** the story is done
**Then** `pnpm --filter @gymos/mobile test` passes (new `themePreference.test.ts` and the key-filter test; existing files unchanged), `pnpm run typecheck`, `pnpm run check:i18n` and mobile lint pass
**And** Device check, iOS and Android, English then French: pick Dark then Light then System from Profile, kill and reopen the app each time (the choice is still there, no flash), set the phone to the other theme while on System (the app follows), and confirm nothing in an open flow restarts.

### Story 32.6: Gym accent stays legible in both themes

As a member of any gym,
I want my gym's colour to appear on buttons, selections and progress without ever making text or controls hard to read,
So that a very pale or very dark gym colour never makes the app unusable.

*Delivers FR-260, NFR-031, UX-DR166, UX-DR180, UX-DR181, UX-DR182, UX-DR183, UX-DR185, UX-DR186, UX-DR190 (the accent side), UX-DR19, UX-DR204. Files: `apps/mobile/src/lib/accent.ts` (new), `apps/mobile/src/lib/accent.test.ts` (new), `apps/mobile/src/lib/color-contrast.ts`, `apps/mobile/src/hooks/use-gym-accent-color.tsx`, `apps/mobile/src/app/_layout.tsx`, `apps/mobile/src/components/ui/Button.tsx` (the contrast-text call only), `apps/mobile/src/app/dev/design-check.tsx`, `docs/decisions.md`.*

**Acceptance Criteria:**

**1. The algorithm, as a pure function**
**Given** `lib/accent.ts` exports `adjustAccent(hex, scheme)` returning `{ fill, text, onAccent }` and `accentMutedOver(fill, surfaceHex)`
**When** it runs
**Then** it follows UX-DR181: a malformed or missing input falls back to the platform accent; the three backgrounds checked are the active theme's `background`, `surface` and `surfaceRaised`; `fill` is kept when its lowest ratio is at least 3:1, else the colour moves in OKLCH with hue and chroma kept, lightness in 0.005 steps toward white in dark and toward black in light, chroma lowered when a step leaves the colour range; `text` the same with 4.5:1 and never closer to the background than `fill`; `onAccent` is pure white or pure black, whichever contrasts more with the final `fill` (a tie takes white); `accentMuted` is `fill` at 14% over `surface` (the platform values `#31302E` dark and `#E9E0CA` light are the check)
**And** the platform accent runs the same steps (light: fill `#BC7C06`, text `#956100`, black on-accent).

**2. Ten fixtures, both themes, from the UX folder**
**Given** the fixtures are the ten colours of `.working/accent_test.py` in `_bmad-output/planning-artifacts/ux-designs/ux-gym_os-2026-11-28/.working/` (platform gold `#E0971F`, very pale yellow `#FFF3B0`, very dark navy `#12122E`, near black `#050505`, pure white `#FFFFFF`, mid green `#2E8B57`, royal blue `#1E40AF`, hot pink `#FF2D87`, grey `#808080`, red `#D32F2F`)
**When** the dev runs `uv run python accent_test.py` in that folder and copies its 20 lines (10 colours x 2 themes: fill, text, on-accent and each ratio) into `accent.test.ts` as the expected table
**Then** the TypeScript port reproduces every fill and text hex exactly and every ratio to two decimals, including the DESIGN.md rows: `#12122E` dark fill `#6D7093` (3.02), text `#8A8EB2` (4.53), white on-accent (4.78); `#FFF3B0` light fill `#978B4B` (3.00), text `#796D2D` (4.55), black (6.11); `#2E8B57` dark fill unchanged (3.40), text `#46A16B` (4.52), black (4.95); `#2E8B57` light fill unchanged (3.71), text `#197C49` (4.57)
**And** the same run of `tab_bar_check.py` gives the tab bar figures (label at least 4.5, indicator and iOS icon at least 3, Android icon on indicator at least 4.5 for every fixture in both themes) and the test asserts them against the `surface` bar
**And** property tests cover: `onAccent` against `fill` is at least 4.58 over a grid of at least 4,000 colours; `text` is never closer to the background than `fill`; the result is idempotent (adjusting an adjusted colour changes nothing); `text-primary` on `accent-muted` for a white and a black accent is at least 8.56 dark and 10.41 light.

**3. The provider uses it, once per colour and theme, keyed by gym**
**Given** `use-gym-accent-color.tsx` caches the fetched `primary_color` in a module variable that is not keyed by gym and never cleared (by reading the code, a member who signs out and into a gym of another colour in the same app run would keep the first gym's colour; not reproduced on a device)
**When** the provider is changed
**Then** the context holds the raw gym hex (or none for the platform accent), the cache is keyed by `gymId` from `useSession()` and cleared when the session ends, and a memo keyed by hex and scheme runs `adjustAccent` once per pair (a test counts calls over many renders and a theme change)
**And** `useGymAccentColor()` keeps its string return (the adjusted `fill`), so the 24 files that call it today get a legible accent in both themes without edits, and a new `useAccent()` returns `{ fill, text, onAccent, muted }` for the roles that need text or a label
**And** `getContrastTextColor(hex)` keeps its signature and becomes the white-or-black-by-higher-contrast rule instead of the YIQ pick, with a test over the fixtures
**And** the spine's "24 h branding cache" is looked for in code and not found (the cache today lasts for the app session); no persisted cache is added, the decision is recorded in `docs/decisions.md`, and the adjusted result is memoised in memory only (UX-DR190).

**4. Where the gym accent applies**
**Given** UX-DR183: platform accent on MA-01 to MA-08, lockout, auth, launch and the two gates; gym accent on the five tabs and every authenticated stack route
**When** the root `RootNavigator` wraps its `Stack` in `<GymAccentColorProvider enabled={isFullyOnboarded}>`
**Then** `enabled` false returns the platform accent and fetches nothing, so onboarding, `suspended` and `awaiting-registration` stay platform-coloured
**And** the routes that have no provider today (found by search: `notifications.tsx`, `progress/entries.tsx`, `progress/photo/[id].tsx`) now read the gym accent, and the existing per-route wrappers stay (they read the same cache), so `engagementGate.test.ts` line 271 still passes
**And** MA-27 opened with `?from=profile` taking the gym accent is left to Story 37.5, which owns that screen.

**5. The three roles only**
**Given** the accent applies to primary action, selection and progress only (UX-DR180)
**When** the source test scans the files of the status-bearing components that exist at this point (`IconChip`, status lookups) and the ones added later in this epic
**Then** none of them imports `use-gym-accent-color` (status, headings, borders, list icons, notification icons, session chips, occupancy, avatar, bell badge and focus ring never take the accent)
**And** `docs/decisions.md` gets a dated entry (newest first) recording the adjustment algorithm, the fixtures, the keyed cache, and the honest cost to the gym owner (a very pale colour in light becomes olive, white becomes grey); the dashboard preview of the adjusted colour is not part of the revamp (UX-DR186).

**6. Proof**
**Given** the story is done
**Then** `pnpm --filter @gymos/mobile test` passes (new accent tests; `engagementGate.test.ts` and every existing file unchanged), typecheck and mobile lint pass
**And** Device check, both themes: in the check page's "Accent" section the ten fixtures show a primary button, a selected chip, a switch, a progress bar and a tab bar sample, all legible; then on a phone set the gym colour in the dashboard Settings to a very pale and a very dark colour in turn and look at Home, Streak and Profile in dark and light (text and buttons readable, status colours unchanged); and sign out of one gym and into another and check the accent follows.

### Story 32.7: One icon set, Phosphor, in place of Material Icons

As a member,
I want every icon in the app to come from one deliberate set that looks the same on iOS and Android,
So that the app has a single visual voice.

*Delivers FR-265, UX-DR29, UX-DR30, UX-DR31 (the badge glyph map; the goal glyphs scales, barbell, chart-line and star are registered here and used by Story 37.3), UX-DR32 (the hidden-from-assistive-tech half; the mirroring map is Story 33.11), UX-DR187 and UX-DR189 (size delta). Files: `apps/mobile/package.json`, `pnpm-lock.yaml`, `apps/mobile/src/components/ui/Icon.tsx` (new), `apps/mobile/src/constants/icons.ts` (new), the 23 files that import Material Icons (`components/LogEntrySheet.tsx`, `CalendarDayCell.tsx`, `ShieldNoticeRow.tsx`, `BadgeTile.tsx`, `LeaderboardHomeCard.tsx`, `CalendarPanel.tsx`, `WeeklyRingCard.tsx`, `LeaderboardRow.tsx`, `AtRiskHint.tsx`, `GoalRing.tsx`, `HomeStreakLine.tsx`, `ui/CountryPickerModal.tsx`, `ui/ListItem.tsx`, `ui/IconChip.tsx`, `app/goal.tsx`, `app/plan.tsx`, `app/notifications.tsx`, `app/(tabs)/index.tsx`, `app/(tabs)/profile.tsx`, `app/(tabs)/checkin.tsx`, `app/(tabs)/streak/index.tsx`, `lib/badgesView.ts`, `lib/shareImage.ts`), `apps/mobile/src/lib/weeklyRing.source.test.ts`, `apps/mobile/perf/baseline.json`, `apps/mobile/src/app/dev/design-check.tsx`.*

**Acceptance Criteria:**

**1. The package choice is measured, then recorded**
**Given** the spines name only "Phosphor" and the package is open
**When** the dev compares the candidates against the Story 32.1 numbers: the `phosphor-react-native` package imported glyph by glyph (never from the package root), and a generated subset (a small script that copies the SVG paths of only the glyphs in group 2, regular and fill, from the Phosphor core assets into `constants/icons.ts` and draws them with the already installed `react-native-svg`)
**Then** each is built with `pnpm --filter @gymos/mobile run perf:bundle` and the one with the smaller bundle and no barrel-import risk wins, unless it cannot draw all glyphs, both weights and the share-image capture
**And** the choice, the two measured numbers, the package versions and the licence line are written in `docs/decisions.md` (newest first), the versions and peer dependencies being read from the registry at story time (not verified when this story was written)
**And** the chosen route adds no native module (it is JavaScript over `react-native-svg`), so this story needs no native rebuild by itself.

**2. The glyph registry and the `Icon` component**
**Given** `constants/icons.ts` lists the glyph names of UX-DR30 (tabs: house, scan, calendar-blank, flame, user; navigation: arrow-left, caret-left, caret-right, x, dots-three; status: check, check-circle, warning, warning-circle, info, clock, hourglass, ticket, gift, question, prohibit, x-circle, lock-simple, pause; domain: bell, bell-ringing, barbell, users-three, ranking, medal, trophy, shield, star, flag, scales, chart-line, wallet, globe, clock-counter-clockwise, sign-out, eye-slash, arrows-clockwise, pencil-simple, plus-circle, camera, trash, user, calendar-blank, flame) and the sizes xs 16, sm 20, md 24, lg 32, xl 48
**When** `Icon` is rendered with `name`, `size` (a size name), `weight` (`regular` default, `fill` for selected or active) and `color` (a token name)
**Then** a test proves every name in UX-DR30 exists with both weights, the four goal glyphs exist, the size table is exact, an unknown name is a type error, and the colour is a token name, never a hex
**And** by default an icon is hidden from assistive technology (`accessibilityElementsHidden`, `importantForAccessibility="no-hide-descendants"`), and an `accessibilityLabel` prop turns that off for an icon-only control (UX-DR32, hidden half)
**And** the badge glyph map is `first_visit` flag, `visits_7` star, `visits_30` medal, `visits_100` trophy, `four_weeks` shield (UX-DR31, `[ASSUMPTION]` kept), exported next to `badgeGlyph()`.

**3. All 23 files move, no logic moves**
**Given** the Material Icons import in the 23 files above
**When** each glyph reference is swapped for the registry name using a mapping table the dev writes from a search of every `MaterialIcons name=` and every glyph string in the view models (`chevron-right` to `caret-right`, `chevron-left` to `caret-left`, `close` to `x`, `confirmation-number` to `ticket`, `notifications` to `bell`, `more-horiz` to `dots-three`, `schedule` to `clock`, `hourglass-top` to `hourglass`, `sync` to `arrows-clockwise`, `edit` to `pencil-simple`, `language` to `globe`, and so on for the rest)
**Then** `lib/badgesView.ts` and `lib/shareImage.ts` carry registry names instead of `MaterialIconsIconName`, `IconChip` and `ListItem` take registry names, the source test assertion at `weeklyRing.source.test.ts:847` (the shield cell) is updated to the new element, and `badgesView.test.ts` and `shareImage.test.ts` pass with the new glyph names
**And** the edits in `(tabs)/index.tsx`, `profile.tsx` and `checkin.tsx` are import and glyph lines only (those files are split later in Stories 34.3, 36.1 and 34.6), and the text glyphs and emoji in Check In (`✓`, `⚠`) are not touched here (Story 34.7 replaces them, UX-DR33)
**And** the tab-bar icons and `assets/images/tabIcons` are untouched (Story 34.1).

**4. The old set is gone**
**Given** the swap is complete
**When** `@react-native-vector-icons/material-icons` is removed from `apps/mobile/package.json` and the lockfile is updated with `pnpm install`
**Then** a search of `apps/mobile` for `material-icons` and `MaterialIcons` returns nothing, `perf:bundle` shows `MaterialIcons.ttf` (356,840 bytes) absent from the fonts list, and the measured size delta (removal and the new set) is appended to `baseline.json` `plannedDeltas`
**And** the story notes that the first EAS build after this change needs `--clear-cache`, and that the lockfile change busts the turbo cache so `ci-local` runs the whole unit stage (expect the two page-templates timing failures under load, rerun when the machine is quiet).

**5. The share image still captures a glyph**
**Given** the share image is captured with `react-native-view-shot`
**When** a badge is shared
**Then** the glyph appears in the captured PNG (the device check below), and if the SVG glyph does not capture on a platform the story keeps the registry and records the fix needed before it merges.

**6. The icon grid is on the check page**
**Given** `design-check.tsx`
**When** the owner opens "Icons"
**Then** every glyph shows at the five sizes in regular and fill, in both themes, with its name.

**7. Proof**
**Given** the story is done
**Then** `pnpm --filter @gymos/mobile test` passes (new icon registry test; updated badge, share-image and source tests; every other existing file unchanged), typecheck and mobile lint pass
**And** Device check, iOS and Android: open Home, Profile, Streak, Calendar, Badges, Notifications, Goal, Plan and the country picker; every icon is a Phosphor glyph, none is missing or a box, none changed meaning, and sharing a badge produces an image that shows its glyph.

### Story 32.8: Motion and accessibility foundation

As a member who uses a screen reader, large text or reduced motion,
I want the shared rules for motion, text size, touch size and spoken text to exist once and be right,
So that every later screen is accessible by using them, not by remembering them.

*Delivers UX-DR101, UX-DR102, UX-DR103, UX-DR104, UX-DR105 (existing haptics unchanged), UX-DR106, UX-DR154, UX-DR155, UX-DR156, UX-DR157 (the rules the shared components follow), UX-DR158, UX-DR159, UX-DR162, UX-DR190 (count-up and pulse side). Files: `apps/mobile/src/constants/motion.ts` (new), `apps/mobile/src/lib/motion.ts` (new), `apps/mobile/src/hooks/use-reduce-motion.ts` (new), `apps/mobile/src/hooks/use-finite-pulse.ts` (new), `apps/mobile/src/hooks/use-count-up.ts` (new), `apps/mobile/src/lib/a11y.ts` (new), `apps/mobile/src/lib/spoken.ts` (new), `apps/mobile/src/hooks/use-accessibility-settings.ts` (new), `apps/mobile/src/lib/theme-context.tsx`, `apps/mobile/src/app/_layout.tsx`, `apps/mobile/src/locales/en.json`, `apps/mobile/src/locales/fr.json`, `docs/decisions.md`, `apps/mobile/src/app/dev/design-check.tsx`, new tests under `apps/mobile/src/lib`.*

**Acceptance Criteria:**

**1. Motion tokens and the reduced-motion plan**
**Given** `constants/motion.ts` holds the durations instant 100, quick 180, base 280, slow 480, skeleton 1200, count-up 700, pulse 1600 and the easings exactly as the frontmatter gives them: standard `cubic-bezier(0.2,0,0,1)`, enter `cubic-bezier(0,0,0,1)`, exit `cubic-bezier(0.3,0,1,1)`
**When** `lib/motion.ts` exports `motionPlan(spec, reduced)`
**Then** with `reduced` false it returns the spec, and with `reduced` true it returns an opacity fade at `duration-quick` with no translate, scale, count-up, ring sweep or pulse (UX-DR103), proven by tests over every motion kind
**And** a test parses DESIGN.md `motion` and fails if the constants differ.

**2. Reduce motion is read before the first frame and kept live**
**Given** `use-reduce-motion.ts`
**When** the system setting is on at launch, or is toggled while the app is open
**Then** the first render already has the right value (use the synchronous reader Reanimated provides if the 4.7 API has one, else the root gate waits for `AccessibilityInfo.isReduceMotionEnabled()` once), and the `reduceMotionChanged` event updates it
**And** the root `Stack` uses `animation: 'fade'` when reduced and the platform default otherwise, with screens that already set their own animation (the celebration fade) untouched
**And** the celebration's own motion plan, `use-at-risk-pulse.ts` and their tests are not touched (they are logic-frozen and tested). Every new story uses `hooks/use-reduce-motion.ts` from this story for reduced motion; the `useReduceMotion` exported by `use-at-risk-pulse.ts` stays only for the logic-frozen celebration route and is not copied.

**3. Finite pulses**
**Given** `use-finite-pulse.ts` over a pure `pulsePlan({ cycles: 3, maxMs: 5000 })`
**When** a pulse starts, finishes, or is re-armed by a new key (a new scan session, a new payment phase, a new focus)
**Then** it runs at most three cycles or 5 seconds, whichever comes first, then holds the static end state, and starts again only on a new key (UX-DR102, WCAG 2.2.2)
**And** under reduced motion it is static from the start, and nothing flashes more than once per second (a test checks the longest allowed frequency of every pulse constant: bracket 1 to 0.6, node, at-risk outline 1 to 0.45).

**4. Count-up**
**Given** `use-count-up.ts` over a pure `countUpValue(elapsedMs, from, to, durationMs)`
**When** a numeral first appears
**Then** it runs once for 700 ms with the `ease-enter` curve by updating one text node (not layout), never replays on re-render, shows the final value at once under reduced motion, and exposes the final value as a static accessibility label so intermediate values are never announced (UX-DR104)
**And** the pure function is tested at 0, mid and end, with a duration of 0, and with `from` equal to `to`.

**5. Touch targets, font scale, announcements and spoken forms**
**Given** `lib/a11y.ts`
**When** the shared components call its helpers
**Then** `hitSlopFor(visualWidth, visualHeight, platform)` returns the insets that bring the hit area to 44 (iOS) or 48 (Android) and 0 where the visual size already meets it (UX-DR156), `fontScaleBand(fontScale)` returns whether the scale is above 1.3 and above 1.95 (the thresholds the stacking rules use, UX-DR155), and `announce(message)` and `focusElement(ref)` use `AccessibilityInfo.announceForAccessibility` and `setAccessibilityFocus` on iOS and a live region on Android (UX-DR158), each tested with a mocked `Platform` and `AccessibilityInfo`
**And** `lib/spoken.ts` builds the spoken label of a numeral through ICU catalog keys (`spoken.*` in `en.json` and `fr.json`, plural-aware): weeks in a row, a countdown ("4 minutes 59 seconds"), kilograms ("72.4 kilograms"), rank ("Rank 4 of 12"), and an amount in francs CFA whose digits come from one private helper `groupAmountDigits(amount, language)` in the same file (`Intl.NumberFormat` with `numberingSystem: 'latn'`, integer, no currency symbol), a minimal stand-in: the shared FCFA formatter is Story 33.3's, which replaces the body of this helper with a call to `formatFcfa` in `lib/localeFormat.ts` and adds no second spoken-forms module (UX-DR159); tests cover English and French and the one and other plural forms (Arabic categories arrive with Story 33.5)
**And** `pnpm run check:i18n` passes with the new keys.

**6. System accessibility settings change the tokens**
**Given** `use-accessibility-settings.ts` reads Increase Contrast (`isDarkerSystemColorsEnabled` on iOS, `isHighTextContrastEnabled` on Android; check both exist in the React Native 0.88 types), Reduce Transparency and Bold Text
**When** Increase Contrast is on
**Then** `useTheme()` resolves `border` as `border-strong` and `text-tertiary` as `text-secondary`, and a `highContrast` flag is available so tertiary buttons can underline (UX-DR162), proven by a pure `applyContrastMode(colors, on)` test
**And** Reduce Transparency changes nothing by construction because only scrims are translucent, which a test of the token file confirms (only `scrim`, `celebration-scrim` and `scanner-scrim` are not opaque).

**7. What stays fixed, and what is banned**
**Given** haptics today are Warning on the offline-verify overlay and Error on the session-required overlay in Check In, Light on goal save, Success and Error in pay-session, Success on the milestone
**When** the source-reading test lists the `expo-haptics` call sites
**Then** it finds exactly those files and no call in any shared component, so nothing vibrates on tab switches, buttons or passive notices (UX-DR105); the proposed Warning haptic on a wrong OTP code is Story 37.2's
**And** a test of `package.json` fails if a confetti, Lottie, audio or carousel package is added (UX-DR106: no confetti, sound, carousels as navigation, hero animation on cold open, engagement dots, countdown pressure, drag-to-reorder).

**8. The declared deviations are written down**
**Given** UX-DR154 lists the declared WCAG deviations
**When** this story lands
**Then** `docs/decisions.md` gets a dated entry (newest first) with: 1.3.4 portrait only (config `orientation: portrait`, owner confirms on a device), 1.4.4 numerals cap at 130% and tab labels cap at the platform's largest size, calendar cells under 44 below 360 wide with a 24 minimum, 2.1.1 Check In has no non-camera path (follow-up), the 14 floor with 12-pt tab labels, and the touch rule (44 iOS, 48 Android, 8 between targets, calendar cell the recorded exception)
**And** the check page "Motion" section runs a count-up, a finite pulse and a fade so the owner can see each, with the current Reduce Motion value shown.

**9. Proof**
**Given** the story is done
**Then** `pnpm --filter @gymos/mobile test` passes (new: motion plan, pulse, count-up, a11y helpers, spoken forms, contrast mode, haptic call-site list, banned packages; existing files unchanged), typecheck, mobile lint and `pnpm run check:i18n` pass
**And** Device check, iOS and Android: with Reduce Motion on, open the check page (no slide, count-up lands at once, pulse static); with it off the pulse stops after three cycles; turn on Increase Contrast and see hairlines strengthen; turn on a screen reader and hear one spoken label for each numeral sample.

### Story 32.9: Actions and fields: buttons, input, validation timing, switch, segmented control, focus ring, form frame

As a member,
I want buttons, fields and switches that are easy to find, easy to hit and clear about their state,
So that I can act without guessing.

*Delivers FR-254, NFR-031, UX-DR14 (buttons are rounded 12, never pills), UX-DR38, UX-DR46, UX-DR47, UX-DR48, UX-DR49, UX-DR50 (the input; OTP boxes are Story 37.2), UX-DR51, UX-DR52, UX-DR90, UX-DR91, UX-DR141, UX-DR155 (stacking), UX-DR156, UX-DR157, UX-DR161, UX-DR165. Files: `apps/mobile/src/components/ui/Button.tsx`, `apps/mobile/src/components/ui/SegmentedControl.tsx`, `apps/mobile/src/components/ui/Input.tsx` (new), `apps/mobile/src/components/ui/SwitchRow.tsx` (new), `apps/mobile/src/components/ui/FocusRing.tsx` (new), `apps/mobile/src/components/ui/FormFrame.tsx` (new), `apps/mobile/src/lib/ui/buttonSpec.ts`, `inputSpec.ts`, `switchSpec.ts`, `segmentedSpec.ts` (new), `apps/mobile/src/lib/fieldValidation.ts` (new), `apps/mobile/src/app/dev/design-check.tsx`, new tests.*

**Acceptance Criteria:**

**1. Each control's look is a pure spec, tested across themes and accents**
**Given** `lib/ui/buttonSpec.ts` returns `{ background, border, label, minHeight, radius, type }` for a variant and a state, and the same pattern for input, switch and segmented control
**When** the tests run over both themes and the ten accent fixtures of Story 32.6
**Then** primary is `accent-fill` with `on-accent` label, minimum height 52, radius 12 (`control`), type `button`; secondary is transparent with a `border-strong` outline and `text-primary` label; tertiary has no container, an `accent-text` label, minimum height 44 and an underline flag when high contrast is on; destructive is transparent with `status-danger-text` outline and label; compact has minimum height 44, outline like secondary, a filled variant and a destructive variant (UX-DR47, UX-DR48, UX-DR49)
**And** disabled is `surface-raised` fill, 1-pt `border-strong` outline, `text-tertiary` label and no opacity change; loading keeps the width and shows a spinner; pressed scales to 0.96 over `duration-instant` (instant opacity swap under reduced motion); every variant defines default, pressed, focused, disabled and loading, and a test fails if one is missing (UX-DR91)
**And** every label-on-fill pair, every outline against its surface and every focus ring passes 4.5:1 for text and 3:1 for strokes in both themes for all ten fixtures.

**2. The `Button` component replaces the pill**
**Given** `ui/Button.tsx` has `variant` 'primary' | 'secondary', a 26-pt pill radius, opacity 0.5 when disabled, and an `accentColor` prop
**When** it is rewritten to the specs with variants primary, secondary, tertiary, destructive and a `size="compact"` option
**Then** existing call sites compile and keep working (same props, `accentColor` still honoured for the platform shell), a long label wraps and the button grows, the hit area comes from `hitSlopFor`, there is no pill button anywhere, and no haptic is added
**And** a source-reading test fails if the file contains `opacity`-based disabled styling, a hex or `rgba` literal, or a radius other than the `control` token.

**3. Focus ring**
**Given** `ui/FocusRing.tsx` and a `useFocusRing()` hook
**When** a control receives focus from a hardware keyboard or switch access
**Then** a 2-pt ring in `text-primary` is drawn 2 pt outside the control, never in the accent, never used for selection (selection is a fill or border plus a `check`), and the ring contrast is at least 13.35 in both themes (UX-DR38, UX-DR161)
**And** the focus state logic is a pure function tested on focus, blur and disabled, and the ring is applied by `Button`, `Input`, `SwitchRow` and `SegmentedControl`.

**4. Input and the validation timing rule**
**Given** `ui/Input.tsx` wraps `TextInput` with a visible `label` above (sentence case, the unit inside the label), `surface` fill, `border-strong` border, radius 12, minimum height 52, placeholder `text-tertiary`
**When** it is focused, filled, or in error
**Then** focus switches the border to a 2-pt `accent-fill` and adds the focus ring, error switches the border to `status-danger-text` and shows an error line with a `warning-circle` icon and words beneath it, linked to the field for assistive technology (what React Native 0.88 exposes for the Android input error is checked and recorded), and the keyboard appearance follows the app theme
**And** `lib/fieldValidation.ts` is a pure state machine for UX-DR51: a value is validated on blur after an edit and on submit, never per keystroke; the error stays until an edit makes the value valid; submit is disabled only while a required field is empty (or with a persistent helper line where the only rule is "at least one value"); a submit with an invalid field returns the first invalid field to focus and its message to announce; tests cover typing without blur, blur without edit, blur after edit, submit with two invalid fields, fix-by-edit, and the helper-line case
**And** OTP boxes and the LTR rules for phone and code fields are Stories 37.2 and 33.11.

**5. Switch row and segmented control**
**Given** `ui/SwitchRow.tsx` and the rewritten `ui/SegmentedControl.tsx` (same props `options`, `value`, `onChange`)
**When** they render
**Then** the switch uses the platform native size, on is `accent-fill` track with `on-accent` thumb, off is `border-strong` track with `surface-raised` thumb, disabled is `border` track with a `text-tertiary` label and a one-line reason, the whole row (minimum 56) is the target, the label never contains "on" or "off", and the native `switch` role and value are exposed (UX-DR52); optimistic update and rollback stay each screen's own logic
**And** the segmented control is a pill track on `surface` with a `border`, selected is a `surface-raised` thumb with a 2-pt `accent-fill` outline and `body-strong` `text-primary` label (an outline, not an accent fill, so a screen with it and a primary button shows one filled accent element), unselected is `text-secondary`, minimum height 44 (hit 48 on Android), labels wrap, the selection slides over `duration-quick`, and above a font scale of 1.3 it stacks into radio rows (UX-DR46, UX-DR155)
**And** the segments read with role `tab` or `radio`, a selected state and "1 of 3" to a screen reader.

**6. A form that keeps its action reachable**
**Given** none of MA-02, MA-05, MA-27, MA-30 and MA-17 keeps the primary action above the keyboard today
**When** `ui/FormFrame.tsx` is added (a scroll view with `keyboardShouldPersistTaps="handled"`, keyboard avoidance for iOS and Android with no new native module, and a pinned action area above the keyboard)
**Then** a field near the bottom scrolls into view, the primary button stays reachable at 200% font scale, and the content is one column capped at 480 and centred on wide screens (UX-DR15, UX-DR165)
**And** no screen adopts it in this story; screen epics do.

**7. Behaviour parity of the existing `Button` and `SegmentedControl` users**
**Given** `Button` has 40 uses in 22 files and `SegmentedControl` is used by `leaderboard.tsx`, `(tabs)/classes/index.tsx` and `(tabs)/history/index.tsx` (counted 2026-11-28)
**When** the new versions are installed
**Then** each call site still compiles, still fires the same handlers, and still shows loading and disabled states; the existing tests pass unchanged, and no screen file is edited in this story except for a prop the new type requires, listed in the dev notes.

**8. Proof**
**Given** the story is done
**Then** `pnpm --filter @gymos/mobile test` passes (new: button, input, switch and segmented specs over 2 themes and 10 fixtures, validation machine, focus state, hit area use; existing files unchanged), typecheck and mobile lint pass
**And** Device check, both themes, English and French, at the default font scale and at 200%: the check page "Actions and fields" section shows every variant and state; tab through with a hardware keyboard on a tablet or emulator (the ring is visible); in Profile the Appearance control reads clearly and stacks at the largest font scale; a form on the page keeps its button above the keyboard.

### Story 32.10: Feedback and state components: banner, toast, chips, error face, empty state, skeleton, notice card, refresh row

As a member,
I want errors, waiting and empty states to look calm, say what is happening and tell me what to do,
So that no screen is ever blank, red without reason, or a dead end.

*Delivers FR-254, NFR-031, UX-DR56, UX-DR57, UX-DR74, UX-DR75, UX-DR78, UX-DR79, UX-DR80, UX-DR90, UX-DR91, UX-DR140, UX-DR141, UX-DR142 (the component), UX-DR143, UX-DR144, UX-DR145, UX-DR146, UX-DR148, UX-DR153, UX-DR163 (the refresh row), UX-DR164 (toast timing), UX-DR190 (skeleton side). Files: `apps/mobile/src/components/ui/Banner.tsx`, `Toast.tsx`, `StatusChip.tsx`, `ErrorFace.tsx`, `EmptyState.tsx`, `Skeleton.tsx`, `NoticeCard.tsx`, `PermissionNotice.tsx`, `RefreshRow.tsx` (all new), `apps/mobile/src/lib/screenState.ts` (new), `apps/mobile/src/lib/toastTiming.ts` (new), `apps/mobile/src/lib/voiceRules.test.ts` (new), `apps/mobile/src/locales/en.json`, `apps/mobile/src/locales/fr.json`, `apps/mobile/src/app/dev/design-check.tsx`, new tests.*

**Acceptance Criteria:**

**1. Banner and status chip**
**Given** `Banner` has tones `warning` (offline and pending), `info` (notices), `neutral` (suspended wording) and an optional "Got it" tertiary action
**When** it renders under a title row
**Then** it sits inline, never over content, uses the tone's `tint` background and `text` colour, radius `md`, padding 12 by 16, a 20-pt icon (never colour alone), `body-small` text, persists until the condition ends or "Got it" is tapped, and is announced politely (UX-DR74, UX-DR144, UX-DR145, UX-DR146)
**And** the suspended tone uses `status-neutral-*` and the component accepts any string, so the "temporarily unavailable" wording and the ban on billing words and on "check your connection" stay each screen's copy
**And** `StatusChip` is a pill with `status-*-tint` background, `status-*-text` label and 20-pt icon, `label` type in sentence case, no border, always icon plus word (UX-DR56), and the occupancy word is not a chip.

**2. Toast**
**Given** `Toast` and a `ToastHost` with `useToast()`
**When** a message is shown
**Then** it uses `inverse-surface` and `inverse-text`, radius 12, `body`, sits above the tab bar using `BottomTabInset`, enters over `duration-base`, shows one at a time, carries no status colour (an error toast has a leading `warning-circle`), and pauses while touched
**And** `lib/toastTiming.ts` computes the duration as the larger of 5 s and 0.4 s per word, raised to `AccessibilityInfo.getRecommendedTimeoutMillis` on Android, tested at 3 words, 30 words and with a recommended timeout of 12 s (UX-DR57, UX-DR164)
**And** the four hand-rolled toasts (`#1F2937` in `(tabs)/index.tsx`, `(tabs)/classes/index.tsx`, `(tabs)/streak/index.tsx`, `(tabs)/profile.tsx`) and `hooks/use-focus-toast.ts` (3 s today) are left in place; each screen story swaps its own, and Story 38.3 checks none is left.

**3. Error face, empty state, permission notice**
**Given** `ErrorFace`, `EmptyState` and `PermissionNotice`
**When** they render
**Then** the error face is a 32-pt `warning-circle` in `status-warning-text` (never red), a `heading`, one `body` sentence and a secondary "Try again" (reuse `common.tryAgain`), replacing only the failed block, and never the words "Network error" (UX-DR80, UX-DR143)
**And** the empty state is start-aligned, not centred, with a 48-pt `text-secondary` icon or an image slot (used only by Classes and Progress photos), a `heading`, one `body` `text-secondary` sentence and at most one secondary action, top space `hero-top` (UX-DR79, UX-DR142)
**And** the permission notice is one inline line plus an "Open settings" action (reuse `checkin.openSettings`), the same pattern for camera and photos (UX-DR148).

**4. Skeleton with one shared pulse**
**Given** `Skeleton` blocks and a `SkeletonGroup` that owns one native-driver opacity value
**When** a screen shows its first load
**Then** blocks are `surface` (`surface-raised` inside a `surface` parent), radius `sm` for text lines and `lg` for blocks, shaped by the caller, pulse opacity 1 to 0.5 over a full 1200 ms cycle (never faster than one flash per second), and are static at full opacity under reduced motion (UX-DR78)
**And** a source-reading test asserts one animated value per group (not one per block) and the native driver.

**5. Notice card and refresh row**
**Given** `NoticeCard` and `RefreshRow`
**When** they render
**Then** the notice card is `surface` with a `border`, radius `lg`, padding 16, a `subheading` title, a `body` text, one tertiary action, tone only in a leading 20-pt glyph, never raised (UX-DR75)
**And** the refresh row is "Updated {time}. Refresh" as a tertiary button at the end of scroll content (the time through the existing `formatClockTime`, the key `engage.updatedAt` reused) with a "Refresh" accessibility action, the visible equivalent of pull to refresh (UX-DR163); no screen adopts it in this story.

**6. The screen-state rule, as a pure function**
**Given** `lib/screenState.ts` exports `screenStateOf({ loading, hasLoadedOnce, hasData, error, trustCritical, offline })`
**When** the tests run
**Then** the first load is `skeleton`; later loads keep the content (`content`); an error with no data is `error` (the error face); an error after a first load is `content` unless `trustCritical`, which keeps `error`; no data and no error is `empty`; `offline` adds a banner flag and never replaces the content (UX-DR140, UX-DR143, UX-DR144)
**And** the function has no global offline input: a screen passes its own connectivity read, so no global offline signal is introduced (a follow-up item).

**7. Voice rules are checked on the catalog**
**Given** `lib/voiceRules.test.ts` reads `en.json` and `fr.json`
**When** it runs
**Then** it fails on any value with an exclamation mark, a loss word ("streak lost", "0 weeks"), a game word (unlock, level up), or a billing word to a member, and on any key pair that builds a sentence from a prefix and a suffix (`...Prefix`, `...Suffix`), except entries in a shrinking allowlist of the offenders that exist today (`home.recentActivityEmpty`, `renew.success.title`, `plan.billingLabel`, `home.expiresInDaysPrefix` and the `Suffix` keys, `home.gracePeriodDaysSuffix_*`, and `engage.badges.grantsNothing`, whose sentence says badges do not "unlock" anything and is left for the owner to rule on), which Stories 33.5 (the days prefix and suffix keys), 34.5, 36.8 and 36.11 remove (each its own keys) and Story 38.3 drives to empty
**And** one test case proves the rule fails on a known-bad string and passes on a known-good one (UX-DR153).

**8. Proof**
**Given** the story is done
**Then** `pnpm --filter @gymos/mobile test` passes (new: toast timing, screen state, voice rules, skeleton and banner source checks; existing files unchanged), typecheck, mobile lint and `pnpm run check:i18n` pass
**And** Device check, both themes, English and French, with the default font scale and 200%: the check page "Feedback" section shows each banner tone, a toast, the status chips, an error face, an empty state, a permission notice, a skeleton group and a refresh row; nothing is red except where the red rule allows, the toast stays long enough to read, and the skeleton pulses calmly and stops pulsing with Reduce Motion on.

### Story 32.11: Structure components: list row, section header, stat numeral, avatar, gym logo, back control, bottom sheet

As a member,
I want lists, headers, avatars, back buttons and sheets that behave the same everywhere,
So that I never have to relearn how to go back, close a panel or read a row.

*Delivers FR-254, NFR-031, UX-DR40, UX-DR41, UX-DR42, UX-DR45, UX-DR64, UX-DR81, UX-DR90, UX-DR91, UX-DR155, UX-DR156, UX-DR157, UX-DR158, UX-DR185. Files: `apps/mobile/src/components/ui/ListRow.tsx`, `SectionHeader.tsx`, `StatNumeral.tsx`, `Avatar.tsx`, `GymLogo.tsx`, `BackControl.tsx`, `BottomSheet.tsx`, `SheetHeader.tsx` (all new), `apps/mobile/src/lib/ui/avatarContent.ts` (new), `apps/mobile/src/lib/ui/sheetSpec.ts` (new), `apps/mobile/src/app/dev/design-check.tsx`, new tests.*

**Acceptance Criteria:**

**1. List row and section header**
**Given** `ListRow` and `SectionHeader`
**When** they render
**Then** a row has minimum height 56, content inset by `screen-margin`, a `border` divider that starts at the content edge on the start side, an optional 24-pt `text-secondary` icon only where the caller passes one, a `body-strong` title that wraps, an optional `body-small` `text-secondary` meta line, a trailing value or `caret-right`, a pressed state of `surface` background, no box and no icon chip, and the whole row is the tap target (UX-DR40)
**And** the section header uses `label` in `text-secondary` with `section-gap` above and 8 below, an optional "see all" at the end edge, role `header`, and renders uppercase in English only through the `label` style `[ASSUMPTION: French renders as the catalog text, because the spine says sentence case is "not forced" for French; the owner confirms on a device]` (UX-DR41)
**And** the old `ListItem` (string-sniffed `'→'` and `'×'` meta, icon chip) is left in place for screens that still use it; Story 38.3 removes it.

**2. Stat numeral and avatar**
**Given** `StatNumeral` and `Avatar`
**When** they render
**Then** a stat numeral is the `stat-numeral` style with a `label` caption below (a name value such as the plan uses `heading` and may wrap to two lines), no box, exposed as one accessibility element with the spoken form from Story 32.8, and a value that does not exist is not rendered rather than shown as "0" (UX-DR42)
**And** the avatar is a circle in sizes 36, 72 and 96 on `surface-raised` with a `border` hairline, showing the photo (cover), else the first letter of the first name in `heading` `text-primary`, else a `user` silhouette in `text-secondary` while no name exists; `lib/ui/avatarContent.ts` is tested with "Chantal N." (C), an Arabic name (first letter), an empty string (silhouette), a leading space, an emoji first (UX-DR64); the spines differ on "initials" (EXPERIENCE) and "first letter" (DESIGN): the design owns the visual, so the first letter wins
**And** the 24-point gym mark on the Profile avatar corner is Story 36.2's.

**3. Gym logo**
**Given** `GymLogo`
**When** a gym has a logo URL
**Then** it renders unclipped (`contain`) on `surface-raised` with radius `sm`, never recoloured (no tint), hidden from assistive technology when it sits beside the gym name, and renders nothing (no placeholder box) when there is no logo or it fails to load (UX-DR185)
**And** the component holds no gym data of its own: callers pass the active gym's logo, so after a gym switch nothing from the previous gym can remain (the keyed accent cache is Story 32.6).

**4. Back and close control**
**Given** `BackControl`
**When** it renders as back (`arrow-left`, labelled `common.back`) or close (`x`, labelled `common.close`)
**Then** it has a 44 by 44 hit area (48 on Android), a 24-pt `text-primary` glyph, back sits at the start of the title row and close at the end, one pattern per presentation, and the glyph direction mirroring is wired by Story 33.11 (UX-DR81), which extends this file and does not rebuild it
**And** it replaces nothing yet: the three text arrows and the bare close glyph in the screens are replaced by each screen story.

**5. Bottom sheet**
**Given** `BottomSheet` (a modal sheet) and `SheetHeader` (grabber, title, Close), with `lib/ui/sheetSpec.ts` as the pure behaviour
**When** a sheet opens and closes
**Then** it is `surface-raised` with radius `xl` on the top corners, the `scrim` behind, content inset by `screen-margin`, a grabber in `border-strong` labelled "Drag handle" that carries a dismiss action, a title in `heading`, a visible Close (`x`) at the end of the title row, and one level only (a sheet never opens over a sheet)
**And** it slides up over `duration-base` with `ease-enter` and leaves over `duration-quick` with `ease-exit`, and under reduced motion it fades at `duration-quick` (`sheetSpec` is tested for both)
**And** it dismisses by swipe down, scrim tap, Android back and the visible control (a screen reader user is never left with only a gesture), focus moves to the title on open and returns to the opener on close, and the background is hidden from assistive technology while it is open (`accessibilityViewIsModal` on iOS, modal behaviour of the platform on Android)
**And** the dark theme draws a top `border-strong` line and the light theme the sheet shadow from the token file (UX-DR13)
**And** the goal sheet (`goal.tsx`, an expo-router form sheet with a 60% detent) is not rewritten here; Story 35.7 reuses `SheetHeader` inside it.

**6. Proof**
**Given** the story is done
**Then** `pnpm --filter @gymos/mobile test` passes (new: avatar content, sheet spec, source checks that each component uses tokens and sets roles and labels; existing files unchanged), typecheck, mobile lint and `pnpm run check:i18n` pass
**And** Device check, both themes, English and French, 200% font scale: the check page "Structure" section shows rows with and without meta, long titles wrapping, section headers, stat numerals with a missing value, avatars in three sizes, a gym logo and no logo, back and close, and a sheet that opens, traps focus and closes four ways; with a screen reader on, the sheet title is read first and the page behind is silent.

### Story 32.12: Starter-template leftovers removed

As a developer on the revamp,
I want the Expo starter files, web variants and web fonts gone,
So that nobody builds on code the app never uses and the install is smaller.

*Delivers FR-255, UX-DR36 (all but the explore tab icon and the starter splash and icon images), UX-DR187 and UX-DR189 (size delta). Files: `apps/mobile/src/components/ui/StatTile.tsx`, `apps/mobile/src/components/ui/collapsible.tsx`, `apps/mobile/src/components/hint-row.tsx`, `apps/mobile/src/components/external-link.tsx`, `apps/mobile/src/components/web-badge.tsx`, `apps/mobile/src/components/animated-icon.tsx`, `apps/mobile/src/components/animated-icon.web.tsx`, `apps/mobile/src/components/animated-icon.module.css`, `apps/mobile/src/components/themed-text.tsx`, `apps/mobile/src/constants/theme.ts`, `apps/mobile/src/global.css`, `apps/mobile/src/css.d.ts`, `apps/mobile/scripts/reset-project.js`, `apps/mobile/package.json`, `apps/mobile/assets/images/expo-logo.png`, `logo-glow.png`, `expo-badge.png`, `expo-badge-white.png`, `apps/mobile/perf/baseline.json`.*

**Acceptance Criteria:**

**1. Confirm each file is unreferenced, then delete it**
**Given** the spine's dead-code list
**When** the dev searches `apps/mobile` for imports of each file
**Then** `StatTile`, `collapsible`, `hint-row`, `external-link`, `web-badge`, `animated-icon.web.tsx` and `animated-icon.module.css` have no importer on native (the search result is in the dev notes, including that `web-badge` imports `ThemedView` and `collapsible` imports `ThemedView`, which stay because 20 screens use it), and they are deleted
**And** the `AnimatedIcon` function, its glow and logo keyframes and styles are deleted from `animated-icon.tsx`, but `AnimatedSplashOverlay` and `splash-icon.png` stay because the root layout uses them until Story 34.2 replaces the launch. This story is the one place the starter animation files, their stylesheet and the four starter images are deleted: Story 34.2 deletes only what this story leaves (`animated-icon.tsx` with `AnimatedSplashOverlay`), and Story 38.3 only confirms.

**2. Starter theme code and web fonts**
**Given** `constants/theme.ts` imports `@/global.css` and exports a `Fonts` map and `ThemedText` has a `code` type that reads `Fonts.mono`
**When** the web-only pieces go
**Then** the `Fonts` map, the `@/global.css` import, `global.css` (the Spline Sans, mono, rounded and serif web variables) and `css.d.ts` (if nothing else imports a `.css` file) are deleted, the `code` type is removed from `ThemedText` (its only user, `web-badge`, is gone), and `MaxContentWidth` and `Spacing` stay because `app-tabs.web.tsx` and 61 files use them
**And** `app-tabs.web.tsx` is not in the spine's list and is left as it is; the dev notes record it for Story 34.1.

**3. Scripts and images**
**Given** `scripts/reset-project.js` and the package script `reset-project`
**When** they are removed
**Then** no file or script references them, and the four unused starter images (`expo-logo.png`, `logo-glow.png`, `expo-badge.png`, `expo-badge-white.png`, 343,207 bytes) are deleted
**And** the Profile tab's `explore` icon (`assets/images/tabIcons/explore*.png`, used by `components/app-tabs.tsx`) stays until Story 34.1 replaces the five tab icons, and the starter splash and icon images stay until Story 34.2; both are recorded so Story 38.3's final search knows what must be gone by then.

**4. Search proves it**
**Given** the deletions
**When** the dev searches `apps/mobile` (excluding `node_modules`) for `StatTile`, `collapsible`, `hint-row`, `external-link`, `web-badge`, `AnimatedIcon`, `reset-project`, `Fonts.`, `global.css`, `expo-logo`, `logo-glow` and `expo-badge`
**Then** the only matches are in git history and the dev notes, and a source-reading test (`src/lib/starterLeftovers.test.ts`) fails if any of those names or files reappears, with the explore icon and the splash images in a clearly named `until` list for Epic 34
**And** the hex allowlist entries for any file that no longer carries a literal are removed (the ratchet test from Story 32.2 requires it).

**5. Size and behaviour**
**Given** `perf:bundle` from Story 32.1
**When** it is re-run
**Then** the removed assets show up as a lower asset total, the measured delta is appended to `baseline.json` `plannedDeltas`, and nothing the member sees changed (the splash still plays as today)
**And** the existing 39 test files pass and the typecheck passes, which proves nothing live imported what was removed.

**6. Proof**
**Given** the story is done
**Then** `pnpm --filter @gymos/mobile test`, `pnpm run typecheck` and `pnpm --filter @gymos/mobile lint` pass, and `scripts/ci-local.sh --fast` passes
**And** Device check: cold start on iOS and Android shows the same splash and first screen as before, and the app opens Home, Profile and Check In without a missing-module red screen.

## Epic 33: Arabic and right-to-left

A member can use the whole app in Arabic, laid out right to left, with Western digits (0 to 9) everywhere, and the language they chose follows their account: the same language on a new phone, and the same language in the notifications the server sends. Changing between a left-to-right and a right-to-left language restarts the app on purpose, never during a payment, and never loses what a new member has already typed. Costed as its own epic (NFR-035) because it needs a new native build and a native Arabic reader's sign-off, not because it is a restyle.

**FRs covered:** FR-262, FR-263, FR-264, FR-270
**NFRs addressed:** NFR-030 (presentation parity outside the six accepted logic changes), NFR-034, NFR-035. Success measure SM-3 (zero missing keys, zero left-to-right screens) is proven in full by story 38.4; this epic delivers what it measures.
**UX-DRs covered:** UX-DR22, UX-DR23, UX-DR25 (Arabic side), UX-DR27 (Tajawal side), UX-DR28, UX-DR168 (shared components; screen files convert in the screen stories), UX-DR169, UX-DR170, UX-DR171, UX-DR172, UX-DR173, UX-DR174, UX-DR175, UX-DR176, UX-DR177 (shared components only), UX-DR178, UX-DR179 (all copy through the catalogues; the four tab labels are 34.1), UX-DR199, UX-DR200, UX-DR201, UX-DR202, UX-DR205, UX-DR206
**Logic changes carried:** language source of truth (33.1); Arabic accepted as a language value on the client and verified on the server (33.2); Arabic notification templates (33.13); restart blocked while a payment is in flight (33.9); onboarding persistence across a language restart (33.10); decimal separator by locale (33.12)
**Depends on:** Epic 32 (token set and type scale from 32.2 and 32.3, icon set from 32.7, shared components from 32.9 to 32.11 and the motion, accessibility and spoken-form helpers from 32.8, the mobile lint gate from 32.2)

**Notes for the reader of this epic.**
- Story numbering differs from design.md because five of its stories were split where one session could not hold them: 33.2 and 33.3 (language value, then formatting), 33.4 and 33.5 (parity script, then catalogue), 33.7 and 33.8 and 33.10 (native direction mechanism, restart sheet with the Profile control, onboarding persistence with the first-screen control). Nothing was dropped.
- The commands used in every story: `pnpm --filter @gymos/mobile test` (vitest, node only, `src/**/*.test.ts`, 39 files today), `pnpm run typecheck`, `pnpm run check:i18n`, and from story 32.2 on `pnpm --filter @gymos/mobile lint`. There is no component renderer and no mobile end-to-end suite, so layout, direction, fonts and gestures are proved by the owner on a device (FR-269) and each story says what to look at.
- The Arabic strings are a translation the owner supplies or commissions (PRD assumption). A machine draft may be used while building, but it is marked as a draft in `sprint-status.yaml` and never ships unreviewed. A native Arabic reader named by the owner signs the strings, the numerals and the mirrored screens in story 38.7; until one is named, Arabic is not accepted (FR-262, FR-269).
- Any story outside this epic that adds a catalogue key adds it to `en.json`, `fr.json` and `ar.json`; the parity script (33.4, wired to the mobile directory in 33.5) fails otherwise.

---

### Story 33.1: The account's saved language is the source of truth

As a member,
I want the app to open in the language saved on my account, on this phone and on any other,
So that I choose once, and my notifications and my screens match.

*Delivers FR-262 (the language follows the account), NFR-034, UX-DR200, MA-01 and MA-12 behaviour. Files: `apps/mobile/src/lib/i18n.ts`, `apps/mobile/src/lib/languageSync.ts`, `apps/mobile/src/lib/languageSyncDefaults.ts`, `apps/mobile/src/lib/languageSync.test.ts`, `apps/mobile/src/app/_layout.tsx`, `apps/mobile/src/app/(tabs)/profile.tsx` (`handleLanguageChange` only), new `apps/mobile/src/lib/accountLanguage.ts` and `accountLanguage.test.ts`. English and French only in this story; Arabic arrives in 33.2.*

**Acceptance Criteria:**

**1. Verify the starting point.**
**Given** the code as it is today
**When** the story starts
**Then** the dev agent confirms and records in the `docs/decisions.md` entry that: `i18n.ts` starts the app in `detectDeviceLocale()` (device language, French or else English); `app/_layout.tsx` (the effect around line 80 to 87) calls `syncPreferredLanguage(userId, i18n.language === 'fr' ? 'fr' : 'en', ...)`, which writes the displayed language to `users.preferred_language` whenever it differs from the per-member note `gymos.preferredLanguageSynced.<userId>`; and nothing in `apps/mobile/src` reads `users.preferred_language` back (grep: the only references are the MA-08 write in `app/onboarding/plan.tsx`, the Profile switch write and `languageSyncDefaults.ts`)
**And** if any of these is not true, the story stops and reports instead of building on a wrong picture.

**2. Cold start applies the account language.**
**Given** a member who is signed in and onboarded (`isOnboarded` true) and whose account holds a supported language
**When** the app cold-starts
**Then** the first screen is shown in that language: the last known account language is read from the local note (the existing `gymos.preferredLanguageSynced.<userId>` key, reused so notes already written by build 1.8 stay valid) after the session loads and before the root gate renders, so there is no flash of the device language
**And** the account value is then read from `users.preferred_language` in the background (one own-row select, when the app is idle, as the sync did) and, if it differs from the displayed language, applied with `i18n.changeLanguage` and the note updated; nothing waits on the network, so a cold start with no connection uses the note, then the device language, then English (NFR-032, and the "offline cold launch" behaviour is not changed)
**And** the resolution order is a pure function in `lib/accountLanguage.ts`: account value, then cached account value, then device locale, then English; an unsupported value (for example `de`) is ignored at every step.

**3. The account row is not a choice until onboarding is finished.**
**Given** a new member between the OTP step and MA-08 (`isOnboarded` false), whose `users.preferred_language` still holds the column default `en`
**When** the app starts or the session changes
**Then** the account value is not applied, so the language the member picked at MA-01 stays (it is provisional until MA-08 writes it, as today)
**And** a member who signs in on a new phone and is already onboarded gets the account language applied once the account read returns; an English to French or French to English change applies without a restart; once Arabic exists, a change that would flip the direction uses the restart sheet of story 33.8 and its payment guard (33.9) instead of switching in place `[ASSUMPTION: owner confirms that a returning member's account language replaces the language picked at MA-01 on the same sign-in]`.

**4. The sync can no longer overwrite the account.**
**Given** the account holds a supported language
**When** the app starts, resumes or the member signs in
**Then** no code path copies the displayed language to the server: the root-layout effect that called `syncPreferredLanguage` is removed, and the only writes of `users.preferred_language` left are the MA-08 write in `onboarding/plan.tsx` (order unchanged: language first, `onboarding_completed_at` last) and the Profile switch (`handleLanguageChange`, optimistic with rollback and the note written on success, unchanged apart from the note's new name)
**And** `languageSync.ts` keeps only what the note needs (key, read, write); `languageSync.test.ts` is rewritten because it pins the rule this story reverses (a sync that sends when the note differs): this is the one existing test whose meaning changes on purpose, and the story's commit message says so
**And** a source-reading test fails if `supabase.from('users').update({ preferred_language` appears anywhere under `apps/mobile/src` outside `plan.tsx`, `profile.tsx` and `languageSyncDefaults.ts`.

**5. Failure and edge paths (never block, never guess).**
**Given** the account read fails, times out, returns no row, or returns an unsupported value
**When** the member is using the app
**Then** the displayed language is left as it is, nothing is written and no message is shown (the read is a convenience, not a gate)
**And** `accountLanguage.test.ts` covers: cached equals account (no change), cached differs (apply, note updated), read error, null row, unsupported value, not onboarded (not applied), offline (note used), and the order of resolution.

**6. Behaviour parity and what must not change.**
**Given** the frozen areas in EXPERIENCE "Screen Migration Notes", item 4
**When** this story is reviewed
**Then** the root gate precedence (suspended, awaiting registration, onboarding, tabs), the MA-08 write order, log-out cache clearing and the session handling are untouched (the diff shows no edit to them)
**And** the existing tests pass except the rewritten `languageSync.test.ts`; `pnpm run typecheck` passes.

**7. Records.**
**Given** the work is done
**Then** `docs/decisions.md` gets a dated entry (newest first; recheck cited line numbers afterwards) recording the verification in AC 1, the rule "the account wins on cold start", the one-time visible effect (a member whose account says English but whose phone is French now sees English: the account is what they chose at MA-01 or in Profile), and the assumption in AC 3
**And** `sprint-status.yaml` gets its `last_updated` line.

**Proof.** New `accountLanguage.test.ts` and the rewritten `languageSync.test.ts` plus the source-reading test; the 39 existing test files otherwise unchanged and passing; `pnpm run typecheck`. **Device check (owner):** on a phone set to French whose account says English, the app opens in English (the accepted change); change to French in Profile, kill the app, reopen: French; airplane mode, cold start: last known language; sign in on a fresh install with an existing account: that account's language appears; a new member still sees the MA-01 choice through onboarding. Dark and light make no difference here; check once in each.

---

### Story 33.2: Arabic as a language value on the client, verified on the server

As a member whose phone is in Arabic,
I want the app to know Arabic is one of its languages,
So that it can be chosen, saved to my account and read back like English and French.

*Delivers FR-262, FR-270 (first bullet: the value is accepted and synced), NFR-034, UX-DR201, MA-01 and MA-12 behaviour. Files: `apps/mobile/src/lib/i18n.ts`, new `apps/mobile/src/lib/locales.ts` and `locales.test.ts`, `apps/mobile/src/lib/languageSync.ts` (`SyncedLanguage`), `apps/mobile/src/lib/onboarding-context.tsx` (type only), `apps/mobile/src/components/ui/PhoneInput.tsx`, `apps/mobile/src/app/_layout.tsx`, `apps/mobile/src/app/goal.tsx`, `apps/mobile/src/app/(tabs)/profile.tsx`, `apps/mobile/src/hooks/use-home-engagement.ts`, `use-badges.ts`, `use-leaderboard.ts`, `use-home-leaderboard.ts`, `use-calendar.ts`, `apps/mobile/src/lib/weeklyGoalSheet.ts`, `streakReminder.ts`, `supabase/tests/users_self_service_rls.test.sql`.*

**Acceptance Criteria:**

**1. One definition of the supported languages.**
**Given** the code today hard-codes "French, else English" in about fourteen places (`i18n.language === 'fr' ? 'fr' : 'en'` in `app/_layout.tsx:84`, `app/goal.tsx:78`, `app/(tabs)/profile.tsx:572`, `hooks/use-home-engagement.ts:46`, `use-badges.ts:23`, `use-leaderboard.ts:53`, `use-home-leaderboard.ts:37`, `use-calendar.ts:45`, `components/ui/PhoneInput.tsx:75` and `:88`; the type `'en' | 'fr'` in `PhoneInput.tsx:25` and `:38` and `lib/languageSync.ts:7`; the branches in `lib/weeklyGoalSheet.ts:63` and `:80` and `lib/streakReminder.ts:12`; `detectDeviceLocale` in `lib/i18n.ts:24`)
**When** the story is done
**Then** `lib/locales.ts` exports `SUPPORTED_LOCALES = ['en', 'fr', 'ar']`, `MobileLocale` (re-exported from `lib/i18n.ts` so existing imports keep working), `toMobileLocale(value: string | null | undefined): MobileLocale` (anything unsupported becomes `en`) and `isSupportedLocale(value)`
**And** every site in the list above uses these instead of its own comparison; `SyncedLanguage` is `MobileLocale`; a source-reading test fails if `=== 'fr' ? 'fr' : 'en'` or `language === 'fr'` appears under `apps/mobile/src` outside `locales.ts`, the existing tests and a short allowlist of formatters that 33.3 rewrites (the allowlist is removed by 33.3).

**2. Device detection.**
**Given** a phone whose first language code is `ar`, `fr` or anything else
**When** `detectDeviceLocale()` runs
**Then** it returns `ar`, `fr` or `en` respectively through a pure `pickLocale(languageCode)` in `locales.ts` (the expo-localization call stays the only impure part), so MA-01 can pre-highlight Arabic from the device and the startup order of 33.1 can fall back to it
**And** until 33.5 supplies the catalogue, an Arabic phone runs the app in English through `fallbackLng: 'en'` with an empty `ar` resource registered; a test proves a missing Arabic key resolves to the English text. This intermediate state exists only on the revamp branch.

**3. The server already stores it: prove it, add no migration.**
**Given** `users.preferred_language` is `text not null default 'en'` with no CHECK constraint (`0003_members_and_users.sql:11`; `0015_users_self_service_language_preference.sql:52` states this was chosen so a third language needs no migration)
**When** the pgTAP file `supabase/tests/users_self_service_rls.test.sql` gets cases that a member updates their own `preferred_language` to `ar`, reads it back as `ar`, and that the same update still cannot change another user's row or a protected column
**Then** the cases pass on the local database through `bash scripts/ci-local.sh --only pgtap` with no new migration; if the database rejects `ar`, the story stops and reports (a migration would then be needed and is not expected)
**And** the dev agent re-verifies, by reading, that no consumer of `users.preferred_language` throws on `ar`: the dashboard's `lib/i18n/get-request-locale.ts` guards with `isLocale`, so `ar` falls through to the browser language; `apps/dashboard/app/api/cron/saas-billing-reminders/route.ts` (line 222 to 252) and `apps/super-admin/app/(admin)/billing/actions.ts` (line 238 to 246) pass the value on as a locale string and must treat an unknown one as English; the eight plpgsql senders are handled in 33.13. The result is written in the decisions entry. The shared enums `packages/types/src/schemas/locale.ts` and `schemas/gym.ts` (`en`, `fr`) belong to the dashboards' gym and staff languages and are out of scope.

**4. No behaviour change for English and French.**
**Given** the 39 existing test files
**When** they run
**Then** they all pass unchanged, including `locales/engage.test.ts` and `lib/weeklyGoalSheet.test.ts`
**And** the root layout still never writes the language (33.1), and `app/onboarding/language.tsx` still shows two cards (the third arrives in 33.10).

**5. Records.**
**Given** the work is done
**Then** the decisions entry names the list of replaced sites and the server verification, and `sprint-status.yaml` gets its `last_updated` line.

**Proof.** New `locales.test.ts` (pickLocale for `ar`, `ar` with a region is already reduced to `ar` by the language code, `fr`, `en`, empty, unknown; `toMobileLocale`; fallback to English for a missing `ar` key through a created i18next instance, the way `engage.test.ts` does), the source-reading test, the extended pgTAP file, `pnpm run typecheck`, `pnpm run check:i18n`. **Device check:** none beyond launching in English and French and confirming nothing moved; an Arabic phone shows English until 33.5.

---

### Story 33.3: Western digits, the date and time patterns, Monday-first week, the FCFA formatter and bidi isolation

As a member using Arabic,
I want dates, times, counts and prices written with the digits 0 to 9 in the order I read them,
So that nothing in the app shows Eastern Arabic digits or reorders inside an Arabic sentence.

*Delivers FR-264, FR-262 (dates), UX-DR169 (the isolation helpers), UX-DR170, UX-DR171, UX-DR172, UX-DR179 (the spoken forms). Files: `apps/mobile/src/lib/weeklyGoalSheet.ts` (`intlLocale`, `formatDayMonth`, `formatWeekdayDayMonth`), `lib/calendarGrid.ts` (`part`, `weekdayInitials`), `lib/clockTime.ts`, `lib/streakReminder.ts` (`formatReminderHour`), new `lib/localeFormat.ts`, `lib/bidi.ts` and their tests, `lib/spoken.ts` (from 32.8, the amount helper only), and the call sites listed in AC 4.*

**Acceptance Criteria:**

**1. Latin numerals and the Gregorian calendar are pinned for Arabic.**
**Given** `intlLocale(language)` today returns `fr-FR` for French and `en-GB` for everything else
**When** the story is done
**Then** it returns `fr-FR`, `en-GB` and, for `ar`, a tag that pins the Gregorian calendar and Latin numbering (`ar-u-ca-gregory-nu-latn`), and every Arabic `Intl` call also passes `numberingSystem: 'latn'` `[ASSUMPTION: the Hermes build on both platforms honours the extension keys or the option; the device check below proves it, because Hermes can emit Eastern digits for Arabic locales and Node cannot show that]`
**And** tests in node format a fixed date, time and number for `ar` and assert there is no character in U+0660 to U+0669 or U+06F0 to U+06F9 in the output of any function in `localeFormat.ts` and `weeklyGoalSheet.ts`.

**2. The named date and time patterns (EXPERIENCE "Date and time patterns").**
**Given** the spine's table (long date, short date with the year only when it is not the current year, weekday and short date, time, relative day, month and year, countdown)
**When** `lib/localeFormat.ts` is added
**Then** it exports one function per pattern, each a single `Intl.DateTimeFormat` call per locale with no string joins and no ordinal suffixes: English time is 12-hour ("8:14 AM"), French and Arabic 24-hour ("08:14"); the relative day returns Today or Yesterday words from catalogue keys (Aujourd'hui and Hier in French, اليوم and أمس in Arabic via the Arabic catalogue of 33.5) and the short date otherwise; the countdown "4:59" is arithmetic, not `Intl`
**And** tests assert each pattern's parts and order for `en`, `fr` and `ar` against the spine's table (weekday, day, month name, year), and pin the exact punctuation Node's ICU emits as the reference, so a difference from the spine's examples (the Arabic comma after the weekday, the English comma) is visible in the test and goes to the native Arabic reader instead of being hidden
**And** existing exported functions (`formatDayMonth`, `formatWeekdayDayMonth`, `calendarGrid.part` users, `clockTime`) keep their English and French output byte for byte and gain Arabic through `intlLocale`; adopting the new patterns on a screen is that screen's restyle story, not this one.

**3. The week starts on Monday in every language.**
**Given** the server counts weeks Monday to Sunday and the code already builds the weekday header from a fixed Monday (`A_MONDAY` in `lib/calendarGrid.ts`)
**When** the story is done
**Then** a test proves `weekdayInitials('ar')` starts with Monday's initial and lists seven days in Monday-to-Sunday order, and a source-reading test fails if any file under `apps/mobile/src` reads a locale's first day of the week (`weekInfo`, `getWeekInfo`, `firstDay`)
**And** the decisions entry records, as a deliberate deviation from FR-262 ("the start of the week read correctly"), that the week is Monday-first in Arabic and sits at the start edge (the right in RTL), for the owner's review (UX-DR198 item 10).

**4. Every date call site goes through one wrapper.**
**Given** the verified call sites today (21 calls in 16 files; the spine says about 27, so recount at story time): `components/RewardsCard.tsx:18` and `:22`; `lib/calendarGrid.ts:111`; `lib/clockTime.ts:8`; `app/workout-plan.tsx:28`; `app/(tabs)/classes/index.tsx:38`; `app/(tabs)/history/index.tsx:34` and `:42`; `app/(tabs)/checkin.tsx:37`; `app/(tabs)/history/payment/[id].tsx:16`; `app/(tabs)/index.tsx:72`, `:76` and `:674`; `lib/weeklyGoalSheet.ts:72`; `app/onboarding/plan.tsx:70`; `app/progress/index.tsx:40`; `app/progress/entries.tsx:22`; `app/plan.tsx:101`; `app/notifications.tsx:46`; and `lib/sessionState.ts:82` (an `en-CA` call that builds an ISO date key and is never shown)
**When** the story is done
**Then** each displayed call uses `localeFormat.formatWithLocale(value, language, options)`, which hands English and French the same tag and options as before (output unchanged) and hands Arabic the pinned tag and `numberingSystem: 'latn'`
**And** a source-reading test fails if `toLocaleDateString`, `toLocaleTimeString`, `toLocaleString` or `new Intl.DateTimeFormat` appears under `apps/mobile/src` outside `localeFormat.ts`, `lib/sessionState.ts` (the ISO key) and test files; the same test fails on any `Number#toLocaleString` or `Intl.NumberFormat` outside `localeFormat.ts`; the only earlier one, the private digit-grouping helper of `lib/spoken.ts` (Story 32.8), is changed here to call `localeFormat.ts`, so the test needs no allowlist for it (counts and ranks are plain numbers and already render as Latin digits).

**5. Reminder hour and spoken forms.**
**Given** `formatReminderHour` returns "6 pm" in English and "18 h" in French
**When** the language is Arabic
**Then** it returns the 24-hour time pattern ("18:00") `[ASSUMPTION: the spine fixes the 24-hour clock for Arabic and gives no Arabic hour sentence; the reader confirms]`, with the English and French outputs unchanged (`lib/streakReminder.test.ts` and `streakReminder.drift.test.ts` pass)
**And** the spoken forms for a screen reader (a duration "4 minutes 59 seconds", an amount "25,000 francs CFA", a weight "72.4 kilograms") already live in `lib/spoken.ts` from Story 32.8 and are extended here, not duplicated: the amount is spoken through `formatFcfa`, and the keys carry `count` so Arabic gets its six plural forms (English and French keys exist from 32.8; the Arabic ones arrive in 33.5).

**6. The FCFA formatter and the isolation helpers.**
**Given** UX-DR172 and UX-DR169, and that no money formatter exists today (screens write `{price} {currency}`; this formatter is not assigned to another epic in `design.md`, so it is built here and Stories 34.5, 34.7, 36.8, 36.9, 36.11, 37.4 and any other screen story import `formatFcfa` and `isolateLtr` from here by this story id; Epic 32 only has the private digit helper of `lib/spoken.ts` (32.8) and `amountFit` (32.3), which take digits as input)
**When** `lib/localeFormat.ts` and `lib/bidi.ts` are added
**Then** `formatFcfa(amount, language)` returns an integer with grouping per locale and the suffix "FCFA" ("25,000 FCFA" in English, "25 000 FCFA" in French as `Intl` groups it, Western digits with English grouping in Arabic `[ASSUMPTION per the spine]`), no decimals, and the whole string wrapped in one left-to-right isolate; the Latin "FCFA" inside Arabic text is the recorded owner decision
**And** `lib/bidi.ts` exports `isolateLtr(text)` (wraps in U+2066 and U+2069), `isolateFirstStrong(text)` (U+2068 and U+2069) and nothing else, pure strings with no React; tests cover empty input, input already isolated (not doubled) and a phone number, an amount, a time and a Latin gym name inside an Arabic sentence `[ASSUMPTION: the isolate characters render invisibly on the lowest Android version the app supports; if a device shows boxes, the fallback is the embedding pair U+202A and U+202C]`
**And** this story replaces no screen string: the screens adopt `formatFcfa` and the helpers when their restyle story runs.

**7. Records.**
**Then** the decisions entry records the pinned tag, the Monday-first deviation and the FCFA decision, and `sprint-status.yaml` gets its `last_updated` line.

**Proof.** New `localeFormat.test.ts`, `bidi.test.ts`, the three source-reading tests, the existing `weeklyGoalSheet`, `calendarGrid`, `clockTime`, `streakReminder` and `streakReminder.drift` tests passing unchanged, `pnpm run typecheck`. **Device check (owner, Arabic, on iOS and on a mid-range Android, dark and light):** Home, Classes, History, Profile, Calendar and a payment receipt show only digits 0 to 9, dates read as in the spine's table, and the week header starts with Monday; one count-based string (weeks in a row) shows the right Arabic plural for 0, 1, 2, 3, 11 and 100, which also proves Hermes resolves Arabic plural categories. Report any Eastern digit anywhere as a failure of this story.

---

### Story 33.4: The key-parity script learns Arabic

As a developer-facing role (the pull-request gate),
I want the i18n check to know three languages and six Arabic plural forms,
So that a missing or half-translated Arabic string fails CI before a member sees it.

*Delivers FR-262 (the key-completeness check), UX-DR173. Files: `scripts/check-i18n-key-parity.mjs`, new `scripts/__tests__/i18n-key-parity.test.mjs` with fixtures under `scripts/__tests__/fixtures/`. Wiring is unchanged: `pnpm run check:i18n` runs in `.github/workflows/ci.yml` (`typecheck` job) and in `scripts/ci-local.sh` stage `static`; the new test file is picked up by `pnpm run test:guardrails` (glob `scripts/__tests__/*.test.mjs`).*

**Acceptance Criteria:**

**1. Per-directory locale lists.**
**Given** the script loops four hard-coded directories and compares only `en.json` against `fr.json` (`packages/types/src/locales`, `apps/dashboard/locales`, `apps/super-admin/locales`, `apps/mobile/src/locales`)
**When** the script is changed
**Then** each directory carries its own list of locale files (the three shared ones stay `['en', 'fr']`; the mobile one is `['en', 'fr', 'ar']` after story 33.5 adds `ar.json`; in this story it stays `['en', 'fr']` so the gate stays green until the catalogue exists)
**And** the script is restructured so the checking is an exported function that takes a repo root (as `scripts/check-reserved-labels.mjs` does) and the command-line entry only prints and sets the exit code, so the node test can run it against fixture trees.

**2. Plural-aware key comparison.**
**Given** English and French write a plural as `_one` and `_other` and Arabic needs `_zero`, `_one`, `_two`, `_few`, `_many`, `_other`
**When** locales are compared
**Then** keys are compared after collapsing each plural family to its base key, so `x_one` and `x_other` in English match `x_zero` to `x_other` in Arabic, and a key present in one locale and missing in another is reported by its full name as today
**And** a plural family is any base with a key ending in one of the six suffixes; mixing a bare key and a suffixed key under one base is reported.

**3. The six-category check.**
**Given** a locale list that includes `ar`
**When** the check runs
**Then** every plural family in `ar.json` must have exactly the six suffixes and the failure names the base key and the missing forms; every plural family in `en` and `fr` must have at least `_one` and `_other` (French is not asked for `_many`: i18next falls back to `_other`)
**And** for `ar` the set of `{{placeholder}}` names in every string must equal the English string's set, because a dropped `{{count}}` or `{{date}}` is the commonest translation fault; the check is applied to `ar` only so existing French strings are not retro-checked.

**4. The script's own tests.**
**Given** fixture directories
**When** `scripts/__tests__/i18n-key-parity.test.mjs` runs (node:test)
**Then** it proves: a clean en, fr, ar fixture passes; a missing Arabic key, an extra Arabic key, a missing plural form (five of six), a bare key beside a suffixed one, a changed placeholder, and a missing French key each fail with the expected message; a directory with `['en', 'fr']` is not asked for Arabic; the committed repo passes (`checkRepo` on the real tree returns no problems)
**And** the real mobile catalogue's 42 plural families (84 suffixed leaf keys among 606 leaf keys at the time of writing; recount) are all found, and the one count message without plural forms today (`home.sessionDeniedMore`, "+{{count}} more") is reported by the script's plural-hint warning as a candidate, which 33.5 converts.

**5. Records.**
**Then** `docs/decisions.md` gets a short dated entry on the new rule, and `sprint-status.yaml` gets its `last_updated` line.

**Proof.** `pnpm run check:i18n` passes on the real tree; `pnpm run test:guardrails` passes with the new test file; `pnpm run typecheck`. **Device check:** none (a CI gate). The owner sees it fail in story 33.5's working branch if a key is dropped.

---

### Story 33.5: The Arabic catalogue, Arabic country names and single-message sentences

As a member using Arabic,
I want every word in the app in Arabic, with the right plural forms,
So that nothing shows in English, and counted phrases read correctly.

*Delivers FR-262, UX-DR173, UX-DR174, UX-DR179, UX-DR178 (the client copy that mirrors the server's N-08). Files: new `apps/mobile/src/locales/ar.json`, `en.json` and `fr.json` (single-message conversions), `apps/mobile/src/locales/engage.test.ts`, `apps/mobile/src/lib/i18n.ts`, `apps/mobile/scripts/generate-country-names.mjs`, `apps/mobile/src/constants/countryNames.ts` (generated), `apps/mobile/src/components/ui/PhoneInput.tsx`, `apps/mobile/src/app/(tabs)/index.tsx` (the expiry sentence), `scripts/check-i18n-key-parity.mjs` (the list flip).*

**Acceptance Criteria:**

**1. The translation and its status.**
**Given** the English catalogue (`en.json`, 606 leaf keys and 42 plural families at the time of writing; recount) and the owner's human Arabic translation (Modern Standard Arabic, neutral register, no dialect, wording that avoids the member's grammatical gender where Arabic allows it; UX-DR174)
**When** `ar.json` is added
**Then** it holds every key `en.json` holds, with the six plural forms for every plural family, native language names ("English", "Français", "العربية", no flags) under `profile.language*` and `onboarding.language.*`, and gym-authored content untouched (it is never in a catalogue)
**And** if no human translation has been supplied yet, a machine draft may stand in for development only, and `sprint-status.yaml` and `docs/decisions.md` say "Arabic catalogue: draft, unreviewed, not accepted"; the story's code is complete but the catalogue is not accepted until the native reader of story 38.7 signs it.

**2. The parity gate covers Arabic and passes.**
**Given** story 33.4's script
**When** the mobile directory's list is flipped to `['en', 'fr', 'ar']`
**Then** `pnpm run check:i18n` passes on the real tree (every key, six forms, equal placeholders)
**And** `locales/engage.test.ts` gains an Arabic dimension: every required `engage.*` and `n08.*` key exists in `ar.json`; plural keys have six forms; placeholders equal English; a created i18next instance resolves the right Arabic form for counts 0, 1, 2, 3, 11, 100 and 101 for at least the weeks-in-a-row key; the existing English and French checks and their tone checks stay as they are.

**3. Sentences are single messages.**
**Given** UX-DR179 (no prefix, numeral and suffix keys; Arabic needs word order and plural forms in one message)
**When** the conversion is done
**Then** `home.expiresInDaysPrefix` with `home.expiresInDaysSuffix_*` and `home.gracePeriodDaysSuffix_*` (rendered as three parts at `app/(tabs)/index.tsx:513` to `520`) become plural keys `home.expiresInDays_*` and `home.gracePeriodDays_*` that carry the whole sentence and `{{count}}`, rendered with react-i18next `Trans` so the numeral keeps today's `statNumeral` look `[ASSUMPTION: Trans resolves plural keys with a tagged numeral in react-i18next 17; if it does not, the whole sentence takes the note style]`; `home.sessionDeniedMore` ("+{{count}} more") becomes a plural family in all three languages
**And** the translated-fragment joins that mix two translated pieces, for example the payment detail line built from `paymentDetail.forLabel`, `paymentDetail.sessionFor` and a plan name (`app/(tabs)/history/payment/[id].tsx:145`), become one key with placeholders
**And** the label-and-value rows (`{t('plan.priceLabel')}: {plan.price} ...` in `app/plan.tsx:276` to `291`, `app/(tabs)/history/payment/[id].tsx:136` to `174`) and the dot-separated meta lines (`profile.tsx:626`, `history/index.tsx:428`, `classes/index.tsx:374`, `progress/index.tsx:412`) are not converted here: they are rebuilt as separate label and value elements by the screens' own restyle stories (35.2, 36.2, 36.5, 36.8 and 36.9), whose Arabic and RTL acceptance criteria must say so; this story lists them in the decisions entry as that hand-off. Plurals use i18next's own suffix format and interpolation; adopting an ICU plugin is not needed and not done.

**4. Hard-coded English.**
**Given** UX-DR179 ("no hard-coded English remains")
**When** the dev agent greps `apps/mobile/src/app` and `components` for visible literals (JSX text, `accessibilityLabel`, `placeholder`, `Alert.alert` arguments)
**Then** any found becomes a catalogue key in all three languages; the one known group, the four tab labels in `components/app-tabs.tsx` and `app-tabs.web.tsx`, is left to story 34.1 and listed as such
**And** the units "kg" and "cm" stay Latin text, isolated by the screens (UX-DR169, spine).

**5. Arabic country names.**
**Given** `constants/countryNames.ts` is a generated en and fr table (`scripts/generate-country-names.mjs`, 259 lines) used by `components/ui/PhoneInput.tsx`
**When** the generator gains an `ar` column from `Intl.DisplayNames(['ar'], { type: 'region' })` and the table is regenerated
**Then** every entry has a non-empty Arabic name different from its code, `CountryNames` has `en`, `fr` and `ar`, and `PhoneInput` reads `COUNTRY_NAMES[code][toMobileLocale(language)]` in its three places (lines 38, 75, 88) and sorts with `localeCompare(name, locale)` for that locale
**And** the picker that renew and pay-session use (`countries="tara-money"`, English names from `TARAMONEY_SUPPORTED_COUNTRIES` in all languages today) keeps its English and French behaviour unchanged and shows the Arabic name from the same table, by country code, in Arabic; a code without an entry falls back to the English name
**And** the generated names come from ICU data, not from a person: they are listed for the native reader in 38.7 `[ASSUMPTION: ICU Arabic country names are acceptable to the reader]`; Hermes's Arabic collation for the sorted list is a device check.

**6. Behaviour parity and records.**
**Given** English and French
**When** the story is done
**Then** every English and French string a member reads is unchanged except the conversions in AC 3, which render the same words; the 39 existing test files pass (the `engage.test.ts` additions included), `pnpm run typecheck` and `pnpm run check:i18n` pass
**And** `docs/decisions.md` records the catalogue status, the hand-off list of AC 3 and the generator change, and `sprint-status.yaml` gets its `last_updated` line.

**Proof.** The parity script and its tests (33.4), `engage.test.ts` with the Arabic dimension, a new `countryNames.test.ts` (every code has the three names), the existing suites. **Device check (owner, Arabic, both themes):** Home, Profile, Classes and onboarding contain no English words except gym-authored text, units and "FCFA"; the country picker lists Arabic names in a sensible order and finds a country by typing its Arabic name or dial code; a counted phrase reads correctly at 1, 2 and 11.

---

### Story 33.6: Tajawal and the Arabic type set

As a member using Arabic,
I want Arabic text set in a face made for it, at sizes that stay readable,
So that Arabic looks as designed and not like a system fallback.

*Delivers FR-262, UX-DR22, UX-DR23, UX-DR25 (Arabic side), UX-DR27 (Tajawal side), UX-DR28. Files: `apps/mobile/package.json` and `pnpm-lock.yaml` (new dependency `@expo-google-fonts/tajawal`), `apps/mobile/src/app/_layout.tsx` (font loading at lines 99 to 111 and the gate at 143), the type-role module story 32.3 built (or `apps/mobile/src/constants/theme.ts` and `components/themed-text.tsx` if 32.3 extended them), new `apps/mobile/src/lib/typeRoles.ar.ts` (or the same module) and its test.*

**Acceptance Criteria:**

**1. Dependency and weights.**
**Given** Barlow loads from `@expo-google-fonts/barlow ^0.4.1` at runtime and the `expo-font` plugin in `app.json` embeds no font list
**When** `@expo-google-fonts/tajawal` is added
**Then** only a JavaScript dependency changes (no native build is caused by this story); the four static files are the weights 400, 500, 700 and 800 (`Tajawal_400Regular`, `Tajawal_500Medium`, `Tajawal_700Bold`, `Tajawal_800ExtraBold` `[ASSUMPTION: verify the exported names after install]`); weight 600 maps to 700 because the Google set has no 600; a single variable file is used instead only if it renders correctly on a device and is smaller
**And** the install-size change is measured with the script from story 32.1 and recorded against the budget (at most 1.5 MB above baseline after removals, `[ASSUMPTION]` until the owner confirms it).

**2. Loaded only when Arabic is active.**
**Given** a language change that crosses the direction boundary restarts the app (33.7), so the active language is fixed for the life of a process
**When** the root layout loads fonts
**Then** Barlow is always loaded (it is the numeral face in every language) and the four Tajawal files load only when the startup language resolved by 33.1 is `ar`; English and French cold starts never request them, proved by a pure `fontsForLanguage(language)` returning the font-name list, tested for the three languages, and a source-reading test that the Tajawal import is used only through it
**And** the root gate waits for both sets when Arabic is active; a failed load logs once (as the Barlow failure does today) and falls back to the platform Arabic face (SF Arabic on iOS, Noto Naskh on Android), never to a blank screen.

**3. The Arabic type set.**
**Given** UX-DR22
**When** the `-ar` roles are added beside the Latin roles from 32.3
**Then** `typeFor(role, language)` returns, for `ar`: headline-ar 32/44 weight 700; title-ar 28/40; heading-ar 22/32; subheading-ar 18/28 weight 700; body-ar 16/28 weight 400; body-strong-ar 16/28 weight 700; body-small-ar 15/24; body-small-strong-ar 15/24 weight 700; button-ar 16/24 weight 700; label-ar 15/24 weight 700; caption-ar 14/22 weight 500; tab-label-ar 14/20 weight 500, each mapped to the Tajawal file for its weight
**And** the four numeral roles (display, hero, celebration, stat) have no `-ar` variant and stay Barlow with tabular figures in every language; digits inside running Arabic text follow the surrounding Tajawal
**And** the line heights are minimums (about 1.15 times Latin) so the fallback face does not clip; a test asserts every Latin non-numeral role has an `-ar` role and that each `-ar` line height is at least the Latin one.

**4. No case and no letter spacing in Arabic.**
**Given** the existing `title` and `subtitle` styles in `components/themed-text.tsx` use `textTransform: 'uppercase'` and `letterSpacing: 0.5`
**When** the Arabic type set is active
**Then** `textTransform` is `none` and `letterSpacing` is 0 for every role (a pure style resolver returns them, tested), and English and French keep today's uppercase headings where the type scale of 32.3 keeps them.

**5. Floors and system settings.**
**Given** UX-DR25 and UX-DR27
**When** the Arabic roles are used
**Then** essential Arabic text is at least 15 (`caption-ar` and `tab-label-ar`, 14, are for non-essential meta and tab labels only), and under the system Bold Text setting Tajawal 500 maps to 700 and 400 to 700 as the spine fixes `[ASSUMPTION: 400 to 700 follows the Latin 400 to 600 step; confirm on a device]`
**And** `[ASSUMPTION: if Tajawal reads small next to Barlow on a device, the fix is 16 to 17 in the -ar body set only]` is a recorded owner device check, not a change made blind.

**6. Behaviour parity and records.**
**Given** English and French
**When** the story is done
**Then** nothing changes for them (same fonts loaded, same roles), the existing tests pass, `pnpm run typecheck` and `pnpm --filter @gymos/mobile lint` pass
**And** `docs/decisions.md` records the dependency, the 600 to 700 mapping and the size delta, and `sprint-status.yaml` gets its `last_updated` line.

**Proof.** New tests for `fontsForLanguage`, `typeFor`, the style resolver and the source-reading check; existing tests; typecheck and lint. **Device check (owner, Arabic, dark and light, iOS and mid-range Android, at default and 200% font scale):** Home, Profile and an onboarding screen show Tajawal (not the system face), no clipped marks above or below the line, the numerals still Barlow, headings not uppercase-spaced, and the fallback face looks acceptable when Tajawal is temporarily removed from the font list in a debug build. The native reader judges the glyph look and the size next to Barlow.

---

### Story 33.7: Native right-to-left configuration and the direction mechanism

As a member who chooses Arabic,
I want the app to flip to right to left reliably and keep that direction across launches,
So that every screen, the tab bar and the system prompts follow the language I chose.

*Delivers FR-263 (platform part), NFR-035, UX-DR176. Files: `apps/mobile/app.json`, `apps/mobile/app.config.js`, new locale string files for the permission texts under `apps/mobile/` (for example `apps/mobile/locales/en.json`, `fr.json`, `ar.json`; the folder name is the dev agent's choice and must not clash with `src/locales`), new `apps/mobile/src/lib/direction.ts` and `direction.test.ts`, new `apps/mobile/src/lib/appConfig.source.test.ts`, `apps/mobile/src/app/_layout.tsx`, `docs/decisions.md`.*

**Acceptance Criteria:**

**1. What the new native build contains, and what it cannot be shipped as.**
**Given** NFR-035: right to left needs a new native build with the supported locales declared, and there is no over-the-air path (`apps/mobile` has no `expo-updates`, no `runtimeVersion` and no `channel`: `package.json` and `app.json` were searched; `docs/deploy-runbook.md` section 6 leaves adopting it as an open decision)
**When** this story is done
**Then** the build it forces contains exactly these native changes in `app.json`: the `expo-localization` plugin entry gains `{ "supportsRTL": true, "supportedLocales": ["en", "fr", "ar"] }` (the plugin writes `CFBundleLocalizations` on iOS, and on Android a `locales_config.xml`, `android:localeConfig` and `resourceConfigurations`, and `android:supportsRtl`; today the plugin runs with no options, so right-to-left is only allowed by default, never declared) and does not set `forcesRTL` (direction is set at runtime, below); and a top-level `locales` map pointing to three small JSON files that localise the camera and photo-library permission texts (today English literals in the `expo-camera` and `expo-image-picker` plugin options) and the app name where it differs `[ASSUMPTION: the iOS key names (NSCameraUsageDescription, NSPhotoLibraryUsageDescription) and the JSON shape are checked against the @expo/config-plugins locales support in node_modules before writing; mixed localizations may also need CFBundleAllowMixedLocalizations]`
**And** whatever other native changes Epics 32 and 34 make (splash, app icon, plugins) ride in the same build; Phosphor over `react-native-svg` and PNG tab icons are assets, not native modules
**And** the decisions entry says plainly: this cannot ship over the air; the permission-text and per-app-language changes need a new development build or preview build to be seen; the direction mechanism itself (`I18nManager` and the reload, below) lives in React Native and Expo's existing native code and can be tried on an existing SDK 58 development build `[ASSUMPTION: verify]`; the release build and staged rollout are stories 38.5 (the release candidate) and 38.8 (the production build and staged rollout).

**2. The direction follows the app language, not the phone.**
**Given** React Native 0.88's `I18nManager` exposes `allowRTL`, `forceRTL`, `swapLeftAndRightInRTL`, `isRTL` and `getConstants()` (read in `node_modules/react-native/Libraries/ReactNative/I18nManager.js`), where `forceRTL` and `allowRTL` take effect on the next reload
**When** `lib/direction.ts` is added
**Then** it exports a pure `directionFor(language)` (`rtl` for `ar`, else `ltr`), a pure `directionChanges(currentIsRtl, nextLanguage)`, `applyDirection(language)` and `isRtlLayout()` (the one layout-direction reader, `I18nManager.getConstants().isRTL`; screens, `DirectionalIcon` and the pure helpers of Stories 33.11, 35.3, 35.4 and 36.5 take this value from it and no other file reads `I18nManager` itself), which calls `I18nManager.allowRTL(rtl)` and `I18nManager.forceRTL(rtl)` with the same boolean (so an English or French app stays left to right even on a phone whose system language is Arabic, and Arabic is right to left even on an English phone)
**And** the root layout calls `applyDirection` with the startup language before the first screen renders, idempotently; tests with `react-native` mocked prove the calls for `en`, `fr` and `ar` and that nothing is called twice with different values in one start
**And** `[ASSUMPTION: verify on a device that the values set by the app's own I18nManager calls persist across launches and are not reset by the expo-localization plugin defaults; the plugin source (withExpoLocalization.js, LocalizationModule.swift and .kt) applies its defaults once and then leaves the value to the app's calls]`.

**3. The relaunch.**
**Given** a direction change needs the app to start again
**When** `reloadForDirection()` is added
**Then** it calls `reloadAppAsync` exported by `expo` (declared in `expo-modules-core` `build/reload.d.ts` and re-exported by `expo/build/Expo.d.ts`)
**And** `[ASSUMPTION: verify on iOS and on Android that a reload after forceRTL flips the layout direction, including the status bar side, the back gesture edge and the native tab bar (FR-268); Android may need an Activity relaunch (UX-DR176 says "a relaunch")]`; if the device check shows the reload is not enough, the dev agent stops and records it: neither `expo-updates` nor a restart package is added without an owner decision.

**4. The configuration is pinned by a test.**
**Given** `apps/mobile/src/lib/appConfig.source.test.ts` reads `app.json` (a source-reading test, like `streakReminder.drift.test.ts`)
**When** it runs
**Then** it fails unless the `expo-localization` entry has `supportsRTL: true` and exactly `en`, `fr`, `ar` in `supportedLocales`, `forcesRTL` is absent, the `locales` map has the three files and each file has the same keys, and `expo-updates` is not in `plugins`
**And** the dev agent runs `expo prebuild --no-install --clean` in a scratch copy outside the repo and reads the generated iOS `Info.plist` and Android manifest to confirm the declarations, then discards the copy (no native folders are committed; the app is generated at build time).

**5. Records.**
**Then** `docs/decisions.md` gets the dated entry above (what the build contains, no OTA, what the owner must do: make a development build or preview build before the Arabic device review), and `sprint-status.yaml` gets its `last_updated` line.

**Proof.** `direction.test.ts`, `appConfig.source.test.ts`, existing tests, `pnpm run typecheck`, the prebuild inspection. **Device check (owner, on the new development build or preview build):** on an English phone and on an Arabic phone, the camera permission prompt appears in the app's language set in the system settings; the system's per-app language screen lists English, Français and العربية; the direction mechanism is tried again fully in story 33.8.

---

### Story 33.8: The restart sheet and the Language control in Profile

As a member,
I want to switch between English, French and Arabic in Profile, and be told clearly when switching needs the app to restart,
So that the change is never a surprise and I land back where I was.

*Delivers FR-262 (a language choice in settings), FR-263 (restart built into the flow), NFR-034, UX-DR175, MA-12 (Preferences, Language). Files: new `apps/mobile/src/components/RestartSheet.tsx`, `apps/mobile/src/app/(tabs)/profile.tsx` (the language row at about lines 694 to 730 and `handleLanguageChange` at 402), `apps/mobile/src/components/ui/SegmentedControl.tsx` (the shared control, restyled by 32.9), `apps/mobile/src/lib/direction.ts`, new `apps/mobile/src/lib/restartReturn.ts` and `restartReturn.test.ts`, `en.json`, `fr.json`, `ar.json`.*

**Acceptance Criteria:**

**1. The Language control.**
**Given** Profile today has two hand-rolled buttons for English and French
**When** the story is done
**Then** the Preferences Language row is a label with the shared `segmented-control` (three options: "English", "Français", "العربية", each in its own script, no flags; the selected option is shown by the control's selected thumb and its `selected` accessibility state; the control is the "selection" accent role, EXPERIENCE "Accent rule") in the same place in Profile, with `accessibilityLanguage` set per option on iOS
**And** the screen is not restyled otherwise (story 36.2 does that); above 130% font scale the control stacks into radio rows as the shared component does.

**2. Switching without a restart.**
**Given** the current language and the chosen one are both left to right (English and French)
**When** the member taps the other option
**Then** nothing about today's behaviour changes: the language applies at once with no reload, `users.preferred_language` is written, the note is updated, and a failed write rolls the control back (`handleLanguageChange` flow unchanged)
**And** the decision "immediate or restart" is a pure `planLanguageChange(current, next)` in `lib/direction.ts`, tested for the six ordered pairs and the same-language no-op.

**3. Switching across the direction boundary opens the restart sheet.**
**Given** the member taps العربية from English or French, or English or French from Arabic
**When** the choice is made
**Then** `RestartSheet` opens over Profile with the title "The app will restart", a body that names the new language in its own script, and the buttons "Restart now" and "Cancel", all from the catalogue in the current language and in all three languages; the sheet is built on the shared `BottomSheet` and `SheetHeader` of Story 32.11 and follows its behaviour (one level, swipe down, scrim tap and Android back all equal Cancel, focus moves to the title on open and returns to the Language control on close, the background is hidden from assistive technology)
**And** Cancel changes nothing: the control, the account and the language stay as they were.

**4. Restart now.**
**Given** the sheet is open and the member taps "Restart now"
**When** the app handles it
**Then** in this order: the new language is written to `users.preferred_language` (awaited; if the write fails the sheet stays open with the shared error text and nothing restarts), the note is updated, `restartReturn` stores a one-time return route `/profile` with the current user id, `applyDirection(next)` runs, then `reloadForDirection()`
**And** after the relaunch the app opens in the new language and direction (33.1's startup order reads the note), the session is intact (no sign-out happens anywhere in the sequence), and the one-time return route takes the member to Profile once and is then cleared; a return route older than a few minutes or for another user is ignored `[ASSUMPTION: the "few minutes" window is the dev agent's to choose and records]`
**And** `restartReturn.test.ts` covers store, consume once, ignore stale, ignore other user, ignore when signed out.

**5. States and accessibility (the shared rules, cited).**
**Given** EXPERIENCE "Accessibility Floor" and "Interaction Primitives"
**When** the sheet and control are reviewed
**Then** both themes use the sheet surface and scrim tokens (`surface-raised` over `scrim`; a top border in dark, a shadow in light), the buttons are 44 (48 on Android) hit areas with at least 8 between them and stack at 200% font scale with the body wrapping, the title has the `header` role, the sheet slide becomes an opacity crossfade under reduce motion, and the sheet reads correctly in right to left when the current language is Arabic (logical padding, the buttons' order following the direction)
**And** while the write is in flight both buttons are disabled and "Restart now" shows the shared loading state.

**6. The payment guard comes next.**
**Given** story 33.9 adds the in-flight check
**Then** this story leaves the sheet ready for it (a single place that decides whether to show "Restart now"), and the two ship together: nothing merges to master before the epic ends.

**7. Behaviour parity.**
**Given** Profile's other actions (Anonymous switch, edit profile, notification switches, log out)
**When** the diff is read
**Then** none of their code changes, the existing tests pass, and `pnpm run typecheck` and `pnpm --filter @gymos/mobile lint` pass.

**Proof.** Tests for `planLanguageChange` and `restartReturn`; existing suites; typecheck, lint. **Device check (owner, on the build from 33.7, dark and light, three languages):** English to French is instant; French to Arabic shows the sheet, Cancel does nothing, Restart now relaunches right to left in Arabic on Profile with the session intact; Arabic to English does the reverse with the sheet in Arabic; with the phone in airplane mode Restart now shows the error and does not restart; 200% font scale; a screen reader reads the sheet title first and "Cancel" closes it.

---

### Story 33.9: Restart blocked while a payment is in flight

As a member who has started a mobile-money payment,
I want the app not to restart on me when I change language,
So that a payment I am approving on my phone is never interrupted by my own tap.

*Delivers FR-263 (the restart is blocked while a payment is in flight), NFR-034, UX-DR205, MA-12. Files: `apps/mobile/src/services/payments.ts` (one new read function; existing functions untouched), `apps/mobile/src/services/payments.test.ts`, `apps/mobile/src/components/RestartSheet.tsx`, `apps/mobile/src/app/(tabs)/profile.tsx` (the call only), `apps/mobile/src/lib/direction.ts`, catalogue files.*

**Acceptance Criteria:**

**1. What "in flight" means and how it is read.**
**Given** `getPendingMemberPayment(memberId, purpose)` in `services/payments.ts` (line 289) selects the member's newest `payments` row with `method = 'mobile_money'`, `status = 'processing'`, `voided_at is null` for one purpose and returns `null` on any error
**When** the check is added
**Then** a new read-only `getMemberPaymentInFlight(memberId)` runs the same predicate for both purposes (`subscription` and `session`) and returns `'in_flight'`, `'none'` or `'unknown'` (a read error is `unknown`, never `none`); no table, column, endpoint or write is added, and `getPendingMemberPayment` and every payment screen keep their code and their tests unchanged
**And** `services/payments.test.ts` gains cases with the existing supabase mock: a processing subscription row, a processing session row, no row, a voided row (ignored), a read error.

**2. The sheet asks first.**
**Given** a member opens the restart sheet of story 33.8 for a direction change
**When** the sheet opens
**Then** it runs the check before offering "Restart now": while it runs the button is disabled with the shared loading state; `none` shows the normal sheet; `in_flight` replaces the body with one neutral line from the catalogue (for example "You can change the language once your payment is finished." `[ASSUMPTION: copy; the spine asks only for a neutral line]`) and a single Close button, with no "Restart now" and no money words beyond the neutral line; `unknown` shows the same blocked line `[ASSUMPTION: an unreadable state blocks, because a restart during a payment is the harm this item exists to prevent]`
**And** English and French switching, which never restarts, is never blocked and never calls the check.

**3. Every restart path uses it.**
**Given** other places can end in a restart (the first-launch account read of 33.1 that discovers a direction change, and 33.10's first-screen choice)
**When** they ask to restart
**Then** they call one function `canRestartNow()` that wraps the check; at the first screen of onboarding there is no member yet, so it returns `none` without a read; a restart postponed by the guard is applied at the next cold start instead, never forced.

**4. Payment logic stays frozen.**
**Given** NFR-030 and the frozen list (phase machine, Realtime plus the 5 s poll, resume, double-submit guards, amount derivation, `resolveRefusal`)
**When** the diff is read
**Then** it touches none of `app/renew.tsx`, `app/pay-session.tsx`, `constants/payment-status.ts`, the realtime helpers or `initiateMemberPayment`; a source-reading test asserts the new function only issues a `select` on `payments`.

**5. Records.**
**Then** the decisions entry names the predicate, the `unknown` assumption and the stale-row consequence (a `processing` row that is never settled blocks a direction change until staff or the webhook settles or voids it; `0032_payment_reconciliation_job.sql` only flags such rows for staff, it does not void them) so the owner can decide, and `sprint-status.yaml` gets its `last_updated` line.

**Proof.** New `payments.test.ts` cases, a pure `restartDecision(language change, inFlightState)` tested for the nine combinations, existing suites, typecheck, lint. **Device check (owner, local QA kit, dark and light):** seed a `processing` mobile-money payment for the test member (the existing QA kits or one statement on the local database), open Profile, choose العربية: the neutral line appears and nothing restarts; settle the payment, repeat: the normal sheet appears; with no payment, behaviour is as in 33.8.

---

### Story 33.10: Onboarding survives a language restart, and Arabic at the first screen

As a new member,
I want the step I was on and what I had typed to still be there after the app restarts for a language change,
So that choosing Arabic never costs me my progress.

*Delivers FR-262 (a language choice in onboarding), FR-263 (onboarding progress and any entered code survive the restart), NFR-034, UX-DR175, UX-DR199, MA-01 to MA-08 behaviour and MA-27. Files: `apps/mobile/src/lib/onboarding-context.tsx`, new `apps/mobile/src/lib/onboardingStore.ts` and `onboardingStore.test.ts`, `apps/mobile/src/app/onboarding/_layout.tsx`, `language.tsx`, `phone.tsx`, `otp.tsx`, `profile.tsx`, `goal.tsx`, `experience.tsx`, `body-profile.tsx`, `apps/mobile/src/app/_layout.tsx` (hydration, clearing), `apps/mobile/src/components/RestartSheet.tsx`, `lib/accountLanguage.ts` (step 2 of the order), catalogue files.*

**Acceptance Criteria:**

**1. What is stored and for how long.**
**Given** `OnboardingProgressProvider` is plain `useState` (language, phone, otpVerified, goal, experienceLevel) and the entered code, name, photo and body values live in each screen's own state
**When** `lib/onboardingStore.ts` is added
**Then** it holds one versioned AsyncStorage record (`gymos.onboarding.v1`) with: language, phone, goal, experience level, name, photo URI, height, starting weight, a partial OTP code, the last onboarding path and a saved-at time; it is read and written through pure `serialize`, `deserialize` (an unknown shape or version is discarded) and `shouldRestore(record, now, hasSession)`
**And** the rules are: a code is stored only while it is shorter than six digits (a complete code is submitted at once by the existing auto-submit, so a stored complete code would be replayed); a code older than 10 minutes and any other value older than 24 hours is dropped `[ASSUMPTION: the two windows are proposals]`; a photo URI is kept only if the file still exists; `otpVerified` is restored as true only when a Supabase session exists
**And** the record is cleared on MA-08 success, on sign-out, when `isOnboarded` becomes true and when it expires; the decisions entry notes that a partial code sits in unencrypted storage for at most 10 minutes.

**2. The step and the entries come back.**
**Given** a member who was on any onboarding step with some values entered
**When** the app restarts (a language change, or any other reason) and the record is valid
**Then** the onboarding layout hydrates the record before its first screen renders and returns the member to the stored path through the existing `SequencingGuard` (which still redirects to the nearest missing prerequisite), with every entered value restored into the same fields and no "welcome back" text
**And** the screens' behaviour is otherwise unchanged and frozen: the OTP digit filter and single hidden input, auto-submit on the sixth digit, `replace` after verification, the lockout flow, the MA-08 write order (language first, `onboarding_completed_at` last), the `isOnboarded` wait in MA-27 and the gate precedence; the diff to `onboarding/plan.tsx` is empty.

**3. Language before sign-in.**
**Given** a member who picked a language at MA-01 and has no session yet
**When** the app starts
**Then** 33.1's startup order gains its second step: the stored onboarding language comes before the device language and English, applied before the first screen so a restart lands in the chosen language and direction
**And** the language stays provisional until MA-08, which still writes `language ?? i18n.language`.

**4. The third language at MA-01.**
**Given** MA-01 today shows two cards with flag emoji and `onboarding.language.headingEn` and `headingFr`
**When** the story is done
**Then** MA-01 shows three rows in the fixed order English, Français, العربية, each name in its own script with no flags (the full MA-01 restyle with `option-row` and the multilingual label line is story 37.1), the device-language row pre-highlighted exactly as today (Arabic included, through 33.2), and a heading line for Arabic (`onboarding.language.headingAr`) beside the English and French ones
**And** tapping English or French (when the current language is left to right) behaves as today: the choice is stored, `changeLanguage` runs before navigation, the member goes to MA-02; the SequencingGuard rule that MA-02 needs a language is unchanged.

**5. Choosing across the direction boundary at MA-01.**
**Given** the member taps العربية from English or French (or the reverse after going back to MA-01)
**When** the choice is made
**Then** the restart sheet of 33.8 opens first (the payment check returns `none` without a read because there is no member yet, 33.9); "Restart now" stores the language and the next path (`/onboarding/phone`, or the step the member was on when they came back to MA-01), runs `applyDirection` and the reload, and the app relaunches already right to left on MA-02 (Flow 19 step 2) with nothing lost; Cancel leaves MA-01 with nothing chosen
**And** if the member had already entered a phone number or a partial code and returns to MA-01 to change language, they are restored to that step after the restart with the values in place.

**6. Unverified existing behaviour.**
**Given** EXPERIENCE lists "session-expired redirect to MA-01 with a banner" as unverified and `verified-facts.md` found no code path or string for it
**When** this story touches MA-01
**Then** the dev agent greps again; if nothing exists the banner is not built and the finding is recorded as follow-up in the decisions entry (the spine's rule), otherwise it is left as it is.

**7. The screen rules, cited and condensed.**
**Given** this story changes the content of MA-01, not its archetype (a single-question step; the three language rows are its dominant element, fully restyled in 37.1)
**When** it is reviewed
**Then** MA-01 and the restored steps show correctly in dark and light, in English, French and Arabic with right-to-left (rows stacked, the selected mark at the end edge), at 200% font scale without clipping, with rows at least 44 high (72 in the target restyle), `radio` roles and "1 of 3" on the rows, and `accessibilityLanguage` per row; the OTP boxes and the phone row stay left to right (33.11)
**And** existing user-visible actions and data are unchanged; the proof is the tests below and the existing suites.

**Proof.** New `onboardingStore.test.ts` (serialize and deserialize, discard of bad shape or version, code length rule, 10 minute and 24 hour windows, photo-file rule, `otpVerified` needs a session, clearing triggers) and a source-reading test that `onboarding/plan.tsx` still writes `preferred_language` before `onboarding_completed_at`; existing suites; typecheck, lint, `check:i18n`. **Device check (owner, build from 33.7, dark and light):** Flow 19 from a fresh install on an Arabic-language phone: MA-01 preselects العربية, the restart sheet, relaunch on MA-02 right to left; type a phone number and two OTP digits, force-quit the app, reopen: same step, same values, no welcome text; on English go back to MA-01 mid-flow, choose Arabic, confirm, and find the same step after the restart; finish onboarding and confirm the stored record is gone and the account holds the chosen language.

---

### Story 33.11: Logical layout in the shared components

As a member using Arabic,
I want the shared building blocks of the app to mirror the way I read,
So that back arrows, chevrons, rings, rows and calendars point and flow the right way, while codes and phone numbers stay readable.

*Delivers FR-263, UX-DR168 (shared components; screen files convert in their own stories), UX-DR169, UX-DR177 (shared components), MA-02 and MA-03 (phone and OTP rows). Files, verified: `apps/mobile/src/components/CalendarDayCell.tsx` (lines 114 to 142), `WeeklyRingCard.tsx` (189), `ShieldNoticeRow.tsx` (38), `LeaderboardRow.tsx` (125, 128), `BadgeTile.tsx` (89), `GoalRing.tsx` (71, 72), `StampSegments.tsx`, `ShareImageHost.tsx` (28, off-screen, stays physical), `components/ui/OtpInput.tsx`, `PhoneInput.tsx`, `ProgressSteps.tsx`, `ListItem.tsx`, `CountryPickerModal.tsx`; new `components/ui/DirectionalIcon.tsx`, `lib/mirroredIcons.ts` and tests, and the shared `components/ui/BackControl.tsx` built in story 32.11 (extended here to draw its arrow through `DirectionalIcon`, not rebuilt); the 17 screen files that draw a text back arrow (listed in AC 3); the icon component from story 32.7; `lib/bidi.ts` from 33.3.*

**Acceptance Criteria:**

**1. Logical properties in `src/components`.**
**Given** React Native 0.88 supports `start` and `end` offsets, `marginStart`, `paddingStart`, `borderStartWidth`, `textAlign: 'start' | 'end'`, `direction: 'ltr' | 'rtl' | 'inherit'` and `writingDirection: 'auto' | 'ltr' | 'rtl'` (read in `Libraries/StyleSheet/StyleSheetTypes.js`)
**When** the story is done
**Then** every physical-direction style under `apps/mobile/src/components` (`left`, `right`, `marginLeft`, `marginRight`, `paddingLeft`, `paddingRight`, `borderLeft*`, `borderRight*`, `textAlign: 'left' | 'right'`) is converted to its logical form, the numeric end column of `LeaderboardRow` aligns with `textAlign: 'end'` (or end alignment of its container), and `ShareImageHost`'s `left: -2000` stays as the one allowlisted physical value (an off-screen render target, not a layout)
**And** a source-reading test scans `src/components/**` and fails on any physical-direction style outside that allowlist, and scans `src/app/**` against a per-file ceiling recorded in the test (today: `(tabs)/checkin.tsx`, `(tabs)/index.tsx`, `(tabs)/classes/index.tsx`, `(tabs)/streak/index.tsx`, `(tabs)/profile.tsx`, `(tabs)/history/index.tsx`, `progress/index.tsx`); the ceilings only go down as the screen stories restyle those files, and story 38.4 requires them to reach zero.

**2. Directional and non-directional icons.**
**Given** the DESIGN icon rules (mirrors: arrow-left, caret-left, caret-right, any forward arrow, progress arrows, sign-out; does not mirror: check, check-circle, play, clock, clock-counter-clockwise, arrows-clockwise, hourglass, scan and QR, warning, info, bell, flame, camera, plus, x, medal, logos and any glyph that depicts a real object)
**When** `lib/mirroredIcons.ts` and `DirectionalIcon` are added on top of story 32.7's icon component
**Then** `shouldMirror(name, isRtl)` is pure and tested for every name in both lists; the two lists are disjoint; a test fails when an icon name used in the app is in neither list, so a new icon must be classified; `DirectionalIcon` mirrors with a horizontal flip only when `isRtlLayout()` from `lib/direction.ts` (story 33.7) is true and the name is in the mirror list
**And** the chart's time axis mirroring `[ASSUMPTION: oldest at the start edge, confirmed with the native reader]` is applied by the Progress chart story (36.5), and the calendar month-swipe inversion by the Calendar story (35.3); both are listed there by this story's decisions entry.

**3. The back control replaces seventeen text arrows.**
**Given** 17 screens draw a literal "←" in a `ThemedText` (`app/badges.tsx:79`, `renew.tsx:265`, `workout-plan.tsx:267`, `leaderboard.tsx:43`, `plan.tsx:230`, `calendar.tsx:39`, `pay-session.tsx:294`, `(tabs)/profile.tsx:945`, `(tabs)/history/payment/[id].tsx:115`, `onboarding/profile.tsx:119`, `onboarding/experience.tsx:52`, `onboarding/plan.tsx:254`, `onboarding/phone.tsx:76`, `onboarding/goal.tsx:54`, `progress/photo/[id].tsx:111`, `progress/entries.tsx:171`, `progress/index.tsx:315`) and a text arrow never mirrors
**When** the shared `BackControl` that story 32.11 built (`{components.back-control}`) is extended to draw its arrow through `DirectionalIcon` and wired into the 17 sites (this story does not build a second back control)
**Then** it is a 44 by 44 (48 on Android) hit area with a 24-point `arrow-left` through `DirectionalIcon` at the start of the title row, labelled "Back" from the catalogue in all three languages, and each of the 17 sites uses it with its existing `onPress` (no navigation behaviour changes; the intercepted routes MA-04, MA-20, MA-19's notice, MA-31 and MA-32 keep their rules)
**And** `ListItem`'s `'→'` meta renders its chevron through `DirectionalIcon`, so list chevrons mirror; the string-sniffing itself is removed by the screen stories.

**4. Phone, code and number rows stay left to right.**
**Given** UX-DR169 and EXPERIENCE MA-02 and MA-03
**When** the components are changed
**Then** `OtpInput`'s box row and `PhoneInput`'s row (country-code button, then the number) set `direction: 'ltr'`, the numeric text input aligns to its own text start, and the OTP boxes fill left to right in every language; the masked phone line, times and countdowns are wrapped by the screens with `isolateLtr` from `lib/bidi.ts` (applied per text node by the formatter or component, not per screen)
**And** the single hidden input, the digit filter and the shake animation are untouched.

**5. First-strong direction for gym-authored and member-authored text.**
**Given** gym, plan, class and coach names and leaderboard labels such as "Chantal N." are written by people
**When** a shared component renders them (`LeaderboardRow` today; others as found by grep at story time)
**Then** the text uses `writingDirection: 'auto'` and `textAlign: 'auto'`, aligns to the start of its own direction, and is never forced left to right `[ASSUMPTION: Android resolves first-strong direction by default; the reader confirms on a device]`
**And** a small exported `userTextStyle` is provided so the screen stories apply the same rule.

**6. Fill direction in the shared progress components.**
**Given** UX-DR177 (progress, rings and bars fill from the start edge)
**When** `ProgressSteps`, `StampSegments` and `GoalRing` are reviewed
**Then** row-based ones fill from the start edge by flow (no physical offsets), `GoalRing` (SVG arcs, which do not mirror by themselves) sweeps from the start edge by mirroring its drawing in right to left, and `CalendarDayCell`'s corner glyphs sit by start and end
**And** the calendar grid's Monday column sits at the start edge (the right in right to left) with the week still Monday-first (33.3).

**7. Behaviour parity and records.**
**Given** NFR-030
**When** the diff is read
**Then** only styles, icon rendering and the 17 back controls change; the existing tests pass, `pnpm run typecheck` and `pnpm --filter @gymos/mobile lint` pass
**And** `docs/decisions.md` records the allowlists, the hand-offs to 35.3 and 36.5 and the ceilings for 38.4, and `sprint-status.yaml` gets its `last_updated` line.

**Proof.** New `mirroredIcons.test.ts`, the physical-style source-reading test, a test that none of the 17 files still contains the literal "←", existing suites, typecheck, lint. **Device check (owner, on the build from 33.7, Arabic against English, dark and light, 200% font scale):** every pushed screen's back arrow sits at the start (right) of the title row and points right in Arabic (it points left in English), list chevrons point left in Arabic (right in English), the goal ring and step progress fill from the right, the phone row and the code boxes stay left to right inside the mirrored screen, the leaderboard rank sits at the start, a Latin gym name inside an Arabic line is not scrambled.

---

### Story 33.12: Decimal separator by locale

As a member with a French or Arabic keyboard,
I want to type 72,5 as well as 72.5, and read my measurements in my language's format,
So that logging body measurements never fails because of a comma.

*Delivers UX-DR206, FR-264 (display), MA-15 and MA-27. Files: new `apps/mobile/src/lib/decimalInput.ts` and `decimalInput.test.ts`, `apps/mobile/src/app/onboarding/body-profile.tsx` (the parse at lines 129 to 133), `apps/mobile/src/components/LogEntrySheet.tsx` (`toNumberOrNull`, line 137), `apps/mobile/src/app/progress/index.tsx` (`formatDelta` at 43, displays at 374, 404, 412, 431), `apps/mobile/src/app/progress/entries.tsx`, `apps/mobile/src/lib/localeFormat.ts` (from 33.3). The shared schemas in `packages/types` (`bodyProfileSchema`, `logProgressEntrySchema`, both `z.coerce.number()`) are not changed.*

**Acceptance Criteria:**

**1. Parsing accepts a comma.**
**Given** the body-profile and log-entry fields use `decimal-pad` and today `Number("72,5")` is `NaN`, which the schema rejects with "Check the values you entered"
**When** `parseDecimalInput(text)` is added and used by `body-profile.tsx` and `LogEntrySheet.tsx`
**Then** it trims, treats an empty string as `null`, accepts digits with at most one separator that is a dot or a comma ("72.5", "72,5", ".5", "5,"), and returns `invalid` for anything else ("7,2,5", "1.234,5", letters, a minus sign, two separators), and the screens pass the normalised dot string or number to the unchanged schema, so a value that is invalid today stays invalid and the error texts are the same
**And** `decimalInput.test.ts` tabulates these cases; a row that parsed before ("72.5", "72") parses to the same number, so English behaviour does not change.

**2. Display follows the language.**
**Given** `formatDelta` builds `${sign}${delta.toFixed(1)} ${unit}` and the Progress screen shows raw numbers ("72.4 kg", "86 cm")
**When** the display functions use `localeFormat`'s decimal formatter (`Intl.NumberFormat` with the pinned locale, one fraction digit for deltas, `signDisplay: 'exceptZero'`)
**Then** an English delta reads "+1.5 kg", a French one "+1,5 kg" (the accepted change), and an Arabic one "+1.5 kg" with Latin digits, the unit staying Latin text and the whole figure isolated with `isolateLtr`; measurements shown as plain values use the same formatter without forcing a decimal where the value is whole
**And** the accessibility label of the chart points ("`date`, `value` kg") uses the same formatter; the weight-delta colour rule (a negative delta is the success colour for `lose_weight`, a positive one for `build_muscle`, otherwise neutral, never red) is untouched; tests cover the three languages, zero, negative and whole values.

**3. What is deliberately not built.**
**Given** FR-264 lists the number pad on a phone with an Arabic keyboard as a known risk the app does not control
**When** the story is done
**Then** the input is not rewritten to convert Eastern Arabic digits typed on such a keyboard (it would be new behaviour); the owner's device check records whether the number pad produces Eastern digits, which is a pass or fail line in Flow 23
**And** the OTP digit filter is not touched.

**4. Regression check on the screens touched.**
**Given** ES "Needs a logic change" asks for a regression check where a logic item lands
**When** the story is done
**Then** logging an entry online and offline (the queued path through `queueOfflineProgressEntry`), the "at least one field" rule, the stable client entry id across retries, saving the body profile, skipping it and the redirect wait of MA-27 behave as before (the existing `services` tests pass; the diff touches no service)
**And** the dev agent re-reads `app/progress/entries.tsx` and the photo detail screen for other displayed measurements and routes any found through the formatter.

**Proof.** New `decimalInput.test.ts` and formatter tests, existing suites, typecheck, lint. **Device check (owner, French and Arabic keyboards, dark and light):** in French type "72,5" in the Log entry sheet and in Body profile: both save; the Progress screen shows "72,5 kg" in French and "72.5 kg" in English and Arabic with Latin digits; log an entry in airplane mode and see it sync; on an Arabic keyboard, note whether the number pad types Eastern digits.

---

### Story 33.13: Arabic in notifications, and the member-email question closed

As a member whose language is Arabic,
I want the notifications the system sends me to be in Arabic,
So that class reminders, payment confirmations and expiry notices read like the rest of my app.

*Delivers FR-270, UX-DR178, UX-DR202, MA-25 (server text as stored). Files: new `supabase/migrations/NNNN_arabic_notification_text.sql` and `scripts/rollback-NNNN-arabic-notification-text.sql` (recheck the production head before choosing NNNN: expected 0196, because production is at 0195 and `supabase/migrations/` tops out at `0195_subsaharan_main_towns.sql` today), the pgTAP files `supabase/tests/subscription_lifecycle_notifications.test.sql` and `.negative.test.sql`, `payment_notifications.test.sql` and `.negative.test.sql`, `quiet_gym_alerts.test.sql` and `.negative.test.sql`, `class_reminder_notification.test.sql` and `.negative.test.sql`, `engagement_reminder.test.sql`, `no_expiry_notifications_for_inactive_gyms.test.sql`, `notification_history.test.sql`; `apps/mobile/src/locales/ar.json` (`n08.weekly`), `apps/mobile/src/lib/streakReminder.drift.test.ts`; `docs/decisions.md`.*

**Acceptance Criteria:**

**1. First verify whether any member-facing email exists, and close that half if none.**
**Given** FR-270 says "notifications and emails" and no member-facing email was found while this story was written (2026-11-28): members sign in by phone (`supabase/functions/send-sms-hook` sends the OTP by SMS only); the `email_outbox` rows written by the migrations 0143, 0144, 0145, 0163, 0164 and 0167 go to staff and owner recipients of `staff_notices`; `apps/super-admin/lib/mail.ts`, `admin-invite-mail.ts`, `recovery-mail.ts` and `support-invite.ts` mail admins, owners and support; the dashboard `saas-billing-reminders` cron reaches gym owners
**When** the story starts
**Then** the dev agent repeats the search (every `email_outbox` insert and its recipient, every mail helper, every `[auth.email]` template in `supabase/config.toml`, every function that reads `members.email`) and writes the evidence and the conclusion in the decisions entry
**And** if none is addressed to a member, the email half of FR-270 is closed with no work, and the owner is told so in one line: "GymOS sends no email to members today; Arabic for email would only matter if one is added later"; if one is found, the story stops and a story for it is added, nothing is guessed
**And** the one other member-facing message outside the eight senders, the OTP SMS (`send-sms-hook` takes a `locale` of `en` or `fr`), is recorded as not built here and as an owner decision (a provider-template item per the additional requirements), not silently left out.

**2. Which functions change (corrected against the files).**
**Given** each sender normalises the language as `case when lower(coalesce(u.preferred_language, 'en')) = 'fr' then 'fr' else 'en' end`, so Arabic gets English today
**When** the story is done
**Then** one new migration re-creates, with `CREATE OR REPLACE` and the latest body copied exactly apart from the language handling and the Arabic branch: `private.send_push_notification(uuid, text)` for N-01, N-02, N-03 (latest definition 0194, including its gym-status guard); `private.send_payment_push_notification(uuid, text)` for N-04, N-05 (0084); `private.send_quiet_gym_alert(uuid, uuid)` for N-06 (0084); `private.send_class_reminder(uuid, uuid)` for N-07, whose latest definition is in `0181_class_slot_editor_and_cancel.sql` (line 1098), not 0084; `private.engagement_reminder_text(text, integer)` and `private.send_engagement_reminder(uuid)` for N-08 (0191). The dev agent re-greps `create or replace function` and `create function` for each name across `supabase/migrations/` to confirm there is no later definition
**And** the normalisation becomes `fr`, `ar`, else `en` (still case-insensitive, still exact on the two letters, so any other value stays English) and each function gets an Arabic title and body for each code from the owner-approved Arabic text; no other behaviour changes: the gym-status guard of 0194, the dispatch and delivery bookkeeping, the history row (the title and body as rendered in the member's language at send time; older rows are not rewritten), the Expo push call and the payload are copied as they are.

**3. N-08 and its six plural forms.**
**Given** `engagement_reminder_text` picks the English or French body by `p_needed = 1` and replaces `{{count}}` with the number as Latin digits
**When** the Arabic branch is added
**Then** it chooses the Arabic body by the Arabic plural rule on `p_needed` (1 one; 2 two; a remainder of 3 to 10 after dividing by 100 few; 11 to 99 many; otherwise other; 0 zero for completeness), the six strings being `n08.weekly.body_zero` to `body_other` in `ar.json` byte for byte
**And** `lib/streakReminder.drift.test.ts` is extended so the new migration's literals equal `ar.json` `n08.weekly.*` (title and six bodies) and nothing else readable appears, and the existing English and French assertions against `0191_streak_reminder_n08.sql` still pass.

**4. Server conventions (the repo's deploy rules, named).**
**Given** the migration conventions in the additional requirements
**When** the file is written
**Then** it has the header comment (rationale, rollback pointer), `set local lock_timeout`, no `LOCK TABLE`, `revoke execute ... from public, anon` and `grant execute ... to service_role` restated for every re-created function (and the 0191 revoke list for `engagement_reminder_text` and `send_engagement_reminder`), a matching `scripts/rollback-NNNN-arabic-notification-text.sql` that restores the previous bodies, and it passes `pnpm run check:migrations` and `pnpm run check:credentials-id`
**And** it is proved on the local database first inside a rolled-back transaction, then through `bash scripts/ci-local.sh --only pgtap` (serial, pristine local database), and by a from-scratch replay (`supabase db reset`, CLI 2.109.0) because the CI rls-tests job replays every migration and ci-local does not (the 0180 incident).

**5. pgTAP cases.**
**Given** the files listed above
**When** they are extended
**Then** each code's rendered title and body for a member whose `preferred_language` is `ar` is pinned (N-01 to N-08, including N-08 for 1, 2, 3, 11 and 100 visits needed), a member with `de` still gets English, French is unchanged, the history row holds the Arabic text, and the negative files show `anon` and `authenticated` still cannot execute any of the six sender functions
**And** the guard of 0194 is proved for Arabic: an Arabic-speaking member of a suspended or deactivated gym still gets nothing and no history row.

**6. Deploy: described, never run from the story.**
**Given** the repo's production rules
**When** the story ends
**Then** the decisions entry carries the owner's steps and none is executed: recheck the production head in `sprint-status.yaml`; `bash scripts/deploy-readiness.sh NNNN` (read-only, all PASS; the `prod_psql` and Vercel CLI warnings are the known ones); `bash scripts/deploy-migration.sh NNNN`, which refuses without a green `db-backup` run under 30 minutes old (writes the dump to R2) and checks the ledger head is exactly the previous version; read-only verification afterwards (anon cannot execute, grants intact). No edge function changes (AD-25); the order is migration, then the master PR, then the mobile build, so Arabic pushes exist before the Arabic build can write `ar`
**And** the Arabic strings in the migration are the owner-approved text; if they are still a draft, the migration is not applied to production and the decisions entry and `sprint-status.yaml` say so.

**7. Notifications history screen.**
**Given** MA-25 shows the stored title and body
**When** an Arabic row is shown
**Then** no client change is needed (server text as stored), and the Arabic layout of the row (time at the end edge, unread dot at the start, first-strong direction of the stored text) belongs to the Notifications story 36.12; this story lists it there.

**Proof.** The extended pgTAP files, the extended `streakReminder.drift.test.ts`, `check:migrations`, `check:credentials-id`, `check:i18n`, `bash scripts/ci-local.sh --only pgtap`, the from-scratch replay, typecheck. **Device check (owner, after the owner applies the migration to a non-production database or the local one):** with an Arabic account, trigger each notification type from the QA kits (expiry notices, a payment confirmation, a class reminder, the streak reminder) and read the push on the lock screen on iOS and Android: Arabic text in the right order, Latin gym name and amounts not scrambled, Western digits; the in-app Notifications screen shows the same Arabic text.

## Epic 34: Daily path: Home, Check In, tabs and launch

The screens a member opens every day (the launch, the tab bar, Home and Check In) look and feel like a product of its own, in both themes and three languages. Home leads with one hero module whose largest element is the member's state (streak weeks, days left or a status headline) and one next action. Check In is a dark, full-bleed scanner whose result overlays use the platform status palette. Check-in, including the offline path, behaves exactly as before; only its presentation, its accessibility announcements and one screen-reader timing rule (named in 34.8) change.

**FRs covered:** FR-256 (Home and Check In), FR-257 (Home, Check In), FR-261 (gym identity on Home), FR-265 (tab icons), FR-267, FR-268.
**NFRs addressed:** NFR-030, NFR-031, NFR-032 (Home and Check In measured against the 32.1 baseline; the gate is 38.6), NFR-033, NFR-034 (theme and language change never break these screens).
**UX-DRs covered:** UX-DR5, UX-DR7, UX-DR8, UX-DR9, UX-DR10, UX-DR12, UX-DR25, UX-DR26, UX-DR29, UX-DR30, UX-DR32, UX-DR34, UX-DR35, UX-DR36, UX-DR37, UX-DR39, UX-DR40, UX-DR41, UX-DR45, UX-DR56, UX-DR58, UX-DR59, UX-DR60, UX-DR62, UX-DR63, UX-DR64, UX-DR67, UX-DR68, UX-DR74, UX-DR78, UX-DR80, UX-DR83, UX-DR86, UX-DR89, UX-DR91, UX-DR92, UX-DR93, UX-DR94, UX-DR95, UX-DR96, UX-DR97, UX-DR99, UX-DR100, UX-DR101, UX-DR102, UX-DR103, UX-DR104, UX-DR105, UX-DR118, UX-DR119, UX-DR120, UX-DR121, UX-DR140, UX-DR141, UX-DR142, UX-DR143, UX-DR144, UX-DR145, UX-DR146, UX-DR148, UX-DR149, UX-DR154, UX-DR155, UX-DR156, UX-DR157, UX-DR158, UX-DR159, UX-DR160, UX-DR161, UX-DR163, UX-DR164, UX-DR168, UX-DR169, UX-DR177, UX-DR179, UX-DR180, UX-DR184, UX-DR185, UX-DR190, UX-DR106
**Logic changes carried:** none of the 11 accepted items. Two narrow behaviours follow the spines' accessibility rows and are named in their stories: the success overlay does not auto-dismiss at 2.5 s while a screen reader is on (34.8), and Home keeps a last-updated time for its inline "Refresh" row (34.5).
**Depends on:** Epic 32 (tokens and `useTheme`, theme store, gym accent roles `accent-fill`/`accent-text`/`on-accent`, the Phosphor icon set, the shared components of Stories 32.9 to 32.11: buttons, focus ring, status chip, banner, toast, skeleton, error face, empty state, refresh row, list row, section header, stat numeral, avatar, gym logo, bottom sheet, back control; the motion, count-up, pulse and announcement helpers of 32.8), Epic 33 (Arabic catalogue and key parity from 33.4 and 33.5, logical-layout rules and the mirrored-icon map from 33.11, `formatFcfa`, the date and time patterns and `lib/bidi.ts` from 33.3, the layout-direction reader `lib/direction.ts` from 33.7, the native RTL configuration in `app.json` from 33.7).

**Native build note (applies to 34.1 and 34.2).** The tab bar icons and appearance, the app icon and the splash are native assets: they change `app.json` and the bundled image set and are only judged on a native build, not in Expo Go. They ride in the same native build as Epic 33's RTL configuration (NFR-035: one native build, staged store rollout, previous build as rollback). There is no OTA channel (`apps/mobile` has no `expo-updates`), so none of these changes can be fixed after release without a new store build.

**Verified in the repo while writing these stories** (paths under `apps/mobile`):
- `src/app/(tabs)/index.tsx` is 981 lines; `src/app/(tabs)/checkin.tsx` is 738 lines; `src/components/app-tabs.tsx` is 56 lines (it also has a starter web variant, `app-tabs.web.tsx`, 111 lines).
- `lib/weeklyRing.source.test.ts` reads `app/(tabs)/index.tsx` as text and asserts: it contains `useHomeEngagement(` and `useFocusToast()`, it contains `loadEngagementForHome(` exactly once, it never contains `consumePendingToast`, `getMyVisitDays`, `openEngagement` or `getMyEngagement`, and it holds no literal sentence. Any extraction of Home must keep these rules true on the new files (see 34.3).
- The existing app icon, Icon Composer bundle (`assets/expo.icon`), Android adaptive icon layers and `assets/images/splash-icon.png` already carry the GymOS bar-glyph mark (story 15.1). The splash PNG is only 228 x 133 px at `imageWidth` 76, so it cannot be drawn at the spine's 96 pt width on a 3x screen without a larger export.
- `components/animated-icon.tsx` (`AnimatedSplashOverlay`) is what hides the native splash today (it calls `SplashScreen.hideAsync()` on first layout and plays a 600 ms elastic keyframe), while `RootNavigator` in `src/app/_layout.tsx` returns `null` until `useSession().isLoading` is false and Barlow has loaded.
- `hooks/use-session.tsx` returns early with no committed state when the gym-status or member lookup fails (lines 62 to 140), so with a stored session and no network the guard may route to onboarding, not Home. This is the "offline cold launch" item in the unverified list (34.2).
- Existing offline-path proof: `services/checkin.test.ts` (`recordCheckIn`, `syncPendingCheckIns`: denial persisted before the queue row is deleted, cached context fallback), `lib/sessionState.test.ts` and `lib/sessionState.cover.test.ts` (`shouldShowOfflineVerify`, `resolveRefusal`, denial collapse). `lib/offline-sync-context.tsx` and `lib/sqlite.ts` have no test file.
- The French catalogue's `checkin.title` is "Enregistrement" (14 characters); the tab label budget is 8 Latin characters (34.1).

---

### Story 34.1: Native tab bar with its own icons

As a member,
I want a tab bar with clear icons and labels in my language that stay readable in light and dark and with any gym colour,
So that I always know where I am and can reach Home, Check In, Classes, Streak and Profile in one tap.

*Delivers FR-265, FR-268, NFR-031, UX-DR29, UX-DR30, UX-DR32, UX-DR34, UX-DR62, UX-DR92, UX-DR93, UX-DR94, UX-DR95, UX-DR96, UX-DR100, UX-DR179, UX-DR190. Files: `apps/mobile/src/components/app-tabs.tsx`, `apps/mobile/src/components/app-tabs.web.tsx`, `apps/mobile/src/app/(tabs)/_layout.tsx` (read only, mounting stays), `apps/mobile/src/locales/en.json`, `fr.json`, `ar.json`, `apps/mobile/assets/images/tabIcons/` (replace the starter `home*.png` and `explore*.png` with ten new template pairs), new `apps/mobile/src/lib/tabBarStyle.ts` and `tabBarStyle.test.ts`, `docs/decisions.md`.*

**Acceptance Criteria:**

**Given** FR-268 requires the tab-bar decision to be logged before any tab bar work, and `docs/decisions.md` has no entry about the native tab bar today
**When** the story starts
**Then** a dated entry (newest first) records: the OS native tab bar via `expo-router/unstable-native-tabs` is kept, no custom shape, no raised centre button, no per-tab React components, five tabs only, Streak never hidden, no status dot or badge ships
**And** line citations elsewhere in `decisions.md` are rechecked after the entry is added (they rot when an entry is added at the top).

**Given** the spec's tab list (UX-DR92, UX-DR93) and the Phosphor set chosen in 32.7
**When** `app-tabs.tsx` is changed
**Then** it declares exactly five triggers in this order: `index` (Home, `house`), `checkin` (Check In, `scan`), `classes` (Classes, `calendar-blank`), `streak` (Streak, `flame`), `profile` (Profile, `user`)
**And** each trigger takes `NativeTabs.Trigger.Icon src={{ default: <Regular png>, selected: <Fill png> }}` with `renderingMode="template"`, and an `accessibilityLabel` equal to its label
**And** the ten images are exported from the same Phosphor package as the in-app icons (Regular and Fill, 24 pt at 1x, 2x, 3x), committed under `assets/images/tabIcons/`, and no SF Symbol (`sf=`) or Material symbol (`md=`) remains in the file (UX-DR34: the reconciled decision is PNG template images on both platforms; Android drawables only if the PNG route fails on a device, and then the decision is recorded in `decisions.md`)
**And** the old `home.png`, `explore.png` and their `@2x`/`@3x` files are deleted once no file references them (a repo search for `explore.png` and `tabIcons/home` returns nothing), which delivers the tab-icon part of UX-DR36
**And** `/history` is still reachable as a pushed route from Profile and Home, is not a tab, and the bar shows no badge or dot.

**Given** labels must come from the catalogs (UX-DR93, UX-DR179)
**When** the labels are wired
**Then** `Home`, `Check In`, `Classes` and `Profile` no longer appear as English literals in `app-tabs.tsx` or `app-tabs.web.tsx`; new keys `tabs.home`, `tabs.checkIn`, `tabs.classes`, `tabs.profile` exist in `en.json`, `fr.json` and `ar.json`, and the Streak label keeps `engage.streak.tab`
**And** the label budget is 8 Latin or 7 Arabic characters: the French Check In label cannot reuse `checkin.title` ("Enregistrement", 14 characters), so `tabs.checkIn` in French is "Check-in" `[ASSUMPTION: the French word is confirmed by the owner on a device at 200% font scale on a 360 dp Android bar]`, with "Accueil", "Cours", "Série", "Profil" for the others
**And** the Arabic labels are drafts for the native reader named in Epic 33 and are checked for the 7-character budget
**And** `pnpm run check:i18n` passes.

**Given** the `tab-bar` tokens (UX-DR62, UX-DR94) and the gym accent roles from Epic 32
**When** the bar is styled
**Then** the bar background is `{colors.surface}`, opaque, with no blur (iOS `blurEffect` not set to a translucent value, `minimizeBehavior` not used) `[ASSUMPTION: iOS 26 lets the bar stay opaque; if it cannot, the owner is told the contrast figures hold only for the opaque case]`
**And** unselected icon and label are `{colors.text-secondary}`; label style is `tab-label`, not uppercase
**And** on iOS the selected icon is `accent-fill` and the selected label `accent-text`; if the native bar accepts only one selected tint, both use `accent-text`
**And** on Android the indicator pill is `accent-fill`, the selected icon `on-accent`, the selected label `accent-text`, and `labelVisibilityMode` shows all five labels
**And** the colours are computed by a pure function `resolveTabBarStyle(...)` in `lib/tabBarStyle.ts` that takes the active theme tokens and the adjusted accent roles and returns the props `app-tabs.tsx` spreads, so no hex literal appears in the component.

**Given** the contrast figures in UX-DR62 and NFR-031
**When** `lib/tabBarStyle.test.ts` runs
**Then** for the platform accent and the ten fixture gym colours from 32.6, in both themes, it asserts label text on `{colors.surface}` is at least 4.5:1, icon and indicator at least 3:1, and Android icon on indicator at least 4.5:1, using the Epic 32 contrast function and adjustment
**And** it asserts the function returns no value for a role the bar cannot take (no badge colours, since no badge ships).

**Given** theme, language and gym accent can change while the app is open (NFR-034)
**When** the member changes the theme or language in Profile
**Then** the bar redraws with the new surface, tints and labels without the active tab changing and without remounting the navigator
**And** the bar is only on the five tabs: it does not show on onboarding, gates, modals, pushed routes or the celebration (UX-DR95, unchanged routing), and the screen frame still reserves the bottom inset through `BottomTabInset`.

**Given** the tab bar is judged only on a native build
**When** the owner checks the device build
**Then** the device check covers, in Dark and Light and in English, French and Arabic: all five icons and labels visible and not clipped at 200% font scale on a 360 dp Android phone; the selected tab shows the Fill icon (UX-DR93 asks to verify on both platforms whether the Fill swap and a separate label tint are possible: the result is written into the `decisions.md` entry); the bar mirrors in Arabic; re-tapping the active tab scrolls its content to the top on iOS and Android (UX-DR95: verify, do not build a workaround if Android does not, record it); tab changes use the native transition, no custom transition is added (UX-DR100)
**And** the proof in the repo is `lib/tabBarStyle.test.ts`, `pnpm run typecheck`, `pnpm --filter @gymos/mobile test` (all 39 existing files still pass) and `pnpm run check:i18n`.

---

### Story 34.2: Branded launch: splash, app icon and the resolve cross-fade

As a member,
I want the app to open on the GymOS mark and move straight into my screen with no blank frame,
So that the first second feels intentional.

*Delivers FR-267, UX-DR35, UX-DR36, UX-DR37, UX-DR89, UX-DR97, UX-DR99, UX-DR101, UX-DR103, UX-DR149. Files: `apps/mobile/app.json`, `apps/mobile/assets/images/splash-icon.png`, `apps/mobile/assets/images/icon.png`, `apps/mobile/assets/expo.icon/icon.json`, `apps/mobile/assets/images/android-icon-foreground.png`, `android-icon-background.png`, `android-icon-monochrome.png`, `apps/mobile/src/app/_layout.tsx`, `apps/mobile/src/components/animated-icon.tsx` (removed here; its web variant and stylesheet were removed in 32.12), new `apps/mobile/src/components/LaunchOverlay.tsx`, `apps/mobile/src/hooks/use-session.tsx` (read only).*

**Acceptance Criteria:**

**Given** the spine's launch (UX-DR37, UX-DR89) and that the icon surfaces and splash already carry the GymOS mark from story 15.1
**When** the assets are checked and updated
**Then** the splash is the existing GymOS bar-glyph on `background-dark` (`#0A0F17`) in both themes (no themed split), no gym branding, drawn 96 pt wide: `expo-splash-screen` `imageWidth` in `app.json` goes from 76 to 96 and `splash-icon.png` is re-exported from the 1024 px source mark (`assets/expo.icon/Assets/gymos-mark.png`) at no less than 288 px wide so it is sharp at 3x (today it is 228 px)
**And** the mark artwork is unchanged (gold bars and white G as today) `[ASSUMPTION: the spec calls it "platform-accent"; the owner confirms on a device that the two-colour mark is what they want, or supplies a single-colour vector]`
**And** the app icon is the same mark on `brand-navy` (`#1B2A41`): `icon.png`, `expo.icon/icon.json` fill and the three Android layers with `android.adaptiveIcon.backgroundColor` `#1B2A41` are checked against that and changed only if they differ
**And** the artwork is a vector or a 1024 px PNG for the owner to approve before the native build is cut.

**Given** `AnimatedSplashOverlay` plays a 600 ms elastic keyframe and hides the native splash on first layout, while the root guard still returns `null`
**When** it is replaced by `LaunchOverlay`
**Then** `LaunchOverlay` draws the same mark at the same size and position on `background-dark`, is mounted at the root exactly where `AnimatedSplashOverlay` is today, calls `SplashScreen.hideAsync()` on its first layout (the native splash and the overlay show the same frame), and stays until `RootNavigator` reports resolved
**And** "resolved" is the condition the guard already uses to stop returning `null`: `useSession().isLoading` is false and Barlow (and, when Epic 33 loads it, the Arabic font) is loaded or failed; no new loading condition is added and `use-session.tsx` is not edited
**And** on resolve the overlay cross-fades out in `duration-base` (280 ms) with `ease-exit`, with no scale, spring or elastic motion; with reduce motion on it fades in `duration-quick` (180 ms), using `useReduceMotion()` from `hooks/use-reduce-motion.ts` (Story 32.8)
**And** if resolving takes longer than about 2 s nothing is added: no spinner, no text
**And** the last of the starter animation code is removed: `animated-icon.tsx` (what Story 32.12 left of it, `AnimatedSplashOverlay`); `animated-icon.web.tsx`, `animated-icon.module.css`, `logo-glow.png` and `expo-logo.png` were already deleted by Story 32.12 and are not touched again (a repo search for `AnimatedSplashOverlay`, `logo-glow` and `expo-logo` returns nothing).

**Given** gate precedence is frozen (UX-DR97: no session, then suspended, then awaiting registration, then onboarding, then tabs)
**When** the root layout is edited
**Then** only the overlay import and its mount line change in `_layout.tsx`; the `Stack.Protected` guards, `showSuspended`, `showAwaiting`, `isFullyOnboarded`, the early `return null` condition, the language sync effect and the push registration effect are byte-identical (the diff is shown in the story's review notes)
**And** the status bar, navigation theme and theme provider wiring that Stories 32.4 and 32.5 changed are not touched here.

**Given** UX-DR149 assumes an offline cold launch with a stored session lands on Home with an offline banner, and UX-DR99 assumes an expired session redirects to MA-01 with a banner, and both are listed as unverified existing behaviour
**When** the dev agent reads `use-session.tsx` and the root guard first
**Then** the agent records in the story notes what the code does: for offline cold launch, a failed gym-status or member lookup returns `null` without committing state, so `isOnboarded` stays false and a member with a stored session may be routed to onboarding; for session expiry, no `session expired` string or redirect exists in `apps/mobile/src`
**And** the agent confirms the offline case on a device (airplane mode, force-quit, reopen) and, if it does not land on Home, does not build it: the item is added to `_bmad-output/implementation-artifacts/deferred-work.md` as follow-up with the observed behaviour, and the same for the session-expired banner
**And** the story adds no change to session, onboarding or auth logic.

**Given** the launch is native and judged on a device
**When** the owner reviews the build
**Then** the device check covers cold launch on a light-theme phone and a dark-theme phone (a dark splash then a cross-fade into the light Home is expected, UX-DR37), on iOS and Android, in English, French and Arabic: no blank frame between the native splash and the overlay, no jump in mark size or position, no flash of the onboarding screen for a returning member, the new icon on the home screen and in the app switcher
**And** this story is part of the same native build as 34.1 and Epic 33's RTL configuration, and `npx expo prebuild --no-install --platform android` completes without error (then the generated `android/` folder is removed, as in story 15.1)
**And** the proof in the repo is typecheck, `pnpm --filter @gymos/mobile test` (all existing files pass), and a source-reading test `lib/launchOverlay.source.test.ts` asserting `_layout.tsx` still contains the three `Stack.Protected` guards in the same order and does not contain `AnimatedSplashOverlay`.

---

### Story 34.3: Home: separate presentation from logic

As a developer-facing role (the app's maintainers),
I want Home's data loading, state rules and presentation in separate files,
So that the Home redesign can change how it looks without touching how it loads or decides.

*Delivers FR-257, NFR-030, MA-09 (no visual change). Files: `apps/mobile/src/app/(tabs)/index.tsx` (981 lines today), new `apps/mobile/src/hooks/use-home-data.ts`, new `apps/mobile/src/lib/homeView.ts` and `homeView.test.ts`, new `apps/mobile/src/components/home/` (`HomeHeader.tsx`, `HomeOfflineBanner.tsx`, `HomeDenialNotice.tsx`, `HomeStatusCard.tsx`, `HomeOccupancyPill.tsx`, `HomeQuickActions.tsx`, `HomeWorkoutSection.tsx`, `HomeUpcomingClasses.tsx`, `HomeRecentActivity.tsx`, `HomeLoadError.tsx`, `HomeToast.tsx`), `apps/mobile/src/lib/weeklyRing.source.test.ts`.*

**Acceptance Criteria:**

**Given** `index.tsx` mixes about 330 lines of loading (`loadHome`), the state rules and the JSX
**When** the logic is moved
**Then** `hooks/use-home-data.ts` (`useHomeData`) holds, moved without edits to their behaviour: `loadHome` with its `requestIdRef` and `isCurrent()` guard, `hasLoadedOnceRef` and `markLoadedOnce`, the first-load-only `loading` flag, the trust-critical `setLoadError(true)` on a failed subscription read even after the first load, the detached best-effort reads (charging, guest sessions, recent activity, occupancy via `getOccupancyBand`, rewards via `getOwnLoyalty`, `getGymTaraMoneyConnectionStatus`, `listMyClassBookings` via `upcomingClassesForHome`, the workout plan name, `getUnreadNotificationCount`), `handleRefresh`, and the `useFocusEffect` refetch
**And** `useHomeData` is the only place that calls `useHomeEngagement(...)` and `useHomeCelebration(...)` and the only place that calls `loadEngagementForHome(` and `loadCelebrationForHome(`, once each, inside `loadHome`, so both hooks stay mounted for the life of Home and `homeReadyForCelebration` still receives `{ loading, loadError, subscriptionStatus }`
**And** no query, filter, order, limit or error branch is added, removed or reordered (in particular the subscription read still does not filter `.eq('status', 'active')`).

**Given** the pure rules are inline today
**When** they are moved to `lib/homeView.ts`
**Then** it exports `parseDateOnly`, `formatDateOnly`, `formatCheckInTimestamp`, `daysUntil` (with its `Math.round` DST rule), `resolveBadgeStatus` (no active plan, then status, else `no_plan`), `deriveHomeActions` (returns `showRenewCta` for `expiring_soon`, `grace_period`, `expired`; `showCheckInAction` for every status except `expired`; `showSessionPay` from `isChargedMember`, `taraMoneyConnected`, `resolveRefusal(...) === 'session_required'` and the sessions line having no cover and no usable session), `eligibleDayCount` (only for `expiring_soon` and `grace_period` and only above 0), and `mergeRecentActivity` (check-ins plus payments passed through `isHomeActivityPayment`, sorted newest first, capped at `RECENT_ACTIVITY_LIMIT` 3), plus the constants `RECENT_ACTIVITY_LIMIT` and `UPCOMING_CLASSES_LIMIT` (2)
**And** `lib/homeView.test.ts` is written first, against the behaviour of today's inline code (characterisation), and passes before and after the move: every status times Tara connected or not for the action flags; `daysUntil` across a DST change; `eligibleDayCount` null at 0 and below; `mergeRecentActivity` ordering, cap and the exclusion of an unconfirmed session payment.

**Given** the presentation is inline
**When** the JSX is split
**Then** the components listed under Files take props only: strings already built, booleans and callbacks; they import no `supabase`, no `services/*`, no `useOfflineSync`, no `useFocusEffect`, and hold no business rule (no status or date logic, no `new Date`, no `toLocale*`)
**And** `index.tsx` becomes composition only: it calls `useHomeData`, `useFocusToast()` (kept in this file), `useEngagementGate()`, builds the streak line with `buildHomeStreakLine`, and renders the components; it is under about 250 lines
**And** `HomeStreakLine` and `RewardsCard` are reused unchanged (the rewards headline record-then-show effects in `RewardsCard` stay where they are).

**Given** `lib/weeklyRing.source.test.ts` reads `app/(tabs)/index.tsx` as text
**When** the extraction is done
**Then** the only edits to that test file are: the new `components/home/*.tsx` files and `hooks/use-home-data.ts` are appended to `SCREEN_FILES` (so the "no literal sentence" and "no date library" rules now cover them; `lib/homeView.ts` is not added because it legitimately builds dates), and the two assertions that read `useHomeEngagement(` and `loadEngagementForHome(` exactly once are retargeted from `index.tsx` to `hooks/use-home-data.ts`
**And** no assertion is weakened or deleted, `index.tsx` still contains `useFocusToast()` and never contains `consumePendingToast`, `getMyVisitDays`, `openEngagement` or `getMyEngagement`, and the diff of the test file shows nothing else.

**Given** behaviour parity is the point of the story (NFR-030)
**When** the story is verified
**Then** the existing suites that touch Home pass before and after unchanged: `lib/sessionState.test.ts`, `lib/sessionState.cover.test.ts`, `lib/homeStreakLine.test.ts`, `lib/celebrationView.test.ts`, `lib/weeklyRing.test.ts`, `lib/weeklyRing.source.test.ts` (with the edits above), `lib/rewards.test.ts`, `lib/classBookings.test.ts`, `lib/pendingToast.test.ts`, `lib/engagementGate.test.ts`, `services/loyalty.test.ts`, `services/loyaltySeen.test.ts`, `services/payments.test.ts`, `services/checkin.test.ts`
**And** `pnpm run typecheck`, `pnpm --filter @gymos/mobile test` and `pnpm --filter @gymos/mobile lint` (run by hand if the gate is not yet wired) pass, and the Home component count and file sizes are recorded in the story notes.

**Given** nothing may look or act differently
**When** the owner opens Home on a device
**Then** the device check is: Home looks the same as before in the current dark theme for an Active, an Expiring, a Grace, an Expired, a No-plan and a Guest member (QA kits `scripts/epic19-qa/state.mjs expired|none|paid|used`, and the Epic 30 and 31 personas for streak), pull to refresh works, returning to the tab refetches, the bell opens notifications, the offline pending banner shows after an airplane-mode check-in, and the celebration still appears about 600 ms after Home paints when a milestone is due.

---

### Story 34.4: Home redesign: header, gym identity and the hero module (MA-09)

As a member,
I want Home to lead with who my gym is and one hero showing my state and my next action,
So that I see what matters and can act without scrolling.

*Delivers FR-256, FR-261, NFR-030, NFR-031, UX-DR5, UX-DR7, UX-DR8, UX-DR25, UX-DR26, UX-DR29, UX-DR30, UX-DR32, UX-DR39, UX-DR45, UX-DR56, UX-DR64, UX-DR67, UX-DR74, UX-DR83, UX-DR86, UX-DR91, UX-DR101, UX-DR103, UX-DR104, UX-DR118, UX-DR119, UX-DR120, UX-DR155, UX-DR156, UX-DR157, UX-DR159, UX-DR168, UX-DR169, UX-DR177, UX-DR180, UX-DR184, UX-DR185, MA-09. Files: `apps/mobile/src/app/(tabs)/index.tsx`, `apps/mobile/src/components/home/HomeHeader.tsx`, `HomeStatusCard.tsx` (replaced by `HomeHero.tsx`), `HomeQuickActions.tsx` (folded into the hero), `HomeOfflineBanner.tsx`, `HomeDenialNotice.tsx`, `apps/mobile/src/components/HomeStreakLine.tsx`, `apps/mobile/src/hooks/use-gym-accent-color.tsx` (branding cache read only, see below), `apps/mobile/src/lib/homeStreakLine.ts` and its test, `apps/mobile/src/lib/homeView.ts`, new `apps/mobile/src/lib/homeHero.ts` and `homeHero.test.ts`, new `apps/mobile/src/lib/homeLayout.ts` and `homeLayout.test.ts`, new components `HomeHero.tsx`, `CountUpNumeral.tsx`, `FrontDeskSheet.tsx`, `BellBadge.tsx`, locale files. Reused from Epic 32 and not rebuilt here: `components/ui/BottomSheet.tsx`, `SheetHeader.tsx`, `Avatar.tsx`, `GymLogo.tsx` (32.11), `StatusChip.tsx`, `Banner.tsx` (32.10).*

**Acceptance Criteria:**

**Given** the dominant element and archetype (UX-DR118, UX-DR39: archetype Hero and stack; dominant is the `hero-module`)
**When** Home is rebuilt on the 34.3 components
**Then** the first block under the header is one `hero-module` (the only one in the app): `{colors.surface-raised}`, `xl` radius with the `hero-notch` (4) on the end-bottom corner (flips in RTL), padding 24, top space 48 (24 when the window is under 700 high, from `lib/homeLayout.ts` `heroTopSpace(height)`, tested at 699 and 700), anatomy in order: status chip, plan name (`body-strong`), one sentence (`body`), the numeral in `hero-numeral` with a `body-small` `{colors.text-secondary}` unit caption, one primary button, at most two quieter text actions
**And** a state with no numeral replaces the numeral with a status headline in `headline` type; the hero never holds a list; no streak numeral is ever drawn at zero or with the engagement gate off, and no "0" is shown
**And** the hero numeral caps at 130% font scale and follows the large-numeral fit rule from 32.3 (UX-DR155).

**Given** the hero states (UX-DR119) and the actions that exist today
**When** `lib/homeHero.ts` builds the hero view model from `deriveHomeActions`, `resolveBadgeStatus`, `eligibleDayCount`, `resolveSessionsLine`, the engagement gate and the Tara flag
**Then** it returns chip tone and word, largest element kind, caption, sentence, primary action and up to two quiet actions, and `lib/homeHero.test.ts` asserts every row: Active with gate on and streak above 0 (success chip, streak weeks numeral, primary Check in, quiet View plan); Active with gate off or no streak (success, days-left numeral or the plan name at `headline`, Check in); Expiring soon (warning, days-left numeral, primary Renew when Mobile Money is connected else Check in, quiet Check in or See front desk, and View plan); Grace (warning chip with a warning icon, headline "You can still check in", primary Renew when connected else See front desk, Check in stays); Expired (danger chip, headline "See front desk to renew" from `home.expiredNote`, primary Renew or See front desk, no Check in); No plan (neutral chip, no-plan headline, Check in); Guest (success "Today covered", neutral "Pay per session", info when none, usable-session numeral with caption "sessions", or headline "Pay per session"; primary "Pay for a session" only with no usable session and Tara connected, else Check in)
**And** every action that exists today is still reachable in its state: Renew (`/renew`), See front desk, Check in (`/checkin`), View plan (`/plan`), Pay for a session (`/pay-session`); when the spine moves one to a quiet text action (for example See front desk for an expiring member without Mobile Money) it is still shown, so nothing is lost; the spine and code differ only in which action is primary, and the code decides which actions exist
**And** the streak numeral decision reuses one predicate: `lib/homeStreakLine.ts` gains `homeStreakNumeral(view, engagement)` (weeks when `view.kind === 'card'`, `view.streak.kind === 'chip'` and weeks at least 1, else null) and `buildHomeStreakLine` is rewritten on top of it, with `lib/homeStreakLine.test.ts` extended so the line and the numeral can never disagree
**And** where the engagement gate is on but there is no active streak, today's "N of goal this week" line stays as one plain divided row opening `/streak` under the hero `[ASSUMPTION: the spine's section list omits it; keeping it avoids losing today's data; the owner confirms on a device]`.

**Given** the status and tone rules (UX-DR5, UX-DR7, UX-DR8, UX-DR56)
**When** chips, sentences and banners are drawn
**Then** the chip is `{components.status-chip}` from Story 32.10 (reused, not rebuilt) with theme-paired `status-*-tint`, `status-*-text`, a 20 pt Phosphor icon and the status word, never colour alone: success `check-circle`, warning `clock` (expiring) or `warning` (grace), danger `x-circle` (the one red rule: expired only), neutral `info`, guest "Today covered" `check-circle`, "Pay per session" `ticket` `[ASSUMPTION: glyph picks outside the spine's table]`
**And** the offline-pending banner (`pendingCheckInCount > 0`: `home.offlineSessionPending` for a charged member, else `home.offlineSyncPending`) and the session-denial notice (`collapsedDenials`, with its "Got it" calling `dismissSessionDenials`, same copy) use `{components.banner}` from Story 32.10 under the title row, warning tone for pending and info tone for the notice, with a visible dismiss only on the notice
**And** a recoverable load error never uses red (UX-DR8).

**Given** gym identity on Home (FR-261, UX-DR184, UX-DR185)
**When** the header is built
**Then** the header shows the shared `GymLogo` of Story 32.11 at 40 (unclipped, `{colors.surface-raised}`, `sm` radius, never recoloured) and the gym name at the start, and the bell with `BellBadge` and the 36 pt `Avatar` at the end (logical `start` and `end`, no `left` or `right`), name wrapping to two lines before ellipsis
**And** the logo and name come from the gym branding cache with no skeleton: Story 32.6 delivered an in-memory cache keyed by `gymId` that holds only the colour (it found no 24 h cache and added none); the same single `gyms` read in `use-gym-accent-color.tsx` is extended to also return `name` and `logo_url` (same RLS policy, no new query), keyed by gym so a member of another gym never sees the previous gym's identity; the previous live read of name and logo inside `loadHome` is removed only if the cache covers the first paint
**And** `BellBadge` is `{colors.inverse-surface}` fill with `{colors.inverse-text}`, at least 20 x 20, on the end-top corner by logical offset, count in `caption` capped at "9+", with the number in the bell's accessibility label (UX-DR83); the bell and avatar hit areas are at least 44 (iOS) and 48 (Android) with 8 between them
**And** the shared `Avatar` of Story 32.11 is used at size 36 (its photo, first-letter and `user` silhouette states are built and tested there, not rebuilt here); it shows no gym mark (Profile adds the mark in Story 36.2); glyphs beside words are hidden from assistive tech.

**Given** the front-desk action today opens an OS `Alert.alert("Renew with cash")`
**When** the See front desk action is pressed
**Then** `FrontDeskSheet` (the front-desk info sheet) opens on the shared `BottomSheet` of Story 32.11, not rebuilt here (UX-DR45: `{colors.surface-raised}`, `xl` top radius, `{colors.scrim}`, grabber labelled "Drag handle", visible Close at the end edge, slides up in `duration-base`, exits in `duration-quick`, focus to the title on open and back to the trigger on close, background hidden from assistive tech, one level only) with the `info` glyph 32, title "See the front desk" (`heading`), the body from the existing `home.seeFrontDeskBody` unchanged, a "Show this at the desk" block with the gym name (and the 40 pt logo when present) and the member's name in `body-strong` with first-strong direction, no payment method named, no member ID, and one secondary "Close"
**And** it opens only from the same triggers as the alert does today (the front-desk action for an expired member, a grace or expiring member without Mobile Money, and a member whose gym has not connected Mobile Money), needs no network, and the old `Alert.alert` call and the `home.seeFrontDeskTitle` ("Renew with cash") key are removed.

**Given** the hero numeral count-up (UX-DR104, UX-DR103)
**When** the numeral first appears
**Then** `CountUpNumeral` (a thin component over `useCountUp` and `countUpValue` from Story 32.8, which are not rewritten) counts to its value once per first appearance in `duration-count-up` (700 ms) by updating one text node (not layout), carries a static `accessibilityLabel` with the final spoken value (for the streak "12 weeks in a row" from the existing `engage.streak.weeks_one/_other` keys; for days left the plural message `home.expiresInDays_*` that Story 33.5 created (one message, not a prefix plus numeral plus suffix)), and shows the final value at once under reduce motion
**And** the old `home.expiresInDaysPrefix`, `expiresInDaysSuffix` and `gracePeriodDaysSuffix` keys were replaced by Story 33.5, and a repo search must show none left in `en.json`, `fr.json` or `ar.json` or in `index.tsx`; and the new hero keys (`home.hero.*`: unit captions, the grace headline, the guest headline) exist in all three catalogs, with `pnpm run check:i18n` passing
**And** no animation runs on cold open beyond the count-up (UX-DR106).

**Given** the cross-cutting rules (UX-DR155, UX-DR156, UX-DR157, UX-DR168, UX-DR169, UX-DR177)
**When** the story is checked in both themes and three languages
**Then** every colour comes from tokens, no hex literal remains in the files this story touches (the `STATUS_ICON_CHIP`, `OCCUPANCY_COLORS` and inline `#4ADE80`/`#F87171` values are gone from Home), dark and light both read correctly with a very pale and a very dark gym colour, and the primary button and streak flame use the gym accent roles only
**And** in English, French and Arabic the layout uses logical start and end, the hero notch and the chevrons mirror, the bell and the check-in flame do not, the numeral uses Western digits, dates use the locale patterns of `lib/localeFormat.ts` (Story 33.3), and gym and plan names use first-strong direction
**And** at 200% font scale (iOS AX2, Android 200% with Display size largest, and a 280 dp width) no essential text is clipped or ellipsised and every action is reachable by scrolling; screen titles and section headers carry the `header` role, the hero primary action is a `button`, and the hero's status chip, sentence and numeral read in that order
**And** the fold rule holds: at 360 x 640 the primary action is visible without scrolling in every member state `[ASSUMPTION: verify on a device; if not, reduce the hero top space or sentence lines, not the action]`.

**Given** parity is required (NFR-030)
**When** the story is verified
**Then** the tests that must keep passing are those named in 34.3 plus `lib/homeView.test.ts`, with the new `lib/homeHero.test.ts`, `lib/homeLayout.test.ts` and the extended `lib/homeStreakLine.test.ts`; `lib/weeklyRing.source.test.ts` still passes with the new component files added to `SCREEN_FILES`
**And** `pnpm run typecheck`, `pnpm --filter @gymos/mobile test`, `pnpm --filter @gymos/mobile lint` and `pnpm run check:i18n` pass
**And** the device check: the six member states (Active with a streak, Active without, Expiring, Grace, Expired, No plan, Guest with and without a session) in Dark and Light and in English, French and Arabic; a very pale and a very dark gym colour in each theme; Renew versus See front desk by changing the gym's Mobile Money connection; the front-desk info sheet from an expired member; the bell badge with 0, 3 and 12 unread; a returning-gym-switch check that no previous gym name or logo shows.

---

### Story 34.5: Home redesign: the stack below the hero and every state (MA-09)

As a member,
I want the rest of Home (occupancy, sessions, rewards, my workout plan, classes and recent activity) as clean rows, and clear loading, error and offline states,
So that Home is quick to scan and never blank or confusing.

*Delivers FR-256, NFR-030, NFR-031, NFR-032, UX-DR10, UX-DR29, UX-DR30, UX-DR32, UX-DR40, UX-DR41, UX-DR63, UX-DR67, UX-DR68, UX-DR74, UX-DR78, UX-DR80, UX-DR118, UX-DR120, UX-DR140, UX-DR141, UX-DR142, UX-DR143, UX-DR144, UX-DR145, UX-DR146, UX-DR154, UX-DR155, UX-DR156, UX-DR157, UX-DR163, UX-DR168, UX-DR169, UX-DR177, UX-DR190, MA-09. Files: `apps/mobile/src/app/(tabs)/index.tsx`, `apps/mobile/src/components/home/HomeOccupancyPill.tsx` (becomes `HomeOccupancy.tsx`), `HomeWorkoutSection.tsx`, `HomeUpcomingClasses.tsx`, `HomeRecentActivity.tsx`, `HomeLoadError.tsx`, `HomeToast.tsx`, `apps/mobile/src/components/RewardsCard.tsx` (render part only), `apps/mobile/src/components/StampSegments.tsx`, `apps/mobile/src/hooks/use-home-data.ts` (adds `lastUpdatedAt`), `apps/mobile/src/lib/clockTime.ts` (reused), new `OccupancyMeter.tsx`, `SessionChip.tsx`, `LoyaltyProgress.tsx`, `HomeSkeleton.tsx` (the shared `ui/ListRow.tsx`, `SectionHeader.tsx` and `RefreshRow.tsx` are Stories 32.11 and 32.10 and are reused, not built here), `apps/mobile/src/lib/homeView.ts`, `homeView.test.ts`, locale files.*

**Acceptance Criteria:**

**Given** the section order below the hero (UX-DR118) and that everything below the hero is plain rows or whitespace, never a card
**When** Home is rebuilt
**Then** the order is: occupancy row, the streak-week line where 34.4 keeps it, guest sessions block, rewards block, My workout plan (one row), Upcoming classes (up to 2 rows, "See all" at the end edge opening `/classes?tab=bookings`), Recent activity (up to 3 rows, or the line "No recent activity" when none), each block absent when it has no data, separated by the shared `SectionHeader` of Story 32.11 (its case rule applies as built there) and `section-gap` 32
**And** the shared `ListRow` of Story 32.11 (UX-DR40, reused and not rebuilt: min height 56, inset `screen-margin`, divider `{colors.border}` from the content edge that flips in RTL, `body-strong` title, optional `body-small` meta, trailing `caret-right` that mirrors, pressed = `{colors.surface}`, whole row the tap target, no box and no icon chip) replaces the `Card` plus `ListItem` plus `IconChip` rows; targets are unchanged: workout row to `/workout-plan`, class rows to the section's "See all" route as today (rows themselves are display only today and stay so), check-in rows to `/history`, payment rows to `/history/payment/{id}`
**And** the existing recent-activity strings stay (`home.checkedIn`, `home.paymentRecorded`, `home.sessionPaymentRecorded`) with the amount and currency in a bidi-isolated text node using `formatFcfa` and `isolateLtr` from Story 33.3, and times and dates through the locale patterns of `lib/localeFormat.ts` (Story 33.3, Western digits).

**Given** occupancy is information, not status or progress (UX-DR10, UX-DR63)
**When** `getOccupancyBand` returns a band
**Then** `OccupancyMeter` draws three segments, 8 high, gap 4, round caps, filled `{colors.text-primary}`, empty `{colors.border-strong}`, filling from the start edge (mirrors in RTL): `low` fills one, `medium` two, `busy` three, with the word beside it in `body-small-strong` `{colors.text-primary}`
**And** it is absent when the band is null or the read fails, uses no accent and no traffic-light colour, the segments are hidden from assistive tech and the word is the label
**And** the words come from the existing `home.occupancy.low|medium|busy` ("Not busy", "Moderately busy", "Busy"), not the spine's "quiet, moderate, busy" `[ASSUMPTION: today's catalogue wording is kept so French and Arabic stay consistent; the owner picks on a device]`.

**Given** the guest sessions and rewards blocks (UX-DR67, UX-DR68)
**When** `resolveSessionsLine` and `getOwnLoyalty` provide data
**Then** `SessionChip` (36 min height pill, `body-small-strong`, always with a word) shows paid with a `ticket` glyph on `status-neutral-tint`/`status-neutral-text`, free with a `gift` glyph and the word "Free" on `status-success-tint`/`status-success-text`, dormant on `{colors.surface}` with `{colors.text-secondary}`; the lapse caption (`home.sessions.lapseCaption`) sits under the chips; sessions are not shown for expired or no-plan members, as today; a free session is never listed as a payment
**And** `LoyaltyProgress` shows "n / N" in `stat-numeral` and N segments (height 8, gap 4, up to 12, a continuous bar above 12) in the gym accent as progress, as one accessibility element with the existing label strings (`home.rewards.guestLabel`, `subscriberLabel`), and the freeDays line, free-session rows and footnote keep their text
**And** the effects in `RewardsCard` (`readSeenGrants`, `recordSeenGrants`, the record-then-show headline latch, `buildRewardsView`) are not moved or edited; only the JSX it returns changes, and `lib/rewards.test.ts`, `services/loyalty.test.ts` and `services/loyaltySeen.test.ts` pass unchanged.

**Given** the state list (UX-DR140, UX-DR142, UX-DR143, UX-DR144, UX-DR145, UX-DR146)
**When** each state is built with `{components.skeleton}`, `{components.error-face}`, `{components.empty-state}` and `{components.banner}` from Story 32.10
**Then** first load (`loading && !hasLoadedOnce && !loadError`) shows a `HomeSkeleton` shaped like the hero and the rows (one shared native-driver opacity value, static under reduce motion), replacing today's spinner; later refetches stay silent as today
**And** a failed trust-critical read shows the error face (warning tone, `warning-circle`, `home.errorLoadFailed`, "Try again" calling `loadHome`) and keeps it after a first load, as today; when the phone is offline (`isConnected` false) and nothing was ever loaded, the face adds "You're offline. Check-in still works." with the tab bar kept `[ASSUMPTION: new copy in the spine]`
**And** the best-effort reads that fail silently today (occupancy, rewards, classes, workout plan, unread count) stay silent: no error row appears for them
**And** a suspended gym follows the guard (Home is not shown); until the guard moves the member, the generic error face is what the member sees, with no billing words and no "check your connection" (UX-DR145)
**And** the pending state is the 34.4 banner; "No recent activity" is the empty state for that section.

**Given** a pull to refresh is a gesture (UX-DR163)
**When** the screen is built
**Then** the end of the scroll content has the shared `RefreshRow` of Story 32.10, "Updated {time}. Refresh" (time from `formatClockTime(lastUpdatedAt, language)`; `lastUpdatedAt` is set by `useHomeData` on each successful load and held only in memory) whose press calls the same `handleRefresh`, the scroll view exposes a "Refresh" accessibility action, and `RefreshControl` still works
**And** this adds no request: it reuses `loadHome`, and `hasLoadedOnce` and the request-id guard are unchanged.

**Given** the cross-cutting screen rules and performance (UX-DR154 to UX-DR157, UX-DR168, UX-DR169, UX-DR177, UX-DR190, NFR-032)
**When** the story is checked
**Then** both themes, English, French and Arabic with right-to-left (rows, dividers, chevrons, the occupancy fill and the "See all" action on the logical end), 200% font scale (essential facts wrap, class and plan names ellipsise at two lines, hit areas at least 44 or 48 with 8 between targets), screen-reader roles (section headers `header`, rows `button`, the loyalty block one element, glyphs beside words hidden), and reduced motion are checked, and no hex literal remains in the files touched
**And** the skeleton pulse is one shared value per screen and tab icons stay template images (UX-DR190)
**And** Home's time to content on the mid-range Android on 4G is measured with the 32.1 script and the number is written next to the baseline in the story notes (the gate is 38.6).

**Given** behaviour parity (NFR-030)
**When** the story is verified
**Then** all tests named in 34.3 and 34.4 pass, with new tests in `lib/homeView.test.ts` for any helper added (the last-updated time, the section-presence rules: workout row only when the plan name is not null, upcoming only when there are rows)
**And** `pnpm run typecheck`, `pnpm --filter @gymos/mobile test`, `pnpm --filter @gymos/mobile lint` and `pnpm run check:i18n` pass
**And** the device check: Home for a member with every block present and for a member with none; the loading skeleton on a throttled connection; airplane mode on cold start and after a loaded Home (banner after an offline check-in); pull to refresh and the inline Refresh row; Dark and Light, English, French and Arabic.

---

### Story 34.6: Check In: separate presentation from logic

As a developer-facing role (the app's maintainers),
I want Check In's scan logic and its screens in separate files,
So that the scanner can be restyled without any risk to how a check-in is recorded.

*Delivers FR-257, NFR-030, NFR-033, MA-10 (no visual change). Files: `apps/mobile/src/app/(tabs)/checkin.tsx` (738 lines today), new `apps/mobile/src/hooks/use-checkin-scanner.ts`, new `apps/mobile/src/lib/checkinView.ts` and `checkinView.test.ts`, new `apps/mobile/src/lib/checkinScreen.source.test.ts`, new `apps/mobile/src/components/checkin/` (`CheckInHeader.tsx`, `ScannerViewfinder.tsx`, `CheckInPermissionFace.tsx`, `CheckInOverlay.tsx`).*

**Acceptance Criteria:**

**Given** `checkin.tsx` holds the scan logic and the view together
**When** the logic is moved
**Then** `hooks/use-checkin-scanner.ts` (`useCheckInScanner`) holds, moved without edits to their behaviour: every result flag (`wrongQr`, `networkError`, `gymSuspended`, `alreadyCheckedIn`, `deniedExpired`, `sessionRequired`, `offlineVerify`, `success`, `successOffline`, `successCheckedInAt`), `processingRef` and the debounce in `handleBarcodeScanned`, `handleOfflineScan` and its `shouldShowOfflineVerify(chargingContextRef.current)` branch, `showSuccessOverlay` with `FLASH_DURATION_MS` 300 and `SUCCESS_AUTO_DISMISS_MS` 2500, the 400 ms camera deferral through `requestIdleCallback` and `setCameraReady`, the `cameraSize` and `onLayout` keyed remount (`key` of the rounded size), the permission auto-request and the `AppState` re-request on foreground, the focus reset (`processingRef.current = false` and clearing `deniedExpired`, `sessionRequired`, `offlineVerify` on focus), `NUDGE_DELAY_MS` 15000, the charging-context refresh on focus when connected, and the two haptics (`Haptics.NotificationFeedbackType.Warning` on offline verify, `Error` on session required)
**And** `handlePayNow`, `handleClose` (`router.navigate('/')`) and `handleOpenSettings` (`Linking.openSettings()`) stay in the hook or screen with the same effects, the expired overlay still does not call `resetScanning`, scanning stays QR-only, and no member QR is introduced.

**Given** view-only rules are inline
**When** they are moved to `lib/checkinView.ts`
**Then** it exports `formatCheckInTime` (device-locale short time, `hour: 'numeric', minute: '2-digit'`) and `resolveCheckInOverlay(flags)` which returns the one overlay to draw, with the precedence that today's paint order produces (later in the JSX wins): wrong QR, network error or gym suspended group, then denied expired, then offline verify, then session required, then already checked in, then success, else none
**And** `lib/checkinView.test.ts` is written first against today's behaviour and passes before and after: each flag alone, the precedence when two are set, and the formatter for `en` and `fr` times.

**Given** the presentation is inline
**When** the JSX is split
**Then** `CheckInHeader`, `ScannerViewfinder` (camera container, `onLayout`, four corner brackets, the validating spinner, the instruction line; it takes the `CameraView` as `children` so the camera element and its props stay in the screen), `CheckInPermissionFace` (pending spinner and denied face with Open settings) and `CheckInOverlay` (icon, title, body, buttons, theme from a `tone` prop) take props only and contain no scan logic, no `expo-camera` import, no `expo-haptics` import and no `useOfflineSync`
**And** `checkin.tsx` becomes composition only, calling `useCheckInScanner` and rendering these components, under about 220 lines.

**Given** the frozen behaviour has no component test
**When** the characterisation source test is added
**Then** `lib/checkinScreen.source.test.ts` is written first against `checkin.tsx` and passes, then its paths are pointed at `hooks/use-checkin-scanner.ts` and still pass: it reads the source and asserts the constants 15000, 300 and 2500, the 400 ms `setTimeout` inside `requestIdleCallback`, the `processingRef.current` guard at the top of `handleBarcodeScanned` before any await, the `shouldShowOfflineVerify` call, both haptic types, the `AppState` listener that calls `requestPermission`, `barcodeTypes: ['qr']`, and that `onBarcodeScanned` is `undefined` while a result shows
**And** the new component files are checked for the absence of `services/`, `expo-camera`, `expo-haptics` and `supabase` imports.

**Given** parity (NFR-030, NFR-033)
**When** the story is verified
**Then** the existing suites pass before and after unchanged: `services/checkin.test.ts`, `lib/sessionState.test.ts`, `lib/sessionState.cover.test.ts`, and the full `pnpm --filter @gymos/mobile test` (all 39 files plus the new ones)
**And** `pnpm run typecheck` and `pnpm --filter @gymos/mobile lint` pass, and file sizes before and after are written in the story notes.

**Given** nothing may look or act differently
**When** the owner checks a device
**Then** the device check, in the current dark theme: scan the dashboard Settings QR as an Active member (success, auto-dismiss after 2.5 s), twice (already checked in), a wrong QR (wrong QR), an Expired member (`state.mjs expired`: denied, no rescan), a guest with no session (`state.mjs none`: session required, Pay now only with Tara connected), a suspended gym, deny the camera in OS settings and return (permission face, then it re-requests on foreground), and an airplane-mode scan for a subscriber (success with "Syncing") and for a charged guest (offline verify).

---

### Story 34.7: Check In redesign: scanner, result overlays and the offline path (MA-10)

As a member,
I want a clear dark scanner and unmistakable result screens, including when I have no signal,
So that I can check in at the door in seconds and always know what happened.

*Delivers FR-256, NFR-030, NFR-031, NFR-032, NFR-033, UX-DR5, UX-DR7, UX-DR8, UX-DR9, UX-DR12, UX-DR29, UX-DR30, UX-DR32, UX-DR58, UX-DR59, UX-DR60, UX-DR74, UX-DR91, UX-DR101, UX-DR102, UX-DR103, UX-DR105, UX-DR121, UX-DR140, UX-DR143, UX-DR144, UX-DR145, UX-DR146, UX-DR148, UX-DR154, UX-DR155, UX-DR156, UX-DR168, MA-10. Files: `apps/mobile/src/app/(tabs)/checkin.tsx`, `apps/mobile/src/components/checkin/ScannerViewfinder.tsx`, `CheckInHeader.tsx`, `CheckInPermissionFace.tsx`, `CheckInOverlay.tsx`, new `OverlayButton.tsx`, `apps/mobile/src/lib/checkinView.ts`, `checkinView.test.ts`, `apps/mobile/src/constants/info-status.ts` (removed when unused), `apps/mobile/src/locales/en.json`, `fr.json`, `ar.json`.*

**Acceptance Criteria:**

**Given** the dominant element and archetype (UX-DR121, UX-DR58: archetype Scanner; dominant is the viewfinder)
**When** the screen is rebuilt on the 34.6 components
**Then** `scanner-ground` fills the screen with the full-bleed camera; four corner brackets in `scanner-frame` (arm 32, stroke 3, radius `lg`) mark a 220 x 220 target and straddle the scrim edge; `scanner-scrim` darkens outside the target; one hint line in `scanner-text` and `body` sits 16 pt above the tab bar; scanner tokens do not follow the theme and the camera is never mirrored, in any language
**And** the title row (title at the start, close glyph at the end returning Home through the same `handleClose`) sits on a `scanner-scrim` band in `scanner-text` with a light status bar in both themes (7.00:1 computed), and the close glyph is a Phosphor `x` in a 44 (iOS) or 48 (Android) hit area replacing the `✕` text glyph
**And** the whole camera frame is still decoded (no scan region is set; the 220 pt target is a visual guide only), `barcodeTypes: ['qr']` and `onBarcodeScanned` gating are untouched.

**Given** the motion rules (UX-DR102, UX-DR103)
**When** the brackets animate
**Then** they pulse opacity 1 to 0.6 over `duration-pulse` (1600 ms) for three cycles or 5 s, then hold static, re-armed on each new scanning session (focus, or after a result is dismissed), through `useFinitePulse` from Story 32.8 (not a second implementation) in place of today's infinite `Animated.loop`; under reduce motion (`useReduceMotion()` from Story 32.8) they never animate
**And** the brief "QR detected" flash keeps its 300 ms timing but no longer recolours the brackets with the gym accent (UX-DR58: the validating state is a spinner under the target with no accent flash).

**Given** the result overlays (UX-DR59, UX-DR60, UX-DR9, UX-DR7, UX-DR8)
**When** `CheckInOverlay` draws the overlay chosen by `resolveCheckInOverlay`
**Then** it fills the screen below the title row and above the tab bar (tab bar visible `[ASSUMPTION: confirmed on a device]`), start-aligned from `hero-top`, with a 48 pt Phosphor glyph, the title in `title` type, one `body` line, a time or price in `body-strong` or `heading` where the state has one, and `OverlayButton` pinned 24 pt above the bottom; fills and glyph, title and button colours are the active theme's status `fill` and `on-fill` (the light theme uses the darker fills with white labels), fades in over `duration-base`, and keeps the existing haptics (Warning on offline verify, Error on session required; nothing new, and no haptic on first QR detection, which stays held for the non-visual follow-up)
**And** the mapping is: success (online, offline "syncing", free session used) `status-success-fill`, `check-circle`, auto 2.5 s; already checked in and wrong QR or network `status-warning-fill`, `warning`, stays, "OK" or "Try again"; denied or expired `status-danger-fill`, `x-circle`, "Access denied", "See front desk" (the only red overlay), stays; session required `status-action-fill` (the new action-required violet, never danger and never the old blue `INFO_STATUS.solid`), `ticket`, the price from `sessionPrice`, "Pay now" only when `canPayInApp`, and "See the front desk" as the other action, stays; offline guest "saved, will be verified" `status-info-fill`, `hourglass`, stays; gym suspended `status-neutral-fill`, `pause`, the existing neutral `common.gymSuspended` sentence (verified in the catalogue: "GymOS is temporarily unavailable for this gym", no billing words and no "check your connection"), stays `[ASSUMPTION: glyph picks outside the spine's table, owner confirms]`
**And** `OverlayButton` has the overlay's `on-fill` as background and its `fill` as label, `rounded.control`, min height 52, `button` type, at least 4.56:1 for both pairs in both themes, with default, pressed, focused, disabled states (UX-DR91); the old emoji glyphs (`✓`, `⚠`, `✕`, `🔒`) and the three drifted overlay colours (`#4ADE80`, `#B8860B`, `#B3261E`) are gone, and `constants/info-status.ts` is deleted when Home no longer imports it.

**Given** the permission and validating states (UX-DR148, UX-DR140, UX-DR143)
**When** the camera permission is pending, denied, or a scan is validating
**Then** pending shows a spinner on `scanner-ground`; denied replaces the viewfinder with a `lock-simple` glyph (48) and one `body` sentence in `scanner-text` (existing `checkin.permissionDeniedTitle` and `permissionDeniedBody`, tightened to one sentence only if the catalogue wording allows, else both kept) and "Open settings" as an outline button in `scanner-frame` calling `Linking.openSettings()`; validating shows a spinner under the target
**And** the 15 s "move closer" nudge replaces the hint line (`checkin.scanningTrouble`), and camera hardware failure (`onMountError`) is still not handled (follow-up, not built).

**Given** NFR-033: the offline check-in path must be designed and tested in the new look, in both themes
**When** the phone has no connection (`isConnected` false)
**Then** the camera and decode still work, a `{components.banner}` in warning tone sits under the title row (below it, so the close stays tappable) reading "You're offline. Check-in still works." (new key `checkin.offlineBanner`, `isConnected` is already read by this screen, no new connectivity logic), and an offline scan queues through the unchanged `queueOfflineCheckIn` path
**And** an offline scan by a subscriber shows the success overlay "Checked in", the time and "Syncing" (existing `checkin.checkedInSyncing`), auto-dismiss 2.5 s; an offline scan by a charged guest shows the info-tone hourglass overlay "Check-in saved. Your session will be verified" (existing `checkin.offlineVerifyTitle` and `offlineVerifyBody`), no auto-dismiss, OK, Warning haptic, and it is not green; a queue failure shows the warning "try again" overlay
**And** all of these render correctly in the Dark and Light themes with the same scanner-ground behind them, the banner and overlays using theme-paired status tokens and passing 4.5:1 (text) and 3:1 (UI)
**And** the proof is the existing offline-sync tests unchanged and green (`services/checkin.test.ts`: the offline queue, `syncPendingCheckIns` writing a denial before deleting the queue row, the cached context fallback; `lib/sessionState.test.ts` and `lib/sessionState.cover.test.ts`: `shouldShowOfflineVerify` true only for charged non-expired members), `lib/checkinScreen.source.test.ts` still green on `use-checkin-scanner.ts`, plus an extended `lib/checkinView.test.ts` asserting the offline success and offline verify overlay kinds map to the success and info tones
**And** the device procedure (airplane mode) is: with a subscriber in Dark then Light, turn on airplane mode, open Check In (banner shows), scan the dashboard Settings QR (success "Syncing"), turn airplane mode off and confirm the check-in appears in History and the Home pending banner clears; repeat with a charged guest (`state.mjs paid` and `none`) and confirm the hourglass overlay, then that the sync outcome is correct once back online; repeat in English, French and Arabic.

**Given** the cross-cutting rules (UX-DR154, UX-DR155, UX-DR156, UX-DR168, NFR-032)
**When** the story is checked
**Then** English, French and Arabic with right-to-left (title at the start edge, close at the end, overlays start-aligned, brackets symmetric, the camera never mirrored, Western digits for the time and price, price and time in bidi-isolated nodes through `isolateLtr` and `formatFcfa` from Story 33.3, and the layout-direction reader `isRtlLayout()` from Story 33.7 where a decision needs it), 200% font scale (overlay text and the button wrap and the button stays reachable by scrolling the overlay body; the title row does not clip), hit areas at least 44 or 48, and no hex literal in the files touched
**And** the time from tab press to a live camera on the mid-range Android on 4G is measured with the 32.1 script and written next to the baseline (the gate is 38.6)
**And** the story's own tests are `lib/checkinView.test.ts` and the contrast assertions on the overlay `fill` and `on-fill` pairs (both themes, at least 4.56:1) using the Epic 32 token table, and `pnpm run typecheck`, `pnpm --filter @gymos/mobile test`, `pnpm --filter @gymos/mobile lint` and `pnpm run check:i18n` pass.

---

### Story 34.8: Check In: screen reader announcements, labels, live regions and focus (MA-10)

As a member who uses a screen reader,
I want Check In to tell me when it is scanning, what it found and whether I am checked in,
So that I can use the scanner and know the result without seeing the screen.

*Delivers FR-256, NFR-030, NFR-031, NFR-033, UX-DR105, UX-DR154, UX-DR157, UX-DR158, UX-DR159, UX-DR160, UX-DR161, UX-DR164, MA-10. Files: `apps/mobile/src/app/(tabs)/checkin.tsx`, `apps/mobile/src/hooks/use-checkin-scanner.ts`, `apps/mobile/src/components/checkin/ScannerViewfinder.tsx`, `CheckInOverlay.tsx`, `CheckInPermissionFace.tsx`, `CheckInHeader.tsx`, new `apps/mobile/src/lib/checkinAnnouncements.ts` and `checkinAnnouncements.test.ts`, `apps/mobile/src/lib/checkinView.ts` and its test, `apps/mobile/src/lib/checkinScreen.source.test.ts`, `apps/mobile/src/locales/en.json`, `fr.json`, `ar.json`.*

**Acceptance Criteria:**

**Given** what the spines ship for Check In without sight (UX-DR160) and what exists today (the close button has a label; only the session-required overlay has an assertive alert and only the offline-verify overlay a polite one; the camera container, success, already-in and wrong-QR overlays have no role or label)
**When** labels are added
**Then** the camera container is labelled "Camera. Point your phone at the QR code at the gym entrance."; the permission-denied face and the permission-pending state carry labels; the viewfinder decoration (brackets, scrim) is hidden from assistive tech; the title is a `header`; each overlay is a modal alert (`accessibilityViewIsModal` on iOS, background hidden from TalkBack) whose title is the first focus target; all new strings are keys in `en.json`, `fr.json` and `ar.json` (Arabic as a draft for the native reader) and `pnpm run check:i18n` passes
**And** the instruction line names the front desk as the alternative `[ASSUMPTION: copy, for example "Point at your gym's QR code. No camera? See the front desk."; the owner confirms the wording]`.

**Given** announcements must work on both platforms (UX-DR158)
**When** the scanner state changes
**Then** `lib/checkinAnnouncements.ts` exports a pure `checkinAnnouncement(event)` returning the catalogue key and params (or null) for: scanning started ("Scanning"), the 15 s nudge ("Move closer"), wrong QR ("Code not recognised, try again"), and "Checked in" (with the time and, offline, "Syncing"), the other overlays announcing their own title
**And** the hook announces through `announce` and `focusElement` from `lib/a11y.ts` (Story 32.8, not re-implemented): on iOS they call `AccessibilityInfo.announceForAccessibility` and `setAccessibilityFocus` on the overlay title when an overlay arrives; on Android the same messages are live regions (`accessibilityLiveRegion`: assertive for session required and denied, polite for the others); no announcement fires while no screen reader is on, and none fires repeatedly for the same state
**And** `lib/checkinAnnouncements.test.ts` asserts each event, the English and French keys exist in both catalogs, the time is spoken in the locale's short form with Western digits, and a repeat of the same event returns null.

**Given** UX-DR160 and UX-DR164 say a screen reader must not lose the success result at 2.5 s
**When** a screen reader is on (`AccessibilityInfo.isScreenReaderEnabled()`, read when Check In takes focus and re-read on the `screenReaderChanged` event)
**Then** the success overlay does not auto-dismiss at 2.5 s: it stays until it is tapped (its button or the overlay) or for at least 5 s, whichever the EXPERIENCE row for MA-10 and UX-DR164 give (tap to dismiss, or at least 5 s), and focus moves to its title; the delay comes from a pure `successDismissMs(screenReaderOn)` in `lib/checkinView.ts` returning 2500 when off and 5000 when on, tested at both values
**And** with no screen reader the behaviour is exactly today's (2500 ms, `FLASH_DURATION_MS` 300, debounce, focus reset) and the `lib/checkinScreen.source.test.ts` constant assertions still pass, with the success timer now reading `successDismissMs(...)` and the assertion for 2500 retargeted to that function's default branch only
**And** this is the only change to the frozen overlay timing rules and it is limited to the screen reader case (named in the epic header as a narrow behaviour, not a logic change to guards, queue or debounce).

**Given** haptics "as they exist today" (UX-DR105)
**When** results appear
**Then** the only haptics remain Warning on the offline-verify overlay and Error on the session-required overlay, unchanged and still firing under reduce motion; no haptic is added on first detection, on success or on denial (the tick on detection stays held for the non-visual follow-up)
**And** a source assertion in `lib/checkinScreen.source.test.ts` pins the two haptic call sites and the absence of any other `Haptics.` call in the hook and components.

**Given** the remaining accessibility rules (UX-DR154, UX-DR157, UX-DR161, UX-DR163, NFR-031)
**When** the screen is checked
**Then** every focusable control (close, overlay buttons, Open settings) shows the 2 pt `{colors.text-primary}` focus ring offset 2 pt from the `FocusRing` of Story 32.9 (on the scanner surfaces the ring colour is `scanner-text` so it stays visible on black, 13.35:1 or better), the focus order is title, offline banner, camera label, instruction, then the overlay (modal), in layout direction in RTL, and a hardware keyboard or switch access reaches close and every overlay button
**And** the at-risk or any polite notice is never an `alert`; a result overlay is
**And** there is no non-camera way to check in: this is the recorded exception of UX-DR154 (WCAG 2.1.1) and follow-up item 7, and nothing is built for it
**And** the in-app text is at least 14 (Arabic 15) except the documented exceptions, and overlay and banner text meets 4.5:1 in both themes.

**Given** the offline path with a screen reader (NFR-033)
**When** a subscriber scans with no connection and a screen reader on
**Then** the banner is announced once when the screen takes focus, "Checked in, {time}, Syncing" is announced as the overlay arrives, and the overlay stays at least 5 s or until tapped; a charged guest's hourglass overlay is announced with its title and has no auto-dismiss, as today
**And** the existing offline-sync tests (`services/checkin.test.ts`, `lib/sessionState.test.ts`, `lib/sessionState.cover.test.ts`) and `lib/checkinScreen.source.test.ts` pass unchanged apart from the one retarget named above.

**Given** the proof for a screen reader is on a device
**When** the owner reviews the build
**Then** the device check is: VoiceOver on iOS and TalkBack on Android, in English, French and Arabic, Dark and Light: open Check In (hear the title and the camera label, "Scanning"), wait 15 s ("Move closer"), scan a wrong QR, an Active member's QR (hear "Checked in" and time, the overlay stays), an Expired member's QR (denied overlay announced, focus on its title), a guest with no session (session-required overlay, the price and "Pay now" readable), then repeat offline in airplane mode
**And** the proof in the repo is `lib/checkinAnnouncements.test.ts`, `lib/checkinView.test.ts`, `lib/checkinScreen.source.test.ts`, the existing suites named above, `pnpm run typecheck`, `pnpm --filter @gymos/mobile test`, `pnpm --filter @gymos/mobile lint` and `pnpm run check:i18n`.

## Epic 35: Classes, streak and engagement screens

A member opens Classes and sees the schedule grouped by day under a week strip, opens Streak and sees the weeks-in-a-row numeral large beside the weekly ring, and moves from there to the calendar, the leaderboard, the weekly goal sheet, the badge shelf and the milestone celebration. Each screen has its own structure and one dominant element instead of a stack of identical cards, in both themes and in English, French and Arabic. Every number on these screens (streak weeks, visit days, goal, Shields, rank, visits, badges, milestone, spots left) is the number the app shows today for the same data, and nothing about who can see whom on the leaderboard changes.

**FRs covered:** FR-252, FR-253, FR-254, FR-256, FR-257, FR-258, FR-261, FR-263, FR-264, FR-265, FR-266
**NFRs addressed:** NFR-027 (leaderboard privacy, frozen), NFR-028 (engagement counts, frozen), NFR-030, NFR-031, NFR-032
**UX-DRs covered:** UX-DR19, UX-DR21, UX-DR26, UX-DR31, UX-DR32, UX-DR35 (images 2 and 3 only), UX-DR40, UX-DR41, UX-DR43, UX-DR44, UX-DR45, UX-DR55, UX-DR65, UX-DR66, UX-DR69, UX-DR70, UX-DR71, UX-DR72, UX-DR73, UX-DR75, UX-DR76, UX-DR81, UX-DR85, UX-DR88, UX-DR102, UX-DR103, UX-DR104, UX-DR122, UX-DR123, UX-DR131, UX-DR133, UX-DR134, UX-DR135, UX-DR136, UX-DR140, UX-DR142, UX-DR143, UX-DR144, UX-DR145 (MA-16 only), UX-DR153, UX-DR155, UX-DR156, UX-DR157, UX-DR158, UX-DR159, UX-DR161, UX-DR163, UX-DR168, UX-DR169, UX-DR170, UX-DR171, UX-DR177, UX-DR180, UX-DR17, UX-DR90, UX-DR106, UX-DR167
**Logic changes carried:** none. The new pure view-model fields and helpers in this epic only re-express numbers the app already reads (each has a parity test in its story); none of the 11 accepted logic-change items is delivered here.
**Depends on:** Epic 32 (tokens and both themes, type scale, Phosphor icons, gym accent adjustment, the foundation components of Stories 32.9 and 32.10: buttons including compact and text, chips, switch, segmented control, banner, toast, error face, empty state, skeleton, focus ring, notice card and refresh row, and the structure components of Story 32.11: list row, section header, stat numeral, avatar, back control, bottom sheet and sheet header; the motion, count-up and pulse helpers of 32.8) and Epic 33 (Arabic locale and catalogue, `lib/localeFormat.ts` with the date and time patterns and `formatFcfa` and `lib/bidi.ts` from Story 33.3, the layout-direction reader `isRtlLayout()` in `lib/direction.ts` from Story 33.7, logical layout, `DirectionalIcon` and the mirrored back control from Story 33.11). Epic 34 is not a code dependency, except that Story 35.4 reuses the `CountUpNumeral` of Story 34.4. Ownership rule: every shared piece the spines name (`list-row` UX-DR40, `section-header` UX-DR41, `bottom-sheet` UX-DR45, `back-control` UX-DR81, `notice-card` UX-DR75, the "Updated {time}. Refresh" row of UX-DR163) is built in Epic 32 and only reused here, each story naming the file it reuses; `tile` (UX-DR44) is badge-specific and stays with Story 35.8, its only use.

### Story 35.1: Classes: separate presentation from logic

As a developer maintaining the member app,
I want the Classes screen's loading, booking and cancelling logic in a hook and its presentation in components that only take props,
So that the Classes redesign in the next story never edits booking, cancel or loading logic.

*Delivers FR-257, NFR-030, MA-16 (no visible change). Files: `apps/mobile/src/app/(tabs)/classes/index.tsx` (580 lines today), new `apps/mobile/src/hooks/use-classes.ts`, new `apps/mobile/src/components/ClassesAvailableList.tsx` and `apps/mobile/src/components/ClassesBookingsList.tsx`, `apps/mobile/src/lib/classBookings.ts`, `apps/mobile/src/lib/classBookings.test.ts`, `apps/mobile/src/services/classes.ts` (read only), `apps/mobile/src/services/classes.test.ts` (must keep passing).*

**Acceptance Criteria:**

**Given** `classes/index.tsx` holds, in one file, the two sub-tab state slices, the two request-id guards, the lazy first load, the refresh and retry handlers, the book and cancel handlers, the toast timer and the `?tab=bookings` re-sync (lines 55 to 303 today)
**When** the story is done
**Then** `use-classes.ts` owns all of that and returns the state and handlers the screen needs, with these behaviours unchanged: the inactive sub-tab loads only on first activation; each sub-tab's request-id guard discards an older response; the `tab` route param is re-synced during render (not in an effect); a failed refresh with rows on screen raises the existing `classes.available.refreshError` or `classes.bookings.refreshError` toast and a failed first load with no rows shows the error state; Book is ignored while offline or while another booking is busy; the result mapping is success, `already_booked` (sets the local `optimisticBooked` flag, never a fake booking id), `full` (raises `raceLost`), `gym_suspended` (raises `common.gymSuspended`), `ineligible`, and any other result (raises `bookError`); Cancel goes through the same destructive `Alert.alert` confirm, refetches on `cutoff_passed`, and raises the neutral suspended toast on `gym_suspended`
**And** `index.tsx` is reduced to composition (the hook plus the two list components and the existing segmented control) and is at most 200 lines

**Given** the two new list components
**When** a source-reading test scans them
**Then** they import nothing from `@/services/*`, `@/lib/supabase` or `expo-router`, hold no data fetching and no booking rule, and receive rows, flags and callbacks as props
**And** the test fails if a later edit adds such an import (positive control included, in the style of `lib/weeklyRing.source.test.ts`)

**Given** the local helper `bookRowState` (booked, full, book) and the `AvailableRow` type live inside the screen file
**When** they move to `lib/classBookings.ts` next to `bookingRowState`
**Then** `classBookings.test.ts` gains cases for: booked via `myBookingId`, booked via `optimisticBooked`, full when `bookedCount` is at or above `capacity`, and book otherwise, and the existing cases for `bookingRowState` and `upcomingClassesForHome` are unchanged

**Given** this is an extraction and not a restyle
**When** the diff is reviewed
**Then** no style value, string key, token or layout changes: the screen renders the same rows, the same texts and the same controls as before, and no `MaterialIcons` or hex literal is added or removed in this story
**And** pull to refresh, the `?tab=bookings` deep link from Home, the empty and error states of both sub-tabs and the toast all behave as before

**Given** the proof for this story
**When** the checks run
**Then** every existing mobile test file passes before and after the extraction with no edit to an expected value (the 39 files, including `classBookings.test.ts` and `services/classes.test.ts`), `pnpm --filter @gymos/mobile test` is green, `pnpm run typecheck` is green, `pnpm run check:i18n` is green, and `pnpm --filter @gymos/mobile lint` reports no new finding in the touched files
**And** device check (owner, once at the end of the epic): the Classes tab looks and behaves exactly as before in the default theme in English: book, cancel with confirm, pull to refresh, the Home "Upcoming classes" link landing on My Bookings

### Story 35.2: Classes: day strip, divided rows, bookings and states

As a member,
I want the class schedule grouped by day with a week strip I can tap to jump,
So that I find a class on a given day without scrolling a flat list of identical cards.

*Delivers FR-253, FR-254, FR-256, FR-263, FR-264, FR-265, FR-266 (stock image 3), NFR-030, NFR-031, UX-DR40, UX-DR41, UX-DR55, UX-DR122, UX-DR142, UX-DR145 (MA-16), MA-16. Files: `apps/mobile/src/app/(tabs)/classes/index.tsx`, `apps/mobile/src/components/ClassesAvailableList.tsx`, `apps/mobile/src/components/ClassesBookingsList.tsx`, new `apps/mobile/src/components/DayStrip.tsx`, new `apps/mobile/src/lib/classDayStrip.ts` and `classDayStrip.test.ts`, the shared `components/ui/ListRow.tsx`, `SectionHeader.tsx` (Story 32.11) and `RefreshRow.tsx` (Story 32.10), reused and not built here, `apps/mobile/src/lib/classBookings.ts`, `apps/mobile/src/locales/en.json`, `fr.json` and `ar.json`.*

**Acceptance Criteria:**

**Given** a member opens the Classes tab with the Available sub-tab selected (UX-DR122, archetype "Day strip and divided list")
**When** the schedule has sessions
**Then** the screen shows, top to bottom: the title in `headline`, the segmented control (Available, My bookings), the offline banner when offline, the `day-strip` pinned under the control, then the sessions as divided rows under day headers (`section-header`, relative day plus short date, for example "Today, 28 Nov")
**And** under My bookings the same rows and headers appear without the strip
**And** a class row is a `list-row` at least 72 high with the time at the start in `heading`, the class name in `body-strong`, "coach · spots left" in `body-small`, and at the end the state element: Book as a `button-compact` outline, Booked as a success `status-chip`, Full as a neutral `status-chip`, Cancel as a destructive `button-compact` outline, "Cancellation closed" as `body-small` text, Cancelled as a neutral `status-chip`; there is no card, no icon chip and no border box per row (UX-DR40, UX-DR90)
**And** tapping a row expands its description inline as today, and a gym-authored class name or description that is not essential may ellipsise at two lines while time, coach and spots left never ellipsise (UX-DR26)

**Given** the day strip (UX-DR55)
**When** the member scrolls or taps it
**Then** `lib/classDayStrip.ts` provides pure functions (grouping the rows by the day of `scheduledAt` in the phone's time zone while keeping the server's row order, the Monday-to-Sunday week of a day, the cell list, the jump target for a cell, the selected cell for the section at the top) and `classDayStrip.test.ts` covers each with fixed instants
**And** the strip shows seven cells with Monday first and at the start edge in both directions, each at least 44 wide and 48 high with a short weekday over the date numeral; the selected cell (the day whose section is at the top of the list) is a 36 pt `accent-fill` pill with an `on-accent` numeral; today when not selected has a 2 pt `text-primary` ring; days before today are `text-secondary` (a colour, not opacity) and still tappable
**And** tapping a cell scrolls the list so that day's header is at the top, a day with no sessions scrolls to the next day that has sessions (and does nothing when there is none), the strip re-targets to the week of the top section as the list scrolls, and at 130% font scale and above the cell does not grow
**And** the strip adds no query: it is drawn from the rows `listBookableClassSessions()` already returns

**Given** the states of MA-16 (UX-DR140, UX-DR143, UX-DR144, UX-DR145)
**When** each occurs
**Then** the first load of each sub-tab shows a skeleton shaped like day headers and rows with one shared pulse value and no pulse under reduced motion; a failed load with no rows shows the `error-face` ("Try again" runs the same retry as today) and a failed refresh with rows shows the existing toast, never a red error
**And** offline shows the warning `banner` under the title row, Book and Cancel disabled with their reason in an inline line, and rows already loaded stay
**And** a pending booking or cancellation shows a spinner inside the row's action control with its width locked, and `gym_suspended` shows the neutral `common.gymSuspended` toast
**And** verify in code first: the neutral suspended toast on MA-16 already exists in `classes/index.tsx` (the book and cancel handlers), so it is kept; if a later edit has removed it, record it as follow-up and do not build it
**And** the empty Available state is an `empty-state`, start-aligned, with one sentence and no action; the empty My bookings state is an `empty-state` with a 48 pt Phosphor `calendar-blank` glyph and one secondary action "Browse available"

**Given** FR-266 allows one stock image on this screen (UX-DR35 image 3, the Classes empty state)
**When** this story is built
**Then** the Available empty state has an image slot above the heading (start-aligned, inside the `empty-state` block per EXPERIENCE Component Patterns) that renders the 48 pt glyph variant when no image file is present, and the story ships without any image file
**And** an image is added only after the owner has chosen it and its licence is recorded; the owner approves the image, its duotone treatment in `brand-navy` and its placement on a device before it stays; the empty state must read correctly with and without it, with no layout shift

**Given** both themes and the gym accent (UX-DR180, NFR-031)
**When** the screen is shown in Light and Dark with a pale and a dark gym colour
**Then** every colour comes from a token, the files the story rewrites contain no hex literal and leave the hex-lint allowlist from story 32.2, the accent appears only as the selected day pill and (at most one) filled compact Book action, and status chips use the status palettes with colour, icon and word

**Given** English, French and Arabic with right to left (UX-DR168 to UX-DR171, UX-DR177)
**When** the language is changed
**Then** layout uses `marginStart`, `paddingStart` and logical alignment only (a source-reading test over the files this story touches rejects `left:`, `right:`, `marginLeft`, `paddingLeft`, `textAlign: 'right'`), the strip's first cell is Monday at the start edge, the time is at the start of the row, and the Phosphor `caret` and any directional glyph mirror per UX-DR32
**And** times and dates come from `lib/localeFormat.ts` (Story 33.3: English 12-hour, French and Arabic 24-hour, Latin digits); the relative-day header words are Today and Tomorrow in the three languages `[ASSUMPTION: "Tomorrow" is added next to the spine's "Today" and "Yesterday", because an upcoming schedule needs it]`; coach and spots-left separators and numerals sit in an LTR isolate (`isolateLtr`, Story 33.3); gym-authored class and coach names use first-strong direction
**And** every new catalogue key (spots-left plural with the six Arabic categories, the week-strip labels, the day-header pattern, the refresh row) exists in `en.json`, `fr.json` and `ar.json` with the Arabic marked as a draft for the native reader, and `pnpm run check:i18n` is green

**Given** accessibility (UX-DR155 to UX-DR158, UX-DR161, UX-DR163)
**When** the screen is used at 200% font scale (iOS AX2, Android 200% with Display size largest) and with a screen reader
**Then** rows grow and labels wrap with no clipped or ellipsised essential text, the segmented control stacks into radio rows above 130%, and every action is reachable by scrolling
**And** Book, Cancel and every strip cell have a hit area of at least 44 (iOS) or 48 (Android) with at least 8 between adjacent targets (today's Book and Cancel are about 28 high), the segmented control has role `tab` "1 of 2", day headers have role `header`, each strip cell is a `button` labelled with the full weekday and date and its selected and today state, and the row's expand control exposes its expanded state
**And** the list ends with an "Updated {time}. Refresh" row (the shared `RefreshRow` of Story 32.10, tertiary button) and exposes a "Refresh" accessibility action, so pull to refresh is never the only way; focus shows the 2 pt `text-primary` ring

**Given** behaviour parity (NFR-030)
**When** the same data is loaded
**Then** which rows show, their order, who is Booked, Full or bookable, the Cancel versus "Cancellation closed" versus Cancelled state, and the booking and cancel results are exactly as before; "spots left" equals `capacity` minus `bookedCount` of the same row and a row is Full exactly when `bookedCount` is at or above `capacity`, as today; a guest books free with no price or payment step
**And** the proof is: `classBookings.test.ts` and `services/classes.test.ts` unchanged and green; `classDayStrip.test.ts` (including a test that every row appears in exactly one day group and the row order is unchanged); a source-reading test, `lib/epic35Screens.source.test.ts`, created here for the Epic 35 files (no literal sentence, no physical left or right, no `MaterialIcons` import, no hex literal) and extended by every later story; the Classes presentational files are added to the no-date-arithmetic scan so all date work stays in `lib/classDayStrip.ts`; `pnpm --filter @gymos/mobile test`, `pnpm run typecheck`, `pnpm run check:i18n` and `pnpm --filter @gymos/mobile lint` green
**And** device check (owner): Classes in Light and Dark, English, French and Arabic, with sessions across two weeks, none, offline and a full class; the strip jump and its scroll sync; the empty state with and without the stock image

### Story 35.3: Calendar: month grid, month bar and the visits screen

As a member,
I want a clear month grid of my visit days with the number of visit days as the headline,
So that I see my attendance at a glance and understand each day's state by shape as well as colour.

*Delivers FR-253, FR-254, FR-256, FR-263, FR-264, FR-265, NFR-028 (counts unchanged), NFR-030, NFR-031, UX-DR65, UX-DR76, UX-DR81, UX-DR133, UX-DR102, UX-DR103, UX-DR144 (MA-18), UX-DR163, MA-18 and the calendar block shared with MA-24. Files: `apps/mobile/src/app/calendar.tsx` (83 lines), `apps/mobile/src/components/CalendarPanel.tsx` (212), `CalendarGrid.tsx` (93), `CalendarDayCell.tsx` (151), `AtRiskHint.tsx` (77), new `apps/mobile/src/components/MonthBar.tsx`, the shared `apps/mobile/src/components/ui/BackControl.tsx` (Story 32.11, mirrored arrow from Story 33.11), reused and not built here, new `apps/mobile/src/lib/calendarLayout.ts` and `calendarLayout.test.ts`, `apps/mobile/src/lib/calendarView.ts` (read only except as the AC says), existing `calendarView.test.ts`, `calendarGrid.test.ts`, `services/visitDays.test.ts`.*

**Acceptance Criteria:**

**Given** a member opens Calendar from the Streak tab or Profile (UX-DR133, archetype "Numeral hero")
**When** the month has at least one visit day
**Then** the dominant element is the month's number of visit days at `hero-numeral` with its label under it (for example "visit days in November"), on `background` with no container; an empty month shows the existing empty-month sentence and no numeral, and the numeral is never "0"
**And** below it, in this order: the `month-bar` (previous and next carets at the ends, 44 hit each, mirrored in right to left, month and year in `subheading`, a disabled caret in `text-tertiary` with `accessibilityState` disabled and not an opacity dim), the offline banner when showing a cached month, the plain grid with no card inset 16 from the screen edge, the Monday-first weekday header, the at-risk hint, the legend (cell-state samples with `body-small` words) and the day detail row
**And** the title row has the shared `back-control` of Story 32.11 (`arrow-left` at the start of the row, labelled "Back", 44 hit and 48 on Android) in place of the text arrow, and the screen keeps its `GymAccentColorProvider` wrapper and pull to refresh, plus the "Updated {time}. Refresh" row at the end of the content

**Given** the `calendar-day-cell` (UX-DR65)
**When** a day is drawn
**Then** each state is distinct by shape as well as colour, built from the existing `DayCellView` fields with no change to `lib/calendarView.ts`: empty (`border` outline), lit (`accent-fill` with `on-accent` numeral), today (2 pt `text-primary` outline, taken from `outline: 'accent'`), at risk (2 pt `status-warning-fill` outline, a 12 pt `clock` glyph at the start-top corner, the hours in `caption`, a finite pulse), milestone (lit plus a 14 pt `star` in `on-accent`), Shield-saved week (a 12 pt `shield` in `text-secondary` on a `surface` fill), pending (2 pt dashed `border-strong`), future (`text-tertiary`, no outline, not tappable)
**And** a lit cell keeps the check glyph it has today `[ASSUMPTION: the spine lists no replacement for it]`, glyph corners are expressed as start and end (not left and right), and the numeral is `body-small-strong` capped at 130% font scale
**And** the at-risk outline pulses at most three cycles or 5 seconds, then holds, re-armed on each screen focus, and is static from the start under reduced motion (UX-DR102, UX-DR103), using the existing `use-at-risk-pulse` hook

**Given** the cell arithmetic and the font-scale fallback
**When** `lib/calendarLayout.ts` is used
**Then** `calendarCellSize(windowWidth)` returns the visual size as the smaller of 40 and the width that fits seven cells with six 3 pt gaps inside a 16 pt inset on each side, with a 44 pt hit area on every cell (hit slop) and a floor of 24, so 360 wide gives 44 hit and 40 visual in one row of 326 and narrower screens shrink the cell (the spine quotes about 38 at 320 and 36 at 290; the formula gives 38 at 320 and 34 at 290, so the AC pins the formula and the floor and the owner checks 290 on a device)
**And** above 130% font scale the grid is replaced by a list of the month's visit days (`visitDayList(weeks)`, one divided row per lit day with the date and its state sentence, built from the same `weeks` the grid uses so the count equals the numeral), and `calendarLayout.test.ts` covers the size formula, the threshold and that the list length equals the number of lit cells

**Given** month change by swipe and by caret
**When** the member swipes the grid
**Then** the swipe still moves one month and is switched off while a screen reader is on, the carets stay the equivalent control, and in right to left the physical swipe inverts (next month is a swipe toward the start edge) through a pure `swipeToShift(dx, isRtl)` in `calendarLayout.ts` with tests for both directions and for the 50 pt threshold; `isRtl` is read from `isRtlLayout()` in `lib/direction.ts` (Story 33.7)
**And** the earliest month stays capped by the first visit and the next caret is disabled on the current month, exactly as `canPrev` and `canNext` say today

**Given** the states of MA-18 (UX-DR140, UX-DR143, UX-DR144)
**When** each occurs
**Then** loading shows a 5 by 7 skeleton of cell-shaped blocks with one shared pulse value, static under reduced motion; `error` shows the `error-face` with "Try again" (the existing `refresh`); `offlineNone` shows "This month isn't saved on your phone yet" with "Try again"; a cached month shows the warning banner; a visit waiting to sync shows the dashed cell
**And** the day detail row is a `list-row` showing the date and the existing state sentence of `view.detail` for today or the tapped past day; future days are not tappable; the spine's "Visited at 8:14 AM" is not built because `services/visitDays.ts` carries visit days and no visit time, and adding a time would be new data (record it as follow-up)
**And** suspended collapses to the error state as today (kept, not made neutral, per the "Unverified existing behaviour" list), and the screen opens on the gym's current month from the server's `gymToday` with `Intl` pinned to UTC as today

**Given** both themes, three languages and right to left
**When** the screen is shown in each
**Then** all colours are tokens (no hex literal in the files this story rewrites; they leave the 32.2 allowlist), the weekday header starts with Monday at the start edge in every language including Arabic (a recorded deviation from FR-262, UX-DR171), month names and dates come from `lib/localeFormat.ts` (Story 33.3) with Latin digits, the legend and day detail lines are start-aligned and not clamped at large type, and every new key exists in en, fr and ar with `pnpm run check:i18n` green

**Given** accessibility (UX-DR155 to UX-DR158, UX-DR161)
**When** a screen reader is on
**Then** the month summary sentence comes first in focus order (the heading keeps its `accessibilityLabel` "November 2026. 9 visit days."), each cell is one sentence with the full date and its state (never "12/10"), week rows keep their "Week of ..., N visit days" label, the at-risk hint is a polite live region and never an `alert`, and the hint's announcement and pulse run once per focus as today
**And** hit areas, 200% font scale and the focus ring follow the shared rules; the grid does not clip at 200% because it becomes the list

**Given** behaviour parity (NFR-028, NFR-030)
**When** the same data is loaded
**Then** the visit-day count, which days are lit, today's state, the at-risk hours, milestone days (7, 30, 100), Shield-saved weeks and pending days equal what the screen shows today, because `lib/calendarView.ts`, `lib/calendarGrid.ts`, `hooks/use-calendar.ts` and `services/visitDays.ts` are not edited
**And** the proof is: `calendarView.test.ts`, `calendarGrid.test.ts`, `services/visitDays.test.ts`, `weeklyRing.source.test.ts` (its no-literal-sentence and no-date-arithmetic rules still hold for `app/calendar.tsx`, `CalendarPanel.tsx`, `CalendarGrid.tsx` and `CalendarDayCell.tsx`; any file this story renames is updated in that test's file lists in the same commit with no rule weakened) all green and unedited in their expected values; the new `calendarLayout.test.ts`; `epic35Screens.source.test.ts` extended; typecheck, i18n parity and mobile lint green
**And** device check (owner): Calendar in Light and Dark, English, French and Arabic, at 100% and 200% font scale, on a 360 wide and a 290 wide phone, with a milestone day, an at-risk day, a Shield week and a queued visit (the `scripts/epic30-31-qa` personas)

### Story 35.4: Streak tab: the streak numeral, the weekly ring and the goal row

As a member,
I want to see how many weeks in a row I have trained as the biggest thing on the Streak tab, with this week's ring beside it,
So that my streak is the first thing I read and what to do today is clear.

*Delivers FR-253, FR-254, FR-256, FR-263, FR-264, FR-265, NFR-028 (counts unchanged), NFR-030, NFR-031, UX-DR21, UX-DR43, UX-DR66, UX-DR102, UX-DR103, UX-DR104, UX-DR123 (title, goal row, hero block, hints), UX-DR153, UX-DR159, MA-24 (upper half). Files: `apps/mobile/src/app/(tabs)/streak/index.tsx` (185 lines), `apps/mobile/src/components/WeeklyRingCard.tsx` (264, may be renamed `StreakHero.tsx`), `GoalRing.tsx` (77), `AtRiskHint.tsx` (77), new `apps/mobile/src/components/StreakChip.tsx`, new `apps/mobile/src/lib/streakHero.ts` and `streakHero.test.ts`, `apps/mobile/src/lib/weeklyRing.ts` (read only), existing `weeklyRing.test.ts`, `weeklyRing.source.test.ts`, `homeStreakLine.test.ts`, `engagementGate.test.ts`.*

**Acceptance Criteria:**

**Given** a member whose gate is on and who has a streak of at least one week (UX-DR123, archetype "Numeral hero")
**When** the Streak tab opens
**Then** the first block under the title row is the streak numeral at `display-numeral` with the `flame` glyph in `accent-fill` and the caption "weeks in a row" under it at the start, and the `goal-ring` at the end, as plain type on `background` with no card; tapping the numeral and ring block opens Calendar (MA-18), and the block's accessibility label is the existing `view.cardLabel` with `cardHint` ("Double tap to open your calendar")
**And** the screen order above the block is the title (`title` style `[ASSUMPTION: the spine names no title style for MA-24; title is the style Check In's title row uses]`) and the goal row "Weekly goal: 3 days" with a `pencil-simple` glyph (a 44 pt target that opens `/goal`, showing the pending-change label from `view.goalButton` when a change is pending), and the one-time default-goal hint stays a tappable `body-small` line under it that dismisses as today
**And** the streak counts consecutive met weeks, never days: the caption is the weeks caption and no "days in a row" text is drawn (the daily chip stays unrendered as today)

**Given** the numeral and its caption
**When** `lib/streakHero.ts` builds the hero from the existing `CardView` and the member's `Engagement` row
**Then** the numeral is `String(engagement.streakWeeks)` exactly when `view.streak.kind === 'chip'` and `streakWeeks >= 1` (the same rule `buildHomeStreakLine` uses), and no numeral is ever built for zero, for `best`, for `firstWeek` or for an absent streak; `streakHero.test.ts` proves this against the same fixtures `weeklyRing.test.ts` uses and asserts the numeral equals what Home's line shows for the same row
**And** the caption is a catalogue plural message (new key, six Arabic forms) while the spoken label stays the existing "12 weeks in a row" sentence (`engage.streak.weeks`), carried as a static `accessibilityLabel` so a count-up never reads intermediate values (UX-DR104, UX-DR159); the count-up is the `CountUpNumeral` of Story 34.4 over `useCountUp` of Story 32.8, reused and not built again
**And** the numeral is Barlow, tabular, Western digits in every language, capped at 130% font scale with one line and the fit rule (UX-DR21)

**Given** a member with no streak yet
**When** the Streak tab opens
**Then** the ring around the visit count carries the block: the ring centre shows the visits this week at `hero-numeral` with the label "of N" (one ICU message, new key), and the existing sentence `engage.home.line.week` ("1 of 3 this week") is the ring block's spoken and caption text; the screen shows no "0", no "0 weeks" and no streak numeral
**And** the existing StreakView states keep their meaning: `firstWeek` shows the `streak-chip` (a 36 pt pill on `surface` with `border`, a `flame` in `accent-fill`, one line "First week done", not drawn at zero), `best` shows the muted "Best: n weeks" line, and `none` shows nothing `[ASSUMPTION: the spine fixes where the streak chip pill appears only as "never drawn at zero"; the first-week state is where today's chip text fits]`

**Given** the `goal-ring` (UX-DR43)
**When** it is drawn
**Then** it is 120 by 120 with stroke 12 and N arc segments (1 to 7) with an 8 degree gap built by the existing `arcPaths`, track in `border`, progress in `accent-fill`, a queued scan as a dashed segment, and when the goal is met every segment is `status-success-fill` with a `check` glyph in `status-success-text`
**And** it fills from the start edge: in right to left the arc order is mirrored (the SVG is flipped, the centre text is not), through a pure `ringArcOrder(isRtl)` with a test (`isRtl` from `isRtlLayout()`, Story 33.7)
**And** the fill animates once on first appearance over `duration-slow` with `ease-enter`, is replaced by the final state under reduced motion, and the ring is one `progressbar` with min 0, max the goal, now the visits (capped at the goal) and the existing sentence, with arcs and numerals hidden from assistive tech

**Given** the hints and the at-risk state
**When** today is at risk or a visit is waiting to sync
**Then** the at-risk hint is a plain `body-small` line with a `clock` glyph and the sentence "Visit today to close your ring. 5 hours left" (the existing `HintView`, with the hours recomputed each minute), in `status-warning-text`, never red and never a loss phrase, announced as a polite live region and never `alert`, pulsing at most three cycles or 5 seconds per focus and static under reduced motion (UX-DR102, UX-DR103, UX-DR153)
**And** the pending-sync note and the settle error show as their own `body-small` lines, and the caption under the numeral (`view.caption`) is kept

**Given** the states of this block (UX-DR140, UX-DR143, UX-DR144)
**When** each occurs
**Then** loading is a skeleton of a numeral block and a ring circle with one shared pulse value; the engagement read failing shows the `error-face` for this block only with "Try again" calling the same load the focus effect runs (`loadRing`), leaving the other sections as they are; offline shows the cached view with its pending dashed segments
**And** while the gate is off or unknown the screen draws only the title and the one calm line `engage.streak.off` and none of the sections, but the loaders still run so the first read can turn the gate on (frozen, unchanged)

**Given** both themes, three languages, right to left, 200% font scale (UX-DR155, UX-DR156)
**When** the block is shown
**Then** colours are tokens and the pale and dark gym colours stay legible (accent roles are progress only: flame, ring fill), the block stacks (ring under the numeral) above 130% font scale or under 360 wide using the existing `shouldStack`, the numeral block is at the start in both directions, directional glyphs mirror, and the goal row's pencil target is at least 44 or 48
**And** every new key exists in en, fr and ar with `pnpm run check:i18n` green, and a screen reader hears the title as a `header` first, then the goal row, then the block

**Given** behaviour parity (NFR-028, NFR-030)
**When** the same data is loaded
**Then** the streak weeks, visits this week, goal, goal-met state, queued scans, the hint and its hours and the gate behaviour equal what the Streak tab shows today; `lib/weeklyRing.ts`, `hooks/use-home-engagement.ts`, `lib/engagementGate.ts` and the one shared engagement read, the `loadSeq` guard, `recordRestoredCard` and the single settle per focus are not edited
**And** the proof is: `weeklyRing.test.ts`, `homeStreakLine.test.ts`, `engagementGate.test.ts` unedited and green; `streakHero.test.ts`; `weeklyRing.source.test.ts` green (if `WeeklyRingCard.tsx` is renamed its entries in that test's lists, including the `onGoalHintPress` and `Date.` checks, move to the new name in the same commit with no rule weakened); `epic35Screens.source.test.ts` extended; typecheck, i18n parity and mobile lint green
**And** device check (owner): Streak in Light and Dark, English, French and Arabic, as a member with a 3-week streak, with no streak and 1 of 3 visits, with a met goal, and at risk (the `scripts/epic30-31-qa` personas), at 100% and 200% font scale

### Story 35.5: Streak tab: Shield row and sheet, comeback card, standing row, calendar block and badges row

As a member,
I want the rest of the Streak tab (my Shields, my way back after a break, my leaderboard standing, my calendar and my badges) as plain, clearly ordered rows,
So that one screen tells me where I stand without a stack of identical cards.

*Delivers FR-254, FR-256, FR-263, FR-264, FR-265, NFR-027, NFR-028, NFR-030, NFR-031, UX-DR40, UX-DR41, UX-DR45, UX-DR66, UX-DR75, UX-DR85, UX-DR123 (lower sections), UX-DR143, UX-DR144, UX-DR157, UX-DR158, UX-DR163, MA-24 (lower half and the Shield explainer sheet). Files: `apps/mobile/src/app/(tabs)/streak/index.tsx`, `apps/mobile/src/components/ShieldChip.tsx`, `ShieldExplainerSheet.tsx`, `ShieldNoticeRow.tsx`, `ComebackCard.tsx`, `StampSegments.tsx` (also used by Home's `RewardsCard.tsx`; its props stay unchanged), `LeaderboardHomeCard.tsx`, `CalendarPanel.tsx`, the shared `apps/mobile/src/components/ui/BottomSheet.tsx` (Story 32.11) and `NoticeCard.tsx` (Story 32.10), reused and not built here, `apps/mobile/src/lib/shieldView.ts`, `apps/mobile/src/lib/leaderboardView.ts`, `apps/mobile/src/lib/badgesView.ts`, and their existing tests `shieldView.test.ts`, `leaderboardView.test.ts`, `badgesView.test.ts`, `services/shieldNotices.test.ts`.*

**Acceptance Criteria:**

**Given** the Streak tab with the gate on (UX-DR123)
**When** it is shown
**Then** below the hero block the sections appear in this order, each only when its data exists: the Shield row, the notice banner, the comeback card, the leaderboard standing row, the calendar block, the badges row, then the "Updated {time}. Refresh" row; sections are separated by `section-gap` and use plain divided rows or whitespace, with the comeback card the only card on the screen (UX-DR90)
**And** one pull to refresh still reloads the four things it reloads today (the engagement read with the leaderboard standing, the calendar and the badge count), and a "Refresh" accessibility action and the refresh row do the same (UX-DR163)

**Given** the Shield row (UX-DR66)
**When** the member holds at least one Shield
**Then** the Shield chip (a 36 pt pill on `surface` with `border`, a `shield` glyph in `text-secondary`, the count, a 44 pt hit area) sits at the start of a row with the `view.shield.nextLine` text beside it ("2 more weeks to your next Shield", or "You're holding the maximum of 2 Shields." at the cap), beside the hero block and never inside it, and neither the chip nor the line is drawn when no Shield is held and no next-Shield figure exists
**And** the Shield rule that shows anywhere is the one verified in `.working/verified-facts.md`: every Nth met week in a row earns one Shield, up to a cap of M held, and N and M are the server's values (defaults 4 and 2) read through `lib/shieldView.ts`, never hard-coded in a component (the existing scan in `weeklyRing.source.test.ts` for no Shield figure derived on the device stays green)

**Given** the Shield explainer sheet (UX-DR45, UX-DR85)
**When** the member taps the Shield chip
**Then** a `bottom-sheet` (the `components/ui/BottomSheet.tsx` of Story 32.11, reused and not rebuilt: `surface-raised`, `xl` top radius, `scrim`, a grabber in `border-strong` labelled "Drag handle" with a dismiss action, title in `heading`, a visible Close `x` at the end of the title row, slides up over `duration-base` and exits over `duration-quick`, one level only) shows: a 32 pt `shield` glyph in `text-secondary`, the title "Streak Shield" (French "Bouclier de série", Arabic draft "درع السلسلة"), the line "You hold {n} of {max}." `[ASSUMPTION: new text]`, today's rule body with N and the cap from the server, the next-Shield line or the maximum line, and one primary "Got it"
**And** scrim tap, swipe down, Android back, Close and "Got it" all close it; focus moves to the title on open and returns to the chip on close; the background is hidden from assistive tech while open; it opens only when at least one Shield is held, so it never shows "0"
**And** `ShieldExplainerView` gains the held count and cap from the same `Engagement` row (`shieldsHeld`, `shieldCap`) and `shieldView.test.ts` gains a case that they equal the row and that the body still uses the row's N and cap

**Given** the notice banner and the comeback card (UX-DR75)
**When** a Shield was saved or earned (not yet dismissed) or a comeback window is active, lapsed or just restored
**Then** the notice is an info `banner` with the existing text and a tertiary "Got it" that dismisses through the existing `dismissShieldNotice` and device store, at most one notice at a time, newest first, as `lib/shieldView.ts` decides today
**And** the comeback card is the shared `notice-card` of Story 32.10 (`surface`, `border`, `lg` radius, padding 16, `subheading` title, `body` text, one tertiary action where one exists, never raised) holding the existing phases: empty stamp segments with no numeral, "1 / 3" with its accessible label, the lapsed restart line, and the one-time restored message; stamp segments fill from the start edge in `accent-fill` over a `border` track and a queued visit turns one segment dashed; the card's whole content is one accessibility element with the view's sentence
**And** nothing in either uses red, "Streak lost" or "0 weeks" wording (UX-DR153), and `StampSegments` keeps its props so Home's rewards block still renders

**Given** the leaderboard standing row (UX-DR40, UX-DR134 link)
**When** the standing is ready
**Then** it is a divided `list-row`: the member's own rank as a `stat-numeral` at the start, "Rank 4 of 12 this month" and (when a device copy is shown) "Updated 8:14" under it, and a `caret-right` that mirrors in right to left, opening `/leaderboard`; the unranked and "Not enough members yet" cases show their existing sentence with no numeral
**And** `HomeCardView` in `lib/leaderboardView.ts` gains a `rankNumeral` equal to `String(standing.rank)` only when the card is the rank sentence, and `leaderboardView.test.ts` gains parity cases proving the numeral equals the rank inside the existing headline for the same standing and is null otherwise
**And** the row's loading is a skeleton row, its error is a small `error-face` with "Try again" calling the existing retry, and it is absent while the engagement area is dark (as `kind: 'hidden'` today); only the member's own standing is shown on this tab, never another member's name (NFR-027)

**Given** the calendar block and the badges row
**When** the sections are composed
**Then** the calendar block is the shared `CalendarPanel` from story 35.3 (month bar, summary sentence, grid, legend, day detail, no panel around it), still leaving out its own at-risk hint while the hero block shows one, and still showing it when the hero is in its error, offline or skeleton face (`hideAtRiskHint` rule unchanged)
**And** the badges row is a divided `list-row` reading "2 of 5 badges" once one is earned and "Your first badge is one visit away" before, with a `caret-right`, opening `/badges`; both sentences are single catalogue messages (new keys in en, fr, ar), the value comes from `profileBadgesValue` (earned and total unchanged), and the row's accessibility label keeps today's "Badges, 2 of 5" content

**Given** the states, themes and languages for these sections (UX-DR140, UX-DR143, UX-DR144)
**When** any section fails or is offline
**Then** that section shows its own skeleton, `error-face` or offline face and the rest of the screen is unaffected, offline shows cached data with the pending dashed cell, and suspended is the gate with each section's generic error until the gate moves the member (UX-DR145, unchanged)
**And** all colours are tokens, the pale and dark gym colours stay legible, layout is logical (start and end), the chevrons and carets mirror, every new key is in en, fr and ar with `pnpm run check:i18n` green, the sheet and rows pass the 200% font scale and hit-area rules, and the sheet title and section headers have role `header`

**Given** behaviour parity (NFR-027, NFR-028, NFR-030)
**When** the same data is loaded
**Then** Shields held, weeks to the next Shield, the saved and earned notices and their dismissal, the comeback phase and its figures, the member's rank and total, the visit-day count and the badge count equal what the tab shows today
**And** the proof is: `shieldView.test.ts`, `leaderboardView.test.ts`, `badgesView.test.ts`, `services/shieldNotices.test.ts`, `weeklyRing.source.test.ts` green and unedited in expected values (file lists updated for any rename, no rule weakened); the new parity cases above; `epic35Screens.source.test.ts` extended; typecheck, i18n parity and mobile lint green
**And** device check (owner): Streak in Light and Dark, English, French and Arabic, as a member with 0, 1 and 2 Shields, with a saved-week notice, in a comeback window, ranked and unranked, with 0 and 2 badges, offline, at 200% font scale; the Shield explainer sheet opened and dismissed by each of its five ways

### Story 35.6: Leaderboard: own-rank block, rows and the first-open notice

As a member,
I want my own rank as the first thing on the leaderboard and a clear choice about how my name appears,
So that I see where I stand and stay in control of my privacy.

*Delivers FR-253, FR-254, FR-256, FR-263, FR-264, FR-265, NFR-027 (frozen), NFR-028, NFR-030, NFR-031, UX-DR19, UX-DR21, UX-DR69, UX-DR81, UX-DR88, UX-DR134, UX-DR144 (MA-19), UX-DR145 (MA-19), UX-DR158, UX-DR169, UX-DR177, MA-19 and the full-screen first-open notice modal hosted by Profile. Files: `apps/mobile/src/app/leaderboard.tsx` (201 lines), `apps/mobile/src/components/LeaderboardRow.tsx` (143), `LeaderboardNotice.tsx` (61), new `apps/mobile/src/components/OwnRankBlock.tsx`, `apps/mobile/src/lib/leaderboardView.ts` (644), `apps/mobile/src/lib/leaderboardOwnRank.ts` and `leaderboardOwnRank.test.ts`, `hooks/use-leaderboard.ts` and `hooks/use-leaderboard-notice.ts` (read only), `apps/mobile/src/app/(tabs)/profile.tsx` (read only: it hosts the same notice in a modal), existing `leaderboardView.test.ts`, `services/leaderboard.test.ts`.*

**Acceptance Criteria:**

**Given** a member opens the leaderboard after choosing in the notice (UX-DR134, archetype "Numeral hero (own rank)")
**When** the board has at least three ranked members and the member is ranked
**Then** the first block under the title row is the own-rank block: the rank at `hero-numeral` and one `body` sentence under it ("You're leading this month.", "Level with the member above" or "N visits behind the member above", from the existing `row.below` text), on `background` with no card
**And** when the member is unranked the block shows the sentence "Visit once this month to join the board." and no numeral, and the numeral is never "0"
**And** below it, in order: the segmented control (This month, Last month), the stale or offline banner when it applies, the list, the "Rows between are not shown" line between non-adjacent rows, the footnote, and the visibility switch row; the title row has the `back-control` and the gym name as the subtitle

**Given** the pure own-rank derivation
**When** `lib/leaderboardOwnRank.ts` reads the view the existing `buildLeaderboardView` returns
**Then** it takes the numeral and the sentence from the member's own `RowView` (`rankText`, `below`) and from `unrankedLine`, never from a second source and never by sorting or counting rows, and `leaderboardOwnRank.test.ts` proves, on the fixtures `leaderboardView.test.ts` uses, that the numeral equals the own row's rank text, that a tie keeps the server's rank, and that an unranked member gets no numeral
**And** the client does no sorting, ranking or label building (NFR-027): the server decides who is Anonymous and the client renders the translated "Anonymous" for those rows exactly as today

**Given** the list rows (UX-DR69)
**When** rows are drawn
**Then** each is a `leaderboard-row` at least 56 high with a 40 wide rank column at the start (`body-strong`, three digits fit), a `status-neutral-tint` person chip (an `eye-slash` glyph for an anonymous row, never a photo), the label and the visit count, a "Tied" tag where the server says tied, and no crown, medal or other rank styling for anyone (FR-228)
**And** the member's own row has an `accent-muted` wash, a 2 pt `accent-fill` border, `text-primary` content only (no `text-secondary` or accent text on the wash, UX-DR19), and a "You" tag as word and shape; each row is one accessibility element ("Rank 4, Chantal N., 11 visits")
**And** member labels use first-strong direction and are never forced left to right, and the visit count and rank sit in an LTR isolate through `isolateLtr` (Story 33.3) (UX-DR169)

**Given** the first-open notice (UX-DR88)
**When** the member has not yet chosen
**Then** the notice replaces the screen body as a full-height opaque body that is not a sheet: no swipe or scrim dismissal; only the `back-control` and Android back leave, and they record nothing; an `eye-slash` glyph at 48 in `text-secondary`, the title "You're on your gym's leaderboard" in `headline` (up to three lines), the body with the gym and the member's label, and two `body-small` `text-secondary` lines
**And** two full-width buttons are pinned to the bottom, "Show my name" (primary) and "Appear as Anonymous" (secondary), neither preselected, both disabled while a call runs with a spinner in the pressed one, both visible without scrolling at 360 by 640 `[ASSUMPTION: owner confirms on a device]`, and the body above them scrolls when the text does not fit
**And** states are the existing ones: a failed save shows "Couldn't save your choice. You still appear as Anonymous." as a warning line and the buttons return; offline shows "Connect to the internet to choose." with both buttons disabled
**And** the same `LeaderboardNotice` component is used unchanged in its props by `profile.tsx`'s full-screen modal (the back control stays the host's), so Profile's Anonymous switch still opens it, and only the notice's own layout and tokens change here

**Given** the privacy rules, which are frozen (NFR-027)
**When** the story is complete
**Then** no leaderboard call and no cached board is shown before the notice is chosen, the hide choice is written before the notice is marked seen, a dark or unknown engagement gate calls nothing, the cache is written only after the notice, fewer than three ranked members shows one nameless row, and the list never carries an identifier; a source-reading assertion in `epic35Screens.source.test.ts` confirms the screen still renders the list only from `view.face === 'list'` and the notice from `view.face === 'notice'`
**And** `hooks/use-leaderboard.ts`, `hooks/use-leaderboard-notice.ts`, `services/leaderboard.ts` and the notice functions in `lib/leaderboardView.ts` (`runNoticeChoice`, `decideToggle`, `mayCallLeaderboard`, `boardSource`) are not edited

**Given** the other states (UX-DR140, UX-DR143, UX-DR144, UX-DR145)
**When** each occurs
**Then** loading is a skeleton of the own-rank block and six rows with one shared pulse; the four "not enough" cases (not enough members yet with the minimum from the catalogue, only member, nobody this month, unranked) each use their existing sentence in an `empty-state`; an error shows the `error-face` with the `alert` role and "Try again"; offline shows the banner "You're offline. Showing the last board saved on your phone." with the choice buttons and the visibility switch disabled
**And** the visibility switch row is a `switch` row (label as the setting name only, helper under it, switch at the end edge, disabled with a reason when offline, thumb mirrored in right to left), with no icon chip
**And** suspended shows the existing generic error until the gate moves the member (kept); the screen ends with the "Updated {time}. Refresh" row and a "Refresh" accessibility action

**Given** both themes, three languages and right to left, 200% font scale
**When** the screen is shown
**Then** colours are tokens (no hex literal in the rewritten files; they leave the 32.2 allowlist), the rank column and visits sit at the start and end by logical offset, the rank numeral keeps the numeral fit rule and caps at 130%, the segmented control stacks above 130%, every new key exists in en, fr and ar with `pnpm run check:i18n` green, and focus and hit-area rules hold
**And** the proof is: `leaderboardView.test.ts` and `services/leaderboard.test.ts` unedited and green; `leaderboardOwnRank.test.ts`; `weeklyRing.source.test.ts` green (its Story 30.6 file list updated for any rename); `epic35Screens.source.test.ts` extended; typecheck, i18n parity and mobile lint green
**And** device check (owner): Leaderboard in Light and Dark, English, French and Arabic as a member who has not chosen, as ranked first, as ranked fourth with a tie, as unranked, with fewer than three members, offline and with an error; the notice from Profile's Anonymous switch; at 360 by 640 both notice buttons visible without scrolling

### Story 35.7: Weekly goal: the goal sheet

As a member,
I want to pick my weekly goal from 1 to 7 days in a sheet that tells me exactly when the change starts,
So that I can change my goal without losing this week's fair result.

*Delivers FR-254, FR-256, FR-263, FR-264, FR-265, NFR-028 (goal logic unchanged), NFR-030, NFR-031, UX-DR19, UX-DR71, UX-DR81, UX-DR103, UX-DR131, UX-DR144 (MA-23), UX-DR145 (MA-23 kept generic), UX-DR156, UX-DR157, UX-DR158, MA-23. Files: `apps/mobile/src/app/goal.tsx` (222 lines), new `apps/mobile/src/components/GoalOption.tsx`, `apps/mobile/src/lib/weeklyGoalSheet.ts` (177), `apps/mobile/src/services/weeklyGoal.ts` (read only), `apps/mobile/src/app/_layout.tsx` (the `goal` form-sheet registration at the `Stack.Screen name="goal"`, read only unless the grabber label needs an option), existing `weeklyGoalSheet.test.ts`, `services/weeklyGoal.test.ts`, `weeklyRing.source.test.ts`.*

**Acceptance Criteria:**

**Given** the member opens the goal sheet from the Streak goal row or from Profile (UX-DR131, archetype "Single-question step (sheet)")
**When** the goal has loaded
**Then** the dominant element is the row of `goal-option` pills 1 to 7 (the numbers come from `goalMin` to `goalMax` as today): each at least 44 high and wide (hit area 48 on Android), a pill with `surface` and a `border-strong` outline, the selected one with an `accent-muted` wash, a 2 pt `accent-fill` border and a `check` glyph in `text-primary`, the goal in force also carrying a `check`; text and glyphs on the wash are `text-primary` only (UX-DR19)
**And** the pills lay out in one row at a window width of 404 or more and otherwise as 1 to 4 then 5 to 7, using the existing `ONE_ROW_MIN_WIDTH` and `pillRows` from `lib/weeklyGoalSheet.ts` unchanged, with gap 8 and sheet padding 24, and they wrap to two rows at large font scale
**And** top to bottom the sheet shows: the grabber labelled "Close, drag handle", the title "Weekly goal" with the Close `x` (the close variant of the shared `back-control`, labelled "Close", inside the shared `SheetHeader` of Story 32.11) at the end of the title row, the prompt "How many days a week do you want to come?", the default hint when shown, the pills, the effect line as a live region, the "why" line, the error and offline lines, and "Save goal" (`button-primary`)

**Given** the effect line and Save
**When** the member picks a pill
**Then** the line reads exactly what `buildSheetViewModel` returns today ("Starts Monday {date}. This week stays at {current}.", "This is your current goal." or "Your goal changes to {n} on {date}."), announced as a polite live region, and Save is enabled by the same `isSaveEnabled` rule (not offline, not saving, choice different from the pending or current goal)
**And** Save shows a spinner inside with its width locked, a successful save plays the light haptic, sets the pending toast "Goal saved. Starts {date}." and closes via `router.back()`, and a failed save shows the existing error line and keeps the member's choice; suspended collapses to the same save-failed line (kept, not made neutral)
**And** Close, swipe down, scrim tap and Android back dismiss without saving, and `markGoalHintSeen` still runs on open (the `weeklyRing.source.test.ts` assertions about it stay green)

**Given** the states (UX-DR140, UX-DR143, UX-DR144)
**When** the sheet is loading, failed or offline
**Then** loading shows a skeleton of the title, the pill row and the button with no spinner-only screen; a failed load shows the `error-face` for the sheet ("Couldn't ..." copy as today) with "Try again" calling the existing `loadGoal`; offline shows "You're offline. Connect to change your goal." with Save disabled and the pills still selectable
**And** a goal change is never queued offline and the effective Monday is the server's next Monday, unchanged

**Given** both themes, three languages and right to left
**When** the sheet is shown
**Then** colours are tokens (no hex literal; the file leaves the 32.2 allowlist, the `#F87171` error colour becomes the warning or danger text token the spine assigns to a save-failed line, `status-warning-text`), numerals are Western digits and read start to end, "next Monday" copy keeps Monday, and dates come from `lib/localeFormat.ts` (Story 33.3); the `i18n.language === 'fr' ? 'fr' : 'en'` choice in `goal.tsx` is replaced by the locale source of Story 33.2 (`lib/locales.ts`) so Arabic dates format correctly
**And** every string stays an `engage.goal.*` key; any new key (the grabber label, the pill group label "Weekly goal, 1 of 7") exists in en, fr and ar with `pnpm run check:i18n` green

**Given** accessibility (UX-DR155 to UX-DR158)
**When** a screen reader or 200% font scale is used
**Then** the pill group is labelled by the question and each pill is a `radio` (or `button` with selected state) labelled "3 days a week" plus ", current" for the goal in force (the existing `accessibilityLabel`), the title is a `header`, focus moves to the title on open and returns on close, the sheet scrolls so Save stays reachable at the 60% detent with French copy and two pill rows, and the focus ring is the 2 pt `text-primary` ring

**Given** behaviour parity (NFR-028, NFR-030)
**When** the same goal data is loaded
**Then** the pills, which are selected and current, the effect line, the Save state, the effective date, the toast text and the haptic equal today's, because `lib/weeklyGoalSheet.ts`'s view model and `services/weeklyGoal.ts` are not edited (a new `GoalOption` takes `PillView` as a prop)
**And** the proof is: `weeklyGoalSheet.test.ts`, `services/weeklyGoal.test.ts`, `weeklyRing.source.test.ts` unedited and green; `epic35Screens.source.test.ts` extended; typecheck, i18n parity and mobile lint green
**And** device check (owner): the sheet in Light and Dark, English, French and Arabic, on a 360 wide phone (two rows) and a 412 wide phone (one row), choosing the current goal, a new goal, a goal with a change pending, offline, and a failed save

### Story 35.8: Badges: hero tile, shelf and detail sheet

As a member,
I want my latest badge shown large with the others below it, and a clear sentence on how to earn the ones I do not have,
So that earning a badge feels recognised without turning the screen into a grid of padlocks.

*Delivers FR-254, FR-256, FR-263, FR-264, FR-265, NFR-030, NFR-031, UX-DR31, UX-DR32, UX-DR44, UX-DR45, UX-DR70, UX-DR81, UX-DR135, UX-DR143, UX-DR144 (MA-21), UX-DR163, MA-21 and the badge detail sheet. Files: `apps/mobile/src/app/badges.tsx` (182 lines), `apps/mobile/src/components/BadgeTile.tsx` (95), `BadgeDetailSheet.tsx` (99), `ShareImageHost.tsx` (read only), new `apps/mobile/src/lib/badgeShelf.ts` and `badgeShelf.test.ts`, `apps/mobile/src/lib/badgesView.ts` (255), `apps/mobile/src/lib/badgeCodes.ts` (22), `apps/mobile/src/hooks/use-badges.ts` (read only), existing `badgesView.test.ts`, `services/badges.test.ts`, `shareFlow.test.ts`, `shareImage.test.ts`.*

**Acceptance Criteria:**

**Given** a member with at least one earned badge opens the shelf (UX-DR135, archetype "Badge shelf")
**When** the badges have loaded
**Then** the dominant element is a hero `tile` on the first row (UX-DR44: `surface`, `border`, `lg` radius, full width, at least 160 high) showing the latest earned badge: a 72 pt badge glyph `[ASSUMPTION: glyph size]`, the name at `headline` and "Earned {date}" under it, with the `accent-fill` earned border and a `check`
**And** below it the summary sentence "2 of 5 earned" (a catalogue sentence, shown only once one badge is earned, never as a numeral and never "0 of N"), then a two-column grid of the other four `badge-tile`s in fixed order (first visit, 7 visits, 30 visits, 100 visits, four weeks in a row), an odd last tile staying in the first column, the hero never repeated in the grid, and the footnote "Badges are just for you. They don't unlock anything."
**And** an earned tile in the grid has a 2 pt `accent-fill` border, a `check` and its earned date in `body-small`; a locked tile has a `border` outline only, its glyph and text in `text-secondary`, its progress sentence in words, and never a padlock or the word "locked" alone

**Given** the hero choice and the nothing-earned case
**When** `lib/badgeShelf.ts` chooses the hero from the existing `BadgeTileView` list
**Then** the hero is the earned badge with the latest `earnedOn` (ties, such as badges earned by the release back-fill on one date, break to the later badge in the fixed order), and when none is earned the hero is the first-visit badge, which is always the nearest to being earned, shown with its existing progress sentence (`engage.badges.locked.first`) `[ASSUMPTION: "nearest" reads as the first-visit badge when nothing is earned; the spine's example sentence "One visit to your first badge" is draft copy and, if the owner prefers it, replaces that string as a new key in en, fr, ar]`
**And** `badgeShelf.test.ts` covers: the latest earned wins, the tie rule, nothing earned, all five earned, a single earned badge (hero only, grid shows the other four locked), and that the hero plus the grid always list each of the five codes exactly once

**Given** the badge glyphs (UX-DR31, UX-DR32)
**When** glyphs are drawn
**Then** the five codes map to Phosphor glyphs `first_visit` flag, `visits_7` star, `visits_30` medal, `visits_100` trophy, `four_weeks` shield `[ASSUMPTION]` through `badgeGlyph` in `lib/badgesView.ts` (the type changes from the Material Icons name to the icon set's name chosen in story 32.7), no glyph mirrors (they depict objects), and the earned check dot sits at the end-top corner by logical offset
**And** the share image's glyph for a badge (`ShareImageComposition`, which reads the same map) still renders a glyph for each code, and `shareImage.test.ts` keeps passing with its expected values updated only for the glyph names, not for any text, order or privacy rule

**Given** the detail sheet (UX-DR45)
**When** the member taps any tile or the hero
**Then** a `bottom-sheet` (the shared component of Story 32.11, also used by the Shield explainer sheet of Story 35.5) shows the badge glyph, name, its line, "Share" only when the badge is earned and sharing is available, and Close; focus moves to the title and returns to the tile, scrim tap, swipe down, Android back and Close all close it, and only one sheet is open at a time
**And** the share flow is untouched: the image is built on the device from local data only (gym name, logo, the badge and its date, and where there is room this month's lit days), has no member name, phone or payment data, uses the iPad share anchor, and a share error shows the existing message with Retry

**Given** the states (UX-DR140, UX-DR143, UX-DR144)
**When** each occurs
**Then** loading shows a skeleton of the hero tile and four tiles with one shared pulse; a failed load with nothing cached shows the `error-face` with a "Try again" that runs the existing `refresh` (today the error card has no retry); offline shows the device copy from `readBadgesCache` with a cached note in a banner; suspended is the gate with the generic error until then (kept)
**And** pull to refresh still works and the shelf ends with the "Updated {time}. Refresh" row and a "Refresh" accessibility action

**Given** both themes, three languages, right to left, 200% font scale (UX-DR155 to UX-DR157, UX-DR168 to UX-DR171)
**When** the shelf is shown
**Then** colours are tokens (no hex literal in the rewritten files; they leave the 32.2 allowlist), the grid fills from the start edge, the `back-control` mirrors, dates come from `lib/localeFormat.ts` (Story 33.3) in Western digits, tiles grow with text rather than clip, the locked line wraps, the hero's name wraps to at most three lines, and every tile has a hit area of at least 44 or 48
**And** each tile is one accessibility element with the existing `accessibilityLabel` ("{name}, earned {date}" or "{name}, not earned yet. {progress}"), the summary and title are `header`s where they head a group, and every new key exists in en, fr and ar with `pnpm run check:i18n` green

**Given** behaviour parity (NFR-030)
**When** the same badge rows are loaded
**Then** which badges are earned, their dates, their progress figures (visits remaining, weeks of progress) and the earned count equal today's; `get_my_badges` never awards, rows stay kept per member and gym, and `hooks/use-badges.ts`, `services/badges.ts` and the cache functions are not edited
**And** the proof is: `badgesView.test.ts` (expected values unchanged apart from the glyph type), `services/badges.test.ts`, `shareFlow.test.ts`, `shareImage.test.ts`, `weeklyRing.source.test.ts` green; `badgeShelf.test.ts`; `epic35Screens.source.test.ts` extended; typecheck, i18n parity and mobile lint green
**And** device check (owner): Badges in Light and Dark, English, French and Arabic with 0, 1 and 5 badges earned, offline with the cached note, an error, and the detail sheet with Share on a real phone

### Story 35.9: Milestone celebration and the share image

As a member,
I want a milestone to appear as a calm full-screen moment with the big number and my gym's name, and to share it if I want,
So that reaching 7, 30 or 100 visits feels like an event and not another card.

*Delivers FR-253, FR-254, FR-256, FR-261, FR-263, FR-264, FR-265, FR-266 (stock image 2), NFR-030, NFR-031, UX-DR17, UX-DR21, UX-DR35 (image 2), UX-DR72, UX-DR73, UX-DR102, UX-DR103, UX-DR104, UX-DR136, UX-DR140, UX-DR144 (MA-20), UX-DR153, UX-DR158, MA-20. Files: `apps/mobile/src/app/celebration/[milestoneId].tsx` (375 lines), `apps/mobile/src/components/CelebrationMiniMonth.tsx` (49), `ShareImageComposition.tsx` (126), `ShareImageHost.tsx` (30), `apps/mobile/src/lib/celebrationView.ts` (375, read only), `apps/mobile/src/lib/shareImage.ts` (127), new `apps/mobile/src/lib/celebrationLayout.ts` and `celebrationLayout.test.ts`, existing `celebrationView.test.ts`, `shareImage.test.ts`, `shareFlow.test.ts`, `services/milestones.test.ts`.*

**Acceptance Criteria:**

**Given** a member reaches 7, 30 or 100 visits and Home opens the celebration once (UX-DR136, archetype "Celebration full-bleed")
**When** the screen appears
**Then** it is full-bleed on `background` with no card, centred (the second centred screen in the app): the gym logo (up to 120 wide, unclipped on `surface-raised` with `sm` radius, never recoloured) and the gym name above the numeral, the milestone numeral at `celebration-numeral` in `text-primary`, the unit `label`, the headline in `title`, the sub line in `body`, the optional mini month, the inline share status, "Share" as the primary button, "Keep going" as the secondary button (primary when Share is unavailable), and "See your badges" as a `button-tertiary` link
**And** the numeral counts up over 700 ms on one text node and carries a static accessibility label with the final value, and the zero-height mascot slots stay in the layout and empty
**And** the numeral never shows a value other than the server's pending milestone (7, 30 or 100) at rest, and the numeral fit rule (one line, capped at 130% font scale) holds at 200% font scale

**Given** the motion plan is logic-frozen and tested
**When** the screen enters
**Then** it uses `motionPlan(reduceMotion)` from `lib/celebrationView.ts` unchanged: 700 ms count-up, 400 ms fade with a 0.96 scale, 150 ms fade only under reduced motion, success haptic once (also under reduced motion); reduced motion is read before the first frame, the pre-visible frame is `background` colour only and never a spinner, and no confetti or sound is added (UX-DR106)
**And** `lib/celebrationLayout.ts` holds the new pure layout rules (logo size cap of 120, whether the mini month shows, using `showMiniCalendar` unchanged: height 640 or more and font scale under 1.3) with `celebrationLayout.test.ts`, and `celebrationView.test.ts` passes with no edit

**Given** the one stock image allowed here (FR-266, UX-DR35 image 2, EXPERIENCE MA-20 Backdrop contrast rule)
**When** this story is built
**Then** the screen has a backdrop slot behind all content: when an image is present it is one stock image treated as a single-colour duotone in `brand-navy` under the `celebration-scrim` (`background` at 75%), so text stays at or above 9.57:1 in Light and 16.78:1 in Dark over the brightest duotone pixel; when no image is present the same screen shows the plain `background` with no layout change
**And** the story ships without any image file; an image is added only after the owner has chosen it and its licence is recorded, and the owner approves the image, its duotone and its look under the scrim on a device in both themes before it stays; if the licence is not cleared the screen ships on plain `background`
**And** the backdrop is decorative and hidden from assistive tech

**Given** the buttons and the closing rules, which are frozen
**When** the member acts
**Then** "Keep going" and Android back record the shown number, then acknowledge it on the server in the background, then close to Home; "See your badges" records and acknowledges exactly the same way and then `replace`s the route with `/badges`; back before the screen is visible records nothing; a number the device has already shown, or one that is not a milestone, opens Home; swipe down does nothing (`gestureEnabled: false`)
**And** the one alert announcement (the `view.a11y` sentence) fires once with focus on the headline, the headline has role `header`, the Share button keeps its ref for the iPad share anchor, and a share error shows the existing message and a Retry
**And** `lib/celebrationView.ts`, `services/milestones.ts`, `hooks/use-home-celebration.ts` and the record-then-acknowledge order are not edited

**Given** the mini month (UX-DR65 mini variant)
**When** it shows (height 640 or more, font scale under 1.3, lit days read)
**Then** it uses 28 pt cells with no numerals, lit days in `accent-fill` and empty cells with a `border` outline, no tap targets, decorative and hidden from assistive tech, built from `buildMiniMonth` unchanged with Monday first at the start edge in right to left

**Given** the share image (UX-DR73, UX-DR17)
**When** a milestone or a badge is shared
**Then** the image is still composed on the device at 360 by 640 and captured at 1080 by 1920, fixed dark in both themes (`background-dark`, `text-primary-dark`, lit days in the gym's accent as adjusted for dark, the platform `accent-fill-dark` when the gym has no colour), with the gym logo (up to 120) and name, the milestone numeral in `celebration-numeral`, and no GymOS wordmark, no member name, phone, email or payment data
**And** the composition and its mini month take their colours from the token set's dark values explicitly and not from the active theme hook, so sharing in Light mode still produces the dark image; `epic35Screens.source.test.ts` asserts `ShareImageComposition.tsx` and the share path of `CelebrationMiniMonth.tsx` do not read the theme-following hook, and the existing `shareImage.test.ts` privacy and content cases pass unedited
**And** in Arabic the milestone line reads right to left and aligns to the start while the logo and numeral stay centred, the numeral is in Western digits, and the share-sheet preview of digits is on the owner review checklist (UX-DR167)

**Given** both themes, three languages and right to left
**When** the celebration is shown
**Then** colours are tokens (no hex literal in the rewritten files; they leave the 32.2 allowlist, and `SHARE_BACKGROUND` becomes the `background-dark` token), the gym name takes first-strong direction, the numeral and unit line are centred, the buttons stack and are at least 52 high with a 44 or 48 hit area, the Material Icons and the emoji mascot text are not used, and every new key exists in en, fr and ar with `pnpm run check:i18n` green
**And** the screen needs no network (the shown store and the device share path work offline), and a suspended gym cannot reach it because Home gates first (nothing to build)

**Given** behaviour parity (NFR-028, NFR-030)
**When** the same milestone is pending
**Then** the milestone shown, when it opens, when it is skipped, what is recorded and acknowledged and the share content equal today's
**And** the proof is: `celebrationView.test.ts`, `shareImage.test.ts`, `shareFlow.test.ts`, `services/milestones.test.ts`, `weeklyRing.source.test.ts` (Story 30.7 and 31.3 entries) green and unedited in expected values; `celebrationLayout.test.ts`; `epic35Screens.source.test.ts` extended; typecheck, i18n parity and mobile lint green
**And** device check (owner): reach a 7-visit milestone with the `scripts/epic30-31-qa` persona and look at the celebration in Light and Dark, English, French and Arabic, at 200% font scale, with Reduce Motion on, with and without a gym logo and with the stock image if one has been approved; share an image from a Light-theme phone and confirm it is dark; Keep going, See your badges and Android back each close it once

## Epic 36: Profile, progress, plan, payments and notifications

A member opens Profile, Progress, the workout plan, the membership plan, History, a payment receipt, Renew, Pay for session and Notifications and finds each one built on its own structure in the new look, in light and dark and in English, French and Arabic, with nothing lost: every action, number and state they had before is still there. Profile gains the Language and Appearance choices in its Preferences group (the controls and their logic are built in Epics 32 and 33; this epic only gives them their place and look). Payments look right (a type-only amount block and a three-step timeline) while payment logic is untouched (NFR-030). Two screens that could not scroll now do (workout plan, notifications).

Screens and ids (confirmed against the EXPERIENCE.md route table): MA-12 Profile, MA-15 Progress, MA-28 Progress entries, MA-29 Progress photo, the Log entry sheet (`sheet-log-entry`, hosted by MA-15 and MA-12 here and by MA-27 in Epic 37), MA-26 Workout plan, MA-13 Plan, MA-11 History, MA-14 Payment receipt, MA-30 Renew, MA-17 Pay for session, MA-25 Notifications. MA-23 Weekly goal, MA-18, MA-19, MA-21, MA-24 belong to Epic 35 and MA-09, MA-10 to Epic 34; their Profile rows only link to them here.

Shared components. Every shared component is built once in Epic 32: Story 32.9 (buttons, input, switch row, segmented control, focus ring, form frame), Story 32.10 (banner, toast, status chip, error face, empty state, permission notice, skeleton, notice card, refresh row) and Story 32.11 (list row, section header, stat numeral, avatar, gym logo, back control, bottom sheet, sheet header). Stories here reuse them by those ids and build none of them; the back control's mirrored arrow is Story 33.11's, the FCFA formatter `formatFcfa` and the bidi helpers are Story 33.3's, and the layout-direction reader is `isRtlLayout()` of Story 33.7. Built first in this epic, because they are specific to these screens: `timeline` (36.11, reused by 37.6), `weight-chart` (36.5), `notification-icon` (36.12), `sheet-log-entry` (36.3), the label-and-value `detail` variant of `ListRow` (36.8, the first story that needs it, reused by 37.4), and the 24-pt gym mark on the Profile avatar corner (36.2).

Shared proof rules for every story below. Commands: `pnpm --filter @gymos/mobile test` (vitest, node only, `src/**/*.test.ts`, no component renderer), `pnpm run typecheck`, `pnpm run check:i18n`, `pnpm --filter @gymos/mobile lint` (in the gate since 32.2; no new error and no new warning on the touched files). Component rendering, layout and contrast are proved by the owner on a device (FR-269), once at the end of the epic; each story names the device check. Several existing tests read screen source text (`lib/weeklyRing.source.test.ts` reads `app/(tabs)/profile.tsx`; `lib/engagementGate.test.ts` reads `app/progress/*`); when a story moves or restyles pinned code it updates those tests in the same commit by changing only where or how the assertion reads, never dropping or loosening a behavioural assertion, and lists each such change in its notes. New i18n keys are added to `en.json`, `fr.json` and `ar.json` (Arabic is a draft until the native reader signs it off); new copy is never concatenated.

**FRs covered:** FR-256 (these screens), FR-257, FR-259 and FR-262 (placement of the controls on Profile), FR-261 (gym identity on Profile and the receipt), FR-265 (icons on these screens)
**NFRs addressed:** NFR-030 (payments, privacy and counting frozen), NFR-031, NFR-033 (offline progress logging unchanged), NFR-034 (language and theme choice never breaks a flow)
**UX-DRs covered:** UX-DR24, UX-DR26, UX-DR40, UX-DR41, UX-DR42, UX-DR61, UX-DR64, UX-DR77, UX-DR82, UX-DR84, UX-DR124, UX-DR125, UX-DR126, UX-DR127, UX-DR128, UX-DR129, UX-DR130, UX-DR132, UX-DR137, UX-DR138, UX-DR139, UX-DR140, UX-DR141, UX-DR142, UX-DR143, UX-DR144, UX-DR145, UX-DR147, UX-DR148, UX-DR150, UX-DR151, UX-DR152, UX-DR154, UX-DR155, UX-DR156, UX-DR157, UX-DR158, UX-DR163, UX-DR184, UX-DR185, UX-DR208, UX-DR209, UX-DR46, UX-DR79, UX-DR146, UX-DR164, UX-DR165, UX-DR168, UX-DR169, UX-DR170, UX-DR171, UX-DR172
**Logic changes carried:** workout plan scroll container (36.7, UX-DR208); notifications scroll container (36.12, UX-DR209). No other logic changes. Profile only hosts the Language and Appearance controls whose logic is Epics 32 and 33 (theme store, language source of truth, restart sheet, restart blocked during a payment, decimal separator); this epic does not edit that logic.
**Depends on:** Epic 32 (tokens, themes, type scale, Phosphor icons, the foundation and structure components of Stories 32.9 to 32.11, Appearance control and store), Epic 33 (Arabic catalogue and RTL layout rules from 33.5 and 33.11, Language control and restart sheet from 33.8, restart block from 33.9, decimal separator by locale from 33.12, `formatFcfa`, the date and time patterns and `lib/bidi.ts` from 33.3, `isRtlLayout()` from 33.7). Epics 34 and 35 are not code dependencies.

### Story 36.1: Profile: separate presentation from logic

As a developer working on the member app,
I want Profile's presentation split from its data and handlers,
So that the redesign in 36.2 can change how Profile looks without touching how it works.

*Delivers FR-257, NFR-030, UX-DR124 (structure only). MA-12. Files: `apps/mobile/src/app/(tabs)/profile.tsx` (1073 lines when this plan was written; record the real count at story start, since 32.5 and 33.8 add the Appearance and Language controls first), new `apps/mobile/src/components/profile/` presentational files, `apps/mobile/src/lib/weeklyRing.source.test.ts`, `apps/mobile/src/lib/engagementGate.test.ts`.*

**Acceptance Criteria:**

**Given** the Profile screen as it stands after Epics 32 to 35
**When** its JSX is split along the seams in EXPERIENCE "Screen Migration Notes" item 1
**Then** `components/profile/` holds presentational pieces for: identity (avatar, name, "gym · plan" line, load error and loading), the edit-in-place section, the Account rows, the Training rows (weekly goal, My visits, Badges, Anonymous, Progress), the Preferences controls (the Language and Appearance controls exactly as 32.5 and 33.8 left them), the Notifications section and the first-open notice modal wrapper
**And** each piece receives data and callbacks as props and imports no `supabase`, no `@/services/*`, no `useFocusEffect` and no data hook
**And** the visible result is unchanged: same rows, same order, same strings, same old styling (the restyle is 36.2).

**Given** the handlers and effects in `profile.tsx`
**When** the split is done
**Then** the logic stays in `profile.tsx` or moves verbatim into hooks under `apps/mobile/src/hooks/` with no edit to its body
**And** these are unchanged and named in the story notes as the "must not break" list from EXPERIENCE MA-12: the Language control as 33.1, 33.8 and 33.9 left it (optimistic with rollback, `noteLanguageSynced`, restart sheet, restart blocked during a payment), the log-out cache-clearing sequence (`clearCachedProgressPayload(); void clearShown(); void clearBadgesCache(); void clearShieldNotices();` then `clearCachedWorkoutPlan()`), the edit dirty check and the row-count check on the `users` update, the Anonymous toggle with `anonymousPendingRef` and the first-open notice, the engagement rows read from the device copy first, the switch semantics (`checked = !optedOut`), and the reuse of `LogEntrySheet` and of `/onboarding/body-profile?from=profile`.

**Given** `lib/weeklyRing.source.test.ts` and `lib/engagementGate.test.ts` read `app/(tabs)/profile.tsx` as text (the pinned `engagementEnabled && renderAnonymousRow()` order, the My visits row pattern, the `<Modal visible={noticeOpen} ... presentationStyle="fullScreen">` line, the `handleToggleAnonymous` slice, the sign-out sequence, the no-literal-sentence scan, the `t('engage.*')` key scan, the engagement-gate allowlist)
**When** JSX moves into `components/profile/*`
**Then** those assertions are repointed to the file that now holds each piece (the scan lists gain the new files so no piece escapes the sentence and key scans) with the same conditions, order and keys
**And** no assertion is dropped or loosened, and each repointed assertion is listed in the story notes.

**Given** the proof for a presentation-only change
**When** the story is done
**Then** `pnpm --filter @gymos/mobile test` passes before the first edit and after the last with the same number of tests or more
**And** `pnpm run typecheck`, `pnpm run check:i18n` and `pnpm --filter @gymos/mobile lint` show no new error or warning
**And** the new files contain no hex colour literal that was not already in `profile.tsx` (the lint allowlist from 32.2 does not grow).

**Given** the owner opens Profile on a device after the story
**When** they walk every row in English and French (dark theme is enough; this story changes no look)
**Then** each row opens the same destination as before (edit in place, History, language, weekly goal, My visits, Badges, Anonymous switch and "See the leaderboard", Progress, Body profile, Log a progress entry, the three notification switches, Log out with its confirm alert)
**And** sprint-status gets a `last_updated` line; the real file sizes before and after are recorded in the story notes.

### Story 36.2: Profile redesign: identity, stat strip, grouped lists, Language and Appearance

As a member,
I want Profile to show who I am and my settings in clear groups,
So that I find a setting at once and see my gym's identity.

*Delivers FR-256, FR-259 and FR-262 (placement), FR-261, NFR-031, NFR-034, UX-DR24, UX-DR40, UX-DR41, UX-DR42, UX-DR64, UX-DR124, UX-DR184, UX-DR185, UX-DR140 to UX-DR145, UX-DR147, UX-DR148, UX-DR154 to UX-DR158. MA-12. Files: `apps/mobile/src/app/(tabs)/profile.tsx`, `apps/mobile/src/components/profile/*`, `apps/mobile/src/lib/leaderboardView.ts` (view model, copy keys unchanged), `apps/mobile/src/locales/en.json`, `fr.json`, `ar.json`.*

**Acceptance Criteria:**

**Given** the archetype "Identity, stat strip, grouped list" (DESIGN archetype table, UX-DR124)
**When** Profile loads
**Then** the dominant element is the identity block: `avatar` at 72 with the 24-pt gym mark on its end-bottom corner (UX-DR64, UX-DR184), the member's name at `{typography.headline}`, and one `body` line "gym · plan" ("No active plan" when there is none)
**And** below it come the stat strip and then grouped divided lists under `section-header`s in this order: Account (Edit profile, History), Training (Weekly goal, My visits, Badges, the Anonymous leaderboard switch, Progress, Body profile, Log progress entry), Preferences (Language, Appearance), Notifications (three switches with helpers); Log out is a `button-destructive` at the end
**And** rows are plain `list-row`s with no card, no icon chip and no leading icon `[ASSUMPTION: no leading icons]`, a `caret-right` at the end edge (mirrored in RTL); no gear, no new route, and no version, support, privacy, terms or delete-account row is added.

**Given** the stat strip
**When** the engagement area is on for this member
**Then** it shows up to three `stat-numeral`s with captions: streak weeks (from `engagement.streakWeeks` in the `getMyEngagement` result Profile already reads, no new read), weekly goal in days (the existing `getMyWeeklyGoal` value), badges earned (the existing `useBadgeRows` count)
**And** a value that does not exist (no run, no goal read yet, no badge) is left out, never shown as "0", and the whole strip is absent when the engagement area is off or `engagementEnabled` is false
**And** the plan name inside the strip, if shown, uses `heading` and may wrap to two lines (UX-DR42); the strip repeats only facts already shown in words below.

**Given** the Preferences group
**When** Profile renders it
**Then** Language and Appearance are each a label with a full-width `segmented-control` of three options below it: Language in English, Français and the Arabic name, each in its own script; Appearance in System, Light and Dark (controls and choices from 33.8 and 32.5)
**And** this story only places and styles them: no change to the theme store, `useTheme`, the language handler, `languageSync`, the restart sheet or the payment-in-flight block (the diff touches none of those files)
**And** the selected option shows the outlined thumb and heavier weight (UX-DR46), the control stacks into radio rows above 130% font scale, and each option has the role and "1 of 3" state the spine lists.

**Given** gym identity (UX-DR184, UX-DR185)
**When** the gym has a logo
**Then** the existing `gyms` read in `loadProfile` adds `logo_url` to its select (the same row Home already reads; no new query) and the logo shows unclipped on `surface-raised` with `sm` radius and a hairline, never recoloured
**And** a gym with no logo shows no mark and the gym name stays in the "gym · plan" line; after a gym switch no logo or name from the previous gym remains.

**Given** the Training rows and the Anonymous switch
**When** the member uses them
**Then** destinations, the `engagementEnabled` gating of My visits, Badges and the Anonymous row, the order (Anonymous after My visits, before Progress) and the toggle logic are as in 36.1
**And** the Anonymous row keeps today's copy verbatim: label `engage.profile.anonymous.label` "Appear as Anonymous on the gym leaderboard", helpers `helperOn`, `helperOff` and `helperUnseen`, link `link` "See the leaderboard", with the existing `a11yOn` and `a11yOff` accessibility labels (pinned by `leaderboardView.test.ts`)
**And** the switch is the native switch (`switch` component), disabled offline or while saving with a one-line reason shown under it when offline `[ASSUMPTION: copy]`; the first-open notice modal keeps its presentation (full screen, only closes) and uses the shared `back-control` of Story 32.11 instead of the text arrow.

**Given** the states of Profile (UX-DR140 to UX-DR148)
**When** each occurs
**Then** loading shows a skeleton shaped like the identity block and the groups (today the whole screen shows only a spinner); a failed core load shows the `error-face` with "Try again" in place of the blocks (warning tone, not red); a notifications-load failure keeps its own inline retry inside the Notifications group; the avatar shows the first letter of the first name or a `user` silhouette while no name exists; the profile-save failure toast uses the shared `toast` (the `useFocusToast` hook and its call stay)
**And** photo permission denied in edit shows the inline line plus "Open settings" (opens the OS settings) `[ASSUMPTION: settings action as on MA-05]`
**And** the OS push-permission-denied note with "Open settings" is verify-in-code-first: no exported function in `services/pushTokens.ts` reads the OS notification permission today, so the story does not add a new permission read; it records the note in `deferred-work.md` as a follow-up unless an existing export is found
**And** suspended shows the existing generic error until the root guard moves the member to MA-32; offline keeps the Anonymous switch disabled and leaves language and theme working.

**Given** edit in place
**When** the member taps Edit profile
**Then** the stacked fields (name with a visible label above the `input`, photo) appear in place with Save and Cancel, the phone number shown only here as an isolated run (`isolateLtr`, Story 33.3) with the "contact your gym" line, and the existing dirty check and row-count check unchanged
**And** Save is the one `button-primary` of that state and Cancel a `button-tertiary`.

**Given** themes, languages and accessibility (UX-DR154 to UX-DR158, UX-DR168 to UX-DR170)
**When** the owner reviews Profile in Light and Dark, English, French and Arabic with right-to-left
**Then** every colour is a token, positions are logical (switches at the end edge, chevrons mirrored, avatar mark at the end), gym and member names use first-strong direction, digits are Western
**And** at 200% font scale nothing clips, rows grow, every action stays reachable by scrolling, hit areas are at least 44 (48 on Android), screen title and section headers are `header`, glyphs beside words are hidden from assistive tech, and a language switch re-announces the title.

**Given** the proof
**When** the story is done
**Then** `pnpm --filter @gymos/mobile test` (including `weeklyRing.source.test.ts`, `engagementGate.test.ts`, `leaderboardView.test.ts`, `badgesView.test.ts`, `weeklyGoalSheet.test.ts`, `streakReminder.test.ts`, `languageSync.test.ts`, `notificationPreferences.test.ts`), `pnpm run typecheck`, `pnpm run check:i18n` and mobile lint pass, and a source-reading test (new, `lib/profileLayout.source.test.ts`) pins the group order and that the strip is gated on `engagementEnabled`
**And** device check: Profile in both themes and three languages with the QA persona from `scripts/epic30-31-qa` (`state.mjs --list`), the dark-gate case with `epoch.mjs off`, and a brand-new member for the no-plan and no-strip case; run `teardown.mjs` before any CI run.

### Story 36.3: Log entry sheet

As a member,
I want the progress entry form to be easy to fill and save,
So that logging weight, measurements, a note or a photo takes a minute.

*Delivers FR-256, FR-254, NFR-033, UX-DR84, UX-DR141, UX-DR144, UX-DR148, UX-DR154 to UX-DR158, UX-DR165. Hosts: MA-15 "Log", MA-12 "Log a progress entry" (and MA-27 in Epic 37, which reuses the same component unchanged). Files: `apps/mobile/src/components/LogEntrySheet.tsx` (328 lines), `apps/mobile/src/app/progress/index.tsx`, `apps/mobile/src/app/(tabs)/profile.tsx`, `apps/mobile/src/locales/*.json`.*

**Acceptance Criteria:**

**Given** the existing `LogEntrySheet` props (`visible`, `onClose`, `onSaved`) and logic
**When** the sheet is restyled as `sheet-log-entry` over the shared `bottom-sheet` of Story 32.11
**Then** it keeps being route-agnostic with the same props, the stable `clientEntryId` across retries (regenerated only after a successful save), `logProgressEntry` online and `queueOfflineProgressEntry` offline, the "at least one value, note or photo" rule and the photo picker through `openPhotoPicker`
**And** none of `services/progress.ts`, `lib/photo-upload.ts` or `lib/offline-sync-context.tsx` is edited.

**Given** the layout (UX-DR84)
**When** the sheet opens
**Then** it is a full-height scrolling sheet with the title "Log progress" at `heading` and Close (`x`, `back-control`) at the end edge
**And** fields appear in this order with a visible label above each and the unit inside the label, isolated with `isolateLtr` (Story 33.3): Weight (kg) full width; a `section-header` "Measurements" with Waist, Chest, Hips, Arms, Thighs (cm) in two columns with a 12 gap above 360 pt width and below 130% font scale, otherwise one column; Note (multiline, three lines, placeholder "How are you feeling?"); Photo
**And** every numeric field uses the decimal keypad, there is still no date field, and the comma separator is whatever 33.12 accepted.

**Given** the photo field
**When** the member adds a photo
**Then** "Add photo" is a `button-compact` opening the existing picker; once set, a 72-pt thumbnail (`sm` radius) appears with "Change photo" and "Remove photo" as `button-tertiary`
**And** permission denied, too large and upload failed keep their existing keys as inline lines, with an "Open settings" action on permission denied `[ASSUMPTION: settings action]`.

**Given** saving
**When** the member has typed nothing
**Then** "Save entry" (`button-primary`, pinned above the keyboard) is disabled with the persistent helper "Add at least one value or a photo" under it
**And** while saving it shows a spinner with its width locked and both Close and Cancel are ignored (as today); Cancel is a `button-tertiary` and, like Close, discards typed values
**And** invalid values show "Check the values you entered and try again." in the danger field-error style (icon plus words, linked to the field, focus to the first invalid field); a failed save shows "Couldn't save your entry. Check your connection and try again." as a warning banner inside the sheet with the typed values kept.

**Given** online and offline
**When** the save succeeds online
**Then** the sheet closes and the host refetches as it does today, and a toast reads "Entry saved" `[ASSUMPTION: copy]`
**And** offline the entry is queued, the sheet closes and the host shows its existing pending-sync banner, so logging works offline in both themes (NFR-033).

**Given** themes, languages and accessibility
**When** the owner opens the sheet in Light and Dark, English, French and Arabic
**Then** colours are tokens, labels sit at the start edge, numerals and units are LTR isolates (`isolateLtr`, Story 33.3), the sheet title is a `header` and takes focus on open, the background is hidden from assistive tech, focus returns to the opening control on close, and the sheet exposes a dismiss action
**And** at 200% font scale the sheet scrolls, nothing clips and Save stays reachable above the keyboard.

**Given** the proof
**When** the story is done
**Then** existing mobile tests, typecheck, i18n parity and mobile lint pass with no new error; no test is added that claims to render the sheet
**And** device check: open the sheet from Profile and from Progress, save online, save in airplane mode and confirm the pending-sync banner on Progress, try Save with nothing typed, deny and allow photo permission; both themes; English and Arabic; sprint-status `last_updated` line added.

### Story 36.4: Progress: extract the pure view logic

As a developer working on the member app,
I want the Progress screen's calculations pulled out of the screen file and tested,
So that the redesign in 36.5 cannot change a number or a rule by accident.

*Delivers FR-257, NFR-030, UX-DR137 (rules only). MA-15. Files: `apps/mobile/src/app/progress/index.tsx` (647 lines), new `apps/mobile/src/lib/progressView.ts` and `apps/mobile/src/lib/progressView.test.ts`, `apps/mobile/src/lib/engagementGate.test.ts`.*

**Acceptance Criteria:**

**Given** the helpers that live inside `progress/index.tsx` today (`buildWeightChartGeometry`, `buildMeasurementRows`, `resolveDeltaColor`, `formatChartDate`, `formatDelta` as 33.12 left it, the `MEASUREMENT_FIELDS` list and the chart constants)
**When** they move to `lib/progressView.ts` as pure functions
**Then** their bodies are unchanged except that `resolveDeltaColor` returns a role name (`success` or `neutral`) instead of a hex colour, so the screen maps it to a token
**And** the screen imports them and behaves as before.

**Given** the delta rule
**When** a test pins it
**Then** `progressView.test.ts` asserts: `lose_weight` with a falling weight is `success`, `build_muscle` with a rising weight is `success`, any other goal, a null goal, a null delta or an opposite direction is `neutral`, and no input ever returns a danger role (the delta is never red)
**And** it asserts the chart geometry returns no path and no points for fewer than two weight entries, maps the oldest entry to the start x and the newest to the end x, and keeps every point inside the padded box
**And** it asserts a measurement row exists only with two or more values and carries the latest value and the difference to the previous one.

**Given** the pinned source assertions in `engagementGate.test.ts` for `app/progress/*`
**When** the helpers move
**Then** those assertions still pass unchanged (the Back handler text, no `BottomTabInset`, `router.push('/progress/entries')`, the own `GymAccentColorProvider`)
**And** the screen's data flow is untouched: `getCachedProgressPayload`, `getCurrentMember`, `loadProgressScreenData`, the request-id guard, refetch on focus, point reset on a new payload, signed photo URLs for one hour, a failed secondary read degrading to empty, and the cache cleared at sign-out.

**Given** the proof
**When** the story is done
**Then** the visible screen is unchanged; `pnpm --filter @gymos/mobile test`, `pnpm run typecheck`, `pnpm run check:i18n` and mobile lint pass with no new error
**And** device check: Progress opens in English and French with the same numbers, chart, measurements and photos as before the story; sprint-status `last_updated` line added.

### Story 36.5: Progress redesign: weight line, measurements, photos

As a member,
I want my weight line and latest numbers to be the first thing I see,
So that I can tell at a glance whether I am moving toward my goal.

*Delivers FR-256, NFR-030, NFR-033, UX-DR77, UX-DR79, UX-DR137, UX-DR140 to UX-DR148, UX-DR154 to UX-DR158, UX-DR163. MA-15. Files: `apps/mobile/src/app/progress/index.tsx`, new `apps/mobile/src/components/WeightChart.tsx`, `apps/mobile/src/lib/progressView.ts`, `apps/mobile/src/locales/*.json`.*

**Acceptance Criteria:**

**Given** the archetype "Weight line" (UX-DR137)
**When** Progress loads with entries
**Then** the dominant element is the weight line: `weight-chart` full width, 160 high, with the current weight stated directly above it at `{typography.hero-numeral}` as the chart's caption (not a second dominant), then the "since start" delta, and "Log" as the one `button-primary`
**And** below come measurements as divided `list-row`s (latest cm and delta, shown only with two or more values), the photos block under a `section-header`, and a "View all entries" `button-tertiary`
**And** the title row has the `back-control` at the start with the same fallback as today (`router.canGoBack() ? router.back() : router.replace('/profile')`).

**Given** the chart (UX-DR77)
**When** it renders
**Then** it is drawn with `react-native-svg` as today (no chart library added): one `accent-fill` line at 2.5 stroke with round joins, 8-pt dots each with a 44-pt hit area (nearest point), `border` gridlines, `caption` axis labels in `text-secondary`, and a tooltip in `inverse-surface` and `inverse-text` reading "date · N kg"
**And** it carries one sentence label for assistive tech (first value, latest value, change), the entries list (36.6) is its equivalent, the time axis puts the oldest at the start edge so it mirrors in RTL `[ASSUMPTION: confirm with the native Arabic reader]`
**And** with fewer than two weight points it shows the chart-empty line (existing `chartEmptyState` key) instead of a line.

**Given** the delta and goal colour
**When** the delta is shown
**Then** it uses `status-success-text` only when the weight moves toward the goal by the rule pinned in 36.4 and otherwise `status-neutral-text`, never red
**And** the decimal separator and the Western digits follow 33.12 and the date patterns of 33.3 (no `toFixed` or `toLocaleDateString` left in the screen).

**Given** photos and privacy (UX-DR147)
**When** the photo grid renders
**Then** thumbnails are 72 pt with `sm` radius, a `lock-simple` badge at the end corner when not shared with the coach, and per-photo loading and failure states drawn with Phosphor icons in place of the emoji ("⚠️" and "🔒" are removed), each thumbnail labelled by its date
**And** the signed-URL handling, one-hour expiry, privacy default and the "visible to you and your assigned coach only" rule are unchanged, and opening a photo still pushes `/progress/photo/[id]` with the same params.

**Given** the states (UX-DR140 to UX-DR144)
**When** each occurs
**Then** first load shows a skeleton shaped like the weight block, chart and rows; a failed load shows the `error-face` with "Try again"; the empty state shows one sentence, a Log button and one of the three allowed stock images (the Progress photos image from FR-266, through the image slot of `empty-state`, Story 32.10) or, if the image is not yet licensed, the 48-pt glyph variant of `empty-state`
**And** the pending-sync banner ("Some entries haven't synced yet") and the cached-data banner use the shared `banner` (warning tone), offline logging still works and queues, and suspended keeps today's generic error (neutral wording is not part of the revamp, EXPERIENCE "Unverified existing behaviour").

**Given** themes, languages and accessibility
**When** the owner reviews Progress in Light and Dark, English, French and Arabic
**Then** every colour is a token (the `#F87171`, `#3A2A12`, `#5C4420` and `#FBBF24` literals in the file are gone), units and numbers are LTR isolates (`isolateLtr`, Story 33.3), the lock badge sits at the end corner, the title is a `header`
**And** the current-weight numeral fits on one line at 130% numeral cap with the fit rule, 200% font scale does not clip, the chart points keep their 44-pt hit area, and pull-to-refresh has the visible "Refresh" equivalent (UX-DR163).

**Given** the proof
**When** the story is done
**Then** `progressView.test.ts`, `engagementGate.test.ts` and all other mobile tests, typecheck, i18n parity and mobile lint pass; no render test is claimed
**And** device check: a member with weight entries, photos (shared and private) and a goal of lose weight and of build muscle (no kit seeds progress entries today: log them by hand in the app on a persona from `scripts/epic30-31-qa`, or assign a goal in onboarding), plus a new member for the empty state, plus airplane mode with a queued entry; both themes; English and Arabic; sprint-status `last_updated` line added.

### Story 36.6: Progress entries and photo viewer

As a member,
I want a clear list of my entries and a clear photo view with a share switch,
So that I can delete an entry or choose to share a photo with my coach without doubt.

*Delivers FR-256, NFR-030, UX-DR138, UX-DR139, UX-DR140 to UX-DR148, UX-DR154 to UX-DR158, UX-DR163. MA-28, MA-29. Files: `apps/mobile/src/app/progress/entries.tsx` (303 lines), `apps/mobile/src/app/progress/photo/[id].tsx` (200 lines), `apps/mobile/src/locales/*.json`.*

**Acceptance Criteria:**

**Given** MA-28 with the archetype "Divided list with summary line" (UX-DR138)
**When** it loads
**Then** the dominant element is the title at `headline` with one `body` summary line ("14 entries, newest first", a plural ICU message) above plain divided `list-row`s
**And** each row shows the date at the start (the date pattern of 33.3), the names of the fields recorded with no values (the existing `summarizeEntry` rule), and "Delete" at the end as the destructive text action with a `trash` glyph (no container, 44 high), not a compact button
**And** the `back-control` is 44 pt (it is smaller today) with the same fallback `router.canGoBack() ? router.back() : router.replace('/progress')`.

**Given** delete behaviour
**When** the member taps Delete
**Then** the existing destructive confirm alert opens and, on confirm, the existing soft delete runs and the entry leaves the list; the wording stays "delete", never "permanently"
**And** Delete is disabled offline or while another delete runs, the existing connectivity banner uses the shared `banner`, and a per-row spinner shows while that row deletes
**And** `deleteProgressEntry`, the request-id guard, the cache-first read of `getCachedProgressPayload`, newest-first order and field names without values are unchanged.

**Given** the MA-28 states
**When** each occurs
**Then** loading shows a skeleton of rows, a failed load the `error-face`, an empty list the `empty-state` (existing `progress.entries.empty` sentence, no stock image), and pull-to-refresh keeps working with the visible "Refresh" equivalent
**And** suspended keeps today's generic error (no neutral wording added).

**Given** MA-29 with the archetype "Photo viewer" (UX-DR139)
**When** the screen opens from the Progress grid
**Then** the dominant element is the photo, contained (letterboxed, `contain`) on `surface` in a box the full content width and at most 60% of the screen height, no zoom, with the `back-control` in the title row above the photo (never over it)
**And** under it is a "Share with coach" switch row (`switch`, label at the start, the existing helper `progress.photoDetail.shareDescription`, switch at the end) and an error line under the row on failure.

**Given** the MA-29 behaviour that must not change
**When** the member toggles sharing
**Then** the write is immediate with a revert on failure (`setProgressPhotoSharing`), the switch is disabled while the write is pending, sharing defaults to private, `sharedWithCoach` still arrives by route params with its current shape, the signed URL is never persisted or logged, and Progress refetches on focus so its lock badge updates
**And** loading shows a framed 24-pt `text-secondary` spinner centred in the photo box (the one accepted non-skeleton load) and an image error shows the existing `errorLoadFailed` line in the same box.

**Given** the MA-29 offline item
**When** the story reads `progress/photo/[id].tsx`
**Then** it verifies that the screen reads no connectivity state today (it does not call `useOfflineSync`), so the offline banner and disabled switch are not built and the item is recorded in `deferred-work.md` as a follow-up `[verify in code first; absent, therefore not built]`.

**Given** themes, languages and accessibility
**When** the owner reviews both screens in Light and Dark, English, French and Arabic
**Then** colours are tokens (the `#F87171` literals are gone), Delete sits at the end edge and the date at the start in RTL, the switch at the end edge, dates use Western digits
**And** the photo carries a date label, rows and the switch row are 56 pt minimum with 44 (48 Android) hit areas, 200% font scale wraps the field names without clipping, and the title is a `header`.

**Given** the proof
**When** the story is done
**Then** the mobile tests (including the `engagementGate.test.ts` assertions on both files), typecheck, i18n parity and mobile lint pass
**And** device check: delete an entry with confirm and with Cancel, delete while offline (disabled), open a private photo and a shared photo, toggle sharing on and off, confirm the lock badge on Progress changes; both themes; English and Arabic; sprint-status `last_updated` line added.

### Story 36.7: Workout plan with a scroll container

As a member,
I want to see my whole workout plan and mark exercises done,
So that a long plan is never cut off at the bottom of the screen.

*Delivers FR-256, NFR-030, UX-DR132, UX-DR140 to UX-DR145, UX-DR154 to UX-DR158, UX-DR163, UX-DR208. MA-26. Files: `apps/mobile/src/app/workout-plan.tsx` (405 lines), `apps/mobile/src/locales/*.json`, new `apps/mobile/src/lib/workoutPlanView.ts` and `workoutPlanView.test.ts`.*

**Acceptance Criteria:**

**Given** the archetype "Divided list with summary line" (UX-DR132)
**When** a plan loads
**Then** the dominant element is the plan name at `headline` with one summary line ("6 exercises", a plural ICU message) above plain numbered rows, and "Mark all complete" is a `button-tertiary` on its own line under the summary so a long plan name never wraps against it
**And** each row has the ordinal in `heading` made by a locale formatter (no hard-coded ". " after `orderIndex`), the exercise name in `body-strong`, sets and reps in `body-small`, the coach note in `body-small` `text-secondary`, "completed N times, last {date}" in `body-small` `status-success-text`, and "Mark complete" as a `button-compact` outline at the end
**And** long exercise names wrap (essential facts are not ellipsised), coach notes may ellipsise at two lines.

**Given** the logic change "workout plan scroll container" (UX-DR208)
**When** the screen content is taller than the viewport
**Then** the content between the title row and the bottom inset is inside a `ScrollView` (or `FlatList`), so every exercise and the Mark buttons can be reached by scrolling
**And** this is the only logic-adjacent change on the screen: the load flow, `requestIdRef`, the cache-first offline path (`getCachedWorkoutPlan`), `logWorkoutCompletion`, `queueOfflineWorkoutCompletion` with `client_completion_id`, the optimistic completion, "Mark all" stopping on the first suspension refusal, one action at a time and the refetch on focus are unchanged
**And** a pull-to-refresh calling the existing `loadScreen` is added with a visible "Refresh" equivalent `[ASSUMPTION: pull to refresh]`.

**Given** the proof of the scroll container
**When** the story is done
**Then** a source-reading test (`workoutPlanView.test.ts` or a `workoutPlan.source.test.ts`) asserts the exercise rows are rendered inside a `ScrollView` or `FlatList` and that `loadScreen`, `logWorkoutCompletion`, `queueOfflineWorkoutCompletion` and the suspended branch are still called from the same places; the pure ordinal and summary formatter is tested with 1, 2 and 12 exercises in the three languages
**And** the owner scrolls a plan of at least 12 exercises on a small phone at 200% font scale and confirms everything is reachable and nothing else on the screen moved.

**Given** the states (UX-DR140 to UX-DR145)
**When** each occurs
**Then** loading shows a skeleton of rows; a load failure the `error-face` with "Try again"; no plan the `empty-state` card (existing `emptyState` sentence); cached data the `banner` "Showing your last synced data. Reconnect to refresh."; a suspended gym shows the neutral card (`common.gymSuspended`, `status-neutral-text`, never "check your connection"); per-button loading shows a spinner inside the pressed button only
**And** offline completions still queue and show the same optimistic result.

**Given** themes, languages and accessibility
**When** the owner reviews the screen in Light and Dark, English, French and Arabic
**Then** the `#F87171` and `#10B981` literals are gone, the back control sits at the start (mirrored), dates follow the 33.3 patterns with Western digits, and the ordinals use the locale separator
**And** each row is one logical group for screen readers (name, sets and reps, note, completions, then the button), hit areas are 44 (48 Android), and 200% font scale wraps without clipping.

**Given** the proof
**When** the story is done
**Then** the mobile tests, typecheck, i18n parity and mobile lint pass
**And** device check: a plan assigned to the member by a coach from the dashboard (no kit seeds a workout plan today), mark one, mark all, then airplane mode mark one and reconnect, plus the suspended gym case from `scripts/epic23-qa/seed.mjs` if a member can be added to it `[ASSUMPTION: small kit addition]`; both themes; English and Arabic; sprint-status `last_updated` line added.

### Story 36.8: Membership plan and payment receipt

As a member,
I want my plan details and each payment receipt laid out as plain labelled rows,
So that I can read my price, dates and payment facts without a wall of text.

*Delivers FR-256, FR-261, NFR-030, UX-DR26, UX-DR40, UX-DR126, UX-DR127, UX-DR140 to UX-DR145, UX-DR152 (amount formatting), UX-DR154 to UX-DR158, UX-DR169 to UX-DR172 (applied), UX-DR184, UX-DR185. MA-13, MA-14. Files: `apps/mobile/src/app/plan.tsx` (338 lines), `apps/mobile/src/app/(tabs)/history/payment/[id].tsx` (205 lines), `apps/mobile/src/constants/subscription-status.ts`, `apps/mobile/src/constants/payment-status.ts`, `apps/mobile/src/locales/*.json`, and `formatFcfa` from `apps/mobile/src/lib/localeFormat.ts` (Story 33.3, imported, not added).*

**Acceptance Criteria:**

**Given** the FCFA formatter `formatFcfa` of Story 33.3 (UX-DR172)
**When** this story starts
**Then** it imports `formatFcfa` from `lib/localeFormat.ts` (built and tested in Story 33.3: integer, no decimals, grouped "25,000 FCFA" in English, "25 000 FCFA" in French with a non-breaking space, Western digits and English grouping in Arabic, the suffix "FCFA", the whole amount returned as one LTR isolate) and does not add a second formatter file
**And** no screen in this story builds "{amount} {currency}" by concatenation, and later payment stories reuse the same function.

**Given** MA-13 with the archetype "Summary" (UX-DR127)
**When** the plan loads
**Then** the dominant element is the plan name at `headline` with the `status-chip` on the line under it (never beside it, so a long name wraps cleanly; a grace-period chip keeps its `warning` icon, colour plus icon plus label), one `body` summary line (the price per period) above divided detail rows: Price per period, Duration, Active from, Expires, Access
**And** detail rows are the label-and-value `detail` variant that this story adds to the shared `ListRow` of Story 32.11 (the first story that needs it; Story 37.4 reuses it) (label `body-small` `text-secondary` at the start, value `body-strong` at the end, labels wrap, values never ellipsise), shown only when the field exists
**And** the screen is wrapped in a plain scroll container (no logic) and the close control is at the end edge of the title row (`router.back()` as today).

**Given** the data on MA-13
**When** the plan has a billing interval
**Then** the interval (monthly or annual) stays visible, folded into the Price per period value through a plural-safe ICU message ("per month", "per year"), and the row labelled "Billing" (`plan.billingLabel`) is removed because Voice forbids billing words to a member `[spine decision: no row labelled "billing"; no information is lost]`
**And** the query is not filtered to active (expiring, grace and expired members still see their plan), the status label and colour come from the paired status tokens, and a malformed join still falls to the error face
**And** for a pay-per-session plan the screen shows only values it can read today (the price, "No fixed duration", "No expiry"); the spine's "price per day, Covers the whole day, lapse caption" variant reuses the existing keys `paySession.coversDay` and `home.sessions.lapseCaption` only if the plan type is `pay_per_session`, and no new data is read.

**Given** MA-14 with the archetype "Amount and status timeline" in its read-only form (UX-DR126, UX-DR184)
**When** a receipt loads
**Then** the dominant element is the amount at `display-numeral` (the FCFA value with the unit in `heading`, the one-line fit rule from 32.3, never split at a digit group) with the `status-chip` under it, as a type-only block on `background` (not the hero module), with the gym logo (unclipped, `surface-raised`, `sm` radius, never recoloured) and name above it
**And** below are plain detail rows, each only when the record has the field: Plan (or "Paid session: plan"), Method, Date and time, Reference (an isolated LTR run via `isolateLtr` of Story 33.3, "No reference" when empty), Recorded by (the gym name for support records, FR-195), Use by or Used on (sessions), Member
**And** the gym logo needs `logo_url` added to the existing `gyms` select on this screen `[ASSUMPTION: logo added to the existing gym-name row]`, and a gym with no logo shows the name only.

**Given** the receipt rules that must not change
**When** the receipt is shown
**Then** it stays member-scoped, voided payments stay hidden, a flagged session payment reads "Failed" and a flagged subscription payment reads "Flagged" (both danger chips), no billing language is used, a free session has no receipt, and there is no share, copy or refund action; only Back
**And** `getPaymentReceipt` and `services/payments.ts` are not edited (`payments.receiptActor.test.ts` passes unchanged).

**Given** the states
**When** each occurs
**Then** both screens show a skeleton while loading; MA-13 a `error-face` on load failure (with the offline sentence when connectivity is already known, otherwise the generic text) and a neutral "no subscription" line (not red); MA-14 the single load error with "Try again"
**And** suspended keeps the generic error on MA-13 and the gate catches MA-14 (neutral wording is not part of the revamp).

**Given** themes, languages and accessibility
**When** the owner reviews both screens in Light and Dark, English, French and Arabic
**Then** colours are tokens (no `#F87171`), the price, reference and dates are LTR isolates with Western digits (`isolateLtr` and `localeFormat` of Story 33.3), labels and values mirror, there is no ": " join between label and value, and the status chip word is announced
**And** the amount stays on one line at the 130% numeral cap, 200% font scale does not clip, and titles are `header`s.

**Given** the proof
**When** the story is done
**Then** `payments.receiptActor.test.ts`, `sessionState.test.ts` and `sessionState.cover.test.ts` pass unchanged, the `localeFormat` tests of Story 33.3 pass unchanged, and typecheck, i18n parity and mobile lint pass
**And** device check: `scripts/epic19-qa` `state.mjs paid`, `none`, `expired` and `exempt` for the plan states, receipts of a subscription payment, a paid session and a flagged payment (`tara.mjs failed` then open it from History), a gym with a logo and one without; both themes; English, French and Arabic; sprint-status `last_updated` line added.

### Story 36.9: History

As a member,
I want my check-ins and payments in one plain list with a summary line,
So that I can see my last visits and payments at a glance and open a receipt.

*Delivers FR-256, NFR-030, UX-DR24, UX-DR40, UX-DR41, UX-DR125, UX-DR140 to UX-DR145, UX-DR152, UX-DR154 to UX-DR158, UX-DR163. MA-11. Files: `apps/mobile/src/app/(tabs)/history/index.tsx` (628 lines), `apps/mobile/src/components/ui/SegmentedControl.tsx` (the shared control of 32.9, used as is and not edited), `apps/mobile/src/locales/*.json`, new `apps/mobile/src/lib/historyView.ts` and `historyView.test.ts`.*

**Acceptance Criteria:**

**Given** the archetype "Divided list with summary line" (UX-DR125)
**When** History opens
**Then** the dominant element is the title at `headline` with one `body` summary line under it ("12 check-ins this month" on Check-ins, "Last payment 25,000 FCFA on 12 Oct" on Payments, both plural or ICU messages using `formatFcfa` and the date patterns of Story 33.3), above plain divided rows
**And** the segmented control (Check-ins default, Payments) keeps its default and order, month headers (month and year pattern) group the rows, and "View Plan" stays reachable as a `button-tertiary` to `/plan`.

**Given** a row
**When** it renders
**Then** line one has the title at the start in `body-strong` (payments: the amount; check-ins: "Checked in" with the existing duration) and a `status-chip` at the end (payments always; check-ins only when pending sync), and line two in `body-small` shows the date and time, then "plan · method"
**And** a payment not approved or flagged shows a danger chip ("Failed" for a session payment, "Flagged" for a subscription payment), payments keep their existing status tokens through `constants/payment-status.ts`, free sessions never appear in Payments, and no billing words are used
**And** tapping a payment opens `/history/payment/[id]` and a check-in row has no detail, as today.

**Given** the data behaviour
**When** the lists load and page
**Then** the summary-line values come from the rows already loaded and the existing queries (no new query, no count call), pagination stays at 20 with its cursors and per-segment state, pull-to-refresh and the page-error retry keep working, and the Refresh row gives the visible equivalent (UX-DR163)
**And** the pure parts (summary sentence input, month grouping, amount and "plan · method" line) live in `lib/historyView.ts` with tests: grouping a list crossing a month boundary, an empty list giving no summary count, a failed payment showing the Failed chip role, and a free session excluded.

**Given** the states (UX-DR140 to UX-DR145)
**When** each occurs
**Then** first load shows a skeleton of rows per segment; each segment has its own empty sentence (existing `history.payments.empty` and `history.checkins.empty`, the check-in empty state keeps its "Check In" action); a failed first load shows the `error-face` with "Try again"; a failed next page shows the inline retry row; offline shows the error face on first load and loaded pages stay
**And** suspended keeps the generic error until the gate moves the member.

**Given** themes, languages and accessibility
**When** the owner reviews History in Light and Dark, English, French and Arabic
**Then** colours are tokens (no `#F87171`), the amount and times are LTR isolates (`isolateLtr`, Story 33.3), no `textAlign: right` is used, chevrons and the chip sit at the end edge, dates use Western digits and the 12-hour English and 24-hour French and Arabic time patterns
**And** essential text ("plan · method", amounts, status words) is at least 14 sp, the segmented control stacks into radio rows above 130% font scale, 200% font scale wraps without clipping, and the chip word is announced.

**Given** the proof
**When** the story is done
**Then** `historyView.test.ts`, `payments.test.ts`, `payments.receiptActor.test.ts`, `sessionState.test.ts` and the rest of the mobile tests, typecheck, i18n parity and mobile lint pass
**And** device check: a member with check-ins across two months, a verified payment, a failed session payment and a flagged subscription payment (kit `scripts/epic19-qa` `demo-data.mjs` adds paid, blocked and refunded history), a brand-new member for both empty states, airplane mode on first load; both themes; English, French and Arabic; sprint-status `last_updated` line added.

### Story 36.10: Payments: separate presentation from the phase machine

As a developer working on the member app,
I want the Renew and Pay for session phase views separated from the payment logic and given their own copy keys,
So that the restyle in 36.11 can change how payments look without any chance of changing how they work.

*Delivers FR-257, NFR-030 (payments frozen), UX-DR129 (own copy keys), UX-DR150. MA-30, MA-17. Files: `apps/mobile/src/app/renew.tsx` (406 lines), `apps/mobile/src/app/pay-session.tsx` (456 lines), new `apps/mobile/src/components/payment/` presentational files, `apps/mobile/src/lib/realtime/paymentStatus.ts` (read only), `apps/mobile/src/locales/*.json`, new `apps/mobile/src/lib/paymentPhases.source.test.ts`.*

**Acceptance Criteria:**

**Given** the two screens that each hold a copy of the same six-phase machine (`idle`, `sending`, `pending`, `stillWaiting`, `verified`, `flagged`)
**When** their presentation is extracted
**Then** `components/payment/` holds presentational views for the amount block, the payer phone row, the phase message, the initiate-error line, the success view and the failure view, taking props and callbacks only
**And** nothing that decides a phase moves or changes: the `useEffect` that subscribes with `subscribeToPaymentStatus`, the safety-net poll with `fetchPaymentStatus` every `POLL_INTERVAL_MS` (5 000), the `STILL_WAITING_MS` (45 000) timer, `handleConfirm`, `handleTryAgain`, the resume of a pending payment through `getPendingMemberPayment` (purpose `subscription` for Renew, `session` for Pay for session), the `payment_already_pending` guard, the loading button that blocks double submit, the phone validation through `initiatePaymentSchema`, `resolveRefusal` and `SESSION_LAPSE_DAYS` eligibility, the Haptics success and error on Pay for session and `router.replace('/checkin')` all stay in the two screen files, byte for byte.

**Given** the shared copy
**When** Pay for session no longer borrows Renew's keys
**Then** Pay for session gets its own keys under `paySession.*` for what it borrows today from `renew.*` (the plan and price labels, payer phone and hint, sending text, the pending title, the still-waiting line and the not-approved line) with the same wording in English and French and a draft in Arabic, and changes to Renew wording no longer reach it
**And** `i18n` parity passes in the three languages and no key is left unused.

**Given** the frozen payment logic needs proof that survives a refactor
**When** the story is done
**Then** a new source-reading test `lib/paymentPhases.source.test.ts` asserts, for both screen files, the phase union lists exactly the six phases, `STILL_WAITING_MS = 45_000` and `POLL_INTERVAL_MS = 5000` (or `5_000`) are present, `subscribeToPaymentStatus` and `fetchPaymentStatus` are both called, the pending lookup passes the right purpose, and `components/payment/*` imports no `supabase`, no `@/services/*` and no `@/lib/realtime/*`
**And** the existing payment tests pass before and after: `services/payments.test.ts` (pending purpose filter, `permission_denied` for both initiate calls), `services/payments.receiptActor.test.ts`, `lib/sessionState.test.ts` (`resolveRefusal`) and `lib/sessionState.cover.test.ts`.

**Given** that no component renderer exists
**When** the owner checks the extraction
**Then** a device walk through every existing phase proves nothing visible changed, using the Epic 19 kit: `scripts/epic19-qa/start-edge-functions.sh`, `node scripts/epic19-qa/fake-tara.mjs &` (fake provider on port 4010), `node scripts/epic19-qa/seed.mjs`, `scripts/epic19-qa/start-mobile.sh`, `node scripts/epic19-qa/state.mjs none` then Pay on the session screen, approve with `tara.mjs success`, decline with `tara.mjs failed`, leave one unanswered for 45 s for the still-waiting line; and `state.mjs expired` then Renew `[ASSUMPTION: the kit's expired member reaches /renew; if not, assign a short-dated plan from the dashboard]`
**And** no payment state, timeout, retry or fallback is added, and this story edits no file under `supabase/`.

**Given** the lint and size rules
**When** the story is done
**Then** `pnpm run typecheck`, `pnpm run check:i18n` and mobile lint show no new error; the real file sizes before and after are in the story notes; sprint-status `last_updated` line added.

### Story 36.11: Renew and Pay for session: amount block and timeline

As a member,
I want to see the amount I am paying and exactly where my payment stands,
So that I know when to approve on my phone and when it is done.

*Delivers FR-256 (the phases that exist today), NFR-030, NFR-031, NFR-034 (no flow broken by theme or language), UX-DR61, UX-DR128, UX-DR129, UX-DR150, UX-DR151, UX-DR152, UX-DR140 to UX-DR145, UX-DR154 to UX-DR158, UX-DR164, UX-DR165, UX-DR169 to UX-DR172. MA-30, MA-17. Files: `apps/mobile/src/app/renew.tsx`, `apps/mobile/src/app/pay-session.tsx`, `apps/mobile/src/components/payment/*`, new `apps/mobile/src/components/ui/Timeline.tsx`, new `apps/mobile/src/lib/paymentTimeline.ts` and `paymentTimeline.test.ts`, `apps/mobile/src/locales/*.json`.*

**Acceptance Criteria:**

**Given** the archetype "Amount and status timeline" (UX-DR128, UX-DR129)
**When** either screen loads
**Then** the dominant element is the price at `display-numeral` (formatted FCFA through `formatFcfa` of Story 33.3, one line, the fit rule from 32.3, the unit in `heading`) in a type-only block on `background`, not the hero module, with the plan line under it (and, on Pay for session, "Covers the whole day" and the lapse caption)
**And** the title row has the title at the start and Close (`x`, `back-control`) at the end edge calling `router.back()` as today, then the payer phone row (idle and sending), the primary action, the timeline and the phase message, in a scrollable container with the primary action reachable above the keyboard
**And** on Renew the expiry date and status are not shown and not added.

**Given** the timeline component `timeline` (UX-DR61)
**When** it is built here
**Then** it is a vertical list of steps with 24-pt nodes joined by a 2-pt `border-strong` line at the start edge, a 16-pt glyph in each reached node, step title in `body-strong` and a `body-small` line, and an accessibility label of step title plus state word ("Request sent, done", "Approve on your phone, waiting for you", "Confirmed, not yet")
**And** node states are pending (outline, no glyph), active (`status-action-fill` with `hourglass` and a finite pulse from `useFinitePulse`, Story 32.8, that stops under reduced motion), success (`status-success-fill` with `check`) and failure (`status-danger-fill` with `x`); a `node-neutral` variant (`status-neutral-fill`) is built for Epic 37's MA-31; no unknown or blocked node state is built (follow-up).

**Given** the three named steps and the phases that exist today (UX-DR150, UX-DR151)
**When** the phase changes
**Then** the timeline is not shown in Idle and appears when Sending starts with the steps "Request sent", "Approve on your phone" and "Confirmed", and the node states follow this table, computed by a pure function `paymentTimeline(phase)` in `lib/paymentTimeline.ts`: Sending = active, pending, pending; Pending = done, active (action-required violet), pending; Still waiting = done, active, pending plus the calm line; Verified = done, done, done; Flagged (the one failure the code has: declined or refused) = done, failure with the line "Not approved", pending
**And** step 1's line reads "Sending to {phone}" while sending then "Sent to {phone}" with the phone as an LTR isolate (`isolateLtr`, Story 33.3), step 2's line "Confirm the payment in your mobile money prompt. You can leave this screen; the payment continues." `[ASSUMPTION: copy; the leave-and-return claim is true today because a pending payment resumes on mount]`, step 3 empty until done then "Payment received"
**And** after 45 s the one existing calm line "Still waiting for confirmation. This can take a minute." appears under the timeline and nothing else changes, no timer is shown, and there is no member-side time limit.

**Given** no payment logic may change (NFR-030)
**When** the story is done
**Then** no payment state, timeout, retry or fallback is added: no "unknown" state, no retry-blocked state, no "Pay at the front desk" action, no differentiated failure reason, no offline-while-waiting banner, no "View receipt" link and no "Use by" on success (all follow-up, designed in the spine and not built)
**And** the diff to `renew.tsx` and `pay-session.tsx` changes only what is rendered and the `timeline` prop derived from the existing `phase`; `STILL_WAITING_MS`, `POLL_INTERVAL_MS`, the effects and handlers are untouched, which `paymentPhases.source.test.ts` from 36.10 keeps pinning
**And** `paymentTimeline.test.ts` asserts the table above for every one of the six phases, that Idle has no timeline, and that no phase yields a failure node except Flagged.

**Given** the other existing phases (UX-DR150)
**When** each occurs
**Then** Loading shows a skeleton of the amount and phone row; load error, no active plan and not available show the `error-face` with Back in the warning tone, except "not available" on Pay for session and the not-eligible case, which show the info-tone "See the front desk" face (today they render in red); initiate errors show one inline warning-tone line above the button (the cash-fallback wording is text only, `gym_suspended` is the neutral "temporarily unavailable" line) and return to Idle
**And** Sending shows a spinner inside the button with its width locked, the phone field disabled, and "Sending payment request"; Verified shows the check, "Renewal complete" with Done (Renew) or "Paid session confirmed" with "Scan now" (Pay for session, success haptic, `router.replace('/checkin')`); Flagged shows "This payment wasn't approved. You can try again." with Try again (and Back on Pay for session, error haptic), never a reason and never a timeout shown as failed.

**Given** the payer phone and copy rules (UX-DR152, UX-DR165)
**When** the member edits the payer phone
**Then** the existing `PhoneInput` (countries `tara-money`) and its validation are unchanged, the field is laid out LTR inside RTL screens, labelled above, and defaults to the member's phone
**And** copy tells the member to approve on their phone and that they may leave the screen, never "Do not close this window", and the "!" in "Renewal complete!" is removed (Voice: no exclamation marks).

**Given** announcements and accessibility (UX-DR157, UX-DR158)
**When** the phase changes
**Then** each change is announced (request sent, still waiting, confirmed, not approved) through `announce` from `lib/a11y.ts` (Story 32.8: `AccessibilityInfo.announceForAccessibility` on iOS and a live region on Android), focus stays on the primary control or moves to the failure title, and each timeline step carries its label with state
**And** hit areas are 44 (48 Android), 200% font scale wraps without clipping, the amount holds one line at the 130% numeral cap, and glyphs beside words are hidden from assistive tech.

**Given** themes, languages and RTL
**When** the owner reviews both screens in Light and Dark, English, French and Arabic
**Then** colours are tokens (no `#F87171`), the status-action violet, success green and danger red read in both themes with the contrast the spine computed, the amount, phone and reference are LTR isolates with Western digits (`isolateLtr` and `formatFcfa`, Story 33.3), and the timeline nodes sit at the start edge reading top to bottom
**And** with the gym accent very pale and very dark (set in the dashboard Settings) the primary button stays legible.

**Given** the proof
**When** the story is done
**Then** the existing payment tests pass (`payments.test.ts`, `payments.receiptActor.test.ts`, `sessionState.test.ts`, `sessionState.cover.test.ts`), `paymentPhases.source.test.ts` and `paymentTimeline.test.ts` pass, and typecheck, i18n parity and mobile lint pass
**And** device check, a walk through the existing phases with the Epic 19 kit (`start-edge-functions.sh`, `fake-tara.mjs` on port 4010, `seed.mjs`, `start-mobile.sh`, `state.mjs none`/`expired`, `tara.mjs success` and `failed`, 45 s unanswered): idle, sending, waiting for approval, still waiting, success on both screens, not approved on both, not available and not eligible, in both themes and in English, French and Arabic; the owner confirms no new state appears and a late approval of a payment still resolves the screen; the sandbox or kit is local only, never production; sprint-status `last_updated` line added.

### Story 36.12: Notifications with a scroll container and type icons

As a member,
I want to read all my notifications in a clear list,
So that I can see what changed and which ones I have not read.

*Delivers FR-256, NFR-030, UX-DR24, UX-DR40, UX-DR82, UX-DR130, UX-DR140 to UX-DR145, UX-DR154 to UX-DR158, UX-DR163, UX-DR171, UX-DR209. MA-25. Files: `apps/mobile/src/app/notifications.tsx` (252 lines), `apps/mobile/src/services/notificationHistory.ts` (read only), new `apps/mobile/src/components/NotificationIcon.tsx`, new `apps/mobile/src/lib/notificationsView.ts` and `notificationsView.test.ts`, `apps/mobile/src/locales/*.json`.*

**Acceptance Criteria:**

**Given** the archetype "Divided list with summary line" (UX-DR130)
**When** Notifications opens
**Then** the dominant element is the title at `headline` with one `body` summary line ("3 unread" or "You're all caught up", a plural ICU message) above plain divided rows, with Close (`x`, `back-control`) at the end edge of the title row calling `router.back()`
**And** day headers (relative-day pattern from 33.3: Today, Yesterday, then the short date) group the rows under `section-header`s.

**Given** the logic change "notifications scroll container" (UX-DR209)
**When** the history is longer than the viewport
**Then** the rows sit inside a `ScrollView` or `FlatList` (today the list is a `View` and cannot scroll), so all rows up to the 50-row cap are reachable
**And** the only other change to behaviour is none: `getNotificationHistory(memberId, 50)`, `getCurrentMember`, the optimistic mark-as-read with rollback through `markNotificationRead` (row-count guard), tap marks read only with no navigation (no deep link, follow-up), and the Home bell badge refreshing on Home focus are unchanged
**And** a source-reading test asserts the rows are rendered inside a scroll container and that `handleRowPress` still calls `markNotificationRead` with the rollback.

**Given** the row (UX-DR130, UX-DR82)
**When** a notification renders
**Then** from the start edge it has an 8-pt unread dot gutter (empty for read rows), a 36-pt `notification-icon`, then the text column (title `body-strong` in `text-primary` when unread, `body` in `text-secondary` when read; a two-line `body-small` body; the time at the end edge in `body-small`), and the whole row is the tap target with a 56-pt minimum
**And** the type icons follow the map in a pure `notificationsView.ts` (tested for all eight codes and for an unknown code falling back to a neutral bell): N-01 `clock` warning, N-02 `warning` warning, N-03 `warning-circle` danger, N-04 `wallet` success, N-05 `wallet` danger, N-06 `barbell` neutral, N-07 `calendar-blank` neutral, N-08 `bell-ringing` neutral, always a status tint with the glyph in the matching status text, never the accent, hidden from assistive tech
**And** the server text is shown as stored (Arabic arrives through the Epic 33 templates), `numberOfLines` for the body is two and the full text is not lost for an essential fact.

**Given** a failed mark-as-read
**When** the write returns false
**Then** the row reverts to unread as today and a toast shows the profile-style save-failed message `[ASSUMPTION: toast on failure, silent today]` using the shared `toast`.

**Given** the states (UX-DR140 to UX-DR145)
**When** each occurs
**Then** first load shows a skeleton of rows; a failed load shows the `error-face` with "Try again"; no notifications shows the `empty-state` "No notifications yet. Class reminders and payment updates appear here." (the existing `notifications.empty` sentence is extended with the second sentence in the three languages) with a bell glyph and no stock image; when 50 rows are shown a one-line note says only the latest 50 are listed
**And** offline shows the error face on a first load and loaded rows stay; suspended is caught by the gate and shows the generic error until then.

**Given** themes, languages and accessibility
**When** the owner reviews Notifications in Light and Dark, English, French and Arabic
**Then** the `#F87171` literal is gone, the unread dot sits at the start and the time at the end (mirrored in RTL), times follow the 33.3 patterns with Western digits, and the Material icon map is replaced by Phosphor
**And** the unread state is carried by the dot plus the heavier title (not colour alone) and announced ("unread"), each row is one element reading type, title, body and time, the notification time is at least 14 sp, 200% font scale wraps without clipping, and hit areas are 44 (48 Android).

**Given** the proof
**When** the story is done
**Then** `notificationsView.test.ts`, the source-reading test and all existing mobile tests, typecheck, i18n parity and mobile lint pass
**And** device check: a member with at least 12 notifications of mixed types (the Epic 30-31 kit produces N-08 rows through `job.mjs`; other types come from the local senders or inserted rows `[ASSUMPTION: no kit seeds N-01 to N-07]`), scroll to the oldest, tap an unread row (it reads), tap with airplane mode on (reverts and toasts), a new member for the empty state; both themes; English, French and Arabic; sprint-status `last_updated` line added.

## Epic 37: Onboarding and gates

A new member's first minutes (language, phone, code, profile, goal, experience, plan, optional body profile) and the two gate screens (awaiting registration, gym suspended) look and read right in light and dark, in English, French and Arabic. Each screen has one dominant element, every state is designed, nothing the member could do before is lost, and the gate screens name the member's gym with its logo when that data can be read. The platform accent is used throughout; a gym colour is never shown before a gym is known.

**FRs covered:** FR-256 (these screens), FR-261 (gym name and logo on the gates), FR-263 (these screens laid out right to left, working with the restart sheet of 33.8 and the onboarding persistence of 33.10). Applied on these screens through the shared parts of earlier epics: FR-252, FR-253, FR-254, FR-258, FR-262, FR-264, FR-265.
**NFRs addressed:** NFR-030, NFR-031, NFR-034
**UX-DRs covered:** UX-DR6, UX-DR7, UX-DR24, UX-DR33, UX-DR40, UX-DR50, UX-DR51, UX-DR53, UX-DR54, UX-DR61, UX-DR64, UX-DR87, UX-DR89, UX-DR95, UX-DR97, UX-DR98, UX-DR99, UX-DR100, UX-DR103, UX-DR105, UX-DR107 to UX-DR117, UX-DR140 to UX-DR145, UX-DR154 to UX-DR159, UX-DR161, UX-DR163, UX-DR165, UX-DR167 to UX-DR172, UX-DR180, UX-DR183, UX-DR184, UX-DR207, UX-DR153
**Logic changes carried:** gym name and logo on the gate screens (MA-31, MA-32), in Story 37.6. Onboarding persistence across a language restart and the restart sheet are Epic 33 (33.10 and 33.8): these stories work with them and rebuild neither.
**Depends on:** Epic 32 (tokens, themes, Phosphor icons from 32.7, button, input and focus ring from 32.9, banner, skeleton and error face from 32.10, avatar, gym logo, back control, bottom sheet and list row from 32.11, the announce and reduced-motion helpers from 32.8), Epic 33 (account language from 33.1, Arabic catalogue from 33.5, the Language control and restart sheet from 33.8 reached at MA-01, onboarding persistence from 33.10, logical layout and the left-to-right OTP and phone rows from 33.11, `formatFcfa`, the date patterns and `lib/bidi.ts` from 33.3, `isRtlLayout()` from 33.7), Epic 34 (the launch mark from 34.2), Epic 36 (the timeline from 36.11, the Log entry sheet from 36.3, the `detail` variant of `ListRow` from 36.8).

**Route and MA id confirmation (EXPERIENCE.md Information Architecture route table, checked against `apps/mobile/src/app`).** MA-01 `/onboarding/language`, MA-02 `/onboarding/phone`, MA-03 `/onboarding/otp`, MA-04 `/onboarding/lockout`, MA-05 `/onboarding/profile`, MA-06 `/onboarding/goal` (the Goal step), MA-07 `/onboarding/experience` (the Experience step), MA-08 `/onboarding/plan`, MA-27 `/onboarding/body-profile` (also `?from=profile`), MA-32 `/suspended`, MA-31 `/awaiting-registration`. Not to be confused with `app/goal.tsx` (MA-23, the weekly goal sheet), which is Epic 35.

**Rules that apply to every story below.**
- Reuse before building. The shared parts named in each story's "Reuse" line were built by earlier epics in the first story that needed them. Find them in `apps/mobile/src/components` and `apps/mobile/src/lib`, reuse them, and do not write a second copy. Where a named part is not in the code when the story starts, build only the minimum this story needs and say so in the story's notes.
- Platform accent only. No file under `apps/mobile/src/app/onboarding` and neither gate screen mounts `GymAccentColorProvider` (one exception, MA-27 with `?from=profile`, in 37.5). The accent roles are primary action, selection and progress (UX-DR180).
- Frozen (NFR-030): the OTP digit filter and single hidden input, the onboarding write order at MA-08, the `isOnboarded` wait at MA-27, gate precedence (suspended over awaiting registration over onboarding over tabs), the sequencing guard in `app/onboarding/_layout.tsx`, the lockout back interception. The OTP lockout "Try again" dead end stays as it is, restyled only (follow-up, not built).
- Arabic keys. Every new or changed catalog key is added to `en.json`, `fr.json` and the Arabic file from Story 33.5, and `pnpm run check:i18n` stays green. Arabic values are drafts for the native reader (FR-262, Story 38.7), not final copy.

---

### Story 37.1: Language and phone, with the country picker

As a new member,
I want to pick my language and enter my phone number on screens that are clear in any theme and language,
So that my first minute in the app is calm and I know exactly what to do next.

*Delivers FR-256, FR-253, FR-254, FR-262, FR-263, FR-264, NFR-030, NFR-031, UX-DR24, UX-DR33, UX-DR40, UX-DR50, UX-DR51, UX-DR53 (row variant), UX-DR87, UX-DR99, UX-DR107, UX-DR108, UX-DR165, UX-DR167, UX-DR183, MA-01 and MA-02 screens. Files: `apps/mobile/src/app/onboarding/language.tsx` (91 lines), `apps/mobile/src/app/onboarding/phone.tsx` (121), `apps/mobile/src/components/ui/PhoneInput.tsx` (208), `apps/mobile/src/components/ui/CountryPickerModal.tsx` (195), new `apps/mobile/src/components/ui/OptionRow.tsx`, new `apps/mobile/src/lib/countrySearch.ts`, new `apps/mobile/src/lib/phoneExample.ts`, new `apps/mobile/src/lib/languageRows.ts` (unless `lib/locales.ts` of 33.2 or Story 33.10 already holds the list), `apps/mobile/src/locales/en.json`, `fr.json` and the Arabic file. Reuse: Phosphor icons (32.7), button and input (32.9), banner (32.10), the shared `BottomSheet` and `BackControl` (32.11, mirrored arrow from 33.11), `isolateLtr` from `lib/bidi.ts` (33.3).*

**Acceptance Criteria:**

**Given** the Language screen (MA-01, archetype Single-question step, "Language rows" in DESIGN)
**When** it renders
**Then** its dominant element is three full-width `option-row` rows, row variant, in this fixed top-to-bottom order: English, Français, العربية, each name in its own script at `{typography.headline}`, each at least 72 high, with no card chrome and no flag emoji (UX-DR33, UX-DR53, UX-DR107)
**And** the names are fixed strings in one list (`languageRows.ts`), never translated and never read from the active language, and the list has a vitest test for its order, its three language codes and its native names
**And** above the rows is one small label line "Language / Langue / اللغة" with each word tagged with its own language through `accessibilityLanguage` (iOS; best effort on Android); the line is the group label for the rows and has the `header` role
**And** the old two headings (`onboarding.language.headingEn`, `headingFr`) and the flag emoji in `language.tsx` are gone; the title row has no back control (first screen, as today)

**Given** the Language screen opens
**When** the device language is English, French or Arabic
**Then** the matching row is preselected the way `detectDeviceLocale()` returns it today (Story 33.2 maps Arabic): a `check` at the end edge and the 2-pt `accent-fill` underline in place of the divider, and nothing happens until the member taps (UX-DR53, UX-DR107)
**And** a tap on any row keeps today's order of events: `setLanguage` in the onboarding context, then `i18n.changeLanguage`, then navigation to `/onboarding/phone`, with no Continue button
**And** a tap on the Arabic row (a direction change) goes through the restart sheet and persisted-language path that Stories 33.8 and 33.10 put in this handler; this story does not rebuild the sheet or the persistence, and it keeps the handler's order unchanged. Verify in code that the handler still calls the 33.10 path after the restyle
**And** a tap selects and never deselects, with no change in row height or border width (no layout shift)

**Given** the session-expired banner is on the MA-01 spec (UX-DR99, an "unverified existing behaviour" item)
**When** the story starts
**Then** the developer greps `apps/mobile/src` for a redirect to MA-01 on a lost session and for a "session expired" string (the last check found none, `.working/verified-facts.md`)
**And** if no redirect exists, no banner is built, nothing is added to the root guard, and the item is written to `_bmad-output/implementation-artifacts/deferred-work.md` as follow-up with the grep result and date
**And** if a redirect does exist, MA-01 shows the shared `banner` in the info tone with "Your session expired. Please log in again." above the rows, kept until dismissed or until a language is picked, and the banner is not an error face (no "Try again")

**Given** the Phone screen (MA-02, Single-question step, control-dominant)
**When** it renders
**Then** the title "Enter your phone number" is at `{typography.headline}` with one helper line under it ("We'll send you a one-time verification code"), then the phone row (country-code button, then the number field), then a helper example, then the inline error slot, then Continue pinned above the keyboard (UX-DR108)
**And** the phone row is laid out left to right in every language, and its text aligns to its own text start, and the whole row is one isolated left-to-right run (UX-DR169, Story 33.11's phone row rule is reused, not redone)
**And** the helper example is derived from the selected country by a pure function in `phoneExample.ts` (for Cameroon it returns "+237 6 XX XX XX XX"; a country with no example returns null and the screen shows the generic catalog helper) `[ASSUMPTION: the example pattern is derived from the country's mobile example number, not a hand-written table]`, and its vitest test covers Cameroon, one more Sub-Saharan country and an unknown code
**And** the form scrolls and Continue stays reachable above the keyboard at 200% font scale (UX-DR165); `keyboardType` stays `number-pad`, `autoFocus` stays on, and the back control returns to MA-01
**And** `PhoneInput` gains only additive optional props (the example line and a callback that says whether the number field is empty), both off by default, so `onChange` still emits a valid E.164 string or `null` and `renew.tsx` and `pay-session.tsx`, which also use it, behave exactly as before (no prop change at their call sites)

**Given** the Phone screen states and the one validation rule (UX-DR51)
**When** the member types, leaves the field, or taps Continue
**Then** Continue is disabled only while the number field is empty; once something is typed it is enabled, and a tap on an invalid number does not submit but shows "Enter a valid phone number (e.g. +237 6 XX XX XX XX)" under the field in the danger tone with a `warning-circle` icon and words, linked to the field for assistive technology, moves focus to the field and announces the error; the error also appears when the field loses focus after an edit, never per keystroke, and clears when an edit makes the number valid `[ASSUMPTION: today's Continue is disabled until the number is valid; the spine's rule is applied and the owner confirms on a device]`
**And** the submitting state is a spinner inside Continue with its width unchanged; "not registered" shows today's sentence ending "Contact your gym to get an invite" with no action; a network or rate-limit failure shows the shared network sentence in the warning tone (never red)
**And** when `useOfflineSync().isConnected` is false at the moment a send fails, the line reads "You're offline. Connect to continue." instead of the network sentence `[ASSUMPTION: copy and trigger]`
**And** autofill hints `textContentType="telephoneNumber"` and `autoComplete="tel"` on the number field are an `[ASSUMPTION]` item with no logic change: because the field holds only the national number, the owner checks on a device that an autofilled international number does not double the country code; if it does, the hints are removed, not worked around (none exist today, so they are not a pass condition)

**Given** the country picker (`sheet-country-picker`, opened from the country-code button; also used by `renew.tsx` and `pay-session.tsx` through `PhoneInput`)
**When** it opens
**Then** it is a full-height sheet on the shared `BottomSheet` of Story 32.11 with the title "Select country", a visible Close control (Phosphor `x`, 44 hit area, labelled "Close"), swipe-down, scrim tap and Android back dismissal, focus moved to the title on open and returned to the country-code button on close (UX-DR87, UX-DR163)
**And** a search `input` comes first, then divided rows built on the `list-row` pattern: a 24-pt flag emoji hidden from assistive technology (the only place flag emoji remain), the country name at `{typography.body-strong}`, the dial code at `{typography.body-small}` at the end edge as a left-to-right run, and a `check` in `text-primary` on the selected row (UX-DR40)
**And** the list stays alphabetical by the displayed name (as today), search ignores accents and curly apostrophes and matches the name or the dial code, an empty result reads "No country matches" in the compact empty state, and selecting a row selects, closes and clears the query. The accent-folding and filter logic moves unchanged into `countrySearch.ts` with a vitest test (accented and plain queries for "Côte d'Ivoire", a dial-code query, an empty query, no match)
**And** each row is one element for a screen reader ("Côte d'Ivoire plus 225") with its selected state, and the Sub-Saharan filter, the held-number extra option and the other strings pinned in `apps/mobile/src/lib/phoneInputTargetCountries.source.test.ts` still pass unchanged

**Given** the six shared screen checks, with the MA-01 and MA-02 facts above
**When** reviewed in light and dark, English, French and Arabic
**Then** colours come only from tokens (the `#F87171` literal in `phone.tsx` is gone and the file leaves the hex allowlist from Story 32.2), the selection and primary action use the platform accent in both themes, and the screens meet contrast (NFR-031, UX-DR154)
**And** in Arabic both screens mirror (the check sits at the end edge, the back arrow mirrors, text aligns to the start) while the phone row, the dial code and the example stay left to right, digits are Western, and the country list is in Arabic names from Story 33.5 (UX-DR168, UX-DR169, UX-DR170)
**And** at 200% font scale (iOS AX2, Android 200% with Display size largest, 280 dp wide) nothing clips: rows and the country-code button use `minHeight` and wrap, the form scrolls, and hit areas are at least 44 pt on iOS and 48 dp on Android with 8 between adjacent targets (UX-DR155, UX-DR156)
**And** the language rows are `radio` in a group labelled by the label line, each exposing its position ("1 of 3") from one catalog ICU key and its selected state, the screen titles are `header` and receive focus after navigation, and errors are announced (UX-DR157, UX-DR158); the slide into MA-02 and back follows the start-to-end axis and becomes an opacity fade under reduced motion (UX-DR100)
**And** MA-01 needs no network and shows no loading, empty or error face; MA-02 shows the states above; neither is reachable while suspended (gate precedence), so neither has a suspended state (UX-DR140, UX-DR144, UX-DR145)

**Given** behaviour parity (NFR-030)
**When** the story is finished
**Then** the existence check (`phone_has_membership`) still runs before `signInWithOtp`, `setPhone` and the push to `/onboarding/otp` happen as before, the E.164 contract, `autoFocus` and the Sub-Saharan list are unchanged, and the sequencing guard still sends `/phone` back to MA-01 while `language` is null
**And** proof: the new tests above; the 39 existing mobile test files pass (`pnpm --filter @gymos/mobile test`), including `phoneInputTargetCountries.source.test.ts`; `pnpm run typecheck`, `pnpm run check:i18n` and `pnpm --filter @gymos/mobile lint` are green; `sprint-status.yaml` gets a `last_updated` entry
**And** device check (owner, before the full owner review checklist of Story 38.1): MA-01 and MA-02 in light and dark, English, French and Arabic; the Arabic row's restart flow from 33.8 and 33.10 still works; the number pad on a phone whose keyboard language is Arabic shows Western digits (UX-DR167: if Arabic-Indic digits appear, record it as a finding, since the digit filter is frozen); an Android phone with Display size largest; the country picker opened from Renew and Pay for session looks the same and still selects

---

### Story 37.2: Verification code and lockout

As a new member,
I want the code screen to show six clear boxes that fill from the left in every language, and the lockout to tell me plainly how long to wait,
So that entering my code is quick and a locked state never feels like the app is broken.

*Delivers FR-256, FR-253, FR-254, FR-263, FR-264, NFR-030, NFR-031, UX-DR50, UX-DR51, UX-DR98, UX-DR103, UX-DR105, UX-DR109, UX-DR110, UX-DR159, UX-DR165, UX-DR167, UX-DR169, MA-03 and MA-04 screens. Files: `apps/mobile/src/app/onboarding/otp.tsx` (262 lines), `apps/mobile/src/app/onboarding/lockout.tsx` (184), `apps/mobile/src/components/ui/OtpInput.tsx` (89), new `apps/mobile/src/lib/otpView.ts`, `apps/mobile/src/locales/en.json`, `fr.json` and the Arabic file. `apps/mobile/src/app/onboarding/_layout.tsx` is read, not changed. Reuse: Phosphor icons (32.7), button variants and the shared `input` states (32.9), `isolateLtr` from `lib/bidi.ts` (33.3), `lib/spoken.ts` for the countdown spoken form (32.8), `announce` from `lib/a11y.ts` and `hooks/use-reduce-motion.ts` (32.8).*

**Acceptance Criteria:**

**Given** the code screen (MA-03, Single-question step, control-dominant)
**When** it renders
**Then** the dominant element is the six code boxes under a `{typography.headline}` title ("Enter the code"), with the back control, the masked phone line ("Sent to +237 ***** 1234", the number isolated with `isolateLtr` (Story 33.3) as one left-to-right run inside one catalog message), a 24-high line that holds the spinner or the error, and the resend row (UX-DR109)
**And** the boxes are 44 wide and 56 high with a gap of 8 (304 in total) and shrink to 40 wide under 360 pt window width (280 in total, the usable width at 320); each uses the `input` look (`surface`, `border-strong`, control radius) and a filled box takes the accent selection border; box digits cap at 130% font scale with the numeral fit rule so a digit never clips (UX-DR50, UX-DR154)
**And** the boxes always fill left to right in every language, including Arabic: the row sets its own left-to-right direction so it is not mirrored by the screen's layout direction, and this is checked where Story 33.11 already set it (`OtpInput.tsx` today has a plain `flexDirection: 'row'` with no direction, so it would mirror)

**Given** the OTP behaviour that is frozen
**When** the member types or pastes
**Then** there is still exactly one hidden `TextInput` with `keyboardType="number-pad"` and `maxLength` 6 driving the boxes, `handleCodeChange` still strips non-digits and slices to six, the sixth digit auto-submits for typed and pasted input alike, the input is `editable={false}` while verifying, success still replaces to MA-06 (existing name) or MA-05 (no name), and the resend re-entrancy guard is unchanged
**And** the digit filter expression may move to a named pure function in `otpView.ts` only if its behaviour is identical, proven by a vitest test (spaces, letters, Arabic-Indic digits are stripped, seven or more digits are cut to six, an empty string stays empty)
**And** a source-reading test pins: one `TextInput` in `OtpInput.tsx`, `number-pad`, `maxLength`, the `verifyOtp` call, `router.replace` after success, `phone === null` redirect in the sequencing guard; and it fails if a second `TextInput` is added
**And** when Story 33.10 restores an entered code, the boxes show it from the screen's own state; this story adds no persistence and does not change whether a restored six-digit code submits

**Given** the screen's states (UX-DR109, UX-DR143)
**When** verification runs, fails or the connection drops
**Then** verifying disables the boxes and shows the spinner in the 24-high line; a wrong code clears the code, shows the static danger-tone line "That code isn't right. Try again." with a `warning-circle` icon, announces it, and plays the 200 ms shake; a network failure shows "Couldn't verify the code. Check your connection." in the warning tone; resend in flight shows a spinner in the resend control
**And** when reduce motion is on (read before the first frame and re-read when it changes), the shake is not played and the static error line carries the failure (UX-DR103)
**And** a Warning haptic on a wrong code is added `[ASSUMPTION: proposed in the spine; no haptic exists today]`, using the same haptics module the goal screen uses, played also under reduce motion; if the owner dislikes it on a device it is removed with no other change
**And** when `useOfflineSync().isConnected` is false at the moment a network failure happens, the line reads "You're offline. Connect to continue." instead `[ASSUMPTION: copy and trigger, as MA-02]`

**Given** the resend row
**When** the screen first shows and the 60-second countdown runs
**Then** the resend control is a `button-tertiary` "Resend code", disabled while counting, with the line "Resend in 0:42" at `{typography.body-small}` (minutes and seconds from a pure formatter in `otpView.ts`, left-to-right isolated with `isolateLtr` (Story 33.3), never announced each second), and enabled with no countdown line at zero
**And** the resend flow is unchanged: `record_otp_resend` first, a not-allowed result replaces to `/onboarding/lockout` with `lockedUntil`, a send failure shows the network message, and a success restarts the 60 seconds and clears the code
**And** autofill hints `textContentType="oneTimeCode"` and `autoComplete="sms-otp"` on the hidden input are an `[ASSUMPTION]` item with no logic change (none exist today, so they are not a pass condition): the owner checks on a device whether an arriving SMS code fills the boxes and submits; if the hints misbehave they are removed, not worked around

**Given** the lockout screen (MA-04; EXPERIENCE names the archetype Gate, DESIGN's table says Numeral hero, and both agree the countdown is dominant)
**When** it renders
**Then** the block is centred horizontally with its vertical centre at 40% of the free height (one of the only two centred screens), top to bottom: a Phosphor `lock-simple` glyph at 48, the title "Too many attempts" at `{typography.heading}`, the sentence "Wait 5 minutes, then try again. Contact your gym if you need help sooner.", the countdown "MM:SS" alone at `{typography.hero-numeral}` (the old "Try again in {{countdown}}" prefix is removed so the numeral is one run), and a `button-primary` "Try again" disabled until the countdown ends (UX-DR110)
**And** the countdown text is a left-to-right isolate (`isolateLtr`, Story 33.3) with Western digits; its accessibility label is a spoken form ("4 minutes 59 seconds", one catalog ICU message with plural forms in each language) from a pure function with a vitest test (59 seconds, one minute, zero, five minutes)
**And** the lockout is announced exactly twice, once when it starts and once when it expires, through `announce` from `lib/a11y.ts` (Story 32.8, not re-implemented); the ticking numeral itself is not a live region, so no second-by-second announcement happens (UX-DR159)
**And** the frozen behaviours are untouched and pinned by a source test: `BackHandler` swallows Android back, `gestureEnabled: false` stays on the `lockout` screen in `_layout.tsx`, the countdown is derived from the wall-clock `lockedUntil` on every tick, the server `check_otp_resend_allowed` result wins, the hint is cleared on expiry, and "Try again" replaces to `/onboarding/phone` (UX-DR98)
**And** the dead end when the resync fails (the button stays disabled with no countdown) is kept exactly as it is and restyled only; no retry affordance is added (follow-up, not built)

**Given** the shared screen checks for both screens
**When** reviewed in light and dark, English, French and Arabic
**Then** colours come only from tokens (the `#F87171` literals in `otp.tsx` are gone; both files leave the hex allowlist), the accent is the platform accent, and the danger tone is used only for the wrong-code field error (UX-DR7)
**And** in Arabic the screens mirror (back arrow, text alignment) but the boxes fill left to right, the masked phone and the countdown are left-to-right runs with Western digits, and the countdown is centred (UX-DR168 to UX-DR170)
**And** at 200% font scale on iOS AX2 and Android 200% with Display size largest, MA-03 is in the spine's test matrix (UX-DR155): the title wraps, the 40-wide boxes still show one digit each, the resend row wraps, and the screen scrolls; hit areas hold (the box row is one target of at least 56 high that focuses the hidden input; the resend control is at least 44 pt on iOS and 48 dp on Android)
**And** assistive technology sees one field labelled "Verification code, 6 digits" exposing its value, with the six drawn boxes hidden from it; the title is a `header`; the wrong-code line is announced and focus stays on the field (UX-DR157, UX-DR158)
**And** MA-03 and MA-04 are not reachable while suspended and need no empty state; an offline MA-04 still counts down from `lockedUntil` (UX-DR140, UX-DR144, UX-DR145)

**Given** behaviour parity (NFR-030)
**When** the story is finished
**Then** the 39 existing mobile test files pass, `pnpm run typecheck`, `pnpm run check:i18n` and `pnpm --filter @gymos/mobile lint` are green, the new tests above pass, `maskPhone` keeps its output for a Cameroon, a one-digit-country-code and an unparsable number (tested if moved to `otpView.ts`), and `sprint-status.yaml` gets a `last_updated` entry
**And** device check (owner): a wrong code in light and dark (shake, then with reduce motion on the static line only); a pasted six-digit code; Arabic, with the boxes filling from the left; three resends for one number to reach the five-minute lockout (EXPERIENCE Flow 23); TalkBack and VoiceOver reading the field and the two lockout announcements; the SMS autofill `[ASSUMPTION]`

---

### Story 37.3: Profile, goal and experience steps with step progress

As a new member,
I want each setup question to be one clear choice on a screen that shows how far I am,
So that setting up my profile feels short and I always know what is next.

*Delivers FR-256, FR-253, FR-254, FR-263, FR-265, NFR-030, NFR-031, UX-DR24, UX-DR33, UX-DR50, UX-DR51, UX-DR53 (grid and ladder variants), UX-DR54, UX-DR64 (the 96 size), UX-DR111, UX-DR112, UX-DR113, UX-DR157, UX-DR165, MA-05, MA-06 and MA-07 screens. Files: `apps/mobile/src/app/onboarding/profile.tsx` (212 lines), `apps/mobile/src/app/onboarding/goal.tsx` (122), `apps/mobile/src/app/onboarding/experience.tsx` (120), `apps/mobile/src/components/ui/ProgressSteps.tsx` (48, becomes `step-progress`, same file so `plan.tsx` keeps importing it), `apps/mobile/src/components/ui/OptionRow.tsx` (from 37.1, gains the grid and ladder variants), new `apps/mobile/src/lib/onboardingOptions.ts`, `apps/mobile/src/locales/en.json`, `fr.json` and the Arabic file. Reuse: the shared `Avatar` of Story 32.11 (sizes 36, 72 and 96, the photo, first-letter and silhouette states are all built there; this story adds nothing to it), Phosphor icons (32.7), button variants and the shared `input` (32.9), the shared back control (32.11).*

**Acceptance Criteria:**

**Given** the step-progress component (`step-progress`, used on MA-05 to MA-08 only)
**When** it renders for step n of 4
**Then** it shows four segments, 4 high with a gap of 4 and pill caps, filled with `accent-fill` up to step n and `border-strong` after, filling from the start edge (mirrored in Arabic), with one label "Step n of 4" above it at `{typography.body-small}` in `text-secondary` from a single ICU key with `step` and `total` placeholders (UX-DR54)
**And** the four per-screen keys `onboarding.profile.stepIndicator`, `onboarding.goal.stepIndicator`, `onboarding.experience.stepIndicator` and `onboarding.plan.stepIndicator` are replaced by that one key in `en.json`, `fr.json` and the Arabic file, and `plan.tsx` (restyled in 37.4) keeps working with the restyled component
**And** it is announced as one element with the `progressbar` role, value 1 to 4 and the label as its text, the four segments are hidden from assistive technology, it is not interactive, and it is never shown on MA-01 to MA-04, MA-27 or the gates

**Given** the profile step (MA-05, Single-question step, control-dominant)
**When** it renders
**Then** the dominant element is the 96-pt avatar circle with the name field under it, on a `headline` title ("Set up your profile"), with the back control, the step progress "Step 1 of 4", the avatar (a `user` silhouette in `text-secondary` while no name is typed, the first letter of the first name once typed, the photo once picked), "Add photo" as a `button-tertiary` under it ("Change photo" and "Remove" once a photo is set), the name field with its visible label above it, the inline error slot and Continue (UX-DR111, UX-DR64)
**And** the old "Add photo (optional)" text inside the circle is gone, the `onboarding.profile.addPhoto` copy becomes "Add photo", and "Change photo" is a new key
**And** the form scrolls and Continue stays reachable above the keyboard (UX-DR165); the name field uses first-strong text direction, `autoCapitalize="words"` stays, and `autoComplete="name"` is an `[ASSUMPTION]` hint with no logic change

**Given** the profile step's states and validation (UX-DR51)
**When** the member edits, leaves the name field, taps Continue, or picks a photo
**Then** Continue is disabled only while the name is empty (and while submitting, as today); a name over 100 characters shows "Name must be 100 characters or fewer" under the field in the danger tone with icon and words when the field loses focus after an edit and on Continue, with focus moved to the field and the error announced
**And** a photo that is too large, an upload that failed, and a failed save show their existing sentences in the warning tone (not red), a failed save is warning-toned, and a denied photo permission shows its sentence above the name field with an "Open settings" action that opens the system settings `[ASSUMPTION: the action is an addition; today's error has none]`
**And** submitting is a spinner inside Continue with its width unchanged
**And** the frozen behaviour holds: the write goes to `users` (`display_name`, `photo_url`), never to `members`; the iOS ActionSheet versus Android Alert split in `openPhotoPicker` is not touched; the 5 MB cap and the order (upload, schema check, update, replace to `/onboarding/goal`) are unchanged

**Given** the goal step (MA-06, Single-question step, glyph grid)
**When** it renders
**Then** the dominant element is a two-column grid of four `option-row` grid tiles in this fixed order and with these values: Lose weight (`lose_weight`, glyph `scales`), Build muscle (`build_muscle`, `barbell`), Improve fitness (`improve_fitness`, `chart-line`), General wellness (`general_wellness`, `star`) `[ASSUMPTION: glyph choice]`; each tile is at least 112 high with a 48-pt glyph above its label, a `border-strong` outline and the large radius (UX-DR53, UX-DR112)
**And** the selected tile is the dominant one: its glyph is the Fill weight, it has the `accent-muted` wash, a 2-pt `accent-fill` border and a `check` at its end-top corner; unselected tiles are outlined only; a tap selects and never deselects, with no layout shift
**And** the grid fills from the start edge (so in Arabic the first tile is at the right), the check sits at the end-top corner, a long label wraps inside its tile, and the tiles are `radio` in a group labelled by the question with "1 of 4" positions and the selected state
**And** the title, the helper "Your coach will use this to personalise your sessions." and Continue (disabled until a goal is set, pushing `/onboarding/experience`) are as today; the step progress reads "Step 2 of 4"; nothing is written until MA-08

**Given** the experience step (MA-07, Single-question step, ladder)
**When** it renders
**Then** the dominant element is a vertical ladder of three rungs (Beginner `beginner`, Intermediate `intermediate`, Advanced `advanced`, in that order) joined by a 2-pt `border-strong` line at the start side, with the `barbell` glyph growing from 24 to 32 to 40 with the level, each rung with its label and a one-line description `[ASSUMPTION: copy]`: Beginner "New to training, or coming back after a long break", Intermediate "You train regularly and know the main exercises", Advanced "Years of steady training, comfortable planning your own sessions" (UX-DR53, UX-DR113)
**And** the selected rung shows a `check` at the end edge and the 2-pt `accent-fill` underline in place of the divider; a tap selects and never deselects; the line, nodes, check and descriptions use start and end so the ladder mirrors in Arabic
**And** the screen has its own helper "This helps your coach pick the right starting load" (today it repeats MA-06's sentence), the step progress reads "Step 3 of 4", Continue is disabled until a rung is chosen and pushes `/onboarding/plan`, and back returns to MA-06 with the choice kept

**Given** the option lists
**When** the story is finished
**Then** goal and experience options are defined once in `onboardingOptions.ts` (value, label key, glyph, description key for experience), with a vitest test that pins the goal values and order, the experience values and order, that every value is accepted by `memberGoalSchema` and `experienceLevelSchema` from `@gymos/types`, that glyph names are unique per list, and that every label and description key exists in `en.json` and `fr.json`
**And** a source-reading test pins that `goal.tsx` and `experience.tsx` still call `router.push` (not `replace`) so back returns to the previous step, and that neither file writes to Supabase

**Given** the shared screen checks for the three screens
**When** reviewed in light and dark, English, French and Arabic
**Then** colours come only from tokens (the `#F87171` literal in `profile.tsx` is gone; the three files leave the hex allowlist), selection and progress use the platform accent, and the check glyph repeats the selection so colour is never the only signal (UX-DR154, UX-DR180)
**And** at 200% font scale nothing clips: tiles and rungs grow, labels wrap, the screens scroll, Continue is reachable, and hit areas are at least 44 pt on iOS and 48 dp on Android (UX-DR155, UX-DR156)
**And** step titles are `header` and take focus after navigation, the progress is read as "Step 2 of 4", the step slide follows the start-to-end axis and fades under reduced motion (UX-DR100, UX-DR103), and glyph emoji or text glyphs ("←", "✓") are replaced by Phosphor icons (UX-DR33)
**And** screens work with Story 33.10: when persisted onboarding state is restored, the goal tile, the rung and the entered name come from that state and not from a private copy that would hide them; this story persists nothing

**Given** behaviour parity (NFR-030)
**When** the story is finished
**Then** the 39 existing mobile test files pass, the new tests pass, `pnpm run typecheck`, `pnpm run check:i18n` and `pnpm --filter @gymos/mobile lint` are green, and `sprint-status.yaml` gets a `last_updated` entry
**And** device check (owner): a new member added from the dashboard (EXPERIENCE Flow 23 "Fresh onboarding"), MA-05 to MA-07 in light and dark, English, French and Arabic; the grid and ladder in Arabic; the photo picker on iOS and Android; the permission-denied line and its settings link; a long name; the copy `[ASSUMPTION]` items (glyphs, descriptions)

---

### Story 37.4: Plan step

As a new member,
I want to see my membership plan with its price first,
So that I know exactly what my gym set up for me before I confirm and start.

*Delivers FR-256, FR-253, FR-263, FR-264, NFR-030, NFR-031, UX-DR24, UX-DR40 (detail rows), UX-DR54, UX-DR114, UX-DR140 to UX-DR143, UX-DR159, UX-DR169 to UX-DR172, MA-08 screen. Files: `apps/mobile/src/app/onboarding/plan.tsx` (356 lines), `apps/mobile/src/components/ui/ProgressSteps.tsx` (from 37.3), new `apps/mobile/src/lib/onboardingPlanView.ts`, `apps/mobile/src/locales/en.json`, `fr.json` and the Arabic file. Reuse: `formatFcfa` and the date patterns of `lib/localeFormat.ts` (Story 33.3), the skeleton and error-face components (32.10), the `detail` variant of the shared `ListRow` (Story 36.8), the sign-out and cache-clearing sequence the gates use (37.6 is later, so this story copies the same five clear calls and the same confirm alert from `app/(tabs)/profile.tsx`, or calls the shared one if Story 36.1 extracted it).*

**Acceptance Criteria:**

**Given** the plan screen (MA-08; DESIGN archetype name "Summary", EXPERIENCE name "Single-question step with a summary", both give the price as dominant)
**When** a plan loads
**Then** top to bottom: back, step progress "Step 4 of 4", the step title, the plan name at `{typography.title}`, the price at `{typography.hero-numeral}` with "per month" (or "per year" for an annual plan) under it at `{typography.body}`, a block of plain detail rows (Duration, Active from, Expires, or "No expiry"), the note "This plan was set by your gym. Contact them to make changes." at `{typography.body-small}`, and "Confirm and start" (UX-DR114, UX-DR24)
**And** the plan summary is plain detail rows, label at the start in `text-secondary`, value at the end in `body-strong`, hairline dividers, no `Card` (the `Card` import and the `label: value` strings "Active from: {{date}}" and "Expires: {{date}}" are removed; the labels and values are separate keys); labels wrap and values never ellipsise (UX-DR40, UX-DR153)

**Given** the price and the dates
**When** they are displayed
**Then** the price comes from `formatFcfa` of Story 33.3 as one catalog ICU message ("25,000 FCFA" in English, "25 000 FCFA" in French, Western digits in Arabic), the whole amount in one left-to-right isolate, on one line at the numeral fit rule (cap at 130% font scale, never split at a digit group); the old `{price} {currency} {suffix}` concatenation is gone (UX-DR169, UX-DR172)
**And** a plan whose currency is not the CFA franc keeps showing its own currency code through the formatter's documented fallback (verify what the formatter does and cover it in the view test)
**And** the start and expiry dates use the date patterns of `lib/localeFormat.ts` (Story 33.3) with Western digits and no ordinal suffix; the date-only string is still built from local year, month and day (the `formatDateOnly` local-component construction that prevents a one-day shift is kept, and its behaviour is covered by a test) (UX-DR170, UX-DR171)
**And** a pure view function in `onboardingPlanView.ts` maps the loaded plan to the screen (name, amount, interval key, duration key and count, expiry or "No expiry") with a vitest test covering a monthly plan, an annual plan, a pay-per-session plan, a plan with `durationDays` null, and an expiry of null; the duration plural keys carry all six Arabic forms (Story 33.4's rule) and the parity script passes

**Given** the states (UX-DR140 to UX-DR143)
**When** the screen loads, fails, has no plan, submits or fails to submit
**Then** loading is a skeleton matching the layout (plan name line, price block, three rows), replacing the spinner; a load error is the shared error face with "Try again", warning tone, never red and never the words "Network error"; the screen is never blank
**And** "no plan assigned" keeps its sentence ("No plan assigned yet. Contact your coach or gym manager.") and its "Try again", and gains a "Log out" text link at 44 pt (today this state is a dead end); the Log out uses the same confirm alert, the same five cache clears and the same `signOut` as the gates
**And** because onboarding stays mounted after sign-out and `otpVerified` is only in memory, after sign-out the member must land on MA-01 with the onboarding state cleared: the story verifies in code what happens after `signOut` here, and adds the smallest change that sends the member to `/onboarding/language` and clears the onboarding context (calling Story 33.10's clear function if its persisted store has one). Flagged for the owner: this is the one new action in this story, specified by the spine for the no-plan state
**And** submitting is a spinner inside "Confirm and start" with its width unchanged; a failed save shows "Couldn't save your profile. Check your connection and try again." under the button in the warning tone, and tapping the button again is the retry, as today

**Given** the frozen write path (UX-DR114, NFR-030)
**When** "Confirm and start" is tapped
**Then** `users.preferred_language` is written first and `members.onboarding_completed_at` last, both with the zero-row guards, then `router.push('/onboarding/body-profile')`; `refreshSession` is never called on this screen; the button stays disabled until the plan, goal and experience level exist
**And** a source-reading test pins the order of the two updates in `plan.tsx` (the `users` update before the `members` update), the absence of `refreshSession`, the push (not replace) to `/onboarding/body-profile`, and the disabled condition, so a restyle cannot reorder them
**And** the chosen language value that is written comes from the onboarding context as today; this story does not change which value is written (Epic 33 owns the language source of truth)

**Given** the shared screen checks
**When** reviewed in light and dark, English, French and Arabic
**Then** colours come only from tokens (the `#F87171` literal is gone; `plan.tsx` leaves the hex allowlist), the progress and the primary button use the platform accent, and the screen meets contrast in both themes (UX-DR154)
**And** in Arabic the detail rows mirror (label at the start edge, value at the end edge), the price and dates are left-to-right isolates (`isolateLtr`, Story 33.3) and the amount never reorders inside the Arabic sentence (UX-DR168, UX-DR169)
**And** at 200% font scale the price stays on one line at the capped numeral size, the rows wrap, the screen scrolls, and "Confirm and start" is reachable (UX-DR155); the price is announced as a spoken form ("25,000 francs CFA per month") (UX-DR159); the title is a `header` with focus after navigation; loading and error changes are announced
**And** this screen has no offline or suspended face of its own: a failed load while offline is the error face with "Try again", and a suspended gym is caught by the root gate (UX-DR144, UX-DR145)

**Given** behaviour parity (NFR-030)
**When** the story is finished
**Then** the 39 existing mobile test files pass, the new tests pass, `pnpm run typecheck`, `pnpm run check:i18n` and `pnpm --filter @gymos/mobile lint` are green, and `sprint-status.yaml` gets a `last_updated` entry
**And** device check (owner): a fresh member through to MA-08 in light and dark, English, French and Arabic; a member with no active subscription (the no-plan state and its Log out); a long plan name; "Confirm and start" over a bad connection (the warning-toned error, then retry)

---

### Story 37.5: Body profile and the end of onboarding

As a new member,
I want the optional body-profile step to be easy to skip or fill in, and to land on Home without a flash or a dead end,
So that finishing setup feels finished.

*Delivers FR-256, FR-253, FR-263, FR-264, NFR-030, NFR-031, UX-DR50, UX-DR51, UX-DR89, UX-DR115, UX-DR140 to UX-DR143, UX-DR165, UX-DR169, UX-DR183, MA-27 screen. Files: `apps/mobile/src/app/onboarding/body-profile.tsx` (277 lines), `apps/mobile/src/locales/en.json`, `fr.json` and the Arabic file; `apps/mobile/src/components/LogEntrySheet.tsx` is hosted here and not edited (its restyle is Story 36.3). Reuse: the launch mark (Story 34.2), button variants, the shared `input`, the shared back control, `GymAccentColorProvider` from `apps/mobile/src/hooks/use-gym-accent-color.tsx`.*

**Acceptance Criteria:**

**Given** the body-profile screen reached from MA-08 (MA-27, Single-question step, optional, control-dominant)
**When** it renders in onboarding
**Then** the dominant element is the two stacked numeric fields, "Height (cm)" and "Starting weight (kg)", under a `{typography.headline}` title ("Your body profile") with one helper sentence; below them a `button-tertiary` "Log your first progress entry" that opens the Log entry sheet, the inline error slot, a `button-primary` Save, and "Skip" as a text link with a 44-pt hit area (UX-DR115)
**And** there is no back control and no step progress in onboarding (as today; the system gesture still returns to MA-08 `[ASSUMPTION: visual consistency is not worth a navigation change]`), and the existing helper sentence keeps its meaning (new copy does not use an em-dash)

**Given** the form behaviour (UX-DR51, UX-DR165)
**When** the member types, taps Save or Skip, or opens the sheet
**Then** the fields keep `keyboardType="decimal-pad"`, are laid out left to right with their text aligned to its own start inside an Arabic screen, and the unit labels "(cm)" and "(kg)" are isolated with `isolateLtr` (Story 33.3) so they do not reorder; the form scrolls and Save stays reachable above the keyboard
**And** Save stays enabled as today (both fields are optional), an invalid value shows "Enter a valid value." under the fields in the danger tone with icon and words, announced, with focus on the first invalid field; a failed save shows "Couldn't save. Check your connection and try again." in the warning tone; Save shows a spinner inside the button with its width unchanged
**And** a comma decimal on a French keyboard is Story 33.12's change; this story does not touch `bodyProfileSchema` or the parsing, and works with whatever 33.12 delivers
**And** the Log entry sheet opens and closes exactly as today (`onSaved` and `onClose` both close it); the sheet itself, restyled in Story 36.3, is not edited here

**Given** the redirect after Save or Skip in onboarding (the frozen `isOnboarded` wait)
**When** Save succeeds or Skip is tapped
**Then** `goHome` still calls `supabase.auth.refreshSession()` and then waits for the shared `isOnboarded` flip from `useSession()`; no imperative navigation crosses the guard boundary; the zero-row guard and `getCurrentMember` (multi-gym safe) are unchanged
**And** while redirecting, the screen shows the branded wait: the `launch-mark` static on `background-dark` in both themes, with no spinner and no other element (the one accepted non-skeleton load, UX-DR89, UX-DR140)
**And** after the existing 8 000 ms timeout the wait shows a warning-toned sentence ("This is taking longer than expected. Check your connection and try again.") and a `button-secondary` "Try again" that re-runs `goHome` and re-arms the timer, replacing today's link; a `refreshSession` rejection returns to the form with the save-failed error, as today
**And** a source-reading test pins the 8 000 ms constant, the `redirectAttempt` re-arm, the `isOnboarded` dependency of the timeout effect, and that no `router.replace('/(tabs)')` exists in the file

**Given** the same screen opened from Profile (`?from=profile`)
**When** it renders
**Then** it takes the gym accent by wrapping the screen in `GymAccentColorProvider` only when `from === 'profile'` (the pattern `app/goal.tsx` and `app/plan.tsx` already use), keeps the platform accent in onboarding, and shows a back control at the start that calls `router.back()` (UX-DR183)
**And** Save and Skip in this mode still call `router.back()` and never refresh the session or show the branded wait
**And** the path still opens from the Profile "Body profile" row (`router.push({ pathname: '/onboarding/body-profile', params: { from: 'profile' } })` in `app/(tabs)/profile.tsx`); the developer opens it on a device once to confirm it still resolves while the member is fully onboarded, since it sits under the onboarding route group

**Given** the shared screen checks
**When** reviewed in light and dark, English, French and Arabic
**Then** colours come only from tokens (the `#F87171` literal is gone; the file leaves the hex allowlist), and the branded wait is `background-dark` in light as well as dark, as its spec says (the spine accepts this as the launch-safe ground)
**And** at 200% font scale the fields grow, labels wrap, the screen scrolls, Save and Skip are reachable, and Skip has at least a 44 pt iOS and 48 dp Android hit area (UX-DR156)
**And** the title is a `header` with focus after navigation, field errors and the timeout sentence are announced, and the Skip link has the `button` role
**And** this screen has no suspended state of its own: a suspended gym is caught by the root gate, and the screen shows its generic save error until then (UX-DR145); offline, Save shows the save-failed warning and Skip waits on `refreshSession` as today

**Given** behaviour parity (NFR-030)
**When** the story is finished
**Then** the 39 existing mobile test files pass, the new source test passes, `pnpm run typecheck`, `pnpm run check:i18n` and `pnpm --filter @gymos/mobile lint` are green, and `sprint-status.yaml` gets a `last_updated` entry
**And** device check (owner): a fresh member finishing onboarding by Skip and by Save, in light and dark, English, French and Arabic; the branded wait; airplane mode during the wait to see the 8-second sentence and its Try again; opening Body profile from Profile (gym accent, back control); the Log entry sheet opened from here

---

### Story 37.6: Gates: awaiting registration and gym suspended, with the gym's name and logo

As a member whose registration is not finished or whose gym is suspended,
I want the screen that blocks me to say which gym it is and what to do, in calm words,
So that I do not think the app is broken and I know where to go.

*Delivers FR-256, FR-261, FR-263, NFR-030, NFR-031, UX-DR6, UX-DR24, UX-DR61 (node-neutral), UX-DR95, UX-DR97, UX-DR116, UX-DR117, UX-DR140 to UX-DR145, UX-DR154 to UX-DR158, UX-DR161, UX-DR169, UX-DR183, UX-DR184, UX-DR207, MA-31 and MA-32 screens. Files: `apps/mobile/src/app/awaiting-registration.tsx` (101 lines), `apps/mobile/src/app/suspended.tsx` (82), new `apps/mobile/src/hooks/use-gate-branding.ts`, new `apps/mobile/src/components/GateIdentity.tsx`, new `apps/mobile/src/lib/gateIdentity.ts`, the existing `apps/mobile/src/services/milestones.ts` (`getGymBranding`, read and reused, not changed), the existing `apps/mobile/src/hooks/use-session.tsx` (`gymId`, read, not changed), the timeline component from Story 36.11 (its `node-neutral` variant is built by 36.11 and only reused here), `apps/mobile/src/locales/en.json`, `fr.json` and the Arabic file. `apps/mobile/src/app/_layout.tsx` is not edited (gate precedence is frozen).*

**Acceptance Criteria:**

**Given** how the gates are reached (checked in `apps/mobile/src/app/_layout.tsx` and `apps/mobile/src/hooks/use-session.tsx`)
**When** the story starts
**Then** the developer confirms and records in the story notes: both gates render only when `!!session` is true (`showSuspended = !!session && isSuspended`, `showAwaiting = !!session && isAwaitingRegistration && !isSuspended`), so a signed-out viewer can never reach them; `useSession().gymId` is set in both states (the JWT `gym_id` claim for a suspended gym, the current `members` row's `gym_id` for an awaiting member); and the `gyms` table has the "read own gym" policy (`id = private.gym_id()`, migration 0009), which migration 0073 deliberately leaves open for a suspended gym, pinned by `supabase/tests/tenant_suspension_enforcement.test.sql`; `gym-logos` is a public bucket by design (migration 0014)
**And** neither gate screen reads any gym data today (`getGymBranding` is used only by the celebration and the share image; Home reads `gyms` itself)

**Given** the accepted logic change "gym name and logo on gate screens" (UX-DR207, FR-261)
**When** a gate mounts
**Then** the name and logo come from `getGymBranding(gymId)` in `apps/mobile/src/services/milestones.ts` through a new `useGateBranding` hook that passes `useSession().gymId`; this is a read of the member's own gym row through the member's own signed-in session, the same row and columns (`name`, `logo_url`) the Home screen and the celebration already read, so nothing is shown to anyone who could not see it today
**And** no migration, no RLS change, no new RPC, no anonymous read and no Edge Function is added; if Epics 32 to 34 put a 24-hour branding cache in front of this read (the Home header uses it, UX-DR184), the hook uses that cache and builds none of its own
**And** if on a device the read is denied for a member of a suspended gym (the pgTAP file says it is allowed), the story stops and the owner is asked, because the smallest safe change would then be an RLS or RPC change; nothing is built around it in the app
**And** nothing in this story runs against production; the proof reads the local database and the pgTAP file only

**Given** the identity block
**When** the name and logo are read, partly read, or not read
**Then** `GateIdentity` shows the gym logo through the shared `GymLogo` of Story 32.11 (unclipped on `surface-raised` with the small radius, never recoloured, decorative and hidden from assistive technology, dropped if the image fails to load) and the gym name (first-strong text direction, start-aligned, wrapping, never ellipsised), each only when it was read, at the top of the screen at `{spacing.hero-top}` (UX-DR184, UX-DR169)
**And** the logo size is the Home header logo size `[ASSUMPTION: the spine does not fix a gate logo size; the Home header's 40 is reused and the owner confirms on a device]`; the slot's height is reserved from the first frame so the content below does not move when the read finishes `[ASSUMPTION]`
**And** when nothing is read (offline with no cache, a failed read, a gym with no logo and no name) the block is empty and the screen reads as it does today; there is no skeleton, no spinner and no error (gate screens load nothing, UX-DR140)
**And** the pure decision "what to show" lives in `gateIdentity.ts` with a vitest test (name and logo, name only, logo only, neither, blank name string treated as none, blank logo string treated as none)
**And** a source-reading test pins that both gate files call the hook, that neither imports `GymAccentColorProvider`, and that `use-gate-branding.ts` calls `getGymBranding` with `gymId` and nothing else (so no second gym read is introduced)

**Given** the suspended screen (MA-32, archetype Gate)
**When** it renders
**Then** top to bottom, start-aligned from `{spacing.hero-top}` with no vertically centred block: the identity block, a 48-pt Phosphor `pause` glyph in `text-secondary`, the statement "GymOS is temporarily unavailable for this gym. Please check back later." verbatim at `{typography.headline}` as the dominant element, and "Log out" as a `button-secondary`, the only action (UX-DR116)
**And** the tone is neutral (`status-neutral` family, no danger and no warning colour), no billing word ever appears, there is no Check again, no back control and no tab bar (UX-DR6, UX-DR95, UX-DR97)
**And** DESIGN's gate line also lists "one body sentence" under the statement; EXPERIENCE does not, the statement is the only copy in the catalog, and no new sentence is invented
**And** Log out keeps today's confirm alert ("Log out of GymOS?"), clears the same five caches before `signOut` (progress payload, celebration shown record, badges cache, shield notices, workout plan), keeps the same failure alert, and shows a spinner in the button while signing out `[ASSUMPTION: spinner, as the spine]`; it stays available offline

**Given** the awaiting-registration screen (MA-31, archetype Gate)
**When** it renders
**Then** top to bottom, start-aligned: the identity block, the title "Registration not complete" at `{typography.headline}`, a three-step `timeline` in the neutral node style as the dominant element, the message at `{typography.body}`, an optional status note, "Check again" as a `button-primary` in the platform accent, and "Log out" as a text link with a 44-pt hit area (UX-DR117)
**And** the three steps are "Phone verified" (reached, a `check` glyph in the neutral node), "Registration with your gym" (current, with the words "You are here") and "Your membership" (next, an outline node); there are no numbers, no "step" words and no onboarding questions in it; each node's accessible label is its title plus a state word from the catalog (done, you are here, next) (UX-DR61)
**And** the message is `[ASSUMPTION: copy in the spine and in the source]` "Your gym is finishing your registration. See the front desk, then check again." replacing today's "Your registration isn't complete yet. Please contact your gym to finish it."
**And** the timeline's `node-neutral` variant (`status-neutral-fill`) is the one Story 36.11 already built into the shared `Timeline` (reused here, not added); the active-node pulse is not used, and the screen has no animation

**Given** the MA-31 states and the frozen `refresh()` semantics
**When** the member taps Check again, returns from the background, or is settled
**Then** Check again shows a spinner inside the button with the label "Checking" for assistive technology and the button's width unchanged; `refresh()` still resolves true (still awaiting, shows "Your registration is still not complete."), false (settled: the root guard moves the member on and unmounts the screen) or null (shows "Couldn't check right now. Please try again." in the warning tone); the note has the `alert` role and is announced
**And** the foreground refresh in `useSession` and the rule that suspended wins over awaiting are untouched (the root layout and the session hook are not edited), and a member whose fee is unsettled still lands here straight after the code and never sees MA-05 to MA-08
**And** the screen shows no payment option and no billing word (FR-148, FR-155); Log out uses the same confirm, cache clears and failure alert as MA-32

**Given** the shared screen checks for both gates
**When** reviewed in light and dark, English, French and Arabic
**Then** colours come only from tokens (both files leave the hex allowlist), the accent is the platform accent (no `GymAccentColorProvider`, so a gym's colour never shows on a gate even though its logo and name do), and contrast holds in both themes (UX-DR183, UX-DR154)
**And** in Arabic the timeline's line and nodes sit at the start edge (the right), text is start-aligned, and the gym name takes first-strong direction (a Latin gym name inside the Arabic screen keeps its own direction and does not reorder the sentences) (UX-DR168, UX-DR169)
**And** at 200% font scale nothing clips: the statement and the title wrap, the timeline rows grow, the screens scroll, Check again and Log out are reachable and Log out is at least 44 pt on iOS and 48 dp on Android (UX-DR155, UX-DR156)
**And** the statement (MA-32) and the title (MA-31) are `header` elements that take focus after navigation, the identity block's logo is hidden from assistive technology and the name is read once, and the Log out actions are `button` (UX-DR157, UX-DR158)
**And** both gates are the "gate" cell of the suspended and offline rows: MA-32 is the suspended state itself and has no Check again; MA-31 yields to suspended; offline, Log out stays available and MA-31's Check again shows its "couldn't check" note (UX-DR144, UX-DR145)

**Given** behaviour parity (NFR-030)
**When** the story is finished
**Then** the 39 existing mobile test files pass, the new tests pass, `pnpm run typecheck`, `pnpm run check:i18n` and `pnpm --filter @gymos/mobile lint` are green, and `sprint-status.yaml` gets a `last_updated` entry and the story records the findings above in `docs/decisions.md` (newest first, dated; verify any line citations after adding the entry)
**And** device check (owner), set up as EXPERIENCE Flow 23 describes: awaiting registration with `scripts/epic18-qa/seed.mjs` and the member "Awaiting Mobile" (`+237 699000001`), settled from the dashboard to see Check again move the member on; suspended with a member added to the gym that `scripts/epic23-qa/seed.mjs` inserts as suspended (a suspended status cannot be set by a later update; any kit change belongs to Story 38.1). Each gate is looked at in light and dark, English, French and Arabic, with a gym that has a logo and a name, a gym with a name only, and airplane mode on a cold start (identity absent, screen otherwise the same)

## Epic 38: Acceptance and release

The owner can go through every screen of the member app on a real phone, in Light and Dark and in English, French and Arabic, write down pass or fail with a note for each, and sign off or send screens back. Before that, the sweeps that a developer can prove are finished (no colour literal outside the token file, no starter leftovers, no missing Arabic key, no Eastern Arabic digit, no physical left or right in the layout code), the numbers show the app is not slower or bigger than the 1.8 baseline, and one native build with a written release plan, a staged rollout and a rollback path is ready. Nothing merges to master or reaches a store until the owner accepts on a device. The epic is honest about the split: typecheck, tests, key parity, lint and source scans prove the rules a machine can read; whether a screen looks like a different screen with different text, reads right to left, and is legible in bright sun is only proven by the owner's eye and the named native Arabic reader.

**FRs covered:** FR-252, FR-255, FR-262, FR-263, FR-264, FR-269
**NFRs addressed:** NFR-030, NFR-031, NFR-032, NFR-035 (acceptance measures SM-1, SM-2, SM-3 and the counter-metric SM-C2)
**UX-DRs covered:** UX-DR11, UX-DR36, UX-DR168, UX-DR170, UX-DR173, UX-DR176, UX-DR187, UX-DR188, UX-DR189, UX-DR190, UX-DR191, UX-DR193, UX-DR194, UX-DR195, UX-DR196, UX-DR197, UX-DR198, UX-DR18, UX-DR171, UX-DR172, UX-DR175, UX-DR182, UX-DR184 (these six are checked in the walks and sweeps, not built here)
**Logic changes carried:** none. Every one of the 11 accepted logic-change items is delivered in its own epic; this epic only regression-checks them on a device (the walks include the language restart, theme change, gate screens, payment-in-flight restart block and the two scroll containers).
**Depends on:** Epics 32, 33, 34, 35, 36 and 37 (all complete on branch `feat/mobile-revamp`). Release steps also depend on 1.8 being public in both stores (PRD section 5: no release before 1.8 is public).

*Order inside the epic: 38.1 and 38.2 prepare the owner's review. 38.3 and 38.4 are the developer-provable sweeps. 38.5 merges master into the branch, re-runs the gate and cuts the review build and release plan. 38.6 measures that build against the Epic 32 baseline. 38.7 is the owner's acceptance and the only story that merges to master. 38.8 is the production build and staged rollout, started only after 38.7 records acceptance. A story that finds a screen fix is needed writes the fix on the branch with the proof of the epic that owns the screen; it never widens scope beyond presentation (NFR-030).*

---

### Story 38.1: The owner review checklist

As the owner,
I want one checklist that lists all 31 routes and has a place to write pass, fail or deferred and a note for each of the six walks (Light and Dark, each in English, French and Arabic),
So that I can review the whole app on my phone without losing track, and the list of failing screens and where they failed falls out of it.

*Delivers FR-269, UX-DR193, UX-DR194, UX-DR195, UX-DR197, UX-DR198; EXPERIENCE.md Flow 23 steps 1 to 6 and Screen Migration Notes item 8. Files: new `_bmad-output/implementation-artifacts/epic-38-owner-review-checklist.md` (precedent: `_bmad-output/implementation-artifacts/epic-22-browser-qa-checklist.md`); new `apps/mobile/src/lib/reviewChecklist.source.test.ts`; reads the route files under `apps/mobile/src/app` (31 route screens plus layouts, verified 2026-11-28).*

**Acceptance Criteria:**

**Given** the route table in EXPERIENCE.md "Information Architecture" (MA-01 to MA-32 except MA-22, which has no route and is not built)
**When** the checklist file is written
**Then** it has exactly 31 route rows in IA order: onboarding MA-01 to MA-04, MA-05 to MA-08 and MA-27; gates MA-32 and MA-31; the five tabs MA-09, MA-10, MA-16, MA-24, MA-12; then pushed and modal screens MA-11, MA-14, MA-13, MA-30, MA-17, MA-25, MA-23, MA-26, MA-18, MA-19, MA-21, MA-20, MA-15, MA-28, MA-29
**And** each row carries the route path, the file under `apps/mobile/src/app` that serves it (for example `/history/payment/[id]` is `(tabs)/history/payment/[id].tsx`, `/streak` is `(tabs)/streak/index.tsx`, `/progress/photo/[id]` is `progress/photo/[id].tsx`), and "reached from"
**And** MA-22 appears once in a note as "reserved, no route, not reviewed" so nobody looks for it

**Given** the six walks of Flow 23 (Light English, Light French, Light Arabic, Dark English, Dark French, Dark Arabic), each visiting all 31 routes in IA order
**When** the owner reviews a walk
**Then** the file has one section per walk containing a 31-row table with the columns Result (empty, pass, fail or deferred), Round (1, 2 or 3) and Note, so a theme and a language are set once per walk and every route is recorded in that sitting (six sittings, not 186 set-ups)
**And** the two Arabic walks each start with an extra line "Restart sheet": the direction-change sheet appears, Restart now relaunches already right to left on the same screen with the session kept, and Cancel leaves the app as it was (UX-DR175, Flow 19)
**And** the file states the fail rule from FR-269 and UX-DR195 at the top: a screen fails if it still reads as the same pattern as another screen, or if it breaks parity, contrast or right-to-left layout; failed screens are reworked, not argued; a screen is reviewed at most three times, and a screen that fails round 3 is marked "returns to design" and blocks acceptance

**Given** the extra checks Flow 23 step 4 and UX-DR197 name
**When** the checklist is written
**Then** each walk section has an "Extra checks" table with one line per check, each recording pass, fail or deferred with a note: a very pale gym colour (the `#FFF3B0` fixture) and a very dark one (the `#12122E` fixture) in this walk's theme (UX-DR182); a bright-sun contrast look at Home, Check In and the status chips outdoors or at full brightness; the font-scale matrix from EXPERIENCE.md "Accessibility Floor" on Home, Check In, Classes, Streak, Profile, Renew, Pay for session and MA-03 (iOS AX2, Android 200% with Display size largest, and a 280 dp width); Reduce motion and Increase Contrast on one screen
**And** the English and French walks of one theme carry one VoiceOver pass and one TalkBack pass of Check In (labels, announcements, overlay focus, the success overlay staying until tapped or at least 5 s) and of the OTP field ("Verification code, 6 digits"); the Arabic walks carry the Western-digit risks: the number pad on a phone with an Arabic keyboard, the camera and photo permission dialogs, the share-sheet preview, and an OS date picker only if one exists (none was found in the app on 2026-11-28; the story confirms with a search for `DateTimePicker`)
**And** the Arabic walks end with a line "Native Arabic reader signs off strings, numerals and mirrored screens" with fields for the reader's name, the date and the build

**Given** states a phone cannot reach today (payment unknown, retry blocked, fallback to another method, differentiated failure reasons) and the four "unverified existing behaviour" items (session-expired redirect and banner, offline cold launch with a stored session, neutral suspended wording on MA-10, MA-16, MA-26, MA-17 and MA-30, MA-29 offline banner and disabled switch)
**When** the checklist is written
**Then** a "Deferred and verified-in-code" table lists each one with the status the story that touched it recorded (read from that story's decisions.md entry or sprint-status line, not assumed): present and reviewed, or absent and moved to the follow-up list
**And** the four payment states are marked "deferred: follow-up, reviewed against the Payments section text only", never skipped and never reviewed as shipped, and the story does not design or build any of them

**Given** the open items EXPERIENCE.md and UX-DR198 name for the owner's decision on a device
**When** the checklist is written
**Then** it ends with a table of those items, each with the decision column empty: action-required violet and the widened red rule; `headline` (32) as the answer to FR-253 on title-led screens; the 14 floor against 12-pt tab labels and the thin light-theme contrast headroom; the iOS and Android selected-tab treatments and the opaque bar against iOS 26 glass; Tajawal bundle size and the Arabic 15-pt floor; the mirrored chart time axis and ring direction; calendar cells under 44 on narrow screens; Monday-first week in Arabic against FR-262 (recorded deviation); portrait only against WCAG 1.3.4; the celebration with no card; the three stock images (FR-266); the front-desk info sheet title "See the front desk"
**And** a final "Failing routes" table (route, theme, language, round, what failed) is part of the file, and the file records the build id the walks were done on

**Given** the mobile suite is node-only vitest with no component renderer
**When** `reviewChecklist.source.test.ts` runs
**Then** it reads the checklist and asserts: 31 distinct route ids, none missing from the list above, MA-22 absent as a row; every route's file path exists under `apps/mobile/src/app`; all six walk sections exist, each with 31 rows; every Result cell is empty or one of pass, fail, deferred; every Round cell is empty or 1 to 3
**And** the test proves the checklist is complete and well formed, not that any screen passes, and the file says so in its header
**And** `pnpm --filter @gymos/mobile test`, `pnpm run typecheck` and `pnpm run check:i18n` pass; no existing test file is edited
**And** the device check is the owner opening the file once and confirming the 31 rows match the app's screens, in any one walk

---

### Story 38.2: The review set-up kit

As the owner,
I want every hard state in the review walks to have a command or a written procedure that puts a phone member in it on the local stack,
So that I can reach the awaiting-registration gate, a suspended gym, expiring and grace members, a fresh onboarding, empty lists and pale and dark gym colours without hand-editing the database.

*Delivers FR-269, UX-DR196; EXPERIENCE.md Flow 23 state table. Files: new `scripts/epic38-qa/README.md`, `scripts/epic38-qa/states.mjs`, `scripts/epic38-qa/gym.mjs`, `scripts/epic38-qa/notifications.mjs`; existing kits it reuses and does not rewrite: `scripts/epic18-qa/seed.mjs`, `scripts/epic19-qa/state.mjs`, `scripts/epic19-qa/fake-tara.mjs`, `scripts/epic19-qa/tara.mjs`, `scripts/epic19-qa/start-mobile.sh`, `scripts/epic19-qa/lib.mjs`, `scripts/epic23-qa/seed.mjs`, `scripts/epic30-31-qa/{seed,state,checkin,epoch,board,job,teardown}.mjs`, `supabase/config.toml`.*

**Acceptance Criteria:**

**Given** the 15 rows of the Flow 23 set-up table
**When** `scripts/epic38-qa/README.md` is written
**Then** it has one row per state with the screens, the exact command, and a column saying "existing kit" (with the verified path) or "new in this story" or "manual on the phone": fresh onboarding; wrong code, resend and lockout; awaiting registration (`scripts/epic18-qa/seed.mjs`, member "Awaiting Mobile", `+237 699000001`); gym suspended; active, expiring, grace, expired and no plan; guest and session states (`scripts/epic19-qa/state.mjs none|paid|used|lapsed|exempt|expired|checkout`); payment waiting, still waiting, verified, not approved (`fake-tara.mjs` or `tara.mjs success|failed`); check-in results (dashboard Settings QR, plus `scripts/epic30-31-qa/checkin.mjs`); offline; error faces; empty states; streak, ring, at-risk, Shield, comeback, badges, leaderboard and celebration (`scripts/epic30-31-qa/state.mjs --list`, `epoch.mjs off`, `board.mjs full|two|none`); session expired; permission denied
**And** the README lists in order which seed to run for which part of a walk, because `epic18-qa`, `epic19-qa`, `epic23-qa` and `epic30-31-qa` seeds each delete and recreate their QA gym and all use the same two phone numbers, so one gym is live at a time; it ends every run with `node scripts/epic30-31-qa/teardown.mjs` before `scripts/ci-local.sh`
**And** the payment-unknown, retry-blocked, fallback and differentiated-failure rows say "not reachable, follow-up, mark deferred" and give no set-up

**Given** two corrections the story found in Flow 23's own text
**When** the README is written
**Then** it states that "add a member from the dashboard and sign in with the local OTP 123456" works only for `+237 699000001` and `+237 670000001`, because those are the only numbers with a test OTP in `supabase/config.toml` `[auth.sms.test_otp]`; a fresh onboarding therefore returns an existing phone member to the not-onboarded state (next criterion), it does not add a new number
**And** it notes that the review is done on a GymOS development build (the `development` profile in `apps/mobile/eas.json`, started with `MODE=dev-client scripts/epic19-qa/start-mobile.sh`), not Expo Go, because the revamp's supported locales, right-to-left setting and localised permission strings are native config that Expo Go does not carry, and `expo-notifications` and the share modules are native; and it fixes the stale "Expo Go on the phone (SDK 57)" wording in the header of `start-mobile.sh` and in the kit READMEs it touches, since SDK 58 is installed

**Given** states with no script today (EXPERIENCE.md says "[ASSUMPTION: small addition to a kit]")
**When** `states.mjs` and `gym.mjs` are written
**Then** `states.mjs expiring|grace [A|B]` sets that phone member's subscription to `expiring_soon` or `grace_period` with an expiry date consistent with the gym's `grace_period_days`, the same way `scripts/epic19-qa/state.mjs expired` sets `expired`; `states.mjs fresh [A|B] named|unnamed` returns the member to not-onboarded (`members.onboarding_completed_at`, goal and experience cleared), where `unnamed` also clears `users.display_name`, because `apps/mobile/src/app/onboarding/otp.tsx` sends a user with no display name to MA-05 and a named user to MA-06, so the README can name how to reach both
**And** `states.mjs suspended on|off [A|B]` puts the phone member in a suspended gym by whichever route a rolled-back transaction on the local database proves works (a gym inserted already suspended, because a later `gyms.status` update silently reverts; or a replica-role update); the story records which route was proven and `off` restores the member, and the teardown path removes any gym the script created
**And** `gym.mjs colour pale|dark|reset` writes `gyms.primary_color` as `#FFF3B0`, `#12122E` or the original colour, and `gym.mjs classes none|restore` removes and restores the gym's scheduled class sessions for the Classes empty state; the README says to force-quit and reopen the app after a colour change because the branding is cached
**And** every new script refuses to run unless the database URL is local (`127.0.0.1`), prints what it changed, and never touches production

**Given** MA-25 needs history rows to review the type icons (N-01 to N-08), the unread badge and the scroll container
**When** `notifications.mjs [A|B] en|fr|ar` is written
**Then** it inserts about 12 rows into `public.notifications` for that member covering types N-01 to N-08, a mix of read and unread, enough to scroll, with titles and bodies in the chosen language, and reports how many were added
**And** the Arabic sample text is labelled in the script as a QA placeholder, not shipped copy and not a translation source; the real Arabic sender text is proved by the pgTAP files of story 33.13, not here

**Given** the kit is helper code, not shipped code
**When** it is proven
**Then** the story runs each new script once against the local database and records the output in its sprint-status line; `node --check` passes on each file; `pnpm run typecheck` and the existing `scripts/ci-local.sh` `static` stage are unchanged and pass; no file under `apps/mobile/src` changes
**And** a device check line in the README tells the owner the one thing to confirm on the phone per script (for example "after `states.mjs grace A`, Home shows the grace chip and the quieter Check in")

---

### Story 38.3: Hex literal and dead-code sweep to zero

As a developer maintaining the member app after the revamp,
I want no colour literal outside the token file and none of the Expo starter leftovers left in the app,
So that every colour comes from one place and the install carries nothing that nothing uses.

*Delivers FR-252, FR-255, NFR-032 (size), UX-DR11, UX-DR36. Files: `apps/mobile/eslint.config.js` (hex rule and its allowlist, added by story 32.2); the token file created by 32.2; `apps/mobile/src/constants/theme.ts`, `apps/mobile/src/constants/payment-status.ts`, `subscription-status.ts`, `info-status.ts`, `apps/mobile/src/lib/shareImage.ts`; starter leftovers listed in the next criteria (all exist today under `apps/mobile/src/components`, `src/components/ui`, `src/global.css`, `scripts/reset-project.js`, `assets/images`); `apps/mobile/app.json`; `apps/mobile/package.json`; new `apps/mobile/src/lib/hexAndDeadCode.source.test.ts`.*

**Acceptance Criteria:**

**Given** the hex-literal lint rule and its shrinking allowlist from story 32.2 (134 literal hex values in 33 non-test files when the revamp began)
**When** the allowlist is emptied
**Then** `pnpm --filter @gymos/mobile lint` reports no hex or `rgb(`/`rgba(` colour literal in `apps/mobile/src` outside the token file and outside `*.test.ts` files, and the rule has no allowlist entries left (a rule with an empty list, not a rule switched off)
**And** every file that was still on the allowlist at the start of this story is listed in the story's decisions.md entry with the token it moved to, following the mapping in DESIGN.md "Hard-coded colours today and where they go" (error text to `status-danger-text`, status palettes to the paired `status-*` tint, text and fill sets, toast greys to `inverse-surface` and `inverse-text`, scrims to `scrim`, off-palette greys to `surface-raised` or `accent-muted`)
**And** a leftover that cannot map to a token stops the sweep for that file and is raised to the owner as a design question; the story never adds a hex to the token file just to silence the rule

**Given** a lint rule can be disabled by a comment
**When** `hexAndDeadCode.source.test.ts` runs
**Then** it scans every `.ts` and `.tsx` file under `apps/mobile/src` that is not a test or the token file and fails on a hex colour (`#` followed by 3, 4, 6 or 8 hex digits in a string), an `rgb(`, `rgba(`, `hsl(` or `hsla(` literal, or an `eslint-disable` comment naming the hex rule
**And** it asserts the native colour settings in `apps/mobile/app.json` (the splash plugin `backgroundColor` and the Android adaptive icon `backgroundColor`) equal the token file's `background-dark` and `brand-navy` values, unless story 32.4 already pins this in its own test (its `app.json` drift test does), in which case the story cites that test and adds nothing
**And** the existing contrast and accent fixture tests from stories 32.2, 32.4 and 32.6 pass unchanged (NFR-031 computed floors, UX-DR18, UX-DR182)

**Given** the starter leftovers named in FR-255, UX-DR36 and EXPERIENCE.md Screen Migration Notes items 5 and 6
**When** the sweep finishes
**Then** the story confirms that each of these was removed by the story that owns it and that nothing names them any more: `StatTile`, `collapsible`, `hint-row`, `external-link`, `web-badge`, the `animated-icon` web variant and stylesheet, the starter `Fonts` map and header comment in `src/constants/theme.ts`, `src/global.css` web fonts and the `@/global.css` import, `reset-project.js` and its script entry, and the four starter images `expo-badge.png`, `expo-badge-white.png`, `expo-logo.png`, `logo-glow.png` (all removed by Story 32.12); the `tabIcons/explore.png` icon with its `@2x` and `@3x` files and the old `home*.png` (removed by Story 34.1); and `animated-icon.tsx` (removed by Story 34.2, which replaces it with `LaunchOverlay`). The story deletes only what a repo search still finds, and `themed-text` and `themed-view` if nothing uses them any more
**And** the source test asserts each of those file names is absent or, where a file stays for a stated reason, that the reason is a one-line comment in the test; it asserts no source file imports or names any removed component; and it asserts every file under `apps/mobile/assets/images` is referenced by `app.json`, a `require(...)` or an `import` in `src` (so an orphan image fails the test)
**And** the web variants (`app-tabs.web.tsx`, `use-color-scheme.web.ts`) are removed only if nothing builds the web target; the story checks `apps/mobile/package.json` (it has a `web` script) and the `web` block in `app.json` and records the decision, it does not delete them silently

**Given** removing code can leave a dependency that nothing imports
**When** `apps/mobile/package.json` is checked against `src`, `app.json` plugins and the Metro and ESLint config
**Then** each dependency with no import and no plugin reference is listed in the decisions.md entry; the ones confirmed unused (for example `@react-native-vector-icons/material-icons` after story 32.7, and `expo-symbols` or `expo-glass-effect` if story 34.1 left them unused) are removed and the lockfile updated, and the first build after this change uses `--clear-cache` (docs/deploy-runbook.md section 5)
**And** a package that is only needed by a config plugin or a peer requirement stays, with the reason written next to it in the entry

**Given** FR-255 and NFR-030 (presentation only)
**When** the story is proven
**Then** `pnpm --filter @gymos/mobile lint`, `pnpm run typecheck`, `pnpm run check:i18n` and the whole mobile vitest suite pass, with no existing test edited except a pin that named a removed file (each such edit is listed and justified)
**And** a repo search for each removed name over `apps/mobile` (excluding `node_modules`) returns nothing, and the search command and its empty result are written in the sprint-status line
**And** the device check is the owner seeing, during the walks, no screen with a colour that looks off-palette in either theme (the sweep changes literals that earlier stories left behind, so each file it touches is named in the checklist's note column)

---

### Story 38.4: Arabic and Western-digit completeness sweep

As a member who uses the app in Arabic,
I want every string present and human-reviewed, every number shown in Western digits, and no screen laid out left to right,
So that I never meet an English fallback, an Eastern Arabic digit or a screen that ignores my direction.

*Delivers FR-262, FR-263, FR-264, UX-DR168, UX-DR170, UX-DR173, UX-DR176; acceptance measure SM-3. Files: `apps/mobile/src/locales/en.json`, `fr.json`, `ar.json` (created by story 33.5), `apps/mobile/src/locales/engage.test.ts`, `scripts/check-i18n-key-parity.mjs`, `apps/mobile/src/lib/i18n.ts`, `apps/mobile/app.json`; new `apps/mobile/src/locales/completeness.test.ts`; new `apps/mobile/src/lib/digitsAndDirection.source.test.ts`. Reads the locale, formatter, bidi and direction modules created by stories 33.2 (`lib/locales.ts`), 33.3 (`lib/localeFormat.ts`, `lib/bidi.ts`) and 33.7 (`lib/direction.ts`).*

**Acceptance Criteria:**

**Given** the mobile catalogue with `en.json`, `fr.json` and `ar.json` and the parity script extended by story 33.4
**When** `pnpm run check:i18n` and `completeness.test.ts` run
**Then** the script reports zero missing and zero extra keys between the three files in `apps/mobile/src/locales`, and the other three locale folders (types, dashboard, super-admin) still check as English and French only
**And** every plural message in `ar.json` has the six categories zero, one, two, few, many and other, and every `{{placeholder}}` in an English value appears in the French and Arabic value of the same key (the existing `engage.test.ts` checks this only for `engage.*` and `n08.*`; the new test covers every key)
**And** no Arabic value equals its English value unless the key is on a short allowlist with a reason (brand and unit words such as "GymOS" and "FCFA", gym-authored placeholders), so an English string pasted into `ar.json` fails

**Given** parity between files does not prove the app asks for keys that exist
**When** `completeness.test.ts` scans `apps/mobile/src`
**Then** every literal key passed to `t('...')`, `i18n.t('...')`, `<Trans i18nKey=...>` or a `titleKey`-style property resolves in all three catalogues; keys built at run time (for example a status-to-key table) are checked through the table that builds them, and any remaining dynamic key is on a named allowlist with the file and the reason
**And** the test fails when a literal sentence of two or more words sits in a screen or component file outside the catalogue, the same rule `weeklyRing.source.test.ts` applies to its screen files, here applied to all `apps/mobile/src/app` and `apps/mobile/src/components` files, with an allowlist for gym-authored text and developer-only logs

**Given** the translation source is the owner's human translation and any machine draft is a placeholder that never ships unreviewed (UX-DR173, FR-262)
**When** this story closes the string work
**Then** it reads how story 33.5 marked unreviewed strings and shows none left unmarked as reviewed; if 33.5 left no marker, the story writes that the only proof Arabic strings are human-reviewed is the native reader's sign-off in story 38.7, and does not claim review on the reader's behalf
**And** the story does not translate or edit Arabic copy itself; a wrong or missing Arabic string it finds goes to the owner's translator as a list (key, English text, problem)

**Given** FR-264 (Western digits in Arabic) and the 27 `toLocaleDateString` and `Intl` call sites counted when the revamp began
**When** `digitsAndDirection.source.test.ts` runs
**Then** it finds no call to `toLocaleString`, `toLocaleDateString`, `toLocaleTimeString`, `Intl.NumberFormat`, `Intl.DateTimeFormat`, `Intl.RelativeTimeFormat` or `Intl.PluralRules` in `apps/mobile/src` outside the shared formatter module of story 33.3 (`lib/localeFormat.ts`), unless the call passes the Latin numbering system, and the allowlist is empty or each entry has a reason
**And** it runs the shared formatters for `ar` over the cases UX-DR171 and UX-DR172 list (a number, a count, a rank, FCFA, a long and a short date, a weekday with a short date, a time, a month and year, a countdown, a percentage) and asserts the output contains no character in U+0660 to U+0669 or U+06F0 to U+06F9, and that `ar.json` contains none of those characters either
**And** it asserts the string `'fr' ? 'fr' : 'en'` pattern (a two-way pick by `language === 'fr'`) no longer appears anywhere in `apps/mobile/src` outside the locale module (about 14 places when the revamp began, listed in story 33.2)
**And** the story says plainly what this proves: Node's full ICU shows the formatter options are right; whether Hermes on a real phone emits Western digits for `ar` is only proven by the Arabic walks (the owner's device and the native reader)

**Given** SM-3 asks for zero left-to-right screens and UX-DR168 asks for logical start and end only
**When** the same test scans `apps/mobile/src/app` and `apps/mobile/src/components`
**Then** it fails on `marginLeft`, `marginRight`, `paddingLeft`, `paddingRight`, `borderLeft*`, `borderRight*`, `textAlign: 'left'` or `'right'`, `row-reverse` used to fake a direction, and a `left:` or `right:` offset that is not paired with its opposite in the same style object (a stretch such as `left: 0, right: 0` is direction-neutral), unless the line is on an allowlist with a reason (for example the camera frame, which is never mirrored, and the OTP and phone rows, which stay left to right)
**And** it fails on the text glyphs `←`, `→`, `‹`, `›`, `✓` and `⚠` used as icons in a `.tsx` file (the hard-coded back arrows and Check In glyphs become the mirrored icon components of stories 33.11 and 34.7)
**And** the result is attached to the review checklist as a "static evidence" note per route (clean, or the allowlisted lines), clearly marked as necessary and not sufficient: a screen can be free of physical offsets and still read wrong in Arabic

**Given** the native build must declare Arabic (NFR-035, UX-DR176)
**When** the test reads `apps/mobile/app.json` (and `app.config.js` if story 33.7 moved the setting there)
**Then** it asserts the supported locales include `en`, `fr` and `ar` under the keys story 33.7 recorded, right-to-left support is declared on both platforms, and the camera and photo permission strings exist in all three languages
**And** `pnpm run typecheck`, `pnpm --filter @gymos/mobile lint`, `pnpm --filter @gymos/mobile test` and `pnpm run check:i18n` pass, with the Arabic work reported as "string files complete, review pending the native reader" until 38.7

**Given** this story proves rules a machine can read
**When** it closes
**Then** its sprint-status line lists what it proved (parity, plural categories, placeholders, key usage, no Eastern digits in formatters or catalogue, no physical offsets outside the allowlist, locale declaration) and what it did not (whether any Arabic string is right, whether any screen looks right to left, whether Hermes prints Western digits)
**And** the device check is the two Arabic walks of the checklist, in both themes, with the native reader present for the numerals line

---

### Story 38.5: Release candidate: merge master, re-run the gate, cut the review build, write the release plan

As the owner,
I want the revamp branch brought up to date with master, proven by the full local gate, built as one native build for my phone, and a written release plan for the stores,
So that what I review is what would ship, and shipping it has an order, a staged rollout, a rollback and an answer for Apple's duplicate-app question.

*Delivers FR-263 (native build), NFR-030, NFR-035, UX-DR176, UX-DR191. Files: `apps/mobile/app.json`, `apps/mobile/package.json`, `apps/mobile/eas.json`, `apps/mobile/AGENTS.md` (names SDK 57 docs; SDK 58 is installed), `docs/deploy-runbook.md` (section 5 deploy steps, section 6 rollback), `docs/play-store-data-safety.md`, `docs/decisions.md`, `_bmad-output/implementation-artifacts/sprint-status.yaml`, `scripts/ci-local.sh`; new `docs/runbooks/release-mobile-revamp.md` (precedent: `docs/runbooks/deploy-epic-24.md`).*

**Acceptance Criteria:**

**Given** `feat/mobile-revamp` forked from master at `b133dc0` and master keeps receiving fixes
**When** master is merged into the branch (a merge, not a rebase: the branch is local-only and carries many commits)
**Then** the story first lists every master change to the app since the fork (`git log b133dc0..master -- apps/mobile`, plus `packages/types`, `supabase/migrations` and `docs`) and writes the list into the story's sprint-status line
**And** a conflict in a mobile screen keeps master's behaviour and the branch's look; `docs/decisions.md` and `sprint-status.yaml` conflicts are mechanical keep-both fixes; a master change to a logic-frozen area (check-in, payments, engagement, onboarding write order, log-out cache clearing) is read in full and its new behaviour kept
**And** each route whose file master touched is marked "changed on master since the fork" in the checklist note column, so the owner re-reviews it in a round that matters
**And** after the merge the 38.3 and 38.4 source tests, mobile lint, typecheck and `check:i18n` are re-run, because master can reintroduce a hex literal or an English-only key; any new master string gets its French and Arabic key before the gate passes

**Given** production was at migration head 0195 on 2026-11-25 and story 33.13 planned the Arabic push senders as migration 0196
**When** the migration number is rechecked against the production head in `sprint-status.yaml` `last_updated` and in `supabase/migrations/`
**Then** if any migration has landed on master since, 33.13's file is renumbered to the next free number and its rollback file `scripts/rollback-NNNN-<name>.sql` follows, with the pgTAP files for the eight senders passing; if 33.13 recorded that no member email path exists and the work is push only, this criterion records that and nothing else
**And** the story applies nothing to production (migrations, the R2 dump and the production apply are the owner's go-ahead per migration, in the release plan)

**Given** the gate that runs on a pull request to master
**When** `scripts/ci-local.sh` is run once in full on the merged HEAD, after `node scripts/epic30-31-qa/teardown.mjs` has cleared any QA gym and with no edits to the tree during the run
**Then** the stages `static` (including the mobile lint added by story 32.2), `deno`, `pgtap`, `unit`, `layout` and `e2e` pass and the stamp `.git/ci-local-pass` is written for that exact HEAD sha; expected runtime 13 to 20 minutes, so the story announces it before starting
**And** a stale gitignored `playwright-report` failing `static` is rerun after `e2e` as the existing notes say, and the story does not count a rerun of one stage as a full run unless the earlier stages passed on the same HEAD
**And** a from-scratch migration replay (`supabase db reset` with the repo's CLI version) is run once because CI's rls-tests does it and ci-local does not (the 0180 incident)

**Given** the version and native config of the build
**When** the release version is set
**Then** the story records the version number the owner chooses for the revamp (the story does not choose between 1.9 and 2.0) and sets it in the two places the 1.7 and 1.8 bumps used: `apps/mobile/app.json` `version` and `apps/mobile/package.json` `version`; the build number is not edited because `eas.json` has `appVersionSource: remote` and the `production` profile `autoIncrement: true`
**And** it confirms in `app.json` the declarations story 33.7 added (supported locales en, fr, ar; right-to-left support on both platforms; localised camera and photo strings), the splash and icon from story 34.2, and that `eas.json` is unchanged unless a reason is written down
**And** it confirms `apps/mobile/AGENTS.md` and the architecture spine stack table no longer tell agents to read SDK 57 docs (PRD open question 2), or fixes the one line
**And** the mobile suite passes after the bump (1258 tests when 1.8 was cut, more now)

**Given** the owner reviews on a real phone against the local stack (never production)
**When** the review build is made
**Then** it is a `development` profile build (`eas build --profile development`) of the merged HEAD for the owner's phone, first build after a dependency change with `--clear-cache`, `eas` commands wrapped in a retry, and the EAS build id and number recorded in sprint-status; an iOS internal build needs the owner's phone registered with EAS (not verified in this repo, the story checks it with the owner before queuing the build)
**And** nothing is submitted to App Store Connect or Play in this story, and the story states that a development build is not a measurement build (story 38.6 uses a release-like build)

**Given** NFR-035 (one native build, staged rollout, previous build as the rollback, store review planned for) and `docs/deploy-runbook.md` sections 5 and 6
**When** `docs/runbooks/release-mobile-revamp.md` is written
**Then** it fixes the order of release: owner go-ahead per migration with the R2 dump first, `bash scripts/deploy-readiness.sh <NNNN>` then `bash scripts/deploy-migration.sh <NNNN>` for the Arabic sender migration (before or with the Arabic build, because the app writes `ar` as soon as the Arabic build is live and a missing template falls back to English, which is safe but wrong), then the pull request to master, then the production build, then the TestFlight and Play internal checks, then the owner's store clicks; and it says no part of this runs before 1.8 is public
**And** it records the staged rollout `[ASSUMPTION: default, owner may change]`: App Store phased release (about seven days, pausable within the first seven) and Play staged rollout set by hand in Play Console (`eas.json` `submit.production.android.track` is `internal`, and the public track is promoted by hand), the starting percentage chosen by the owner, and the stop rule: the owner pauses or halts when the comparison in story 38.6 crosses the owner's thresholds
**And** it records the rollback honestly: there is no over-the-air path (`apps/mobile` has no `expo-updates`, `runtimeVersion` or `channel`, grep-confirmed again in this story), Play can halt a rollout but not recall installs, Apple cannot revert to the previous binary, so a rollback is a new build through store review; the rollback artifact is the 1.8 code, built from a git tag the story creates on the commit the live 1.8 build came from (the `v1.7.0` tag exists, no 1.8 tag does; sprint-status of 2026-11-25 names master `4644cb5` for iOS build 23 and Android build 24, to be verified against `eas build:list` and the consoles), published under a version string higher than the revamp's because stores do not accept a lower one `[ASSUMPTION: confirm in each console]`
**And** it records two rollback side effects checked in code: a member whose account holds `ar` in `users.preferred_language` meets a 1.8 client that only knows `en` and `fr` (it shows English and may overwrite the value through `lib/languageSync.ts`), accepted and written down; and locally stored theme and onboarding state are ignored by 1.8 without error

**Given** the stores review the new build and Apple may reject near-identical white-label apps (PRD open question 3, NFR-035, UX-DR191)
**When** the store notes section of the runbook is written
**Then** it has a section "Apple duplicate-app risk" with empty fields for the owner's decision (one shared app for every gym or another model), the rationale, the date and who decided (platform owner with the architect), and it states that store submission in story 38.8 is blocked until those fields are filled; the story does not decide it
**And** the review notes draft lists what a reviewer can see of identity beyond colour: gym logo and name on Home, Profile, receipt, celebration and the gate screens (FR-261, UX-DR184), the gym's colour adjusted per theme, and that gym-authored text is shown as written
**And** it lists the review login path (the `REVIEW_TEST_PHONE` bypass in `supabase/functions/send-sms-hook/index.ts`, configured as an Edge Function secret) and asks the owner to confirm it still logs in on production before submission; the story does not log in to production
**And** it records, from a diff of `apps/mobile/package.json` dependencies and `app.json` permissions between the 1.8 tag and the candidate, whether any SDK or permission changed; if so `docs/play-store-data-safety.md` is re-derived as its own header requires, and if not the file says "no change since 1.8 build"
**And** it notes three open items without doing them: the privacy policy exists in English and French only (`docs/privacy-policy.md`), the Arabic store listing and screenshots are a PRD follow-up, and the "What's new" text is written in English and French by this story and in Arabic only after the native reader approves it

**Given** a durable decision was made
**When** the story closes
**Then** a dated entry (newest first, verified by heading, not by line number) is added to `docs/decisions.md` and a `last_updated` line to `_bmad-output/implementation-artifacts/sprint-status.yaml`
**And** docs-only commits about the revamp stay on `feat/mobile-revamp`; nothing is pushed

---

### Story 38.6: Performance and install-size gate against the Epic 32 baseline (SM-C2)

As the owner,
I want the same measurements story 32.1 took before any screen changed, taken again on the release candidate,
So that I know the revamp is not slower or bigger than 1.8 on a mid-range Android phone on 4G, and I know what to watch in Sentry while it rolls out.

*Delivers NFR-032, UX-DR187, UX-DR188, UX-DR189, UX-DR190; counter-metric SM-C2. Files: the measurement script and baseline record created by story 32.1 (paths as recorded in 32.1's decisions.md entry); `apps/mobile/package.json`; `apps/mobile/app.json`; `docs/decisions.md`; `_bmad-output/implementation-artifacts/sprint-status.yaml`; new `apps/mobile/src/lib/perfGuards.source.test.ts`. Sentry is read with the read-only token at `~/.sentry-token` (EU region, `de.sentry.io`, org `smartsana-technologies-os`, project `gymos-mobile`).*

**Acceptance Criteria:**

**Given** the baseline, device, 4G profile, run count and method that story 32.1 recorded (Home and Check In time to interactive, installed size)
**When** the measurement is repeated
**Then** it uses the same reference mid-range Android phone, the same network profile, the same number of cold and warm runs and the same script, on a release-like build of the 38.5 merged HEAD (a `preview` or `production` profile build, not the development build, because a development build is not representative), and the build profile, backend and build id are written next to the numbers
**And** if the owner's phone or network differ from 32.1's, the story re-measures the 1.8 store build on the same setup the same day instead of comparing against a number from another setup

**Given** the budget `[ASSUMPTION]` in UX-DR187 (Home and Check In time to interactive no more than 10% slower, installed size at most 1.5 MB above baseline), or the figures 32.1 fixed after measuring, which replace the assumption
**When** the results are compared
**Then** `docs/decisions.md` gets a dated table: screen or size item, baseline, now, delta, budget, verdict (within, over)
**And** a result over budget does not close the story: the owner chooses between a fix (in the epic that owns the cause), accepting the overage with the reason written down, or holding the release; the story never edits the budget figure to make a result pass
**And** the size table nets the UX-DR189 items one by one with real bytes: the Tajawal files (count, bytes, and whether a variable file was used), the icon set subset, the ten tab-icon template images, light-theme assets, minus the Material Icons font (about 357 KB) and the starter images (about 348 KB) removed in 32.7, 32.12 and 38.3

**Given** NFR-032 says "no screen is slower" and only Home and Check In have a baseline
**When** the story reports coverage
**Then** it states which screens have numbers (Home, Check In, and the ring, calendar and leaderboard against the 2 s target of master NFR-029 if 32.1 or this story times them with the same script) and says every other screen is judged only by the owner's walks, where "feels slower than 1.8" is a fail under the fail rule of the checklist
**And** check-in time (scan decoded to result overlay) is timed on both the 1.8 store build and the candidate by screen recording, with the same number of runs, online and in airplane mode, if 32.1 did not already time it; the check-in code is logic-frozen, so any slowdown is render or overlay cost and is reported as such

**Given** the per-screen guards of UX-DR190 (one shared skeleton opacity value per screen on the native driver, count-up once per first appearance on numerals only, accent adjustment once per gym colour per theme cached with the 24 h branding cache, Arabic font files loaded only when Arabic is active, tab icons as small template images not a font)
**When** `perfGuards.source.test.ts` runs
**Then** it pins the ones a source read can show and that earlier stories built: `apps/mobile/package.json` has no icon-font dependency (no `@react-native-vector-icons/*`); the Tajawal load in the root layout is conditional on the Arabic locale; the accent adjustment is called through the cached branding path, not from a component body; the tab icon files exist as the template pairs story 34.1 added
**And** a guard that the code does not have is reported as a finding to the owner, not claimed and not pinned; the test does not claim to measure speed

**Given** SM-C2 names Sentry crash and error rate, unexpected logouts, check-in time and screen load time
**When** the 1.8 reference numbers are captured before the revamp ships
**Then** the story reads Sentry for `gymos-mobile` by release (the 1.8 builds) over a stated window with the calls in the project's Sentry reference, and records issue count, event count and affected users per release; because mobile source maps were never uploaded (EAS production sets `SENTRY_DISABLE_AUTO_UPLOAD=true` and has no auth token), issues are triaged from breadcrumbs and tags, not stack traces, and the story says so
**And** it states the limit honestly: production had two gyms on 2026-11-25 and 1.8 only becomes member-visible from 2026-11-30, so rates are noisy; the comparison during rollout uses counts of distinct new issue types and any issue present on the revamp release and absent on 1.8, not percentages alone
**And** it proposes crash and error thresholds for pausing the rollout `[ASSUMPTION]` and leaves the numbers to the owner; they go into the release runbook from 38.5

**Given** "unexpected logouts" is a counter-metric
**When** the story looks for a signal
**Then** it checks in code and records what exists: `hooks/use-session.tsx` handles `onAuthStateChange` without reporting it, and sign-out is called only from Profile, the suspended gate and the awaiting-registration gate, so no analytics or Sentry event distinguishes a forced logout from a chosen one today
**And** the story does not add telemetry on its own; it offers the owner two options (watch member and support reports and the walks' observations of unexpected sign-ins, or a small analytics-only event on a sign-out the member did not choose, with a test and no change to session logic) and proceeds only with the option the owner picks

**Given** this story measures a build, not code
**When** it closes
**Then** `pnpm run typecheck`, `pnpm --filter @gymos/mobile test` and `pnpm --filter @gymos/mobile lint` pass; the results table, the Sentry reference numbers and the owner's choice on logout telemetry are in `docs/decisions.md` and a sprint-status line
**And** the device work is the owner's: running the script on the reference phone and the screen recordings; the story writes the exact steps and records the numbers the owner reads out

---

### Story 38.7: Owner review rounds, native Arabic reader sign-off and acceptance (the owner's story)

As the owner,
I want to go through all six walks on my phone, have the Arabic checked by a native reader, and decide myself whether the revamp is accepted,
So that nothing reaches the stores or master until I have seen every screen in both themes and three languages and I say it is done.

*Delivers FR-269, FR-262, FR-263, FR-264, NFR-031, SM-1, SM-2, SM-3, UX-DR193, UX-DR194, UX-DR195, UX-DR196, UX-DR197, UX-DR198. Files: `_bmad-output/implementation-artifacts/epic-38-owner-review-checklist.md`, `scripts/epic38-qa/README.md`, `docs/decisions.md`, `_bmad-output/implementation-artifacts/sprint-status.yaml`, `_bmad-output/implementation-artifacts/deferred-work.md`, and `apps/mobile/src` only for fixes to failing screens.*

**Acceptance Criteria:**

**Given** stories 38.1 to 38.6 are done, the 38.5 review build is installed on the owner's phone, and the local stack and kit are running
**When** the review starts
**Then** the owner has named the native Arabic reader (a person, recorded by name in the checklist); if no reader is named, the Arabic walks are not accepted and the story cannot close, and the story says so at the start rather than at the end
**And** the story reminds the owner of the order of the six walks, the seed order in `scripts/epic38-qa/README.md`, and that each step message restates the login phone, OTP `123456` and the member state to set before it

**Given** the six walks, with every route and every extra-check line
**When** the owner reviews a screen
**Then** the owner says pass, fail or deferred and gives the note; Claude writes exactly that into the checklist and never marks a cell pass on its own, from green tests, or because a screen looks fine in code
**And** a screen is judged against the fail rule: it still reads as the same pattern as another screen, or it breaks parity, contrast or right-to-left layout; a failed screen is reworked, not argued
**And** hard states that cannot be reached on a device stay "deferred" with their reason, never skipped; the four follow-up payment states are reviewed against the Payments section text only

**Given** a screen fails
**When** it is fixed
**Then** the fix is presentation only (NFR-030), made on `feat/mobile-revamp` with the proof of the epic that owns the screen (its pure-function or source test, typecheck, `pnpm run check:i18n`, mobile lint) and a device check line naming what the owner looks at again, theme and language
**And** the checklist Round cell is incremented for that route and walk; a screen that fails round 3 is marked "returns to design", is not patched again here, and blocks acceptance until the owner and the UX pass revisit it
**And** a fix that would need a logic change, a change to a logic-frozen area or a follow-up item is refused and written to `_bmad-output/implementation-artifacts/deferred-work.md` with the owner's decision

**Given** the Arabic walks
**When** the native reader goes through them
**Then** the reader passes the Arabic strings, the numerals (Western digits everywhere, including the Arabic number pad, permission dialogs and the share-sheet preview) and the mirrored screens, in both themes, and the checklist records the reader's name, the date and the build
**And** every string the reader changes is changed in `apps/mobile/src/locales/ar.json` as the reader gave it; Claude does not rephrase it, and `pnpm run check:i18n` and the 38.4 tests are re-run after each batch
**And** the Monday-first week in Arabic is recorded as a deliberate deviation from FR-262 for the owner's decision, with the reader's view

**Given** the items needing the owner's decision on a device (UX-DR198) and the numbers from story 38.6
**When** the owner has seen them
**Then** every row of the open-items table in the checklist has a decision (accept as designed, or change with the change made and re-reviewed), and the owner has read the 38.6 verdicts and chosen for any over-budget item
**And** the follow-up list is final: the seven excluded items (payment unknown, retry-blocked and fallback states, push deep linking, Home tab status dot, camera hardware failure state, OTP lockout Try-again, global offline signal, non-visual check-in alternative) plus any "unverified existing behaviour" item that failed its check, written to `deferred-work.md` and listed in the acceptance note

**Given** the owner's decision
**When** the review is finished
**Then** acceptance exists only as the owner's own written statement in the checklist: "Accepted by <owner> on <date> for build <id>", or a list of failing routes with the walk (theme and language) where each failed; Claude does not decide the revamp is done, does not infer acceptance from an all-pass table, a green gate or a closed story list, and does not merge on its own reading
**And** the story states what a developer proved (typecheck, tests, key parity, lint, source scans, the local gate) and what only the owner's device review and the reader proved, in the acceptance note, so SM-1 is never reported as met on the strength of the first list

**Given** acceptance is recorded and not before
**When** the owner says to merge
**Then** master is merged into `feat/mobile-revamp` again if it moved, `scripts/ci-local.sh` passes once in full on that exact HEAD (after `teardown.mjs`; 13 to 20 minutes, announced), and only then is the branch pushed and one pull request opened against master, the epic-end push the project rules allow; nothing was pushed or opened earlier in Epics 32 to 38
**And** the pull request's GitHub Actions run (`ci.yml`, which triggers only on pull requests to master) and the Vercel checks for `gymos_dashboard`, `gymos-super-admin` and the landing project are green or correctly skipped by `turbo-ignore`, and the story reports each, and the owner merges
**And** if the Arabic sender migration from story 33.13 is still unapplied, it is applied to production before the merge under the release runbook order with the owner's go-ahead (R2 dump, `deploy-readiness.sh`, `deploy-migration.sh`, read-only verification afterwards); if the production deploy is refused by the permission system the story gives the owner the exact `!` line instead of retrying

**Given** the merge is done
**When** the story closes
**Then** the merged local and remote branch `feat/mobile-revamp` is deleted after verifying it is merged, a dated `docs/decisions.md` entry and a sprint-status line record the acceptance, the reader, the rounds used, the follow-up list and the merge commit, and the epic is set to done only on the owner's word
**And** the story does not start the production build; story 38.8 does, on the owner's go-ahead

---

### Story 38.8: Production build, store submission and staged rollout

As the owner,
I want the accepted revamp built once for production, checked from the store test channels, and released in stages with the 1.8 numbers beside it,
So that members get the new app gradually, I can stop it if it is slower or crashes more, and I have the way back ready.

*Delivers NFR-035, UX-DR191, SM-C2. Files: `apps/mobile/eas.json`, `apps/mobile/app.json`, `apps/mobile/package.json`, `docs/runbooks/release-mobile-revamp.md`, `docs/deploy-runbook.md`, `docs/decisions.md`, `_bmad-output/implementation-artifacts/sprint-status.yaml`. The store consoles are the owner's.*

**Acceptance Criteria:**

**Given** story 38.7 recorded acceptance and the merge to master, 1.8 is public in both stores, the Apple duplicate-app decision fields in the release runbook are filled by the owner, the Arabic sender migration (if any) is applied on production, and the owner chose the version number in 38.5
**When** this story starts
**Then** it checks each of those five facts and stops naming the one that is missing; it never submits with an empty Apple decision or before 1.8 is public
**And** the owner's go-ahead is asked for before every store-facing step below, and a refused production action is handed to the owner as the exact `!` line

**Given** the production build
**When** it is made from the master merge commit
**Then** `eas build --profile production --platform all` runs from `apps/mobile` with `--clear-cache` (dependencies changed since 1.8), wrapped in a retry, and the iOS and Android build ids and build numbers (remote-managed, auto-incremented) are recorded
**And** EAS login may need the owner's device approval in a browser, as on 2026-11-25, and the story waits for it
**And** Android needs `GOOGLE_SERVICES_JSON` as an EAS file variable or the local gitignored `google-services.json`, and `google-play-service-account.json` for the submit; the story checks both exist before starting, because a fresh checkout lacks them

**Given** "build, then verify launch, then submit for review" (a build that reaches TestFlight can still crash at launch, as build 5 did)
**When** the builds are uploaded with `eas submit --profile production` (iOS to App Store Connect and TestFlight, Android to the Play internal track)
**Then** the story polls `eas submit:list` to a terminal state for each, because a zero exit is not proof of upload
**And** the owner installs from TestFlight and from the Play internal track and confirms: the app opens; sign in with the review login works; Home loads; one check-in scan works; the theme switch and the Arabic restart sheet work; no crash; the story records the outcome and does not go on if either fails
**And** this story states that store review of the new build is expected and plans for a rejection cycle rather than assuming a pass

**Given** the release plan's staged rollout `[ASSUMPTION: default, owner may change]`
**When** the owner submits for review and releases
**Then** the owner clicks Submit for Review in App Store Connect with the review notes drafted in 38.5 and chooses phased release, and promotes the Play internal release to production with the staged percentage the owner chooses in Play Console; Claude prepares the text and the exact click path and does not click or choose the percentage
**And** the first rollout step does not start until the rollback artifact is named: the tag of the 1.8 commit exists, and the steps to build it under a higher version string are written out in the runbook

**Given** the rollout is running
**When** each stage is checked (at the start, after each percentage step, and at 100%)
**Then** the story reads Sentry for `gymos-mobile` by release with the read-only token, against the 1.8 reference numbers from 38.6, and reports: new issue types on the revamp release, event and affected-user counts for each release over the same window, anything that matches a breadcrumb pattern of a crash, and any report of unexpected sign-ins or slow Home or Check In from support or the owner
**And** the story reports the numbers and says whether they cross the thresholds the owner set in the runbook, and the owner decides whether to continue, pause the App Store phased release (within its first seven days) or halt the Play rollout; Claude does not continue or halt on its own
**And** if a rollback is decided, the story follows the runbook: the 1.8 code is built under the higher version string, goes through review, and the follow-up of the preferred-language caveat from 38.5 is noted to the owner

**Given** the rollout reaches 100% or is stopped
**When** the story closes
**Then** a dated `docs/decisions.md` entry and sprint-status lines record the build ids, the submission ids, the review outcomes, each rollout step with its date and the Sentry readings, and what was and was not verified
**And** the owner declares the release complete in their own words; Claude does not decide done, and the epic is set to done on that word
**And** the retrospective and the deferred follow-up list (the seven excluded items and any failed unverified-behaviour checks from 38.7) are offered to the owner as the next candidates, with nothing started

## Follow-up: not in these epics

Owner decision 2026-11-28. Each item is designed in the spines where noted but is not delivered by the revamp. Each needs its own logic or server change and an epic of its own.

1. Payment unknown, retry-blocked, fallback, differentiated failure and offline-while-waiting states (FR-256 consequence; PRD amended). PRD open question 8 (MTN and Orange timeout behaviour) must be answered first.
2. Push deep linking from a notification.
3. Home tab status dot.
4. Camera hardware failure state on Check In.
5. OTP lockout dead end and its Try-again.
6. A global offline signal.
7. A non-visual way to check in when the camera view cannot be used.
8. Calendar day detail "Visited at {time}": the visit-days service returns days only (found in story 35.3).
9. Any "unverified existing behaviour" a story finds absent in code: session-expired redirect to MA-01, offline cold launch with a stored session landing on Home, neutral suspended wording on the screens that fold it into a generic error, the MA-29 offline banner. Stories record them in `deferred-work.md` instead of building them.

## Decisions and flags for the owner

Defaults the epics took. Each can be overturned without reshaping the epics.

| # | Decision or flag | Where | Default taken |
|---|---|---|---|
| 1 | The epic structure itself: 7 epics, 68 stories, Arabic and right-to-left as its own epic (33) | whole file | As listed in the Epic List |
| 2 | Interim light theme: until 38.3 empties the hex allowlist, a light-theme device shows part-converted screens | 32.4, 38.3 | Do not judge screens before Epic 38; the review set-up is 38.2 |
| 3 | Owner review needs a development build, not Expo Go (Expo Go cannot carry the native locale and right-to-left configuration) | 38.2, 38.5 | Development build; the stale "Expo Go SDK 57" wording in the QA kits is corrected |
| 4 | Flow 23's "sign in with OTP 123456" only works for two seeded test numbers | 38.2 | The kit resets an existing test member for fresh onboarding |
| 5 | A dev-only design check page (`src/app/dev/design-check.tsx`) is not one of the 31 routes, but FR-256 says no new routes | 32.3 and later stories | Kept, registered only when `__DEV__` is true; say if you want it dropped |
| 6 | Phosphor package route (per-glyph package or generated SVG subset) chosen by measured bundle size | 32.7 | Recorded in `docs/decisions.md` |
| 7 | Stock images: which image, its licence, and its approval on a device (Classes empty state, celebration backdrop) | 35.2, 35.9 | Slots ship empty; you choose and approve |
| 8 | Check-in success overlay with a screen reader on stays at least 5 s or until tapped (2.5 s as today when off). A narrow behaviour change that the accessibility rules require, not one of the 11 logic changes | 34.8 | Shipped as written |
| 9 | French tab label "Check-in" (the catalogue word "Enregistrement" is too long for a tab) | 34.1 | `[ASSUMPTION]`, confirm on a device |
| 10 | Home occupancy wording stays as today ("Not busy / Moderately busy / Busy") | 34.4 | Today's wording kept |
| 11 | A returning member on a new phone: the account language wins over the first-screen choice | 33.1, 33.10 | `[ASSUMPTION]`; the device language shows until the account read returns |
| 12 | Restart for a direction change is blocked while a payment is unsettled; an unreadable payment state counts as blocked | 33.9 | As written |
| 13 | Arabic OTP SMS: the SMS hook takes only `en` or `fr` today | 33.13 | Recorded as not built; your decision |
| 14 | Member-facing email path for Arabic emails (FR-270): none found so far | 33.13 | Re-checked at story time; if none, the email half closes with no work |
| 15 | MA-13 drops today's "Billing" row, folding the interval into "Price per period" (the voice rule bans billing words); no data lost | 36.8 | Shipped as written |
| 16 | MA-02 phone validation: Continue disabled only when the field is empty (today: until valid) needs an additive prop on a shared phone input also used by Renew and Pay for session | 37.1 | `[ASSUMPTION]` |
| 17 | The shared country picker is restyled once, so Renew and Pay for session change too | 37.1 | Device check on both screens |
| 18 | MA-08 Log out link in the no-plan state needs the onboarding state cleared | 37.4 | Smallest fix, verified in code |
| 19 | French section headers uppercase or not | 32.11 | `[ASSUMPTION]`: not forced uppercase |
| 20 | Unexpected-logout signal: nothing reports sign-outs today | 38.6 | Two options offered to you; no telemetry added on its own |
| 21 | Apple duplicate-app risk, version number (1.9 or 2.0), rollout thresholds and percentage; 38.8 stays blocked while the Apple fields are empty | 38.5, 38.8 | Left to you |
| 22 | Rollback has no over-the-air path; Apple cannot revert, so rollback is a new build under a higher version. There is no 1.8 git tag yet | 38.5 | The story tags the commit behind the live 1.8 build |
| 23 | Calendar cell size at 290 pt wide: the spine says about 36, its own formula gives 34 | 35.3 | The formula and the 24 floor are pinned; you check 290 on a device |
| 24 | One existing test (`languageSync.test.ts`) changes meaning on purpose; source-reading tests that read Profile, Progress and Home files are repointed without weakening | 33.1, 34.3, 36.1, 36.4 | As written |
| 25 | Accent cache: the "24 h branding cache" the spine assumes does not exist in code; the accent is cached per session and not keyed by gym | 32.6 | Keyed by gym, decision recorded |
| 26 | Contrast headroom against the NFR-031 floors is thin; the spine declined to raise the floors | DESIGN.md | Unchanged |

## Relationship to epics.md

`epics.md` holds Epics 1 to 31 and is unchanged. When the owner accepts the revamp and the branch merges, this file merges with it; folding Epics 32 to 38 into `epics.md` is a documentation step for then. `sprint-status.yaml` has no entries for Epics 32 to 38 yet: run sprint planning when the revamp is scheduled (after 1.8 is public).
