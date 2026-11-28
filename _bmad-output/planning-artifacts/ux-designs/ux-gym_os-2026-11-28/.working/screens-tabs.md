# Tab screens survey (read-only), 2026-11-28

Root: `apps/mobile/src`. Shared facts first, then one section per screen.

## 0. Shared facts

- Languages shipped: `en`, `fr` only (`lib/i18n.ts`). There is NO RTL plumbing anywhere (no `I18nManager`, `forceRTL`, `supportsRTL`, no logical `start/end` styles). Every RTL risk below is therefore latent, not currently exercised.
- Theme is dark-only (`constants/theme.ts`): text `#F5F6F7`, background `#0A0F17`, surface `#141F30`, surfaceElevated = Brand.primary `#1B2A41`, border `#26374F`, textSecondary `#9AA5B1`. Gym accent comes from `useGymAccentColor()` (gym `primary_color`, fallback Brand.accent `#E0971F`), provided by `GymAccentColorProvider` in `(tabs)/_layout.tsx`.
- Spacing tokens: half 2, one 4, two 8, three 16, four 24, five 32, six 64. `BottomTabInset` = iOS 50 / Android 80 (every scroll view pads `insets.bottom + BottomTabInset + 16`; toasts sit at the same offset).
- Fonts: Barlow only. ThemedText types: default 16, small 14 (Medium), smallBold 14 (SemiBold), subtitle 32 (ExtraBold), title 40, statNumeral 26 (Bold) (and link/code). Page titles are `subtitle` 32.
- UI kit (`components/ui`): Card (flat = surface + 1px border, raised = surfaceElevated + shadow; radius 16, padding 16 fixed numbers), IconChip (36 / tile 48 / large 72; tints accent|success|warning|danger|neutral|primary; hard-coded hex per tint), ListItem (chip + title + meta/trailing; `meta` '→' and '×' are mapped to icons chevron-right / close), Button (height 52, radius 26, primary = accent fill, secondary = outline), SegmentedControl (pill), Badge, StatTile.
- Safe-area pattern in all five: `ThemedView` > `SafeAreaView edges=['top','left','right']` > ScrollView/FlatList. No tab uses a native header; each draws its own title.
- Common hard-coded hex used across tabs (not tokens): error text `#F87171`; offline banner bg `#3A2A12` / border `#5C4420` / text `#FBBF24`; toast bg `#1F2937` / text `#F9FAFB`; success `#4ADE80`; status family in `constants/subscription-status.ts` (active `#123321/#1F5C3A/#4ADE80`, expiring+grace `#3A2A12/#5C4420/#FBBF24`, expired `#3A1414/#5C1F1F/#F87171`, no_plan `#1E2530/#2E3846/#B0B8C4`); info blue `constants/info-status.ts` (solid `#1D4ED8`, bg `#122A3A`, border `#1F4D6B`, text `#60A5FA`).
- Toast: every tab hand-rolls an absolutely positioned toast (`position:absolute; left:24; right:24`), with `useFocusToast()` (Home, Streak, Profile) or a local timer (Classes, 3 s). Symmetric left/right so RTL-safe.
- Suspended / awaiting-registration / session-required are NOT handled in any tab. They are handled once, at the root: `app/_layout.tsx` RootNavigator uses `Stack.Protected` groups so a suspended member (`isSuspended`) is routed to `/suspended`, an unpaid-registration member to `/awaiting-registration`, no session to auth/onboarding. The tabs only mount for `isFullyOnboarded`. Per-tab, only Check In and Classes show a `common.gymSuspended` text when a server call returns `gym_suspended` mid-session.
- Tab group also contains `(tabs)/history/` (index + `payment/[id]`) which is NOT a bar tab (no Trigger); it is pushed from Profile ('/history') and Home activity rows. Check-ins/payments history lives there.

## 0b. Tab bar (`(tabs)/_layout.tsx` + `components/app-tabs.tsx`)

- `_layout.tsx`: reads `useSession()`; binds/reset `engagementGate` (`bindEngagementGate(userId, gymId)`) above all tabs so Home streak line and Streak tab can start from device copy; wraps `<AppTabs/>` in `GymAccentColorProvider`.
- `AppTabs` = `NativeTabs` from `expo-router/unstable-native-tabs` (expo-router 58.0.32): real UITabBar / Android BottomNavigation. Props actually used: bar `backgroundColor={theme.surface}`, `indicatorColor={accent}` (Android pill only), `labelStyle={{selected:{color: theme.text}}}`. No `tintColor`, `iconColor`, `blurEffect`, `badgeValue`, `labelVisibilityMode`, `disableIndicator`, `minimizeBehavior`.
- Five triggers in order: `index` "Home" (PNG `tabIcons/home.png`, renderingMode template), `checkin` "Check In" (sf `qrcode.viewfinder`, md `qr_code_scanner`), `classes` "Classes" (sf `calendar`, md `event`), `streak` label `t('engage.streak.tab')` (sf `flame`, md `local_fire_department`), `profile` "Profile" (PNG `tabIcons/explore.png` template, a generic Explore icon, not a person).
- HARD-CODED ENGLISH: tab labels "Home", "Check In", "Classes", "Profile" are literals (only Streak uses i18n). French members see English labels. Easy fix, but a restyle must keep labels localised.
- Five tabs in every state; Streak is never hidden (comment: hidden native tab cannot be navigated to and remounts the navigator).
- What the native bar allows: icon swap (SF symbol / drawable / PNG template), label text + labelStyle (font/colour/size), bar background colour, selected icon colour, `tintColor`, `badgeValue` + badge colours, `blurEffect`, `shadowColor`, per-tab `hidden`/`disabled`, Android `indicatorColor`/`rippleColor`/`labelVisibilityMode`, `minimizeBehavior` (iOS 26 minimise on scroll), `sidebarAdaptable`. It does NOT allow: custom pill/floating bar, centre-raised action button (e.g. a QR button), custom per-tab React components, arbitrary shapes, per-gym animated indicator on iOS. File comment records an explicit owner direction: keep the native bar, do not replicate a custom pill. Content must reserve `BottomTabInset` itself (no automatic inset adoption, all screens add it manually).
- Web variant `app-tabs.web.tsx` uses `expo-router/ui` Tabs with custom TabList (web only; not part of the phone UX).
- RTL: native bar mirrors by itself with the OS layout direction; labels/icons carry no left/right logic.

---

## 1. Home — `app/(tabs)/index.tsx` (981 lines)

Purpose: member dashboard (MA-09): gym branding header, membership status card, quick actions, small streak line, rewards, workout plan, upcoming classes, recent activity.

### Data, on-screen order, and sources
No hooks for the main read: one `loadHome()` of direct Supabase calls on every focus (`useFocusEffect`) plus pull-to-refresh. Request-id stale guard; "first load only" blocking spinner (`hasLoadedOnce`).
1. Header row: gym logo (`gyms.logo_url`, 40x40 radius 4) + gym name (`gyms.name`, 1 line) left; right: bell icon with unread badge (`getUnreadNotificationCount`, "9+" cap) -> `/notifications`; avatar 36 circle (`users.photo_url`, empty circle if none) -> `/profile`.
2. Offline banner (only when `pendingCheckInCount > 0` from `useOfflineSync`): amber, text `home.offlineSessionPending` or `home.offlineSyncPending`. NOTE: banner is keyed on queued check-ins, not on `isConnected`.
3. Session-denial notice (`collapseDenials(sessionDenials)` from `useOfflineSync`): blue info box, icon confirmation-number, "when" timestamp + "+N more", "Got it" -> `dismissSessionDenials()`.
4. Spinner (first load) or error card (`home.errorLoadFailed` + "Try again").
5. Greeting line: `home.welcomeBack {name}` (first word of `users.display_name`), small secondary text.
6. Status card (`Card raised`, whole card Pressable -> `/plan`): IconChip by status (`STATUS_ICON_CHIP`), status label (`STATUS_COLORS[..].text`, smallBold), plan name (`getOwnSubscriptionWithPlan`), status note (no plan / expired / "expires in N days" with 26pt coloured `statNumeral` / grace / "expires on <date>"), optional sessions line (charged guests only: `guest_sessions` query + `resolveSessionsLine`) and lapse caption.
7. Occupancy pill (`getOccupancyBand` RPC; low/medium/busy), `alignSelf:flex-start`, text-only.
8. "Pay a session" Button (only `showSessionPay`: charged member, `getGymTaraMoneyConnectionStatus`, `resolveRefusal==='session_required'`, no cover) -> `/pay-session`.
9. Quick actions row (flex row of equal Buttons): Renew (if Tara connected) or "See front desk" (Alert) when status in expiring_soon/grace_period/expired; "Check in" (hidden when expired) -> `/checkin`; "View plan" (secondary) -> `/plan`. Up to 3 buttons side-by-side, each `flex:1`, 52 high, long French labels at risk of truncation.
10. `HomeStreakLine` (only when `useEngagementGate()==='on'` and `buildHomeStreakLine(...)` non-null; from `useHomeEngagement`): one 44pt row, flame chip + one line + chevron -> `/streak`.
11. `RewardsCard` (`getOwnLoyalty`; absent when program off): title, optional "reward earned" headline (latched, written to AsyncStorage via `loyaltySeen`), free-days line, progress (StampSegments or bar) with "n/total", caption, rows for free/paid sessions (chips), footnote.
12. "My workout plan" section (only if a `workout_plans` row exists): tappable header + chevron -> `/workout-plan`, flat Card with one ListItem (fitness-center).
13. "Upcoming classes" section (`listMyClassBookings` -> `upcomingClassesForHome`, max 2): header + chevron -> `/classes?tab=bookings`, Card of ListItems (name + date/time).
14. "Recent activity" (max 3, merged `getRecentCheckIns` + `getRecentPayments`, filtered by `isHomeActivityPayment`): Card of ListItems (check-in -> `/history`; payment -> `/history/payment/:id`); empty text `home.recentActivityEmpty`.
15. Toast (`useFocusToast`) at bottom.
Also mounted but invisible: `useHomeCelebration` (milestone celebration screen pushed over Home ~600 ms after paint, never to expired plan).

### Actions
Bell -> /notifications; avatar -> /profile; status card -> /plan; Pay session -> /pay-session; Renew -> /renew or front-desk Alert; Check in -> /checkin; View plan -> /plan; streak line -> /streak; workout header -> /workout-plan; classes header -> /classes?tab=bookings; activity rows -> /history, /history/payment/:id; Got it (denial); Try again; pull to refresh. Rewards card and occupancy pill are read-only.

### States
- Loading: spinner on first load only (later loads silent, data stays). Handled.
- Error: full error card; trust-critical (subscription fetch failure surfaces error even after first load). Handled. Secondary reads (activity, occupancy, rewards, classes, workout, unread, charging rows) swallow errors and render nothing.
- Empty: activity empty line; no-plan status ('no_plan' badge, copy `home.noPlanNote`). Others simply absent. 
- Offline: only the pending-check-in banner; no generic "you are offline" state; the screen shows last in-memory data (session-lifetime only, no persisted cache). NOT handled: offline cold start shows spinner then error.
- Suspended / session-required / awaiting: not on this screen (root routing). Session loss during refresh -> error card.
- Pending: pending check-in banner, sessions "ready" line, engagement card skeleton lives on Streak.
- Not handled: no skeletons (spinner only), no per-section error/retry, no dark-gate placeholder.

### Layout shape
Single ScrollView, gap 16, padding-x 24. Roughly 6 stacked blocks (header, banners, greeting+status card, occupancy/pay/actions, streak line + rewards, three list sections). Visually dominant today: the raised status Card (only raised/shadowed element, status-coloured text) followed by the row of up-to-three 52pt accent-filled pill Buttons; accent fill primary Buttons dominate colour. Streak is deliberately reduced to one small line (moved to Streak tab in Story 31.4). Containers: Card raised x1, Card flat x3-4, IconChip, ListItem, Button. Section titles are `smallBold` 14, very quiet.

### Hard-coded colours / strings / sizes
- Hex: `OCCUPANCY_COLORS` (`#123321/#4ADE80`, `#3A2A12/#FBBF24`, `#3A1414/#F87171`); bell badge `#F87171` with text `#0A0F17`; offline banner `#3A2A12/#5C4420/#FBBF24`; error `#F87171`; toast `#1F2937/#F9FAFB`; sessions line tone `#4ADE80`; Rewards headline `#4ADE80`.
- English strings: none visible on Home itself (all `t()`); a11y literal none. Tab labels elsewhere (see tab bar).
- Non-token sizes: logo 40, avatar 36/radius 18, bell badge 16 min, font 10/line 12, bell hitSlop; status card uses `Spacing`; `RewardsCard` bar height 10, radius 5; Card radius 16 / padding 16 literals.

### RTL risks
- Bell badge `position:absolute; right:-2` (and `top:-2`): would sit on the wrong corner in RTL (should be `end`).
- Header uses `flexDirection:'row'` + `space-between` (auto-mirrors in RTL when `I18nManager.isRTL`; fine once RTL is enabled), but branding left / actions right assumption.
- `chevron-right` MaterialIcons used for "go" affordance in section headers, streak line, ListItem `'→'` meta (mapped to chevron-right): do not auto-flip, would point the wrong way in RTL.
- Toast `left:24,right:24` symmetric, safe.
- RewardsCard progress bar `width: x%` fill and `StampSegments`: fills from the start edge, mirrors with RTL flex but verify; counter "n/total" numerals; `statNumeral` day count is embedded in a sentence assembled by concatenating prefix + number + suffix i18n keys (`expiresInDaysPrefix` + numeral + `...Suffix`): breaks word order in languages with different grammar (RTL, French plural) -- fragile for restyle.
- Dates via `toLocaleDateString(i18n.language)`; amounts rendered as `{amount} {currency}` in i18n strings (currency position fixed by copy).

### Behaviour-critical (do not break)
- Focus-refetch + request-id stale guard + `hasLoadedOnce` (no spinner flash on tab revisit).
- Subscription fetch failure must keep showing the error state (trust-critical status).
- `homeReadyForCelebration` gating and `useHomeCelebration`/`useHomeEngagement` calls must stay mounted on Home (celebration push, engagement gate settle, one engagement read shared). `recordRestoredCard:false` here vs true on Streak.
- Offline banner and `sessionDenials` dismissal come from `OfflineSyncProvider` (root); renders only on queued scans.
- Quick-action logic: Check In hidden only when expired; Renew vs front-desk by Tara status; Pay-session gating.
- Status colours are semantic (also colour+icon+label; never colour alone).
- `useFocusToast` toast (goal saved from another screen).
- Bottom padding includes `BottomTabInset` (native bar does not inset content).
- Notification bell unread count and avatar -> `/profile` (Profile is a bar tab, `router.push('/profile')`).

---

## 2. Check In — `app/(tabs)/checkin.tsx` (738 lines)

Purpose (MA-10): the member SCANS the gym's QR with the camera (expo-camera `CameraView`, QR only). The app does NOT display a member QR code. Validates token, records attendance via RPC, or queues the scan offline.

### Data / on-screen order
1. Header row: title `checkin.title` (subtitle 32) left, "✕" literal glyph button right -> `router.navigate('/')` (Home). The close "x" is a Unicode text char in a subtitle.
2. Body, one of:
   - permission pending: centred ActivityIndicator.
   - permission denied: "🔒" emoji, title, body, "Open settings" Button (`Linking.openSettings`).
   - camera face: black container, live CameraView (only when focused, `cameraReady`, `cameraSize` measured), 220x220 scan target of four 32pt corner brackets (pulsing opacity 1<->0.4, 900 ms, native driver; accent colour during the 300 ms "flash"), validating spinner (white) under the target, instruction text absolutely at bottom (`checkin.instruction`, after 15 s `checkin.scanningTrouble`).
3. Result overlays (absolute fill over body, below header so close stays reachable), mutually exclusive: success (`#4ADE80`, "✓", checked-in time, "(syncing)" variant offline, auto-dismiss 2.5 s), already checked in (`#B8860B`, "⚠", OK), denied expired (`#B3261E`, "✕", button -> Home), session required (info blue `#1D4ED8`, confirmation-number icon 56, price from `checkResult.sessionPrice` or charging context, [Pay now] -> `/pay-session` only if Tara connected, "See front desk" -> Home), offline verify (info blue, hourglass icon, OK; charged member offline scan), wrong QR / network error / gym suspended (`#B8860B`, "⚠", Try again).
Sources: `useCameraPermissions`, `useOfflineSync` (`isConnected`, `queueOfflineCheckIn`, `chargingContext`, `refreshChargingContext`), `validateGymToken`, `recordCheckIn`, `getGymTaraMoneyConnectionStatus`, `shouldShowOfflineVerify`.

### Actions
Close (✕) -> Home; Open settings; scan (automatic); OK/Try again -> `resetScanning`; Pay now -> `/pay-session`; See front desk -> Home. No manual-code entry, no torch, no flip camera, no gallery.

### States
Loading (permission pending, validating spinner), empty (n/a), error (network overlay, wrong QR), offline (queued scan success "syncing" or offline-verify info overlay), suspended (overlay with `common.gymSuspended`), permission denied, already checked in, expired, session required, pending (offline queue). NOT handled: camera hardware failure / `onMountError`; guest/session-required of auth (root-level).

### Layout shape
Full-bleed camera, header strip on top, four overlays full-screen solid colour. Dominant: the camera viewfinder with corner brackets and the full-screen solid-colour result overlays (green/amber/red/blue). Uses almost none of the UI kit (Button only for permission; overlay buttons are hand-built white Pressables with `Brand.primary` text). Icons are emoji/Unicode in most overlays (✓ ⚠ ✕ 🔒) with MaterialIcons only for info overlays.

### Hard-coded colours / strings / sizes
- Hex: `#000000` camera bg, `#ffffff` corners/instruction/overlay button/spinner, `#4ADE80` success, `#B8860B` warning, `#B3261E` denied, info `#1D4ED8`, `Brand.primary` label colour. 
- Hard-coded glyphs: "✕", "✓", "⚠", "🔒" (not icons, not localised/accessible; emoji render differently per OS).
- Sizes: SCAN_TARGET 220, CORNER 32, border 3, lockIcon 40, overlayIcon 48, MaterialIcons 56, nudge 15 s, flash 300 ms, auto-dismiss 2.5 s, pulse 900 ms.
- Instruction padding `BottomTabInset + 16` so text clears the native bar.

### RTL risks
- Corner brackets use `left/right` + `borderLeftWidth/borderRightWidth` + `border*LeftRadius`: symmetric set of four, so a mirrored layout looks identical (safe) but is physical not logical.
- `instruction`: `left:0,right:0,textAlign:'center'` symmetric; safe. Overlay `top/left/right/bottom:0` fill; safe.
- Header title left / close right (row, auto-mirrors under RTL).
- Time via `toLocaleTimeString`; price string composed as `${price} ${currency}` (fixed order).
- CameraView absolute `top:0,left:0` with measured pixel size; safe (camera not mirrored by RTL).
- "✕" glyph close at right edge; would mirror to left.

### Behaviour-critical
- `processingRef` debounce (expo-camera re-fires same code); `mountedRef`/`isFocusedRef` guards around both awaits; re-arm on every focus.
- Camera deferred 400 ms after idle (`requestIdleCallback`) and sized via `onLayout` + keyed remount (Android preview-size bug when pushed from Home); `CameraView` only mounted when `isFocused`.
- Permission flow: auto-request when `undetermined && canAskAgain`; re-request on AppState 'active'; denied face with Settings link. Preserve this prompt behaviour.
- Offline queue: when `!isConnected` (or request fails and flag flips) `queueOfflineCheckIn()`, same flash->success sequence; charged member offline gets the non-auto-dismiss info overlay; haptics (Warning offline-verify, Error session-required).
- Result-state reset on focus (denied/session/offline overlays cleared when tab regains focus); expired overlay deliberately does not rescan.
- Corner bracket pulse uses native-driver Animated and pauses while an overlay shows; 15 s nudge timer only counts while scanning.
- Overlay positioned inside the body so header close stays tappable.
- Scan only QR (`barcodeTypes:['qr']`); no brightness handling here; no member-QR rendering anywhere on this tab.

---

## 3. Classes — `app/(tabs)/classes/index.tsx` (580 lines)

Purpose (MA-16): browse bookable class sessions and manage own bookings, with a segmented "Available | My bookings".

### Data / order
1. Title `classes.title` (subtitle) in a header row.
2. `SegmentedControl` (available / bookings); initial from `?tab=bookings` param (Home deep link), re-synced during render on param change.
3. Offline banner when `!isConnected` (`classes.offlineBanner`, amber).
4. Available tab (lazy first load): `listBookableClassSessions()`; FlatList of flat Cards, each row = IconChip(event, primary) + Pressable info (class name, "date/time · coach", "booked/capacity", description when expanded) + trailing action: spinner while booking; "Booked" text; "Full" text; or accent pill "Book" (disabled/opacity .5 offline).
5. My bookings tab (lazy): `listMyClassBookings()`; Card rows = IconChip + class name + date/time + action: "Cancelled" Badge (no_plan colours) / spinner / red pill "Cancel" (cancellable) / "Cancellation closed" text. `bookingRowState` decides.
6. Toast (local, 3 s) for refresh/book/cancel errors, suspended, race lost, ineligible.
Sources: `services/classes` (`bookClassSession`, `cancelClassBooking`, list calls), `useOfflineSync().isConnected`, `useGymAccentColor`, `lib/classBookings.bookingRowState`.

### Actions
Segment switch; row tap toggles description; Book (optimistic count++ and `myBookingId`); Cancel -> `Alert.alert` confirm (destructive) -> cancel; empty bookings "Browse available" link; Try again; pull to refresh; no row detail screen.

### States
Loading (spinner per sub-tab), error (card + retry, only when list empty; with rows a refresh failure becomes a toast), empty (both tabs, text-only; bookings has a link), offline (banner + Book/Cancel disabled, list stays), suspended (toast `common.gymSuspended`), pending (per-row busy spinner), full, already booked (optimistic flag), cutoff passed (refetch), ineligible. NOT handled: waitlist; no skeletons; empty states have no icon/illustration; no day grouping or filtering (flat chronological list); no date/coach filters.

### Layout shape
Title + segmented pill + FlatList of flat Cards, one per session. Dominant: the accent-filled "Book" pills down the right and the segmented control's accent selection; otherwise a uniform list of identical bordered cards (no hierarchy between sessions, no day headers, every card carries the same `event` chip).

### Hard-coded colours / strings / sizes
Hex: offline banner `#3A2A12/#5C4420/#FBBF24`, error `#F87171`, cancel pill `#3A1414` bg / `#5C1F1F` border / `#F87171` text, toast `#1F2937/#F9FAFB`. Strings all via `t()`; middot separator " · " literal between time and coach. Sizes: safeArea paddingHorizontal 24 (applies to whole screen incl. FlatList), pill paddingV 4 (tap target about 28 high, below 44), emptyState marginTop 64.

### RTL risks
- `rowAction: { marginLeft: Spacing.two }` physical margin (should be `marginStart`).
- Row is `flexDirection:'row'`: chip leading, action trailing; mirrors correctly under RTL.
- Mixed-direction string "date · coach" and "booked/capacity" (`capacityFormat`): bidi ordering of numerals and separator.
- Toast symmetric.

### Behaviour-critical
- Per-sub-tab requestId stale guards; lazy first load of the inactive sub-tab; param re-sync (screen stays mounted across tab switches).
- Book: disabled while `!isConnected` or `bookingBusyId`; result mapping (success / already_booked -> `optimisticBooked` kept separate from `myBookingId` / full -> raceLost toast / gym_suspended / ineligible / error).
- Cancel: confirm Alert, `cutoff_passed` refetches, only when `bookingRowState==='cancellable'`.
- Refresh failure keeps old rows and toasts; error card only when list empty.
- Home's "Upcoming classes" deep-links here with `tab=bookings`.

---

## 4. Streak — `app/(tabs)/streak/index.tsx` (185 lines; the sections live in components)

Purpose (Story 31.4, FR-219..230): engagement hub: weekly goal ring, leaderboard standing, attendance calendar, badges entry.

### Data / order
1. Title `engage.streak.title` (subtitle, accessibility header).
2. If gate !== 'on' (`useEngagementGate`, off or still unknown): one calm line `engage.streak.off` and nothing else (loaders still run).
3. `WeeklyRingSection` (`useHomeEngagement` view): heading row (title + "edit goal" pencil + goal label -> `/goal`), optional one-time goal hint (tap dismisses), flat Card (whole card -> `/calendar`) containing 120pt `GoalRing` (SVG arc segments, one per goal visit, centre numeral + unit, check when met), streak area (flame accent chip + label, or plain text), caption, pending-sync note (sync icon, amber), at-risk hint (clock + hours left, pulses 3x on focus), settle error line; then Shield chip + next-shield line (opens `ShieldExplainerSheet`), `ShieldNoticeRow` (dismissable), `ComebackCard`. Faces: skeleton (circle + 2 bars), error text card, hidden.
4. `LeaderboardHomeCard` (`useHomeLeaderboard`): "Leaderboard" header + chevron, flat Card with accent leaderboard chip, rank (statNumeral) or headline, line, "updated"; faces hidden/skeleton (72pt)/error (tap = retry)/card (-> `/leaderboard`). Own standing only, no names.
5. `CalendarPanel` (`useCalendar`): month bar (chevron-left, month label, chevron-right), summary sentence with `statNumeral`, Monday-first weekday header + week rows of `CalendarDayCell` (lit accent fill + check, today outline, dashed outline for queued scan, at-risk pulsing amber outline + `schedule` glyph + hours, milestone star top-left, shield bottom-right, selected focus ring, future days faded), banner, legend (shapes + words), detail line for selected day. Faces: loading skeleton 35 cells, grid, error / offlineNone with retry Button. Swipe left/right changes month (PanResponder, off when a screen reader is on).
6. Badges row (flat Card, Pressable): primary IconChip `military-tech`, "Badges" + "2 of 5" (`useBadgeRows`, `profileBadgesValue`), chevron -> `/badges`.
7. Toast.

### Actions
Goal edit -> /goal; goal hint dismiss; whole ring card -> /calendar; Shield chip -> explainer sheet; notice dismiss; leaderboard card -> /leaderboard (error: retry); month prev/next + swipe; day tap selects (detail line); calendar retry; Badges row -> /badges; pull to refresh (reloads ring, leaderboard, calendar, badges).

### States
Loading (skeletons for ring, leaderboard, calendar), error (each section own face), empty (zero visits handled inside view models; no dedicated screen-level empty), offline (calendar `offlineNone`, ring pending-sync note, device-copy cache), gate off/unknown (single line), pending (queued scan dashed), at-risk. NOT handled: no screen-level error if `userId/gymId` is null (loaders return silently); no "streak = 0 / first week" onboarding card at the screen level.

### Layout shape
Title then up to four sections, gap 16, padding 24: ring card (largest, min 168 high), leaderboard card, calendar (month bar + grid card + legend), badges row. Dominant: the ring card at the top (120pt ring with accent segments) then the calendar grid of accent-filled day squares. The streak NUMBER itself is only a small chip label inside the ring card ("`streak.label`" 14pt smallBold next to 36pt chip), not a hero numeral; the 26pt `statNumeral` is the largest figure.

### Hard-coded colours / strings / sizes
- Hex: toast `#1F2937/#F9FAFB`. In components: `GoalRing.SUCCESS_COLOR` = `#4ADE80`, `WARNING_COLOR` = `#FBBF24` (via STATUS_COLORS); `CalendarDayCell` uses accent + theme tokens + WARNING; StampSegments/bars use accent.
- Strings all via `t()`/view models (words come from `lib/weeklyRing`, `lib/calendarView`, `lib/leaderboardView`). No literal English found.
- Sizes: RING_DIAMETER 120 and RING_STROKE (from `lib/weeklyRing`), `shouldStack(width, fontScale)` switches ring-over-text at narrow/large font; CELL_SIZE (CalendarDayCell), star/shield 12-14pt, hours text 10/12 literal; skeleton heights 72/14; chevron buttons 44x44.

### RTL risks (highest density in the app)
- `CalendarDayCell` absolute placements: glyph `top:2,right:2`, star `top:1,left:1`, shield `bottom:1,right:1`, outlines `left:-1,right:-1`: corner meaning (star top-left, check top-right, shield bottom-right) is physical.
- Month bar uses `chevron-left`/`chevron-right` for prev/next and `shift(-1)/shift(1)`; swipe maps `dx<=-SWIPE_DISTANCE` -> next month, `dx>=` -> previous: both icons and swipe direction are physical LTR; must swap under RTL.
- Weekday columns Monday-first, `flexDirection:'row'` rows mirror automatically under RTL while week/month ordering expectations differ per locale (Arabic weeks often start Saturday/Sunday); `weekdays` letters come from the view model.
- `GoalRing` arcs: segments laid by `arcPaths(goal)` (SVG, from top, clockwise); SVG does not mirror, so ring fill direction stays clockwise (acceptable, but note).
- `goalButton: paddingLeft: Spacing.two` physical; `GoalRing` centre `left:0,right:0` symmetric (safe).
- `chevron-right` on leaderboard header/card, badges row.
- Numerals: rank, "n of m", calendar numerals, hours text ("5h left") are locale-formatted by view models; verify digit shaping.
- Skeleton/progress widths are `%` of start edge.

### Behaviour-critical
- Gate: `bindEngagementGate` in `(tabs)/_layout.tsx`; Streak keeps loaders running even when gate off so the first read can switch it on; tab never hidden.
- One engagement read shared by ring + leaderboard (`loadLeaderboard(..., read)`); `loadSeq` stale guard; `recordRestoredCard: gate==='on'` here (Home passes false): avoid double-recording.
- Pull-to-refresh reloads four things (`badgesReload` token bump).
- At-risk pulse runs once per screen focus; ring card and calendar panel avoid duplicating the hint (`hideAtRiskHint`).
- Ring is ONE accessibility element (progressbar with min/max/now); calendar cells carry full date labels, hidden group labels for row reading; swipe disabled with screen reader; reduce-motion respected in pulses. Colour is never alone (check glyph, dashed outline, star, shield shapes).
- Ring card must stay a separate target from Shield chip/notice/comeback (siblings, not nested).
- Offline: queued scans show dashed outline / pending-sync note; device-cache starts.
- Milestone celebration is triggered from Home, not here.

---

## 5. Profile — `app/(tabs)/profile.tsx` (1073 lines)

Purpose (MA-12): account + settings hub: identity, edit name/photo, history, language, training links (goal, calendar, badges, anonymous leaderboard, progress), body profile, notification preferences, log out.

### Data / order
Loads once on mount (no focus reload for the main block; goal/engagement settings reload on focus): direct Supabase `users(display_name, photo_url, phone)`, `gyms(name)`, `members(id)`, active `subscriptions(plans(name))`, `getMemberPreferences`, `getStreakReminderHour`.
1. Title `profile.title` (subtitle).
2. Spinner / error Card with retry.
3. Avatar 64 circle (tappable only in edit mode -> photo picker), centred display name (subtitle), centred "gym · plan" line (`profile.noActivePlan` when none).
4. Account Card (flat): ListItem "Edit profile" (meta '→', or "Cancel" '×' while editing); edit section (name TextInput, phone read-only text + "not editable" note, error, Save Button); ListItem "History" -> `/history`; ListItem "Language" with trailing EN/FR two-pill toggle (selected = accent).
5. Section label `engage.profile.section` ("Training", default 16 text) + Card: Weekly goal row (value from `getMyWeeklyGoal`, `profileGoalValue`) -> `/goal`; My visits/calendar row -> `/calendar` (only if engagement enabled); Badges row "n of m" (`useBadgeRows`) -> `/badges` (enabled only); Anonymous leaderboard row with Switch + helper + link -> `/leaderboard` (enabled + settings read); Progress row -> `/progress` (always).
6. Card: "Body profile" -> `/onboarding/body-profile?from=profile`; "Log progress entry" opens `LogEntrySheet` modal.
7. Notifications section (only if `memberId`): label + Card of three Switch rows (quiet gym alerts, class reminder, streak reminder) each with description/helper; load-error inline retry.
8. Log out ListItem (danger tint) -> confirm Alert -> clears caches (`clearCachedProgressPayload`, `clearShown`, `clearBadgesCache`, `clearShieldNotices`, `clearCachedWorkoutPlan`) then `supabase.auth.signOut()`.
9. Toast (`saveErrorToast ?? useFocusToast`), full-screen Modal for the leaderboard first-open notice (`LeaderboardNotice`, back "←"), `LogEntrySheet`.

### Actions
Edit/cancel/save profile (zod `profileSetupSchema`, photo upload `uploadPhoto`, row-count check); photo picker (camera/library permission prompts via `openPhotoPicker`/`pickPhoto`); History; EN/FR language switch (optimistic `i18n.changeLanguage`, persists `users.preferred_language`, rollback on error); goal; calendar; badges; anonymous Switch (opens first-open notice modal when unseen); leaderboard link; progress; body profile; log entry sheet; three notification Switches (optimistic, rollback, streak reminder shows toast on failure); retry notifications; log out.

### States
Loading (spinner; blanks whole screen on every `loadProfile`), error (card + retry; only for core reads), no-plan (`noActivePlan` text), notifications error (inline), pending (each Switch has own pending flag, language pending, edit submitting), offline (Anonymous switch disabled when `!isConnected`; other writes fail with rollback, language has no toast), dark engagement area (rows hidden), edit validation errors. NOT handled: no pull-to-refresh; no suspended/session-required here (root); no empty-photo placeholder outside edit mode (blank circle, no initials); no app version/support/privacy/terms/delete-account rows; no phone shown outside edit mode; no membership summary (plan, expiry) beyond "gym · plan" subtitle.

### Layout shape
One long ScrollView of ~6 stacked blocks, gap 16: identity header (avatar + name + subline, centred), Account Card (3-4 rows), Training Card (5 rows, `goalRow` pattern with chevron), Body Card (2 rows), Notifications Card (3 switch rows with long helper text), Log out row. About 17 rows total, all same visual weight, flat cards with primary-tint chips. Dominant: nothing; small centred avatar + 32pt name at top is the only emphasis, then a uniform list. Section labels are plain 16pt `default` (not smallBold, not styled as headers). Mixed approaches for similar rows: `ListItem` in some, hand-rolled `goalRow` Pressables in others.

### Hard-coded colours / strings / sizes
- Hex: error `#F87171`, toast `#1F2937/#F9FAFB`; IconChip `primary` tint `#2E4568/#3F587F`; danger chip.
- Literal glyphs: `'→'`, `'×'` meta strings (mapped to icons by ListItem), "←" text back arrow in the notice modal.
- English strings: none visible (all `t()`); `profile.languageEn/Fr` labels; language codes 'en'/'fr' only.
- Sizes: avatar 64, nameInput fontSize 16 / padding literals, switch default OS size, goalRow minHeight 44, language option paddings 8/4.

### RTL risks
- `ListItem` meta '→' and `chevron-right` on every Training row: directional, will not flip.
- "←" back glyph literal in the notice modal (`noticeBack`), wrong direction in RTL.
- `centered` + `textAlign:'center'` fine; TextInput has no `textAlign`, will follow OS direction.
- Phone number display (`{phone}`) in LTR run inside RTL text: needs LTR isolation; currently raw string. Anonymous/streak reminder helper strings embed hours (locale format via view model).
- Language toggle row: EN | FR order is physical in a row (auto-mirrors, but order of the labels would reverse).
- The only Arabic-relevant control is this EN/FR toggle (no AR option exists).

### Behaviour-critical
- Language switch: optimistic change + persist `preferred_language` + `noteLanguageSynced(userId, code)` (prevents the start-up language sync loop); rollback on error.
- Logout cache clearing list (must keep clearing member-specific caches so another member on the same device never sees them).
- Edit flow: dirty check, photo permission prompts (`photo-upload`), 100-char name rule, `.select('id')` row-count check on update.
- Anonymous leaderboard: optimistic toggle with `anonymousPendingRef` guarding focus reads from overwriting; device copy `writeLeaderboardSettings` only after notice chosen; modal notice flow (choosing saves, leaving marks nothing); disabled offline.
- Engagement rows depend on `readEngagementCache` + live `getMyEngagement` (`engagementEnabled`, device copy answers first so rows do not pop in; failed read keeps what is showing).
- Switch semantics (accessibilityRole switch, checked state inverted: `!optedOut`); streak reminder helper uses server window hour.
- `LogEntrySheet` and the body-profile route are reused from onboarding; Progress is only reachable from here now (no Progress tab).
- Profile tab reachable from Home avatar via `router.push('/profile')`.
