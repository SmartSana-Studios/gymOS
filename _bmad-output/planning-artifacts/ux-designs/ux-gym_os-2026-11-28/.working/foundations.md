# Mobile design foundations survey (apps/mobile, 2026-11-28)

Source root is `apps/mobile/src/` (app/, components/, constants/, hooks/, lib/, locales/). Paths below are relative to `apps/mobile` unless stated. Read-only survey, no source edited.

## 1. Theme

- `src/constants/theme.ts` exports `Colors.{light,dark}`, `Fonts`, `Spacing`, `BottomTabInset`, `MaxContentWidth`.
  - Token set (identical keys in both): `text, background, backgroundElement, backgroundSelected, textSecondary, surface, surfaceElevated, border`.
  - Dark: text `#F5F6F7`, background `#0A0F17`, surface `#141F30`, surfaceElevated `= Brand.primary #1B2A41`, border `#26374F`, textSecondary `#9AA5B1`, backgroundElement `#212225`, backgroundSelected `#2E3135` (these two are neutral greys, off-palette; used 2x and 0x respectively).
  - Light: filled in but placeholder (background `Brand.background #F4F4EF`, surface `#FFFFFF`, border `#E0E1E6`, text `#000000`). Never served.
  - No `accent`, no status, no semantic tokens in the palette. `ThemeColor` type = keys of the palette.
- `src/constants/brand.ts`: `Brand = {primary #1B2A41, accent #E0971F (gold), background #F4F4EF}`. Platform shell (onboarding) always uses `Brand.accent`.
- `Spacing` scale: half 2, one 4, two 8, three 16, four 24, five 32, six 64. ~498 `Spacing.*` refs in app/+components/ vs only 14 raw numeric padding/margin/gap literals. Good adoption.
- Radii: no token. 26 `borderRadius` literals (8 x5, 999 x4, 12 x3, 5 x3, 40 x2, 16 x2, 10 x2). Card=16, Button=26 (height 52), IconChip 8/10/16 by size, Badge/SegmentedControl 999, OTP box 8.
- Font sizes: no scale token. Type scale lives in `ThemedText` types (see 2). 26 raw `fontSize` literals elsewhere. 6 `fontWeight` uses.
- `Fonts` (sans/serif/rounded/mono) are the Expo starter system-font map; only `Fonts.mono` is used (ThemedText `code`). Barlow is hard-coded by family name in themed-text.
- `src/global.css` (imported by theme.ts) only defines web `--font-*` vars (Spline Sans, Inter) - Expo starter leftover, web only.
- Theme access: `useTheme()` (`hooks/use-theme.ts`) returns `Colors.dark` unconditionally. Device scheme intentionally ignored (comment: Story 8.3). ~47 files call `useTheme()`. Token refs: `theme.border` 69, `textSecondary` 31, `text` 16, `surfaceElevated` 12, `surface` 8, `backgroundSelected` 2, `background` 2.
- Navigation chrome: `app/_layout.tsx` wraps in `ThemeProvider value={DarkTheme}` and `<StatusBar style="light" />`. `app.json` has `"userInterfaceStyle": "automatic"` (contradicts the always-dark theme: OS dark/light affects only native chrome, keyboard, alerts).

### Per-gym branding (gym.primary_color)
- `hooks/use-gym-accent-color.tsx`: `GymAccentColorProvider` fetches `gyms.primary_color` (own gym via RLS, `.maybeSingle()`), validates `/^#[0-9A-Fa-f]{6}$/`, falls back to `Brand.accent`. Module-level cache (`cachedAccent`) plus in-flight dedupe. `useGymAccentColor()` returns a hex string. Context default is `Brand.accent`, so any screen outside the provider gets platform gold.
- Provider is mounted only in `app/(tabs)/_layout.tsx` (wrapping `AppTabs`) and, per its comment, the plan modal. Modals/stack routes outside (tabs) (renew, pay-session, goal, badges, calendar, leaderboard, progress, celebration) call the hook; whether each re-mounts a provider was not verified per route. Cache makes a re-mount flash-free.
- 35 files import it (hook or provider). Consumers: Button, IconChip (tint `accent`), SegmentedControl, ProgressSteps, OtpInput (filled-box border), app-tabs (`indicatorColor`, Android), app-tabs.web, GoalRing, StampSegments/RewardsCard/ComebackCard, CalendarDayCell, CalendarPanel (shield icon), LeaderboardRow, BadgeTile, CelebrationMiniMonth, checkin spinner, plus screens: home, checkin, classes, profile, progress, goal, plan, renew, pay-session, workout-plan, calendar, leaderboard, badges, celebration, onboarding language/goal/experience. ~32 direct accent-as-colour usages (`backgroundColor/borderColor/stroke/color = accent`).
- Contrast helper `src/lib/color-contrast.ts`: `getContrastTextColor(hex) -> '#000000' | '#FFFFFF'` via YIQ >= 128 threshold (returns black on malformed input). Used in: `ui/Button`, `ui/IconChip` (accent tint), `ui/SegmentedControl`, `CalendarDayCell`, `CalendarPanel`, `app/(tabs)/classes/index.tsx`, `app/(tabs)/profile.tsx`, `app/goal.tsx`, `app/progress/index.tsx`, `app-tabs.web.tsx`. It only picks text-on-accent. Nothing checks accent against the dark `background`/`surface` when accent is used as text/stroke/ring colour (gym owner picks freely; dashboard only hex-validates). A very dark gym colour will vanish on `#0A0F17`.
- Tab bar: `NativeTabs` has `backgroundColor=theme.surface`, `indicatorColor=accent`, `labelStyle.selected.color=theme.text`. Native `expo-router/unstable-native-tabs` (see 7).

### How a light theme could plug in (seams)
- Single seam: `useTheme()` is the one chokepoint (47 files + ThemedText/ThemedView/Card). Changing it to read `useColorScheme()` (hooks/use-color-scheme.ts re-exports RN's; `.web.ts` variant exists for hydration) or a stored user preference gives light theme to every token consumer, provided `Colors.light` is retuned (currently placeholders).
- Not behind the seam (must be refactored): (a) ~12 status/semantic palettes and ~70 hex literals tuned for dark (section 3); (b) `ThemedText linkPrimary #3c87f7`; (c) `Card` shadow `#000`; (d) `animated-icon` splash overlay uses `Colors.dark.background` directly; (e) `lib/shareImage.ts SHARE_BACKGROUND '#0A0F17'` (share image is intentionally fixed dark); (f) `app/_layout.tsx` hard-wires `DarkTheme` + `StatusBar style="light"` + splash plugin bg `#0A0F17` + Android adaptive bg `#1B2A41`; (g) `ThemedView lightColor/darkColor` props exist but are ignored; (h) `userInterfaceStyle: automatic` already allows OS light chrome.
- No theme provider/context exists; a provider would be new (or `useTheme` could read AsyncStorage + `useColorScheme`). `Colors.light.surfaceElevated #F0F0F3` equals `backgroundElement`, so the elevation model (dark: lighter navy for raised) needs a light-mode rethink.
- Elevation model today: `Card flat` = surface + 1px border; `raised` = `surfaceElevated` (navy `#1B2A41`) + shadow (iOS) / elevation 4 (Android). IconChip comment notes `primary` chip needed a special hex because `surfaceElevated === Brand.primary`.

## 2. Shared UI components (usage = files importing, app/+components/+lib; src/ only)

Common: all style via StyleSheet, none take a `style` prop except Card. None accept `size`/density.

| Component | Props that matter | Hard-coded values | Files using |
|---|---|---|---|
| `themed-text` ThemedText | `type`: default / title / small / smallBold / subtitle / link / linkPrimary / code / statNumeral; `themeColor` (ThemeColor key); `style` | Barlow families per type; sizes: default 16/24, small 14/20, title 40/46 uppercase +0.5 ls, subtitle 26/32 uppercase +0.5 ls, statNumeral 32/36 tabular-nums, link 14/30, code 12; `linkPrimary` colour `#3c87f7`. Usage counts: small 213, subtitle 48, smallBold 46, link 31, statNumeral 5, title 4, code 1, linkPrimary 0 | 59 |
| `themed-view` ThemedView | `type` (ThemeColor bg), `lightColor`/`darkColor` (dead props) | none | 35 |
| `ui/Button` | `label`, `variant` primary/secondary, `loading`, `disabled`, `accentColor` override | height 52, radius 26, padH 24, disabled opacity .5, pressed opacity .85; secondary = transparent + 1px border. Label is always smallBold 14px | 22 |
| `ui/Card` | `variant` flat/raised, ViewProps | radius 16, padding 16, shadow `#000` .24 r8 offset 4, elevation 4, web boxShadow | 21 |
| `ui/IconChip` | `icon` (MaterialIcons name), `tint` accent/success/warning/danger/neutral/primary, `size` default/tile/large | sizes 36/48/72 box, radius 8/10/16, icon 20/26/40; 5 tint palettes of bg/border/icon hex (15 hex) | 18 (via ListItem too) |
| `ui/ListItem` | `icon`, `tint`, `title`, `meta`, `trailing`, `onPress` | minHeight 44; meta `'→'` -> chevron-right, `'×'` -> close (string-sniffing) | 2 |
| `ui/Badge` | `label`, `colors {bg,border,text}` (caller supplies) | radius 999, padding 10x4, 1px border | 1 (home) -- status maps passed from constants |
| `ui/SegmentedControl` | `options`, `value`, `onChange` | pill track radius 999, pad 4, accent selected fill + contrast text | 3 |
| `ui/ProgressSteps` | `totalSteps`, `currentStep` | segment h 4, radius 2 | 4 (onboarding) |
| `ui/OtpInput` | `value`, `onChangeText`, `length`, `shakeValue` | box 44x56, border 2, radius 8, gap 8 | 1 |
| `ui/PhoneInput` | `value`, `onChange`, `countries` ('global' or list), `disabled` | in-file styles (not itemised) | 3 |
| `ui/CountryPickerModal` | `visible`, `onClose`, `countries`, `selectedCode`, `onSelect` | in-file | 1 |
| `ui/StatTile` | `value`, `caption` | wraps `Card raised`, statNumeral | 0 (dead) |
| `ui/collapsible` | starter leftover (`SymbolView`, reanimated) | -- | 0 (dead) |
| `hint-row`, `external-link`, `web-badge` | Expo starter leftovers | `HintRow` default text 'Try editing' | 0 (dead) |
| `app-tabs` (native) | none; 5 triggers: index, checkin, classes, streak, profile | Labels `'Home' 'Check In' 'Classes' 'Profile'` hard-coded English (Streak is i18n) | 1 (tabs layout) |
| `app-tabs.web` | same, custom `TabButton` | same hard-coded labels | web only |
| `animated-icon` / `.web` | `AnimatedSplashOverlay` | uses `splash-icon.png`, `Colors.dark.background`, 600 ms, reanimated Keyframe; web variant also uses `expo-logo.png`, `logo-glow.png` | 1 (root layout) |

Domain components in `src/components/` (not generic): GoalRing (react-native-svg), WeeklyRingCard, StampSegments, RewardsCard, ComebackCard, LeaderboardRow/HomeCard/Notice, BadgeTile/BadgeDetailSheet, CalendarGrid/DayCell/Panel, CelebrationMiniMonth, ShieldChip/ExplainerSheet/NoticeRow, AtRiskHint, HomeStreakLine, LogEntrySheet, ShareImageComposition/Host. Bottom sheets (BadgeDetailSheet, ShieldExplainerSheet) use RN `Modal` with scrim `rgba(0,0,0,0.5)`.

Observation: there is no shared Toast, TextInput, Screen/Header, Sheet, EmptyState or error-text component. Each screen re-declares an error text style (`#F87171`, 13+ copies), toast style (`#1F2937` bg / `#F9FAFB` text, 4 copies), and headers. Page chrome is per-screen (`headerShown: false` on Stack, each screen does its own SafeAreaView + title).

## 3. Hard-coded colour inventory (outside theme.ts and brand.ts)

Counts exclude *.test.ts. About 105 hex literals in ~35 files; only these base families exist.

Status / semantic (should stay platform-fixed; same hues repeated in many places):
- Green `bg #123321 / border #1F5C3A / text #4ADE80`: `constants/subscription-status.ts` (active), `constants/payment-status.ts` (verified), `IconChip` success, `home/index.tsx` occupancy low, `RewardsCard` `#4ADE80`, home sessions-line icon tint `#4ADE80`, checkin overlay success `#4ADE80`.
- Amber `bg #3A2A12 / border #5C4420 / text #FBBF24`: subscription expiring_soon + grace_period, payment pending, IconChip warning, home occupancy medium + a home warning block (`index.tsx` ~897-905), `classes/index.tsx` (500-508), `progress/index.tsx` (560-568). Also `workout-plan.tsx` text `#10B981` (a second green, off-palette).
- Red `bg #3A1414 / border #5C1F1F / text #F87171`: subscription expired, payment flagged, IconChip danger, occupancy busy, `classes/index.tsx` (561-565), home bell badge `#F87171` + `#0A0F17` text. `#F87171` also used as plain error text colour in ~17 files (renew, plan, pay-session, goal, notifications, workout-plan, onboarding profile/otp/phone/plan/body-profile, history, payment/[id], progress entries/photo/index, LogEntrySheet).
- Neutral `bg #1E2530 / border #2E3846 / text #B0B8C4`: subscription no_plan, IconChip neutral.
- Blue/info `solid #1D4ED8, bg #122A3A, border #1F4D6B, text #60A5FA`: `constants/info-status.ts`, payment processing, home info line.
- Occupancy: `OCCUPANCY_COLORS` in `app/(tabs)/index.tsx:107-110` (low/medium/busy = green/amber/red bg+text, no border).
- Check-in result overlays (`checkin.tsx` 706-712): success `#4ADE80`, warning `#B8860B`, denied `#B3261E` (these two do not match the status palette above - drift). Check-in screen also hard-codes `#000000` (camera bg), `#ffffff` (viewfinder border, icons, text, indicator).
- `CalendarDayCell` imports `WARNING_COLOR` (at-risk pulse outline), not literal hex.

Decorative / chrome (could be tokenised):
- `IconChip` `primary` tint `bg #2E4568 / border #3F587F / icon #FFFFFF` (notification/primary icon chips).
- Toast/snackbar `#1F2937` bg + `#F9FAFB` text: `index.tsx`, `profile.tsx`, `streak/index.tsx`, `classes/index.tsx` (571-578).
- Scrims `rgba(0,0,0,0.5)`: BadgeDetailSheet, ShieldExplainerSheet. Card shadow `#000`. Web boxShadow rgba.
- `ThemedText linkPrimary #3c87f7` (unused starter value).
- `lib/shareImage.ts SHARE_BACKGROUND #0A0F17` (fixed dark by design; share image must not follow theme).
- `Brand.primary/accent/background` in `constants/brand.ts`; `app.json` splash `#0A0F17`, adaptive icon `#1B2A41`.
- Status palettes are dark-only: every `bg` is a near-black tint with a bright `text`; none has a light-mode pair.

Biggest clusters by file: `app/(tabs)/index.tsx` 16, `constants/subscription-status.ts` 15, `ui/IconChip.tsx` 15, `constants/payment-status.ts` 12, `app/(tabs)/checkin.tsx` 11, `classes/index.tsx` 9, `info-status.ts` 4, `progress/index.tsx` 4. Plus `#F87171` error text single-line in ~17 files.

## 4. Icons

- Library: `@react-native-vector-icons/material-icons` ^13.1.2 (`MaterialIcons` component, Material Icons font `MaterialIcons.ttf` 357 KB, bundled via its native/font autolinking). Used in 23 files. Tab bar and `collapsible` use platform symbol sets instead: `NativeTabs.Trigger.Icon sf="..." md="..."` (SF Symbols on iOS, Material on Android): `qrcode.viewfinder/qr_code_scanner`, `calendar/event`, `flame/local_fire_department`. `expo-symbols` is a dependency (used only by dead `collapsible`).
- Home and Profile tab icons are PNG templates: `assets/images/tabIcons/home.png` (24px) and `explore.png` (25px, Expo starter "explore" glyph used for Profile), with @2x/@3x, `renderingMode="template"`. Total ~2.1 KB.
- Distinct MaterialIcons names used (direct props + glyph maps in badgesView, notifications, shareImage): approx 40-50. Direct: add-circle, check, check-circle, chevron-left, chevron-right, close, confirmation-number, edit, error, event, fitness-center, flag, groups, history, home, hourglass-top, info, language, leaderboard, local-fire-department, logout, military-tech, monitor-weight, more-horiz, notifications, notifications-active, person, schedule, shield, show-chart, star, sync, visibility-off, warning, payments. Badge glyphs are a `BadgeCode -> glyph` map in `lib/badgesView.ts` (not enumerated). (A token grep also matches generic words; treat 40-50 as the order of magnitude.)
- Platform differences: tab bar icons differ by platform (SF vs Material); everything inside screens is Material on both iOS and Android (not native-feeling on iOS).
- Custom SVG: `react-native-svg` used only in `GoalRing` (arc path) and `app/progress/index.tsx` (line chart Circle/Path). No custom SVG icons, no SVG assets, no Lottie.
- Expo starter leftovers still in tree:
  - `assets/images/tabIcons/explore*.png`: referenced by `app-tabs.tsx` for the live Profile tab (so not dead; it is the starter glyph).
  - `components/animated-icon.tsx` (+`.web.tsx`, `.module.css`): `AnimatedSplashOverlay` is live (root layout); native version uses `splash-icon.png`; the `.web` version and the exported logo parts use `expo-logo.png` + `logo-glow.png` (331 KB).
  - `components/web-badge.tsx` -> `expo-badge.png`, `expo-badge-white.png`: unreferenced elsewhere. `external-link.tsx`, `hint-row.tsx`, `ui/collapsible.tsx`, `ui/StatTile.tsx`: unreferenced. `scripts/reset-project.js` present.

## 5. Fonts

- Family: Barlow only, via `@expo-google-fonts/barlow` ^0.4.1. Weights loaded in `app/_layout.tsx` with `useFonts`: 400 Regular, 500 Medium, 600 SemiBold, 700 Bold, 800 ExtraBold (static files, ~100 KB each, ~512 KB total; no italics). App renders `null` (native splash held) until fonts load or error.
- Usage mapping: ThemedText types select a static family (body 400, small 500, smallBold 600, subtitle 700, title/statNumeral 800). `expo-font` plugin is listed in app.json but no fonts are embedded via the plugin; they load at runtime via `useFonts`. A few files reference `Barlow_*` directly: CalendarDayCell, ShareImageComposition, celebration screen.
- Case treatment: `title` and `subtitle` are `textTransform: uppercase` with +0.5 letter spacing (a Latin-only convention; Arabic has no case, letter-spacing on Arabic breaks joining).
- Arabic coverage: none. Barlow ships Latin/Latin-ext/Vietnamese only. No Arabic font is loaded anywhere (no Noto/IBM Plex Arabic/Cairo/Tajawal in deps or assets). Today Arabic characters would fall back per-glyph to the OS system font (iOS: SF Arabic/Geeza Pro, Android: Noto Naskh Arabic / Roboto fallback). Static-weight Barlow families do not carry weights to the fallback glyphs reliably, so bold/extrabold Arabic would likely render regular weight or synthesized. Line heights are tuned to Barlow metrics (lineHeight fixed in ThemedText) and Arabic glyphs are taller; clipping risk with `lineHeight 20/24`. Unverified on device.
- Web fonts: `global.css` Spline Sans/Inter (web only, starter leftover).

## 6. i18n

- Library: `i18next` ^26.3.6 + `react-i18next` ^17.0.9. Single instance in `src/lib/i18n.ts` (`createInstance`, `lng = detectDeviceLocale()`, `fallbackLng 'en'`, `escapeValue false`, `useSuspense false`). Resources bundled statically: `src/locales/en.json`, `fr.json`. `MobileLocale = 'en' | 'fr'`. Deliberately separate from `packages/types/src/locales`.
- Key counts: en 606 leaf keys, fr 606, zero drift each way. Top-level namespaces: common, phoneInput, onboarding, profile, notifications, checkin, home, classes, history, plan, paymentDetail, payments, progress, workoutPlan, renew, suspended, awaitingRegistration, paySession, engage, n08.
- Detection/storage: `expo-localization` `getLocales()[0].languageCode === 'fr' ? 'fr' : 'en'`. So any non-FR device (including Arabic) gets English. Choice persistence: onboarding language screen sets i18n language + onboarding context; profile screen toggle (`handleLanguageChange`) writes `users.preferred_language` (optimistic with rollback). `lib/languageSync.ts` copies the displayed language to the server once per member (AsyncStorage key `gymos.preferredLanguageSynced.<userId>`, values 'en'|'fr' only, root layout maps anything else to 'en'). There is no on-device persisted language choice: next cold start recomputes from device locale (the server value is only for push notifications). Hard-coded binary `'fr' ? 'fr' : 'en'` appears in several places (i18n.ts, _layout.tsx, `intlLocale`), so adding a locale needs a sweep.
- Hard-coded English strings (grep estimate): very few. Only the tab labels `Home`, `Check In`, `Classes`, `Profile` in `app-tabs.tsx` and `app-tabs.web.tsx` (8 strings); starter `HintRow` default text; `app.json` permission strings (photos/camera/QR camera, English only, no InfoPlist localisation). JSX-text and `label=`/`title=`/`placeholder=` grep returned no other literal English in `app/` or `components/`. Service-layer error strings not audited.
- Plurals: i18next `_one`/`_other` suffixes (84 plural keys, e.g. `onboarding.plan.durationDays_one/_other`), called with `{ count }`. English/French only need one/other; Arabic requires zero/one/two/few/many/other (i18next v21+ JSON format supports `_zero,_one,_two,_few,_many,_other`; keys missing would fall to `_other`).
- Date/number formatting: native `Intl` and `toLocale*String`, no date-fns/dayjs/moment. `intlLocale(language)` in `lib/weeklyGoalSheet.ts` maps `fr -> 'fr-FR'`, else `'en-GB'`. Calendar code uses `Intl.DateTimeFormat` with `timeZone: 'UTC'`. Many screens call `toLocaleDateString(locale, {dateStyle:'medium'})`/`toLocaleString(...)` with `i18n.language`. Several raw `toLocaleDateString(i18n.language)` calls with a bare 'fr'/'en' tag. `Intl.DisplayNames` used for country names (`constants/countryNames.ts`). Numbers: `toFixed(1)` in progress delta; no `Intl.NumberFormat` currency helper found in src (payment amounts formatting not audited).
- RTL: none. grep for `I18nManager`, `writingDirection`, `allowRTL`, `isRTL` = 0. Physical-direction styles present: `marginLeft`/`paddingLeft`: 6 hits (classes 544, WeeklyRingCard 189, BadgeTile 89 (-12 overlap), ShieldNoticeRow 38, collapsible 62, LeaderboardRow 128), `textAlign: 'right'` x2 (history, LeaderboardRow), 29 `left:`/`right:` absolute positions. Spacing otherwise uses flexDirection/gap (RTL-safe).
- Expo config: `app.json` plugin `"expo-localization"` with no args (no `supportedLocales`, no `locales` map, no iOS `CFBundleAllowMixedLocalizations`). Without `supportedLocales`, iOS/Android app-level language setting offers only the default; Arabic UI would need adding locales there.

## 7. App config

- `app.json` (read by `app.config.js` which only adds `android.googleServicesFile` from env). name GymOS, slug gymos, version "1.8" (package.json 1.8.0), orientation portrait, scheme gymos, `userInterfaceStyle: automatic`, experiments `typedRoutes` + `reactCompiler`.
- Icons: top-level `icon ./assets/images/icon.png` (1024, 53 KB); iOS `icon ./assets/expo.icon` (Icon Composer bundle, `gymos-mark.png` 1024, 29 KB, fill gradient `#1B2A41`); Android adaptive: fg 512, bg 512 image, monochrome 432, `backgroundColor #1B2A41`; favicon 48px. `predictiveBackGestureEnabled false`.
- Splash: `expo-splash-screen` plugin, `backgroundColor #0A0F17`, `image splash-icon.png` (228x133 px), `imageWidth 76`. Single colour: no dark/light split, no `ios`/`android` overrides. A JS `AnimatedSplashOverlay` then fades it out (600 ms keyframe).
- Versions: `package.json` `expo ~58.0.26` (installed 58.0.26), `expo-router ~58.0.32` (installed 58.0.32), react-native 0.88.1, react 19.3.0, reanimated 4.7.1, worklets 0.13.0, react-native-screens 4.30.1, gesture-handler ~3.3.0.
- Doc drift: `apps/mobile/AGENTS.md` says "Expo HAS CHANGED, read versioned docs at https://docs.expo.dev/versions/v57.0.0/". The project is on SDK 58 (package pin and installed), so the agent instruction points at the wrong version (CLAUDE.md just includes AGENTS.md).
- Native tabs: `expo-router/unstable-native-tabs` (`NativeTabs`) in `app-tabs.tsx`: 5 triggers; `backgroundColor`, `indicatorColor` (Android), `labelStyle.selected`; icons via `sf`/`md` or `src` PNG. This is the OS tab bar (iOS UITabBar / Android bottom nav), which constrains shape; comment states a custom pill bar was explicitly rejected. `BottomTabInset` exported but ios 50 / android 80 constants. `app-tabs.web.tsx` uses `expo-router/ui` TabList/TabTrigger.
- Navigation: root `Stack` with `headerShown:false`; modals via `presentation: 'modal'` (plan, renew, pay-session, notifications), `formSheet` with `sheetAllowedDetents [0.6]` + grabber (goal), `animation: 'fade'` + `gestureEnabled false` (celebration). Other pushed routes are default stack with no header.
- Dependencies installed but with zero imports in src: `@expo/ui`, `expo-glass-effect`, `react-native-gesture-handler` (no direct import; used transitively by screens/router), `react-native-web` (web target, starter).

## 8. Animation, gestures, haptics

- `react-native-reanimated` 4.7.1 + `react-native-worklets`: imported only in starter-derived `animated-icon.tsx`/`.web.tsx` (splash Keyframe) and dead `collapsible.tsx`. The reanimated babel/plugin is handled by Expo preset (no babel.config.js in app).
- Core RN `Animated` (not reanimated) is what product screens use: `CalendarDayCell` (at-risk outline pulse), `AtRiskHint` + `hooks/use-at-risk-pulse.ts` (pulse), `ui/OtpInput` + `onboarding/otp.tsx` (shake), `(tabs)/checkin.tsx`, `celebration/[milestoneId].tsx` (fade, scale, count-up progress; some `useNativeDriver: false`).
- Reduce-motion handling exists (`AccessibilityInfo`-style checks in CalendarDayCell, AtRiskHint, ShieldChip, CelebrationMiniMonth, RewardsCard, BadgeDetailSheet, ShareImageComposition, LeaderboardHomeCard/Notice, CalendarGrid; the celebration `plan.fadeMs/scaleFrom/haptic` is a precomputed plan).
- Gesture handler: no direct gestures (swipe/long-press) in app code. `Pressable` everywhere; sheets use RN `Modal` or router `formSheet`.
- Lottie: not installed. Haptics: `expo-haptics` in 4 files (goal Light impact, pay-session Success/Error notification, checkin, celebration Success). Not used on tab switch, buttons, pull-to-refresh.
- `expo-glass-effect` and `@expo/ui` installed but unused (possible iOS 26 glass / native-control hooks).

## 9. Bundle / asset sizes

- `assets/` total 455 KB. Largest: `logo-glow.png` 332 KB (604x604, used only by `animated-icon` logo parts / web), `icon.png` 53 KB, `expo.icon/Assets/gymos-mark.png` 30 KB, `android-icon-foreground/background/monochrome` 7.6/6.3/5.3 KB, `splash-icon.png` 6 KB, expo-badge pair 8 KB, `expo-logo.png` 3.3 KB, `favicon.png` 1 KB, tabIcons 2.1 KB. Removable starter assets (not referenced on native): `expo-badge*.png`, `logo-glow.png`, `expo-logo.png` ~348 KB.
- Fonts: Barlow 5 static TTFs ~96-104 KB each (~512 KB). `MaterialIcons.ttf` 357 KB (full set though ~45 glyphs used). Adding Arabic: an Arabic variable font (e.g. Noto Sans Arabic / IBM Plex Sans Arabic) is typically 150-300 KB per static weight or one variable file ~150-250 KB (estimate, not measured).
- Dependencies that add weight but are barely used: `@expo/ui`, `expo-glass-effect`, `posthog-react-native`, `@sentry/react-native`, `expo-sqlite`, `react-native-view-shot` (share image).
- Screen size scale: `app/` ~7,185 lines across main screens; `(tabs)/index.tsx` (Home) and `(tabs)/profile.tsx` each ~1,000+ lines.
