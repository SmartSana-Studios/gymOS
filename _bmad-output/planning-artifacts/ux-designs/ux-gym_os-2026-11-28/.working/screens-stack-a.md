# Stack screens A: code survey (read-only), 2026-11-28

Paths are relative to `/workspaces/gym_os/apps/mobile/src`. Every route was found. `onboarding/goal.tsx` and `onboarding/plan.tsx` also exist but are out of scope.

## Cross-cutting facts (apply to all screens below)

- Theme: `useTheme()` always returns `Colors.dark` (light is unused). Dark tokens: bg `#0A0F17`, surface `#141F30`, border `#26374F`, text `#F5F6F7`, textSecondary `#9AA5B1`.
- Spacing tokens (`constants/theme.ts`): half 2, one 4, two 8, three 16, four 24, five 32, six 64.
- Type styles (`ThemedText type=`): default 16, small 14, smallBold 14, subtitle 26, title 32, statNumeral 40, link, linkPrimary, code. Font is Barlow.
- Gym accent colour comes from `GymAccentColorProvider`. Every screen in scope wraps itself in it. Text on accent uses `getContrastTextColor(accent)`.
- Shared UI: `Card` (flat = border 1 and radius 16 and padding 16; raised = shadow `#000`), `Button`, `IconChip` (default 36, tile 48, large 72 pt), `SegmentedControl` (pill track).
- Languages: only en and fr (`locales/en.json`, `fr.json`; `lib/i18n.ts`). There is no Arabic or RTL support code. No `I18nManager` and no `isRTL` anywhere in mobile src. All RTL risks below are therefore latent.
- Back button on 8 of the 10 screens is a hard-coded text glyph `←` (U+2190) in a `ThemedText`. It is never mirrored and is not an icon. Exceptions: `goal` (a sheet, no back) and `celebration` (no back).
- Repeated hard-coded colours:
  - Error red `#F87171`, in a local `styles.error`: goal, progress/index, progress/entries, progress/photo, workout-plan, plan.
  - Warning banner `#3A2A12` bg, `#5C4420` border, `#FBBF24` text: progress/index offline banner.
  - Chip tints `#123321`, `#1F5C3A`, `#4ADE80`, `#3A2A12`, `#5C4420`, `#FBBF24`, `#3A1414`, `#5C1F1F`, `#F87171`, `#1E2530`, `#2E3846`, `#B0B8C4`, `#2E4568`, `#3F587F`, `#FFFFFF`: `IconChip`, `STATUS_COLORS`.
  - Completed green `#10B981`: workout-plan.
  - Scrim `rgba(0,0,0,0.5)`: `BadgeDetailSheet`.
- Hard-coded English: no UI sentences in these screens. Everything goes through `t()` (`engage.*`, `progress.*`, `workoutPlan.*`, `plan.*`). Non-i18n literals:
  - Units `kg` and `cm` in progress/index.
  - The glyph `←` on 8 screens.
  - The emoji `⚠️` and `🔒` in progress/index.
  - `{n}. ` ordinal prefix in workout-plan.
  - Plan price rendered as `{price} {currency}`.
- Offline: `useOfflineSync().isConnected`. The engagement screens (badges, calendar, leaderboard) keep a device copy in AsyncStorage. Progress and workout-plan use a session-memory cache only.
- Suspended gym: only workout-plan has an explicit suspended face (`common.gymSuspended`). The other screens collapse suspension into error or unavailable. Detail per screen below.

---

## 1. goal: `app/goal.tsx` (Weekly Goal sheet, MA-23)

1. Route `/goal`. Registered in `_layout.tsx` as `presentation: 'formSheet'`, `sheetAllowedDetents: [0.6]`, grabber visible. Purpose: pick the weekly visit goal and save it.
2. Data, in order. Source is `getMyWeeklyGoal()` in `services/weeklyGoal.ts`; the view model is `lib/weeklyGoalSheet.ts buildSheetViewModel`.
   - Title (subtitle).
   - Prompt (default).
   - Optional hint (small, secondary), shown only while the goal is still the default (`engage.ring.goalHint.default`).
   - Pills for `goalMin..goalMax` (about 1 to 7). Each shows a number plus a check icon when it is the current or selected pill.
   - Effect line (default, polite live region): no change, effective next Monday, or pending.
   - "Why" line (small, secondary).
   - Optional error line.
   - Optional offline line.
   - Save button.
3. Actions:
   - Tap a pill: sets the local choice.
   - Save: `setWeeklyGoal(choice)`. On success: light haptic, `setPendingToast`, `router.back()`.
   - "Try again" link on a load error.
   - Swipe down or Android back: dismisses without saving.
   - Mount side effect: `markGoalHintSeen(userId)`, which clears Home's one-time hint.
4. States:
   - loading: bare `ActivityIndicator`.
   - error: `profile.errorLoadFailed` plus a retry link.
   - saving: Button `loading`.
   - save-failed: `errorLine`.
   - offline: `offlineLine`, and Save is disabled. A goal change is never queued.
   - Handled: loading, error, offline, saving.
   - NOT handled: a distinct suspended state. `gym_suspended` from `setWeeklyGoal` collapses to the generic save-failed line. Empty, privacy and pending are not applicable (a pending goal is shown through the effect line).
5. Layout and visuals:
   - `ThemedView` > `ScrollView` (padding 24 horizontal, 24 top, 16 bottom) > one `View` with gap 16.
   - Visually dominant: the row of 44 pt pill buttons. The selected pill is filled with the gym accent and has a 22 pt radius (fully round).
   - No chart or ring.
   - Pills sit in one row at window width of 404 or more, otherwise two rows (1 to 4, then the rest). The threshold is computed from `PILL_MIN_TARGET` 44, `PILL_GAP` 8 and `SHEET_HORIZONTAL_PADDING` 24.
6. Hard-coded values:
   - `#F87171` error colour.
   - Pill check icon size 14.
   - Pill gap 2 between number and check.
   - Non-token sizes: 44, 8 and 24 (equal to Spacing two and four, but defined as separate constants).
7. RTL:
   - Pill rows are a `flexDirection: 'row'` split 1 to 4 then 5 to 7. Under RTL the order of numbers would visually reverse, and it is unclear whether the number line should read right to left.
   - The check sits after the number in a row.
   - Dates in the effect line use `Intl` with `en-GB` or `fr-FR`; there is no Arabic locale.
   - The "next Monday" copy is Monday-based.
8. Must not break:
   - Swipe-down dismiss without saving.
   - Save disabled when offline, when the choice equals the reference, or while saving.
   - The mount side effect `markGoalHintSeen`.
   - The `setPendingToast` plus `router.back()` handoff.
   - `accessibilityLiveRegion` on the effect line.
   - A selected or current pill must carry a check (shape accompanies colour).
   - 44 pt minimum target.
   - Every string comes from `lib/weeklyGoalSheet.ts`; a test swaps a catalog value for a sentinel.

---

## 2. badges: `app/badges.tsx` (Badge Shelf, MA-21)

1. Route `/badges`. Pushed full-screen with no tab bar. Reached from Profile and from the celebration's "See your badges". Purpose: show the 5 badges and share an earned one.
2. Data, in order. Source is `hooks/use-badges.ts useBadges`, backed by `services/badges getMyBadges` (the `get_my_badges` RPC). The view model is `lib/badgesView.ts`.
   - Header: back arrow plus title.
   - Summary (smallBold, secondary): "n of 5 earned". Only shown when tiles are shown.
   - 2-column grid of 5 `BadgeTile`s in fixed order:
     - first_visit (flag)
     - visits_7 (looks-one)
     - visits_30 (local-fire-department)
     - visits_100 (military-tech)
     - four_weeks (shield)
   - Each tile has a 48 pt `IconChip`, a name, and one line. The line is "Earned 14 Oct" for earned badges, or the progress line ("N more visits" or "weeks progress") for locked ones.
   - Footnote (small, secondary): `engage.badges.grantsNothing`.
3. Actions:
   - Back arrow.
   - Pull to refresh.
   - Tap a tile: opens `BadgeDetailSheet`, an RN `Modal` with slide animation. It shows a 72 pt chip, name, line, and Share (only if earned and sharing is available) and Close buttons.
   - Share: `useShareImage` builds an image on-device from `useShareContext` (gym name and logo, mini calendar when there is room) and opens the OS share sheet.
   - Retry share button when the share status has an error.
4. States:
   - loading: 5 skeleton tiles (`BadgeTileSkeleton`).
   - error: a flat `Card` with `engage.badges.error`, with no retry button (pull to refresh only).
   - offline: serves the device copy (`gymos.badges.v1.<userId>.<gymId>`). No offline banner is rendered and `fromCache` is not surfaced to the UI.
   - share error and unavailable: inline message in the sheet.
   - Handled: loading, error, offline (silently), cached.
   - NOT handled: a dedicated suspended or dark-area state (`unavailable` falls to cache or error). Empty is not applicable (always 5 rows). Privacy and pending are not applicable.
5. Layout and visuals:
   - `ThemedView` > `SafeAreaView` (padding 16) > header row > `ScrollView` > centered column (max width 480, gap 16).
   - The grid is a wrapping row of 50 % cells with a negative margin of -8 to cancel the padding.
   - Tile: radius 16, border 1, min height 132, padding 16. Earned tiles have a surface bg with an accent border and an accent chip. Locked tiles are transparent with a border-colour outline and a neutral chip.
   - A 20 pt accent check dot sits overlapping the chip's corner. Its `marginLeft: -12` and `marginTop: -6` are physical offsets.
   - Visually dominant: the 2-column tile grid, with the accent chip on earned tiles.
   - No chart or ring.
6. Hard-coded values:
   - `STATUS_TINTS` hexes inside `IconChip` (neutral and accent tints).
   - Scrim `rgba(0,0,0,0.5)`.
   - Non-token sizes: `TILE_MIN_HEIGHT` 132, check dot 20 and 12, sheet radius 16, tile radius 16, `MAX_WIDTH` 480, `←` glyph.
   - Hard-coded English: none (only `←`).
7. RTL:
   - Check dot offsets `marginLeft: -12` and `marginTop: -6` are physical. In RTL it would overlap the wrong side, and `marginStart` is needed.
   - Grid order: 50 % cells in a row wrap, so tiles flow in the row direction. The fixed shelf order stays, but its visual placement would mirror.
   - Header `←` is not mirrored.
   - Sheet radii `borderTopLeftRadius` and `borderTopRightRadius` are symmetric, so no risk.
   - Date "14 Oct" comes from `formatDayMonth`, which supports only en and fr.
8. Must not break:
   - `get_my_badges` is a plain read and never awards. Opening the shelf settles nothing.
   - A locked tile never shows "locked" as its only text, never shows a lock icon, and never reads "0 of N".
   - Shape accompanies colour (check on earned, outline on locked).
   - Rows are kept per member and gym, and a failed refresh never replaces visible tiles with the error card.
   - Share image: built on-device from local data only, with no member name, phone, or payment figure (`lib/shareImage.ts`; `SHARE_BACKGROUND` is `#0A0F17`).
   - The share button ref anchors the iPad share sheet.
   - Android back closes the sheet.
   - Tile a11y labels include the date or progress.

---

## 3. leaderboard: `app/leaderboard.tsx` (MA-19, FR-226 to FR-228, NFR-027)

1. Route `/leaderboard`. Pushed full-screen with no tab bar. Reached from the Home card and from Profile. Purpose: show the gym's monthly visit ranking.
2. Data, in order. Source is `hooks/use-leaderboard.ts useLeaderboard`. It calls `getMyEngagement` (gate), `getMyLeaderboardSettings`, `getGymLeaderboard(month)`, `getMyGymName`, plus the AsyncStorage cache. The view model is `lib/leaderboardView.ts buildLeaderboardView`.
   - Header: back, title, subtitle (gym name).
   - `SegmentedControl` with two tabs, "This month" and "Last month". It stays rendered even on the notice face.
   - Either the NOTICE (face `notice`), or:
     - An optional stale/offline banner with 3 lines: text, "Updated HH:MM", and "applies".
     - Body, one of:
       - List card: rows, with gap separators ("more-horiz") where `position` is not consecutive. Each row has rank, a 36 pt chip (`person` or `visibility-off`), a label (the member's own row reads "You"; anonymous rows read the translated "Anonymous"; other rows show the server's label, e.g. "CHANTAL N."), a "You" tag, a "Tied" tag, a visits count, and (own row, current tab only) a "behind / level / leading" line. The own row also shows "hidden self" when the member is anonymous. After the rows comes an "unranked" line.
       - "Not enough" card (fewer than 3 ranked).
       - Error card.
       - Loading skeleton: 6 rows of 56 pt.
     - Footnote.
     - Visibility card: `IconChip visibility-off`, label, `Switch`, helper.
3. Actions:
   - Back.
   - Pull to refresh.
   - Switch tabs: loads that month.
   - Toggle visibility `Switch`: optimistic flip, then `set_leaderboard_visibility`, then reload the board.
   - Notice buttons: "Show my name" (primary) and "Appear as Anonymous" (secondary). Only the notice calls the server; hide is written first, then mark-seen.
   - Rows are NOT tappable.
4. States:
   - loading: skeleton, or a blank body while the settings load.
   - notice (first open): both buttons are disabled while offline or busy, and show an offline note and an error.
   - list.
   - notEnough: split into 4 sub-copies (zero ranked, unranked, only you, and the generic one).
   - error: `engage.leaderboard.error.full` (`accessibilityRole alert`).
   - offline: the banner shows when the board is a device copy.
   - Visibility toggle: pending and disabled while offline.
   - Handled: loading, notice, list, notEnough, error, offline banner. Privacy-hidden is handled as the member's own hidden state (see 8). A dark engagement area (gym not released) sets settings to null and shows the error face, not an "off" explainer.
   - NOT handled: a dedicated suspended copy. `gym_suspended` on a visibility toggle is a plain failure with a silent revert. Pending is not applicable.
5. Layout and visuals:
   - `ThemedView` > `SafeAreaView` (padding 16) > header > `ScrollView` (gap 16).
   - Rows sit inside one flat `Card` (padding 8), each 56 pt min, radius 12.
   - The member's own row has a 2 pt accent border plus a "You" tag. Ranks 1 to 3 get no crown, medal, or colour (FR-228).
   - Visually dominant: the list card and the segmented pill.
   - No chart or ring.
6. Hard-coded values:
   - `IconChip` neutral hexes (`#1E2530`, `#2E3846`, `#B0B8C4`).
   - Non-token sizes: rank column width 32, `below` paddingLeft is `32 + Spacing.two`, row min height 56, row radius 12, gap min height 32, skeleton bar 36, tag radius 8, `SegmentedControl` padding 4, radius 999 and vertical padding 8.
   - No hard-coded English except `←`.
7. RTL (several are real bugs):
   - `LeaderboardRow.visits` uses `textAlign: 'right'`, which is physical.
   - `below` uses `paddingLeft: 32 + Spacing.two` to indent under the label, which is physical.
   - The rank column has a fixed width 32, and `tabular-nums` is used.
   - Rows are `flexDirection: 'row'`.
   - The `←` back glyph is not mirrored.
   - Rank numbers and visit counts are plain ASCII (`String(rank)`) with no locale numerals.
   - `formatClockTime` uses `Intl` with en-GB or fr-FR.
8. Must not break:
   - NFR-027: the server decides who is "Anonymous". A hidden member's row never carries an identifier. The client renders `t('engage.leaderboard.row.anonymous')` instead of `row.label` for anonymous rows. No member id reaches the device (`LeaderboardRow` has no id field; the parser rejects unknown row forms).
   - A board of fewer than 3 ranked members is ONE nameless row.
   - The screen never sorts, ranks, or splits names; it maps server rows in server order. The `notEnough` face is chosen from the server's `rankedTotal`.
   - The leaderboard is NOT called, and no cached board is shown, until the first-open notice has been chosen. The face is `notice` only.
   - The notice has no swipe or tap-outside dismissal. The only exits are back and Android back, which mark nothing.
   - Hide is written before mark-seen, so a mid-way failure never leaves the member named.
   - A dark or unknown gate calls no leaderboard function.
   - A cached board is written only after the notice was chosen. Board cache is kept for 2 months.
   - Shape accompanies colour for the own row (border plus the "You" tag).
   - Ranks 1 to 3 get no special decoration.

---

## 4. calendar: `app/calendar.tsx` (Attendance calendar, MA-18)

1. Route `/calendar`. Pushed full-screen with no tab bar. Reached from the Streak tab's "This week" card and the Profile Training card. Its body is the shared `components/CalendarPanel.tsx`, which the Streak tab also renders. Purpose: browse months of visit days.
2. Data, in order. Source is `hooks/use-calendar.ts useCalendar` (engagement snapshot, `my_visit_days`, `my_first_visit_day`, milestones, shield-saved weeks, queued scans overlay). The view model is `lib/calendarView.ts buildCalendarView`.
   - Header: back plus title.
   - Month bar: chevron-left, month label (centered), chevron-right.
   - Summary: "N visit days in <month>", with the count drawn as a 40 pt `statNumeral`; or the empty-month line.
   - Grid card:
     - Optional offline banner.
     - Weekday initials header (Monday first).
     - Week rows of 7 `CalendarDayCell`s (44 pt).
   - At-risk hint.
   - Legend (visit, today, milestone, shield).
   - Detail line for today or the tapped day.
3. Actions:
   - Back.
   - Pull to refresh.
   - Prev and next chevrons. Prev is disabled before the earliest visit month, and next is disabled past the current month.
   - Swipe the grid horizontally by 50 or more: moves a month. Disabled while a screen reader is on.
   - Tap a day: selects it (updates the detail line).
   - Retry button on the offline-none face.
   - The at-risk hint has its own component, `AtRiskHint`.
4. States:
   - loading: `CalendarSkeleton`, 5 rows by 7 grey squares.
   - grid.
   - error: message only.
   - offlineNone: message plus "Try again".
   - offline banner while a cached month is shown.
   - pending: dashed outline on today while a visit waits to sync, and `engage.calendar.day.pending`.
   - Empty month: summary line.
   - Handled: loading, error, offline, cached, pending, empty month.
   - NOT handled: suspended or a dark area (engagement not enabled). These resolve to `error` or `offlineNone` copy, with no dark-area explainer. Privacy is not applicable.
5. Layout and visuals:
   - `ThemedView` > `SafeAreaView` (padding 16) > header > `ScrollView` > `CalendarPanel` (gap 16).
   - The calendar is custom Views (`CalendarGrid` and `CalendarDayCell`), not SVG.
   - Cell is 44 x 44, radius 10, border 1. A lit day is filled with the accent and a check glyph (12 pt) at top-right. Today has a 2 pt outline (accent, dashed if pending, warning colour plus `schedule` glyph and "Nh" hours text if at risk, with a pulsing animation).
   - Corner badges: a 14 pt star (milestone) at top-left; a 12 pt shield at bottom-right.
   - A week row saved by a Shield gets a hairline underline.
   - Visually dominant: the day grid with accent-filled cells and the large month summary numeral.
6. Hard-coded values:
   - `WARNING_COLOR` = `STATUS_COLORS.expiring_soon.text` (`#FBBF24`), used for at-risk.
   - Non-token sizes: `CELL_SIZE` 44, `RADIUS` 10, `OUTLINE` 2, `STAR_SIZE` 14, `SHIELD_SIZE` 12, hours font 10 (`Barlow_600SemiBold`), `SWIPE_DISTANCE` 50, chevron icon 28, legend swatch 20 radius 6, `focusRing` offset -4.
   - Hard-coded English: none (only `←`).
7. RTL:
   - The week starts Monday, and `weekdayInitials` is fixed to Monday first (`A_MONDAY`). Under RTL, Arabic locales commonly start on Saturday or Sunday, so this would need a policy.
   - Swipe: `dx <= -50` goes to the next month and `dx >= 50` to the previous. This is physical, so RTL would invert the sense.
   - Chevrons are `chevron-left` and `chevron-right` icons wired as prev and next, so they are not mirrored.
   - Cell corner badges use physical `left` and `right` (star `left: 1`, check `right: 2`, shield `right: 1`, outline offsets).
   - Weekday letters come from `Intl` narrow format and the locale resolves only en or fr.
   - The month label is from `formatMonthYear`, and the numerals are Latin.
8. Must not break:
   - It always opens on the gym's current month and never remembers the month left.
   - All dates come from server `gymToday`, never the phone clock. The grid is pure string date arithmetic, with `Intl` pinned to `timeZone: UTC`.
   - Shape or glyph always accompanies colour.
   - Future days are faded and not tappable.
   - Each cell's `accessibilityLabel` carries its full date. The week row's group label is a visually hidden `ThemedText` for screen readers.
   - Swipe is disabled while a screen reader runs.
   - At-risk pulse runs 3 times and respects reduce-motion.
   - The `AtRiskHint` stays mounted and hidden off the current month so its announcement fires once per focus.
   - The earliest month is capped by `my_first_visit_day`.
   - A pending (queued) visit is overlaid with a dashed outline.

---

## 5. progress/index: `app/progress/index.tsx` (MA-15, Progress)

1. Route `/progress` (stack, reached from the Profile row). Purpose: weight chart, measurements, photos, and log an entry.
2. Data, in order. Source is `getCurrentMember`, `loadProgressScreenData`, `getCachedProgressPayload` (services/progress.ts), `getProgressPhotoSignedUrl` (lib/photo-upload.ts), and `useOfflineSync`.
   - Header: back plus title.
   - Offline-sync-pending banner (when `pendingProgressEntryCount > 0`).
   - Cached-data banner.
   - Header row card: "Current weight" label, `{weight} kg` (subtitle), "since start" delta (coloured), and a "Log" pill button.
   - Weight chart (`react-native-svg`): a polyline and tappable dots, with a tooltip line "date · N kg" below.
   - Measurements section (rows of latest cm and delta). Fields: waist, chest, hips, arms, thighs. A row is shown only when it has 2 or more values.
   - Photos section: grid of 72 pt thumbnails.
   - "View all entries" link.
3. Actions:
   - Back (`router.canGoBack()` or replace `/profile`).
   - "Log" opens `LogEntrySheet` (a modal: weight, measurements, note, optional photo).
   - Tap a chart dot: shows the tooltip.
   - Tap a photo: `router.push('/progress/photo/[id]')` with `id`, `photoPath`, `sharedWithCoach` as params.
   - "View all entries": `/progress/entries`.
   - Retry link on error.
   - Empty-state "Log" button.
4. States:
   - loading: `ActivityIndicator`.
   - error: card plus "Try again".
   - empty (no entries): text plus Log button.
   - offline: the cached-data banner (session memory cache keyed by memberId).
   - pending: the offline-sync-pending banner.
   - Photo thumb states: loading (a blank surface), failed (`⚠️`), and not-shared (`🔒`).
   - Chart empty state (fewer than 2 weight points): `chartEmptyState` text.
   - Handled: loading, error, empty, offline, pending, per-photo failure.
   - NOT handled: suspended (a suspended gym makes `getCurrentMember` return null, so the screen shows the generic load error). Pull to refresh is not available (the screen refetches on focus only). A privacy state is not applicable (but see 8).
5. Layout and visuals:
   - `ThemedView` > `SafeAreaView` (top, left, right) > `ScrollView` (padding 24 horizontal, gap 16). Sections are separated by `borderTopWidth` rules rather than cards (except the header row, error card and banners, which are bordered boxes with radius 8).
   - Chart: `react-native-svg` `Svg` + `Path` + `Circle`, drawn by hand with no charting library. Height 160 and padding 16. X is time, left (oldest) to right (newest). Y is weight, scaled to min and max of the data. Dots are r=10 (tap targets), accent filled. The line is accent, 2 wide. There are no axes, gridlines, labels or goal line.
   - Visually dominant: the weight numeral in the header row, then the accent line chart.
6. Hard-coded values:
   - `#F87171` error, `#3A2A12` / `#5C4420` / `#FBBF24` pending banner.
   - Delta colour: from `STATUS_COLORS.active.text` (`#4ADE80`, "toward goal") or `STATUS_COLORS.no_plan.text` (`#B0B8C4`). This is deliberately never red, per EXPERIENCE.md. `lose_weight` goal: negative delta is green. `build_muscle`: positive is green. Otherwise grey.
   - Hard-coded text: `kg`, `cm`, `+` sign via `formatDelta` with `toFixed(1)`, `⚠️`, `🔒`, `←`.
   - Non-token sizes: `CHART_HEIGHT` 160, `CHART_PADDING` 16, dot r 10, thumb 72, thumb radius `Spacing.one`, log button radius `Spacing.five`, default `chartWidth` 300.
7. RTL:
   - The chart runs oldest-left to newest-right with a physical x. Under RTL the time axis should probably be reversed.
   - Dots are positioned by absolute x.
   - The lock badge uses `top: 2, right: 2` (physical).
   - `headerRow` is `space-between` with the weight on the left and the Log button on the right.
   - Measurement rows are `space-between` (label left, value right).
   - Photo grid flows in row direction.
   - `kg` and `cm` units, `+` signs and `toFixed(1)` use a Latin decimal point and are not localised (French would want a comma).
   - Dates: `toLocaleDateString(i18n.language, { dateStyle: 'medium' })`.
   - `←` is not mirrored.
8. Must not break:
   - Photo privacy: photo thumbnails use a signed URL (1 hour TTL) from the private `progress-photos` bucket via `getProgressPhotoSignedUrl`; never render a raw public URL. `sharedWithCoach` false shows a lock badge (shape accompanies state).
   - The cache is keyed by memberId and cleared on sign-out (`clearCachedProgressPayload`), so one member's weight and photos never show to another.
   - Soft-deleted entries (`deactivated_at`) are filtered client-side.
   - A weight delta is never shown in red.
   - A failed secondary read (entries or photos) degrades to an empty list rather than blocking the screen.
   - Refetch on focus (needed after a delete in entries or a share toggle in photo/[id]).
   - Request-id guard against stale responses.
   - Selected chart point resets when a new payload arrives (done during render).

---

## 6. progress/entries: `app/progress/entries.tsx`

1. Route `/progress/entries`. Pushed from the Progress screen's "View all entries". Purpose: reverse-chronological list of raw entries, with delete.
2. Data, in order. Source is `getCurrentMember`, `getCachedProgressPayload`, `loadProgressScreenData` (a refetch only when the cache is missing or offline fallback fails), `deleteProgressEntry`.
   - Header: back plus title.
   - Connectivity banner (offline).
   - `FlatList` of rows. Each row has a date (medium format) and a summary of which fields exist ("Weight, Waist, Note", names only, no values), plus a "Delete" text button.
3. Actions:
   - Back (replace `/progress` if there is no history).
   - Pull to refresh.
   - Delete: `Alert.alert` confirmation (destructive), then `deleteProgressEntry` (a soft delete). The row is removed locally on success, with an error alert on failure.
   - Retry link on error.
4. States:
   - loading: spinner.
   - error: card plus retry.
   - empty: `progress.entries.empty`.
   - offline: banner `requiresConnectivity`; delete disabled.
   - deleting: a per-row disabled state.
   - Handled: loading, error, empty, offline, deleting.
   - NOT handled: suspended (collapses into load error), pending. The back button here lacks `minWidth` and `minHeight` 44 (smaller hit area than the other screens).
5. Layout and visuals:
   - `ThemedView` > `SafeAreaView` (padding 24) > header row > `FlatList`.
   - Rows are flat: a top hairline, with left text and a right red text button. No cards.
   - No chart.
   - Visually dominant: the plain text list. The red "Delete" word on every row is the loudest element.
6. Hard-coded values:
   - `#F87171` (both error text and the Delete button).
   - `←`.
   - No hard-coded English text.
   - Date format is `toLocaleDateString(locale, { dateStyle: 'medium' })`.
7. RTL:
   - `row` is `space-between` (date left, Delete right).
   - Header `row` with `←` before the title (not mirrored).
   - `listContent` has `flexGrow: 1`.
   - Otherwise there are no physical left or right styles.
8. Must not break:
   - Confirmation before delete, and a destructive style on the confirm.
   - The delete is a SOFT delete (`deactivated_at`). The list is hidden to the user but still stored, so do not change the wording to "permanently".
   - Delete disabled offline and while another delete runs.
   - Entries are shown newest first (the source is oldest-first, for the chart).
   - The list only shows which fields exist, not the numbers.

---

## 7. progress/photo/[id]: `app/progress/photo/[id].tsx`

1. Route `/progress/photo/:id`, params `id`, `photoPath`, `sharedWithCoach` ("1" or "0"). Pushed from the Progress photo grid. Purpose: view one photo full size and toggle sharing with the coach.
2. Data, in order. Source is route params, `getProgressPhotoSignedUrl`, `setProgressPhotoSharing`.
   - Back button.
   - Image container (flex 1, `resizeMode: contain`), on a `surfaceElevated` bg.
   - Toggle row: label "Share with coach", description, `Switch`.
   - Optional toggle error.
3. Actions:
   - Back (replace `/progress` if there is no history).
   - Switch: optimistic flip, writes immediately (no Save), and reverts and shows an error on failure.
4. States:
   - loading: spinner in the image area.
   - image error: `errorLoadFailed` text.
   - toggle pending: the switch is disabled.
   - toggle error text.
   - missing `photoPath` (route restoration): ends in the image error.
   - Handled: loading, image error, toggle pending and error.
   - NOT handled: offline (the signed-URL call just fails to the image error and there is no offline banner), suspended (the toggle failure is generic), empty, and pending. There is no photo date, no entry link, no delete, and no "share with coach" explanation beyond the description string.
5. Layout and visuals:
   - `ThemedView` > `SafeAreaView` (padding 24, gap 16) > back > image box > toggle row.
   - The image fills all remaining space, with a radius of `Spacing.two` and `overflow: hidden`.
   - Visually dominant: the photo.
6. Hard-coded values:
   - `#F87171` error.
   - `←`.
   - Non-token: none (uses Spacing).
   - No hard-coded English text.
7. RTL:
   - The toggle row is `row` with the label on the left and the Switch on the right (`flex: 1` text). Switch placement is physical to the row direction.
   - `←` is not mirrored.
8. Must not break:
   - The photo URL is a 1 hour signed URL; never persist or log it.
   - Sharing defaults to private. The toggle writes `shared_with_coach` immediately via `setProgressPhotoSharing`, with revert on failure. The Switch has `accessibilityState` (checked, disabled).
   - The `sharedWithCoach` state is passed in via params (no refetch), so if the Progress screen's photo grid changes its params, this screen breaks.
   - The Progress screen refetches on focus, so the lock badge updates after a toggle.

---

## 8. celebration/[milestoneId]: `app/celebration/[milestoneId].tsx` (MA-20, FR-229)

1. Route `/celebration/:milestoneId`, params `milestoneId` (7, 30, 100) and `today` (the gym-local date). Pushed once over Home by `hooks/use-home-celebration.ts`, with `animation: 'fade'` and `gestureEnabled: false`. Purpose: one-shot milestone card with Share, Keep going, and See your badges.
2. Data, in order. Source is route params, `lib/celebrationView.ts` (`buildCelebrationView`, `motionPlan`, `readShown` and `writeShown` (device store `celebrationStoreKey`), `buildMiniMonth`), `services/milestones` (`getGymBranding`, `acknowledgeMilestone`), `services/visitDays.getMyVisitDays`, `useShareImage`, `useSession`.
   - Optional "mascot" text (an empty catalog value means zero height).
   - One `Card` (radius 24, padding 24, centered) containing:
     - Gym logo (48 pt, round), optional.
     - Gym name.
     - A giant numeral, 96/104 `Barlow_800ExtraBold`, that counts up from 0 to the milestone.
     - Unit label.
     - Headline (subtitle, a11y header).
     - Sub line.
     - Optional mini month: a lit-days grid of 28 pt cells, with no numerals.
   - Inline share message and retry button when needed.
   - Buttons: Share (primary, only when sharing is available), Keep going (secondary, or primary when Share is unavailable), and a "See your badges" text link.
3. Actions:
   - Share: builds an image on-device (`ShareImageHost` captures a hidden view) and opens the share sheet.
   - Keep going: closes. It writes the shown record first, then acknowledges on the server in the background, then goes Home.
   - See your badges: records and acknowledges exactly like Keep going, then `router.replace('/badges')`.
   - Android hardware back: the same as Keep going (`BackHandler`).
   - Swipe down: does nothing.
4. States:
   - Not visible: until the device's shown-store has been read, reduce-motion is known, and a view exists, the screen renders a blank `ThemedView`.
   - A number already shown, or one that is not a milestone, closes straight to Home (no flash).
   - Branding loads later (the logo and name appear into state). An a11y announcement waits up to 1 s for the gym name.
   - Share status: inline message and retry.
   - Handled: loading (blank), already-shown, reduce motion, offline (the acknowledge is retried silently), share error and unavailable.
   - NOT handled: error, empty, privacy or suspended. There is no error face; failures are silent.
5. Layout and visuals:
   - `ThemedView` > `SafeAreaView` (padding 16) > `ScrollView` (centered, `flexGrow` 1) > column (max 480) > card wrap (max 420).
   - Visually dominant: the 96 pt numeral in a centered flat card on a dark bg.
   - Motion (RN `Animated`):
     - Success notification haptic, always, including with reduce motion.
     - The card fades in over 400 ms and scales from 0.96 to 1.
     - The numeral counts up over 700 ms (`useNativeDriver: false` for the count).
     - With reduce motion: no count-up and no scale, only a 150 ms cross-fade, and the final number is shown at once.
     - No loop, no sound, no confetti.
   - The mini month is shown only when window height is 640 or more and `fontScale` is under 1.3.
   - No ring or chart (the mini month is a custom View grid).
6. Hard-coded values:
   - Non-token sizes: `MAX_WIDTH` 480, `CARD_MAX_WIDTH` 420, `LOGO_SIZE` 48, `CARD_RADIUS` 24, numeral font 96 and line 104, `MINI_CELL_SIZE` 28, mini cell radius 8, mini gap 4, `MINI_CALENDAR_MIN_HEIGHT` 640, `MINI_CALENDAR_MAX_FONT_SCALE` 1.3.
   - Timings: 700 / 400 / 150 ms, scale 0.96.
   - No hard-coded hex in the screen (uses theme and accent). The share image has its own fixed `#0A0F17`.
   - No hard-coded English text, but the mascot is a catalog string (`engage.celebration.mascot.N`).
7. RTL:
   - The numeral count-up is Latin digits.
   - The mini month grid is in row direction (a calendar, Monday first like the calendar).
   - Otherwise it is symmetrical (centered). There is no back arrow.
   - The `numeral` has `fontVariant tabular-nums`.
8. Must not break:
   - One-time show: the device store (`celebrationStoreKey`, per user and gym) and the server `acknowledge_milestone`. Record first, then acknowledge, and a number already shown opens Home.
   - `gestureEnabled: false` and Android back closes (via `BackHandler`).
   - Haptic Success notification fires once on show, also with reduce motion.
   - Reduce motion is read before the first frame; the card never starts with full motion and then drops it.
   - The screen-reader announcement is made once, as an alert, with focus on the headline.
   - The share image uses only the gym's name and logo, the milestone, and the lit days (no member name, phone, or payment figure and no watermark).
   - The numeral hides from a11y (the headline carries the content).
   - Back before the card is visible records and acknowledges nothing.
   - See your badges uses `replace`, so Back from the shelf returns to Home.
   - The milestone is the server's `pending_milestone`; the screen never computes it.

---

## 9. workout-plan: `app/workout-plan.tsx` (Story 13.3)

1. Route `/workout-plan`. Pushed full-screen from Home. Purpose: the coach-assigned plan; mark exercises done.
2. Data, in order. Source is `getCurrentMember`, `loadWorkoutPlan`, `getCachedWorkoutPlan`, `isCurrentGymSuspended`, `logWorkoutCompletion`, `useOfflineSync.queueOfflineWorkoutCompletion` (services/workoutPlan.ts).
   - Back glyph.
   - Title ("Workout plan", subtitle).
   - Cached banner.
   - Plan header row: plan name (subtitle) plus a "Mark all complete" secondary button.
   - One `Card` per exercise:
     - "N. Name"
     - "sets x reps"
     - Optional coach note
     - Optional green "completed N times, last on <date>"
     - A "Mark complete" primary button
3. Actions:
   - Back.
   - Mark one complete: online uses `logWorkoutCompletion`, offline uses `queueOfflineWorkoutCompletion`. Both give an optimistic local update with a client-generated UUID.
   - Mark all complete: loops sequentially over all exercises and stops on a suspension refusal.
   - Retry link.
4. States:
   - loading: spinner.
   - error: card plus retry.
   - empty (no plan assigned): `emptyState` card.
   - cached: banner.
   - suspended: `common.gymSuspended` card (the only screen in scope that handles it, covering both the load and the completion paths).
   - mark error: text.
   - per-button loading and disabled.
   - Handled: all listed, plus offline queueing (no banner for "queued", the item looks completed).
   - NOT handled: pull to refresh. There is also NO `ScrollView`. The screen is a plain `SafeAreaView` with stacked cards, so a plan with more exercises than fit the screen cannot scroll (a likely bug). It is the only screen of the set with this problem.
   - Privacy is not applicable.
5. Layout and visuals:
   - `ThemedView` > `SafeAreaView` (padding 24, gap 8). All content is a vertical stack of `Card`s with a full-width primary button inside each. There is no list virtualisation.
   - Visually dominant: the stack of identical cards and their primary buttons.
   - No chart or ring.
6. Hard-coded values:
   - `#F87171` error, `#10B981` completed (a different green from the `#4ADE80` used elsewhere).
   - `←`, and `{orderIndex}. ` prefix.
   - Date format: `toLocaleDateString(locale, { month: 'short', day: 'numeric' })`.
   - No hard-coded English text.
7. RTL:
   - `planHeaderRow` is `space-between` (name left, button right).
   - The ordinal "1. " prefix is a literal with a Latin full stop.
   - `←` is not mirrored.
   - Sets and reps format is a catalog string (`setsReps`).
8. Must not break:
   - Offline completions go to the local SQLite queue via the sync context, with a `client_completion_id` UUID (`expo-crypto`) so a replay is idempotent. Do not change the id generation.
   - The suspended neutral copy (FR-132): never show "check your connection" for a suspension.
   - Mark-all stops on the first suspension refusal and tolerates a partial failure.
   - Each action is guarded so only one runs at a time.
   - A refetch on focus keeps completion history fresh.
   - Completions are stored per exercise (not per session). Mark all is a client-side loop, and two rows with the same `exerciseId` share the same completions array.

---

## 10. plan: `app/plan.tsx` (MA-13, My plan)

1. Route `/plan`, registered `presentation: 'modal'`. Reached from Home and History. Purpose: read-only details of the member's latest subscription and plan.
2. Data, in order. Source is a direct `supabase` query (no service module): `members` (own id), then `subscriptions` joined with `plans(...)` (latest row, not filtered by status). Validated by `isSubscriptionRow`.
   - Back glyph.
   - Title.
   - One `Card` with:
     - Header row: plan type label (subtitle) and a status pill (`STATUS_COLORS` bg and border, text colour, with a `warning` icon for grace_period). The statuses are active, expiring_soon, grace_period, expired, no_plan.
     - Lines (default text): "Price: {price} {currency} ({billing})", "Duration", "Active from", "Expires", "Billing".
     - "Access" description (small, secondary).
3. Actions: Back (`router.back()`) and a retry link on error. There are no actions to renew or pay from this screen.
4. States:
   - loading: spinner.
   - error: card plus retry.
   - no subscription (PGRST116): `errorNoSubscription`, in red.
   - ready.
   - Handled: loading, error, no subscription.
   - NOT handled: offline (no cache and no banner; the fetch fails into the generic error), suspended (a suspended gym hides `members` and `subscriptions`, so it shows the generic load error, unlike workout-plan), and pull to refresh. There is no empty or pending state. It is a modal, but the grabber and a swipe-down dismissal are the platform default.
5. Layout and visuals:
   - `ThemedView` > `SafeAreaView` (padding 24, gap 8) > one flat `Card` with a stack of text lines. No `ScrollView`, and the content is short.
   - Visually dominant: the plan type heading and the status pill.
   - No chart or ring.
   - Status is shown by colour AND a text label (and an icon for grace only).
6. Hard-coded values:
   - `#F87171` error. The status pill uses `STATUS_COLORS` hexes.
   - `←`.
   - Non-token: status pill radius `Spacing.four`, icon size 16.
   - Price composition `${price} ${currency}` is hard-coded and non-localised (no `Intl.NumberFormat`). A label colon `": "` between catalog label and value is in the JSX.
   - No hard-coded English words.
7. RTL:
   - The header row is `space-between` (plan type left, pill right).
   - The label and value lines are concatenated strings `"{label}: {value}"`, and the colon and number ordering will bidi-mix in RTL.
   - Dates use `toLocaleDateString(i18n.language)`.
   - `←` is not mirrored.
8. Must not break:
   - The query is deliberately NOT filtered to `status = 'active'`, so expiring, grace, and expired members can still see their plan.
   - Read-only. It relies on existing RLS (`gym_staff_read_own_subscriptions`, `gym_staff_read_own_plans`).
   - Status label text must stay alongside the colour.
   - The guard for a malformed join (falls to the error state).
   - Presented as a modal route (in the `Stack.Protected` group), so it needs the `isFullyOnboarded` guard.

---

## Not found / out of scope

All listed routes were found (goal, badges, leaderboard, calendar, progress/index, progress/entries, progress/photo/[id], celebration/[milestoneId], workout-plan, plan). No route was missing.

Related files that carry the visuals of these screens and that a restyle will touch:
- `components/BadgeTile.tsx`
- `components/BadgeDetailSheet.tsx`
- `components/LeaderboardRow.tsx`
- `components/LeaderboardNotice.tsx`
- `components/CalendarPanel.tsx`
- `components/CalendarGrid.tsx`
- `components/CalendarDayCell.tsx`
- `components/CelebrationMiniMonth.tsx`
- `components/ui/IconChip.tsx`
- `components/ui/SegmentedControl.tsx`
- `components/ui/Card.tsx`
- `components/LogEntrySheet.tsx` (not read in full)
- `components/AtRiskHint.tsx` (not read)
- `components/ShareImageHost.tsx` and `lib/shareImage.ts` (not read in full)

The progress chart is the only place where `react-native-svg` is used in these screens. `GoalRing` and `WeeklyRingCard` are Home components, not part of this scope.
