# Stack screens survey B (renew, pay-session, notifications, payment receipt, suspended, awaiting-registration) + verified route inventory

Source: apps/mobile/src/app/** read 2026-11-28 (branch feat/mobile-revamp). Read-only survey. Paths below are relative to apps/mobile/src.

## 1. Verified route inventory

34 files under apps/mobile/src/app (verified with find), of which 3 are layouts (app/_layout.tsx, app/onboarding/_layout.tsx, app/(tabs)/_layout.tsx). **31 route screens.**

| # | File | URL | Purpose | In known set? |
|---|---|---|---|---|
| 1 | (tabs)/index.tsx | / | Home: status badge, renew / pay-session CTAs, bell, recent activity | tab 1 |
| 2 | (tabs)/checkin.tsx | /checkin | QR scan check-in, refused-scan overlay with Pay now | tab 2 |
| 3 | (tabs)/classes/index.tsx | /classes | Class schedule and booking | tab 3 |
| 4 | (tabs)/streak/index.tsx | /streak | Engagement hub: weekly ring, leaderboard card, calendar panel, badges row | tab 4 |
| 5 | (tabs)/profile.tsx | /profile | Profile, preferences, Progress row, History row, log out | tab 5 |
| 6 | (tabs)/history/index.tsx | /history | Payments / Check-ins segmented list | **NOT in tab bar** (see flag A) |
| 7 | (tabs)/history/payment/[id].tsx | /history/payment/:id | Read-only payment receipt | stack (named) |
| 8 | onboarding/language.tsx | /onboarding/language | Onboarding step | onboarding 1 |
| 9 | onboarding/phone.tsx | /onboarding/phone | Onboarding step | onboarding 2 |
| 10 | onboarding/otp.tsx | /onboarding/otp | Onboarding step | onboarding 3 |
| 11 | onboarding/profile.tsx | /onboarding/profile | Onboarding step | onboarding 4 |
| 12 | onboarding/plan.tsx | /onboarding/plan | Onboarding step (plan choice) | onboarding 5 |
| 13 | onboarding/goal.tsx | /onboarding/goal | Onboarding step | onboarding 6 |
| 14 | onboarding/experience.tsx | /onboarding/experience | Onboarding step | onboarding 7 |
| 15 | onboarding/body-profile.tsx | /onboarding/body-profile | Onboarding step | onboarding 8 |
| 16 | onboarding/lockout.tsx | /onboarding/lockout | OTP lockout | lockout |
| 17 | suspended.tsx | /suspended | Gym suspended neutral screen | known |
| 18 | awaiting-registration.tsx | /awaiting-registration | Registration fee unsettled neutral screen | known |
| 19 | renew.tsx | /renew | Mobile-money renewal (modal) | stack (mine) |
| 20 | pay-session.tsx | /pay-session | Mobile-money per-visit session payment (modal) | stack (mine) |
| 21 | notifications.tsx | /notifications | Notification history (modal) | stack (mine) |
| 22 | plan.tsx | /plan | Plan detail (modal) | other surveyor |
| 23 | goal.tsx | /goal | Weekly goal form sheet (60%) | other surveyor |
| 24 | workout-plan.tsx | /workout-plan | Workout plan | other surveyor |
| 25 | calendar.tsx | /calendar | Attendance calendar | other surveyor |
| 26 | leaderboard.tsx | /leaderboard | Gym leaderboard | other surveyor |
| 27 | badges.tsx | /badges | Badge shelf | other surveyor |
| 28 | progress/index.tsx | /progress | Body measurements and photos | other surveyor |
| 29 | progress/entries.tsx | /progress/entries | Progress entries | other surveyor (see flag B) |
| 30 | progress/photo/[id].tsx | /progress/photo/:id | Progress photo viewer | other surveyor (see flag B) |
| 31 | celebration/[milestoneId].tsx | /celebration/:milestoneId | Milestone celebration (fade, no swipe) | other surveyor |

Tally: (tabs) 7 (5 tabs + history/index + history/payment/[id]); onboarding 9 (8 steps + lockout); root stack 12 (suspended, awaiting-registration, renew, pay-session, notifications, plan, goal, workout-plan, calendar, leaderboard, badges, celebration); progress 3. 7 + 9 + 12 + 3 = 31. Known set accounted for: 5 tabs, 8 onboarding + lockout, suspended, awaiting-registration, and all 10 named stack screens (goal, badges, leaderboard, calendar, progress, celebration, workout-plan, plan, renew, pay-session, notifications, history payment/[id] = counted above). Not in the known set: history/index (flag A), progress/entries and progress/photo/[id] (flag B).

### Flags on the inventory
- **A. history/index and history/payment/[id] live inside the (tabs) group but are NOT one of the 5 tab triggers.** components/app-tabs.tsx declares exactly 5 triggers: index (Home), checkin, classes, streak, profile. History is reached by router.push('/history') from Home (Recent activity "see all") and Profile (history row). No Stack.Screen registration exists for it in app/_layout.tsx, so it renders with the tabs layout and no explicit stack options. Behaves as a hidden/pushed route, not a tab. (NativeTabs comment in app-tabs.tsx: "a hidden native tab cannot be navigated to".) Treat as stack-like.
- **B. progress/entries and progress/photo/[id]** are extra stack routes (registered in _layout.tsx), beyond the "progress" named in the known set.
- Tab labels in app-tabs.tsx "Home", "Check In", "Classes", "Profile" are hard-coded English (not i18n); only Streak uses t('engage.streak.tab').
- Registered-but-not-Protected: onboarding group is `Stack.Screen name="onboarding"`; suspended and awaiting-registration are each their own Stack.Protected group, mutually exclusive with (tabs) and onboarding.
- No +not-found, no +html, no api routes. No route outside the known set other than history/index (flag A) and the two progress children (flag B).

### Presentation per route (from app/_layout.tsx)
- renew, pay-session, notifications, plan: presentation 'modal'. goal: 'formSheet' (0.6 detent, grabber). celebration: fade, gestureEnabled false. workout-plan, calendar, leaderboard, badges, progress/*: default push, no header (headerShown false globally).
- Because renew/pay-session/notifications are iOS modal sheets but draw their own back control, the back affordance is inconsistent: renew, pay-session, payment receipt use a text arrow "←"; notifications uses a close "X" icon.

## 2. Cross-cutting facts (apply to every screen below)

- Fonts: Barlow (400/500/600/700/800) via ThemedText. ThemedText types: default 16/24, small 14/20, smallBold 14/20 semibold, subtitle 26/32 bold, title 40/46, statNumeral 32/36.
- Theme: dark only (DarkTheme forced; device scheme ignored). Tokens: Colors.dark text #F5F6F7, background #0A0F17, surface #141F30, surfaceElevated=Brand.primary, border #26374F, textSecondary #9AA5B1. Spacing scale 2/4/8/16/24/32/64.
- Languages: only en and fr exist (locales/en.json, fr.json). No Arabic, no RTL code anywhere (grep for I18nManager / isRTL / writingDirection returned nothing).
- Button (components/ui/Button.tsx): height 52, radius 26 (pill), accent fill from gym accent, secondary = transparent with 1px border; loading swaps label for spinner and disables. Card: radius 16, padding 16, flat = 1px border, raised = shadow.
- **Currency formatting: none.** Every amount is raw string interpolation `{amount} {currency}` where amount is the DB number and currency is the DB code (e.g. "5000 XAF"). No Intl.NumberFormat, no thousands separators, no "FCFA" label, no locale awareness. Locations: renew.tsx:305, pay-session.tsx:336 and the i18n arg in paySession.confirmButton ("Pay {{amount}} {{currency}}", pay-session.tsx:409), payment/[id].tsx:149, history/index.tsx:420, Home recent activity (home.paymentRecorded, "Payment: {{amount}} {{currency}}").
- Dates: toLocaleDateString / toLocaleString with i18n.language and { dateStyle: 'medium' (+ timeStyle 'short') }. Locale-aware, the only locale-correct formatting in these screens.
- The red error colour #F87171 is a hard-coded hex declared as `styles.error` in renew, pay-session, notifications, payment/[id] (and history/index). It is not a theme token. Contrast on #141F30 card is fine, on #0A0F17 background fine.
- Push: registerPushToken() runs from the root layout the moment the member is fully onboarded (services/pushTokens.ts): calls getPermissionsAsync then requestPermissionsAsync directly, i.e. the raw OS dialog fires on first launch after onboarding with NO pre-permission explainer screen and no in-app handling of denial. Physical device only; Android channel 'default' importance DEFAULT.
- **No push deep linking exists.** grep for addNotificationResponseReceivedListener, getLastNotificationResponse, useLastNotificationResponse, setNotificationHandler: zero hits in src. Tapping a push just opens the app at its last/initial route. app.json has scheme "gymos" but no route mapping for notifications; notification rows carry only id/type/title/body/createdAt/readAt, no target route/payload.
- No global offline banner on these screens; offline is detected only as a failed load (generic error + Try again). useOfflineSync (isConnected) is NOT used in renew, pay-session, notifications, receipt.

## 3. renew.tsx  (/renew, modal)

1. Purpose: member renews own subscription with Mobile Money; mirrors dashboard RenewalModal. Entered from Home "Renew" button (shown for expiring_soon, grace_period, expired). Wrapped in GymAccentColorProvider.
2. Data (on-screen order): back arrow, title `renew.title`, Plan card: Plan name, Price ("{planPrice} {planCurrency}"); Payer phone card (label "Paying with", PhoneInput, hint, validation error) while idle/sending; then one of: success card / failed card / pending card / confirm button. Sources: no hook; inline supabase.auth.getSession, supabase.from('members').select('id, phone'), getOwnSubscriptionWithPlan(memberId) (services/subscriptions), getPendingMemberPayment(memberId), initiateMemberPayment(phone), subscribeToPaymentStatus + fetchPaymentStatus (lib/realtime/paymentStatus). Note: it reads plan only; **expiry date, status, and the new expiry are never shown**. getGymTaraMoneyConnectionStatus is imported but unused (Home gates the entry).
3. Actions: back arrow -> router.back(); PhoneInput country button -> CountryPickerModal, number field; Confirm Renewal -> handleConfirm; load error "Try again" link -> reload; failed card "Try again" -> handleTryAgain (resets to idle, new payment); success "Done" -> router.back() (Home refreshes on focus).
4. States:
   - loading: bare ActivityIndicator under the title (no skeleton). Handled.
   - loadError (no session, no member row, subscription error, exception): Card with red message + "Try again" link. Handled. This is also the only offline treatment.
   - noActivePlan: Card with red text. Dead end, no back button besides the arrow, no "contact gym" action.
   - idle: phone card + Confirm. Field-level error `renew.errors.payerPhoneInvalid` if schema parse fails (initiatePaymentSchema.shape.phoneNumber).
   - sending: button label "Sending payment request…" with spinner, PhoneInput disabled.
   - initiate errors (shown as red text above the button, screen returns to idle): gymCredentialsUnavailable ("See front desk to renew with cash"), mobileMoneyDisabled (same cash fallback), permission_denied, no_active_plan, not_eligible_for_renewal, payment_already_pending, gym_suspended (neutral, no money language), generic initiateFailed.
   - pending (waiting for approval): Card "Payment request sent" + "Check your phone and approve the prompt…". No spinner, no countdown, no cancel, no back guard, no amount repeated.
   - stillWaiting: after 45 s (STILL_WAITING_MS) one extra grey line "Still waiting for confirmation… this can take a minute." Only text change. **There is no hard timeout**: pending/stillWaiting persists indefinitely while the screen is mounted; no "expired" state, no manual re-check button, no escape other than the back arrow (which leaves the payment processing server-side).
   - verified: Card "Renewal complete!" + description + Done button. No receipt link, no new expiry date, no amount, no haptic.
   - flagged (failed/declined): red "This payment wasn't approved. You can try again." + Try again. flagged is the only failure status; **no distinction between declined, insufficient funds, timeout, cancelled by user, or provider error.** No cash fallback offered on this state (the cash message appears only for initiate errors).
   - unknown status: handleUpdate only reacts to 'verified' and 'flagged'; 'processing' (and anything else) is a silent no-op.
   - resume: on mount if getPendingMemberPayment finds a processing mobile_money payment of purpose 'subscription', jumps straight into 'pending' (prevents duplicate USSD). The resumed pending card does not say "you already have a request".
   - retry: handleTryAgain clears paymentId and returns to idle (user re-confirms; new RPC call).
   - NOT handled: offline-specific message, network loss during polling (fetchPaymentStatus returns null silently), timeout end-state, cancel, receipt link, success haptics, pending-to-background app reminder, accessibility live region (pay-session has one, renew does not).
   - Payment-method fallback: only textual ("See front desk to renew with cash") inside two error strings; no button/route to another method. Only one provider path (Tara Money mobile money; PhoneInput countries="tara-money").
5. Layout: SafeAreaView > vertical stack, paddingHorizontal 24, gap 16, no ScrollView (content can overflow on small screens / large font, keyboard may cover the confirm button; no KeyboardAvoidingView). Containers: Card (flat) for each block; plan card rows are label-left / value-right (`styles.row` flexDirection row, space-between). Visually dominant: the plain 26/32 title and the full-width pill Confirm button; the plan/price card is low-emphasis (price in default 16 text, same weight as plan name). No amount hero.
6. Hard-coded: #F87171 (error). Back glyph "←" literal. DEFAULT_PHONE_PREFIX '+237'. STILL_WAITING_MS 45_000, POLL_INTERVAL_MS 5000. All visible strings via i18n (renew.*, common.*). Non-token sizes: none beyond Spacing; Button/Card use literals 52/26/16 internally. Currency: raw `{plan.planPrice} {plan.planCurrency}` (line 305), no formatting.
7. RTL risks: "←" literal back arrow will point the wrong way in RTL (and is not an icon); row justifyContent space-between is fine (auto-flips) but label/value order is physically row; PhoneInput lays out [country-code button][number input] in a row and phone numbers must stay LTR (no writingDirection set); amount "5000 XAF" has no bidi isolation; no left/right literals in this file (uses paddingHorizontal). No RTL locale exists today.
8. Behaviour-critical: realtime subscription `payment:<id>:status` (postgres_changes UPDATE filter id) PLUS a 5 s safety-net poll always running (comment: realtime missed an event in prod 2026-10-12). Polling stops on verified/flagged; cleanup removes channel. renew.tsx's handleStatusChange(SUBSCRIBED) does NOT do the immediate one-shot fetch that pay-session does (a payment that settled before channel subscribe is caught only by the first 5 s poll tick). Double-submit: Confirm is a loading Button (disabled while sending) and phase leaves 'idle'; plus server-side resume guard and payment_already_pending error. Payer phone defaults to members.phone, editable. On verified, screen does nothing until user taps Done (Home refreshes via useFocusEffect). Do not remove the polling or the pending-resume.

## 4. pay-session.tsx  (/pay-session, modal)

1. Purpose: buy a per-visit paid session by Mobile Money (Story 19.11 MA-17). Entered from Home "Buy a paid session" button (only when charging on, per-session plan with price > 0, Tara connected, no usable/covered session) and from the check-in refused-scan overlay "Pay now" (router.push, so back returns to the scanner). GymAccentColorProvider wrapper.
2. Data (order): back arrow, title "Buy a paid session"; Plan card: Plan, Price ("{planPrice} {planCurrency}"), caption "Covers the whole day.", caption "An unused paid session lapses after {{days}} days." (SESSION_LAPSE_DAYS from lib/sessionState); payer phone card (idle/sending); then live-region block with success / failed / pending / error+confirm. Sources: inline supabase (members, gyms.charge_guests_per_session), getOwnSubscriptionWithPlan, getGymTaraMoneyConnectionStatus, resolveRefusal (lib/sessionState) gate, getPendingMemberPayment(memberId,'session'), initiateSessionPayment(phone), realtime paymentStatus. Amount is derived server-side, never sent.
3. Actions: back arrow; PhoneInput; Pay {amount} {currency} (the button label carries the amount); load-error Try again link + Back secondary button; notAvailable Back button; error state shows an extra secondary Back; flagged: Try again + Back; verified: "Scan now" -> router.replace('/checkin') (replace so back can't return to a paid screen).
4. States:
   - loading: bare ActivityIndicator.
   - loadError: red text + Try again link + Back button.
   - notAvailable (no subscription, not eligible, charging off, Tara not connected): red text "isn't available right now. See the front desk." + Back. Rendered in error red even though it is informational.
   - idle/sending: as renew. sending label "Sending payment request…" (reuses renew.* key).
   - initiate errors (role="alert" red text above the button, plus secondary Back): chargingDisabled, planNotPerSession, priceNotSet, alreadyInProgress, noProvider / mobileMoneyDisabled (both say "See the front desk to pay with cash"), permission denied, gym_suspended (neutral), generic.
   - pending: card "Payment request sent" (reuses renew.pending.title) + "Check your phone and approve the prompt to buy your paid session."
   - stillWaiting (45 s): extra grey line (reuses renew.pending.stillWaiting). No hard timeout, no cancel, no re-check.
   - verified: Card "Paid session confirmed" + "Scan the QR code to check in." + Scan now button. **Haptics.Success** fires. No amount, receipt link, or "use by" shown.
   - flagged: red "This payment wasn't approved. You can try again." + Try again + Back. **Haptics.Error** fires. Same single undifferentiated failure.
   - unknown/processing: no-op, same as renew. resume: pending 'session' payment re-enters pending.
   - retry: handleTryAgain -> idle.
   - NOT handled: offline message, polling network loss, timeout end state, cancel, cash fallback button (text only), receipt link.
   - Mobile-money states summary here = same set as renew plus haptics and live region (accessibilityLiveRegion polite on the result block, accessibilityRole alert on the error).
5. Layout: same as renew (SafeAreaView, 24 padding, gap 16, no scroll, no KeyboardAvoidingView). Containers: Card flat x2-3. Dominant: title and the amount-bearing primary pill. Plan card duplicates renew's layout.
6. Hard-coded: #F87171; "←"; '+237'; durations. Strings all i18n, but several reuse renew.* keys (renew.plan, renew.price, renew.payerPhone, renew.payerPhoneHint, renew.pending.title, renew.pending.stillWaiting, renew.pending.failed, renew.sendingPaymentRequest, renew.errors.payerPhoneInvalid) and home.sessions.lapseCaption, so wording changes to renew leak into pay-session. Currency: raw interpolation in card row and in paySession.confirmButton {{amount}} {{currency}}.
7. RTL: same as renew; plus amount embedded mid-sentence in a translated button label ("Pay 500 XAF"), "←" literal; the live region layout uses no left/right.
8. Behaviour-critical: identical polling/realtime design, plus one-shot read on SUBSCRIBED and `if (!active) return` guard in handleStatusChange (prevents polling restart after teardown). Double-submit protection same as renew. Eligibility is computed client-side with the same resolveRefusal rule the scanner uses (expired/none members are not offered a session). router.replace('/checkin') on success. Pending-resume filtered by purpose so renew and pay-session never resume each other.

## 5. notifications.tsx  (/notifications, modal)

1. Purpose: notification history list (Story 6.7). Entered from the Home bell (router.push('/notifications')). History-only; preference toggles live on Profile.
2. Data: header row (close X icon, title "Notifications"); then flat Card containing rows. Each row: IconChip (36pt, icon+tint per type), title (bold when unread, regular+muted when read), body (2 lines max, muted), timestamp (right, toLocaleString medium date + short time). Source: inline supabase.auth.getSession, getCurrentMember(userId) (services/progress), getNotificationHistory(memberId, limit 50) (services/notificationHistory). Type map N-01/N-02 schedule/warning, N-03 error/danger, N-04 payments/success, N-05 payments/danger, N-06 fitness-center/primary, N-07 event/primary, N-08 notifications-active/primary (N-01 to N-03 = expiry reminders, N-04/N-05 = payment ok/fail, N-06 = visit/ quiet-gym, N-07 = class reminder, N-08 = streak reminder). Title and body are server-stored text (not translated client-side; language depends on users.preferred_language sync).
3. Actions: close X -> router.back(); row tap -> mark as read only (optimistic, rolled back on failure). **Row tap does not navigate anywhere** (no deep link by type, e.g. N-04 does not open the receipt, N-01 does not open /renew). Try again link on error.
4. States: loading = ActivityIndicator (no skeleton); loadError = bordered box with red text + Try again (no session / no member / null result / exception); empty = single muted line "No notifications yet." (no icon, no illustration, no explanation of what will arrive, no push-permission hint); populated; unread/read visual distinction (bold vs muted; **no unread dot or badge**). Read-failure: silent rollback, no message. NOT handled: offline banner, pagination (hard limit 50, no load more), pull-to-refresh (none), mark-all-read, delete, grouping by day, live updates while open (no realtime), push-permission-denied notice, unread count in title.
5. Layout: SafeAreaView with all four edges, padding 24; no ScrollView and no FlatList (content is a plain View, **more than a screenful of rows will not scroll**: bug-class risk with 50 items). Container: Card variant flat wrapping rows with 1px border dividers (borderTopWidth 1, paddingTop 8, no bottom padding so row spacing is uneven). Dominant: the unread bold title; the 36pt IconChip is the only colour. Timestamp sits right of the text group, competing with 2-line body for width.
6. Hard-coded: #F87171 (error); chip hexes live in IconChip (#123321/#1F5C3A/#4ADE80 success, #3A2A12/#5C4420/#FBBF24 warning, #3A1414/#5C1F1F/#F87171 danger, #2E4568/#3F587F/#FFFFFF primary, #1E2530/#2E3846/#B0B8C4 neutral); icon size 22 literal; row minHeight 44; hitSlop Spacing.two. Strings via i18n (notifications.*, common.close, common.tryAgain). The notification title/body come from the server. Tab bar labels hard-coded English elsewhere.
7. RTL: close button is on the left of the header (row, close first then title) and would need to be at the start; row order IconChip | text | timestamp is a physical row and flips automatically only if I18nManager RTL is enabled (it is not); alignItems flex-start fine; no left/right literals; timestamp format via toLocaleString(i18n.language) so it follows locale; numerals not localised for Arabic.
8. Behaviour-critical: markNotificationRead updates read_at with a `.select('id')` row-count guard (zero-row update is not success); optimistic flip with rollback. Home's bell badge uses getUnreadNotificationCount (head-count query) and is refreshed on Home focus; there is no code here that refreshes it, so the badge only updates when Home regains focus. No push-notification-to-screen deep link anywhere (see section 2).

## 6. (tabs)/history/payment/[id].tsx  (/history/payment/:id)  - receipt

1. Purpose: read-only payment receipt (MA-14). Reached from Home recent activity row and from History > Payments row via router.push. No actions beyond back (AC: no refund action for members). Payment receipt is the ONLY receipt surface: renew/pay-session verified screens do not link to it.
2. Data (all in one Card, every line a default-16 "Label: value" ThemedText, order): Member name; Gym name; Plan line (registration fee label / "For: Paid session — {plan}" / "Plan: {plan or 'Plan unavailable'}"); Amount "{amount} {currency}"; Method (mtn_momo / orange_money / cash / bank_transfer / manual_momo via payments.methods.* else raw string); Date (medium, no time); Reference (provider_transaction_ref or "No reference"); Recorded by (actor name, gym name for GymOS support proxy, else "—"); for sessions: "Use by" date (unused, not yet covered) or "Used on" date (consumed); then Status (small, muted, last line). Sources: inline supabase.auth.getSession + members(id, gym_id, name) + gyms(name) + getPaymentReceipt(paymentId, memberId, gymId, memberName, gymName) (services/payments, which also queries members for actor, rpc get_gym_support_proxy_id, guest_sessions).
3. Actions: back arrow; Try again on load error. No share, no copy reference, no download/PDF/screenshot, no "contact gym", no retry-payment for failed.
4. States: loading spinner; loadError (single non-distinguished: no session, bad id, RLS-denied, deleted, voided, network) with red text + Try again; success. Status label shown as plain text with no colour (History list uses PAYMENT_STATUS_COLORS pills; receipt does not). Status values: pending, processing, verified, flagged (shown as "Flagged"; for session purpose flagged is relabelled "Failed" via payments.status.failed; **subscription/registration flagged payments still read "Flagged"** to the member). NOT handled: empty, offline-specific, voided receipt (filtered out as not found), refund/reversal, pull-to-refresh, receipt for a still-processing payment is not auto-refreshing (no polling).
5. Layout: SafeAreaView, padding 24, gap 8; Card holding 9-12 equal-weight lines, no ScrollView (long names or large font will clip). No hierarchy: amount, date and reference look identical to member name. Nothing visually dominant; resembles a debug dump rather than a receipt (no hero amount, no status pill, no divider, no logo, no gym branding).
6. Hard-coded: #F87171; "←"; label separators ": " concatenated in JSX (`{t('...Label')}: {value}`) and " — " in the session line (English punctuation, French requires a space before colon); "—" in unknownActor key. All visible strings via i18n. Currency raw `{amount} {currency}`. Date via toLocaleDateString(i18n.language, {dateStyle:'medium'}); no time shown (receipt has createdAt time available).
7. RTL: "Label: value" string concatenation with a hard-coded ": " is direction-fragile; the reference / amount / phone-like values have no bidi isolation; "←" literal; no left/right literals; "—" separator in session line.
8. Behaviour-critical: receipt is member-scoped (.eq member_id) and excludes voided payments; actor name resolution intentionally shows the gym name for GymOS support records (FR-195: never show a support person); a member must never see billing language about their gym. No deep link from push.

### 6b. Neighbouring screen: (tabs)/history/index.tsx (the list that opens the receipt; in the inventory but not in my brief)
Segmented Payments / Check-ins control (default Check-ins), FlatList with RefreshControl, pagination of 20, rows: date + amount (smallBold) on top, "{plan} · {method}" + status pill (PAYMENT_STATUS_COLORS: pending #FBBF24, processing #60A5FA, verified #4ADE80, flagged #F87171, with bg/border hexes) below. Same raw amount formatting, same #F87171 error.

## 7. suspended.tsx  (/suspended)

1. Purpose: neutral blocking screen when the member's gym is suspended/deactivated (Story 11.4). Replaces the whole navigator. Copy is verbatim from EXPERIENCE.md; FR-132: never mention billing/dunning.
2. Data: emoji "⏸️" (title type, fontSize 48), message `suspended.message` ("GymOS is temporarily unavailable for this gym. Please check back later."), "Log out" text button. Source: none (session flag isSuspended from useSession).
3. Actions: Log out -> Alert confirm (profile.logOutConfirmTitle, destructive Log out / Cancel) -> clears cached progress, celebrations, badges, shield notices, workout plan, then supabase.auth.signOut (error -> Alert profile.errorSaveFailed).
4. States: single static state. No refresh/check-again (unlike awaiting-registration): a member must kill/relaunch the app or wait for session refresh to leave; no loading, no offline, no contact-gym info.
5. Layout: centred column, SafeAreaView alignItems/justify center, padding 24, gap 8; emoji icon + subtitle message + plain default-text "Log out" (not a Button). Dominant: the emoji.
6. Hard-coded: the emoji literal "⏸️" (renders per-platform, off-brand), fontSize 48, no colours. Strings i18n.
7. RTL: textAlign 'center' only (neutral); no left/right.
8. Behaviour-critical: it is a Stack.Protected group exclusive of (tabs) and onboarding; the Log out is the only exit; must clear the same local caches as Profile logout.

## 8. awaiting-registration.tsx  (/awaiting-registration)

1. Purpose: neutral blocked state for a member whose registration fee is not settled by staff (Story 18.7). No payment option in the app, no billing language (FR-148, FR-155). Copy is [ASSUMPTION] pending a UX pass (flagged in the file).
2. Data: title "Registration not complete", message "Your registration isn't complete yet. Please contact your gym to finish it.", optional status note (stillAwaiting / refreshFailed, role alert), "Check again" link/spinner, "Log out". Source: useSession().refresh().
3. Actions: Check again -> refresh() (null = failed -> note refreshFailed; true = still awaiting -> note stillAwaiting; false = guard moves the member on automatically); Log out (same confirm-then-signOut as suspended).
4. States: idle; checking (ActivityIndicator replacing the link, label 'Checking…' as accessibilityLabel only, button disabled); stillAwaiting note; refreshFailed note. Not handled: no gym phone/contact action, no auto-poll (manual check only), no offline-specific copy beyond refreshFailed, no visual distinction of note severity (all small centred text).
5. Layout: centred column, gap 16, three text blocks + two text-only pressables; no Button, no Card, no icon. Dominant: the 26/32 title.
6. Hard-coded: none (no colours at all); all strings i18n; check-again and log-out are bare text (link type vs default) with no hit-area padding (touch target below 44pt risk).
7. RTL: textAlign center only; no left/right.
8. Behaviour-critical: Stack.Protected(showAwaiting) with suspended taking precedence; successful refresh unmounts the screen via the root guard; sign-out clears the same caches.

## 9. Observations for the redesign (facts, not recommendations)
- The two payment flows are near-copies of each other with a single linear phase machine idle > sending > pending > stillWaiting > verified | flagged. States that do not exist today: timeout/expired end-state, cancelled, declined-vs-insufficient-funds-vs-provider-error, offline-while-waiting, "payment taking long: check history", method choice (Mobile Money only; MTN vs Orange is not chosen by the member, provider is resolved server-side), receipt link on success, new expiry date on success, amount echo during waiting.
- The only cash fallback is wording inside error strings ("See front desk"); no tappable fallback.
- Failure copy is a single "This payment wasn't approved. You can try again." for every flagged cause.
- None of renew / pay-session / receipt / notifications uses a ScrollView, KeyboardAvoidingView, or pull-to-refresh.
- Screens use three different back affordances (text arrow "←" on renew/pay-session/receipt, X icon on notifications, none on suspended/awaiting).
- Amounts are never formatted (no separators, no FCFA/XAF label handling, no locale), and currency code comes straight from the plan row.
- Notification taps do nothing except mark read; no payload/route mapping exists; push permission is requested by the OS dialog immediately post-onboarding with no priming.
