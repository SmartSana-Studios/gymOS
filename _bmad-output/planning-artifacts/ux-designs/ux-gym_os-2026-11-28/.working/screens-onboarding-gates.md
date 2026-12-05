# Survey: onboarding flow + gate states (apps/mobile/src), 2026-11-28

Read-only code survey. Paths relative to /workspaces/gym_os/apps/mobile/src unless noted. No source edited.

## 0. Cross-cutting facts

### Routing / gate logic (app/_layout.tsx, hooks/use-session.tsx, app/onboarding/_layout.tsx)
- RootNavigator returns `null` (native splash stays) while `isLoading` (persisted session not yet read) or Barlow fonts not loaded.
- Four mutually exclusive `Stack.Protected` groups:
  - `isFullyOnboarded = session && isOnboarded && !isSuspended && !showAwaiting` -> (tabs) + modals.
  - `showSuspended = session && isSuspended` -> `suspended`.
  - `showAwaiting = session && isAwaitingRegistration && !isSuspended` -> `awaiting-registration`.
  - else (no session, or session with `members.onboarding_completed_at` null) -> `onboarding`.
- Precedence: suspended > awaiting-registration > onboarding > tabs.
- `use-session` signals:
  - isSuspended: JWT `gym_id` claim, then `gyms.status != 'active'`.
  - isAwaitingRegistration: current `members` row has `registration_fee_settled_at == null`.
  - isOnboarded: `members.onboarding_completed_at` set.
  - A transient lookup failure returns null and commits nothing (screens stay as they were).
- Race to flag: `verifyOtp` creates the session, `onAuthStateChange` triggers a refresh, and the guard can swap the whole `onboarding` group for `awaiting-registration` or `suspended` while `otp.tsx` is still awaiting its `users` lookup. A member with an unsettled fee therefore never sees profile, goal, experience or plan until staff settle the fee. The awaiting screen is the post-OTP landing for them.
- Onboarding stack (`onboarding/_layout.tsx`):
  - Declared order: language, phone, otp, lockout, profile, goal, experience, plan. There is no `index`, so `language` is the entry. `body-profile` is a file but is not declared in the Stack, so it renders with default options.
  - All headers hidden.
  - `lockout` has `gestureEnabled: false`.
  - A `SequencingGuard` (useEffect on pathname) `router.replace`s to the nearest missing prerequisite:
    - phone needs language.
    - otp and lockout need phone.
    - profile and goal need otpVerified.
    - experience needs goal.
    - plan needs experienceLevel.
  - There is no guard on body-profile.
- Step numbering shown to users is 4 steps: profile = 1, goal = 2, experience = 3, plan = 4. Language, phone, otp and body-profile are unnumbered.
- An existing member (users.display_name already set) skips profile after OTP and lands on goal, so the user sees "Step 2 of 4" first.
- Linear flow actually walked: language -> phone -> otp -> (profile) -> goal -> experience -> plan -> body-profile -> root guard flips to (tabs).
  - lockout is a branch off otp's resend.
  - Only `language -> phone`, `phone -> otp`, `goal -> experience`, `experience -> plan` and `plan -> body-profile` use `push`.
  - `otp -> profile/goal` and `otp -> lockout` use `replace`. `profile -> goal` uses `replace`.

### Onboarding progress persistence (lib/onboarding-context.tsx)
- `OnboardingProgressProvider` is plain `useState`: language, phone, otpVerified, goal, experienceLevel. NOTHING is persisted.
- Mounted inside `onboarding/_layout.tsx`, so it also resets whenever the group unmounts. That includes the gate swap to suspended or awaiting-registration.
- Profile form (name, photo) and the body-profile fields are screen-local state, also not persisted.
- Server-side writes mid-flow:
  - profile writes `users.display_name` and `photo_url` immediately.
  - plan "Confirm and start" writes `users.preferred_language`, then `members.goal`, `experience_level` and `onboarding_completed_at` (the gate flip).
  - body-profile writes `members.height_cm` and `starting_weight_kg`.
- Only the Supabase session (AsyncStorage) and the lockout hint (`gymos.onboarding.lockout`) survive an app kill.

### Kill-mid-flow behaviour (summary)
| Killed at | Relaunch result |
|---|---|
| language, phone, otp (pre-session) | back to language, no state kept |
| otp, session exists, profile not saved | session restored, `isOnboarded=false`, onboarding entry = language. Guard blocks profile and goal (`otpVerified` false). The member re-walks language -> phone -> a new OTP SMS (the existence check and `signInWithOtp` run again; costs one Twilio SMS) -> profile |
| profile saved, goal/experience unsaved | same re-walk. After the second OTP, `display_name` exists so the flow goes straight to goal. Goal and experience are lost (local only) |
| plan confirmed (onboarding_completed_at written), at body-profile | relaunch goes straight to (tabs); body-profile is skipped forever |
| lockout | `gymos.onboarding.lockout` hint (phone + lockedUntil) is read, then `check_otp_resend_allowed` resyncs. The app still opens on language, because the stack never restores. The member must tap through language -> phone, and lockout is not re-shown automatically |

### Where language is chosen and persisted
- Chosen: `onboarding/language.tsx`. A card tap calls `setLanguage(code)` (context), then `i18n.changeLanguage(code)` (runtime), then `router.push('/onboarding/phone')`. There is no confirm button.
- Initial `lng` and the pre-highlighted card come from `detectDeviceLocale()` (lib/i18n.ts, expo-localization first locale, `fr` else `en`). Supported locales: en and fr only (`MobileLocale`). There is NO Arabic or other RTL locale, and no `I18nManager` / `forceRTL` / `supportsRTL` anywhere in src or app.json.
- Persistence of the choice, by layer:
  1. i18next runtime only. It is NOT stored in AsyncStorage and NOT read back on boot. Every cold start sets `lng = device locale`.
  2. Context `language`, which is lost on kill.
  3. Server `users.preferred_language`, written in three places:
     - plan.tsx confirm: `language ?? i18n.language`.
     - `_layout.tsx` idle effect: `syncPreferredLanguage(userId, i18n.language, deps)` (lib/languageSync.ts). It runs once a session exists (right after OTP) and `isLoading` is false. It reads AsyncStorage key `gymos.preferredLanguageSynced.<userId>`; if that differs from the displayed language it UPDATEs `users.preferred_language` and then writes the key. Defaults are in lib/languageSyncDefaults.ts.
     - (tabs)/profile.tsx `handleLanguageChange`: optimistic `changeLanguage`, UPDATE, rollback on error, then `noteLanguageSynced`.
- Trap for the redesign: the app never reads `users.preferred_language` back into i18n. A member who picks FR on an EN-locale phone gets FR for the session only. After a cold start the UI is the device locale, and `languageSync` then overwrites the server value with the displayed (device) language. The persisted language is effectively the device locale unless the member re-picks in Profile.
- Language flip mid-onboarding that changes layout direction (hypothetical, since no RTL locale exists):
  - RN needs `I18nManager.forceRTL` plus an app reload (`Updates.reloadAsync`) to flip direction.
  - A reload remounts everything: the context is wiped (language/phone/otpVerified/goal null) and i18n returns to the device locale (nothing persisted).
  - A flip on the language screen costs nothing: the member is already at the entry, and the choice would have to be persisted first.
  - A flip after OTP loses the progress listed in the table above. They are re-routed to language -> phone -> OTP (new SMS).
  - So any direction-changing language must either be decided at the very first screen with an explicit persisted key (AsyncStorage) read before first render, or be avoided mid-flow.

### Shared components (all under components/ui, used by onboarding)
- Button: height 52, radius 26 pill, paddingHorizontal 24 (non-token numerics). Primary fills with the accent and picks a contrasting text colour via `getContrastTextColor`. Disabled = opacity 0.5. `loading` replaces the label with a spinner. It sits at normal flow height, not pinned to the bottom.
- ProgressSteps: row of 4 flex segments, height 4, radius 2, gap Spacing.one. Segment `i < currentStep` takes the accent, else `theme.border`. `flexDirection: 'row'` fills from the start edge, so it auto-mirrors under RTL.
- OtpInput: 6 boxes in a `flexDirection: 'row'` Animated.View, gap 8, 44x56, border 2, radius 8. A hidden 1x1 absolutely-positioned TextInput with `keyboardType="number-pad"`, `maxLength`, `autoFocus` drives it; each box shows `value[i]` and a tap on a box focuses the input. Filled box = accent border; empty = theme.border; background `theme.surface`. Shake = translateX 8/-8/8/0 at 50ms steps. NO `textContentType="oneTimeCode"`, NO `autoComplete="sms-otp"` / `autoComplete="one-time-code"`, NO Android SMS retriever hint. Autofill therefore relies on the iOS QuickType bar and paste, handled by the screen's `handleCodeChange` digit-filter plus slice to 6.
- PhoneInput (`countries="global"`): row = country-code button (shows `+<callingCode>` only, no flag) + national-number TextInput (`number-pad`, flex 1). Default country CM. The list is Sub-Saharan Africa only (`isTargetCountry`), with names from `constants/countryNames` in en/fr. A held value outside the list is added as an extra option. The component emits E.164 or null. The national number is digit-only. `autoFocus` is passed. There is no `textContentType="telephoneNumber"` and no `autoComplete="tel"`.
- CountryPickerModal: RN `Modal`, slide, `pageSheet`. Header row (title + MaterialIcons close), autofocused accent-less search `TextInput`, FlatList rows (flag emoji from regional indicators, name, `+code`, MaterialIcons `check` if selected). Search is accent- and apostrophe-folded and also matches the calling code. Empty state "noCountryFound" exists. Rows are `flexDirection: 'row'`, with the name taking `flex: 1`.
- Accent rule: `useGymAccentColor()` returns the context default `Brand.accent` (#E0971F) because onboarding never mounts `GymAccentColorProvider`. The Provider is only mounted for (tabs) and the plan modal. A restyle must keep onboarding screens, including the shared Button, ProgressSteps and OtpInput, on the platform accent and must NOT mount the gym provider here. Gate screens also use platform styling (no accent usage at all).
- Theme: `useTheme()` always returns `Colors.dark` (background #0A0F17, surface #141F30, surfaceElevated #1B2A41, border #26374F, text #F5F6F7, textSecondary #9AA5B1). The device colour scheme is ignored. app.json `userInterfaceStyle` is "automatic", but StatusBar is forced "light" and the nav theme DarkTheme.
- ThemedText: Barlow. `title` 40/46 800 uppercase; `subtitle` 26/32 700 uppercase, letter-spacing 0.5; `default` 16/24; `small` 14/20; `link` 14 (lineHeight 30). `linkPrimary` has a hard-coded #3c87f7 but is not used on these screens.
- Pattern in every onboarding screen: `ThemedView(flex:1) > SafeAreaView(flex:1, paddingHorizontal Spacing.four=24, gap)`. No ScrollView, no KeyboardAvoidingView, no explicit keyboard handling anywhere in the flow (no `keyboardShouldPersistTaps`, no `Platform` checks). Content is a plain top-down stack and the Continue button follows the content in flow rather than being pinned.
- The shared back control is a bare `Pressable` containing the text glyph `←` (U+2190), `accessibilityLabel` = t('common.back'), paddingVertical 8 only. There is no explicit hit area width and no icon component.

### Hard-coded values recurring across the flow
- Error colour `#F87171` in `StyleSheet` of phone, otp, profile, body-profile and plan (5 screens). Not a theme token. Error text is `type="small"` with no icon.
- Emoji and glyph literals used as UI: 🇬🇧 🇫🇷 (language), 🔒 (lockout), ⏸️ (suspended), `←` (all back buttons), `✓` (goal and experience selected state).
- No hard-coded English user-facing strings found in these screens. All copy goes through `t()`. The only literal user-facing text is the emoji/glyphs above. The heading keys `onboarding.language.headingEn`/`headingFr` are fixed-language strings stored as keys (both shown at once on purpose).
- Locale-file strings with possible redesign impact: plan.tsx's `{plan.price} {plan.currency} {t(perMonth)}` concatenates in JS (word order not translatable). The phone helper `+237 6 XX XX XX XX` is Cameroon-specific even though the picker is multi-country.
- Non-token numerics: font sizes 16, 24, 48; borders 1/2; hit areas via paddingVertical only; photo circle 80/40; OTP box 44x56; Button 52/26.

## 1. onboarding/language.tsx (MA-01)
1. Route `/onboarding/language`; first screen. Picks the app language by tapping a card.
2. Data: two stacked fixed headings (EN "Choose your language", FR "Choisissez votre langue"), two cards "🇬🇧 English" and "🇫🇷 Français". The card matching the device locale gets a 2px accent border (`preHighlighted` is computed once via `useState(() => detectDeviceLocale())`; a non-EN/FR device pre-highlights `en`, there is no "no highlight" case despite the EXPERIENCE.md comment). No validation.
3. Actions: tap a card -> `setLanguage`, `i18n.changeLanguage`, `router.push('/onboarding/phone')`. There is no back and no Continue (the card tap is the action). Kill: nothing persisted (see section 0).
4. States: none beyond the pre-highlight; no loading, no error. Highlight is not updated on press, because navigation is immediate.
5. Layout: SafeAreaView vertically centred (`justifyContent: 'center'`), gap 16, two centred headings (24/30) plus two full-width bordered cards (radius 8, padding 16, content centred). Dominant: the two headings; the cards are low-contrast outlines (border 1 theme.border).
6. Hard-coded: emoji flags; font 24/30 on headings (overrides `title` 40); no hex.
7. RTL: `textAlign: 'center'` and centred cards, so low risk. Headings are fixed EN and FR so neither is RTL. Emoji flags are direction-neutral. Nothing uses left/right.
8. Constraints: both languages shown at once, in their own language; `changeLanguage` before navigation so the next screen renders translated; the platform accent for the pre-highlight; no persistence beyond context, so any new "remember language" has to be added deliberately; SequencingGuard needs `language !== null` to enter phone.

## 2. onboarding/phone.tsx (MA-02)
1. Route `/onboarding/phone`. Collect an E.164 phone number and trigger an SMS OTP for registered members only.
2. Fields: back `←`, title (subtitle style) "Enter your phone number", subtitle "We'll send you a one-time verification code", PhoneInput (country button + national number), helper "+237 6 XX XX XX XX", inline error, Continue button. Validation: `phoneEntrySchema` from @gymos/types on the E.164 emitted by PhoneInput. The button is disabled while `phone` is null (an invalid or incomplete number emits null), so the invalid-format error only shows if the schema disagrees with libphonenumber.
3. Actions:
   - Back `router.back()` to language (the hardware back works too).
   - Country button opens the picker (select returns here).
   - Continue: parse, then RPC `phone_has_membership`, then `supabase.auth.signInWithOtp({phone})`, then `setPhone`, then `router.push('/onboarding/otp')`.
   - Pre-fills from context phone (e.g. returning via back from otp).
   - Kill: lost.
4. States: submitting (Button `loading`, disabled), `errorInvalidFormat`, `errorNotRegistered` ("Contact your gym to get an invite", the gym-invite dead end with no CTA), `errorNetwork` (RPC error, OTP send error, or a thrown exception, one shared generic message, so rate limits from Supabase/Twilio on `signInWithOtp` are also reported as "check your connection"). NOT handled: an offline pre-check (it only fails after the request), a distinct SMS rate-limit message, an unsupported country message (the picker is the only guard), error clearing on edit (the error stays until the next submit).
5. Layout: top-aligned stack, back arrow, title, subtitle, input row, helper, error, Continue below in flow (marginTop 16). Dominant: the title; the Continue pill uses the accent. No vertical centring and nothing pinned to the bottom, so the button rises with the content and the keyboard overlaps it (no KeyboardAvoidingView or scroll).
6. Hard-coded: `#F87171` error; `←`; no English literals.
7. RTL: the input row `flexDirection: 'row'` puts the country button on the start edge (flips in RTL, which is wrong for phone numbers, which stay LTR; the TextInput would also need `textAlign: 'left'`/`writingDirection: 'ltr'`). `←` will not mirror. The "+code" label and the number mix directions. The helper `+237 6 XX XX XX XX` has a leading `+` that bidi may reorder. The number-pad digits are Western Arabic only.
8. Constraints: the existence check must precede `signInWithOtp` (Twilio cost-abuse guard, Story 2.6 scope note #3); `autoFocus` raises the number pad immediately; PhoneInput contract (E.164 or null, defaults to CM, parses prefill for any country); Sub-Saharan Africa list rule (owner decision 2026-11-25); Continue disabled until valid.

## 3. onboarding/otp.tsx (MA-03)
1. Route `/onboarding/otp`. Verify a 6-digit SMS code; auto-submits on the sixth digit; resend with a 60s countdown.
2. Fields: back `←`, title "Enter the code", subtitle "Sent to +237 ***** XXXX" (the masked phone shows the country code and last 4, derived from libphonenumber, and the subtitle is hidden when `phone` is null), 6-box OtpInput, spinner while verifying, inline error, resend link ("Resend code (MM:SS)" countdown, then "Resend code").
3. Actions:
   - Back `router.back()` to phone.
   - Typing or pasting digits: digits only, sliced to 6. On the sixth digit and not already verifying, `verifyOtp({phone, token, type:'sms'})` is called.
     - On success it queries `users.display_name`. A DB error shows `errorNetwork` and does NOT set `otpVerified`; the session already exists.
     - Otherwise `setOtpVerified(true)` and `router.replace(display_name ? '/onboarding/goal' : '/onboarding/profile')`.
   - Resend (enabled at countdown 0): RPC `record_otp_resend` (server counts attempts). If `!allowed`, `router.replace('/onboarding/lockout', {lockedUntil})`; otherwise `signInWithOtp`, then the countdown resets to 60 and the code clears.
   - Kill: lost; the relaunch starts at language (see the table). The countdown is local, so it restarts from 60 on every mount of the screen (back and forward within a session resets it, so the visible countdown is not authoritative).
4. States: verifying (spinner and input `editable=false`), wrong code (`errorIncorrect`, the code clears, the shake animation plays), network failure (`errorNetwork`, clear + shake), lockout via resend. A failed resend shows the generic `errorNetwork`, and the code comment admits a failed send still burns one of the 3 resend attempts (no distinct message). NOT handled: verifyOtp rate limit or expired code (all collapse into "Incorrect code"), no offline state, no inline success state, no focus-return after a clear (the hidden input keeps focus), `resending` has no visible spinner (the link only turns grey). The lockout is triggered only from resend, never from wrong-code attempts.
5. Layout: top-aligned stack (gap 16). Dominant: the 6 accent-bordered boxes (44x56, subtitle-size digits); the resend link is `type="link"` at body size. There is no primary button (auto-submit).
6. Hard-coded: `#F87171` error, `textAlign: 'center'` on the error only (the title, subtitle and link are start-aligned), OTP box 44x56 / 2 / 8, shake amplitudes ±8, timing 50ms; `←`.
7. RTL: the OtpInput row is `flexDirection: 'row'`, so under RTL box 0 would sit on the RIGHT while the digits typed remain LTR; this must be forced LTR (`direction: 'ltr'`) or the order would reverse visually against the digit string. The shake is translateX and symmetric. The masked phone string ("+237 ***** 1234") needs an isolate/LTR mark in RTL. The countdown "MM:SS" sits inside translated copy.
8. Constraints: the 6-digit `handleCodeChange` filter (paste and autofill rely on it, and it reads the typed value as an argument to avoid the stale-state bug); the hidden TextInput pattern with `maxLength` and `number-pad`; `editable={!verifying}` blocks double-submit; no `oneTimeCode` or `sms-otp` autofill hints exist today, so add them if autofill is wanted, and keep the hidden input as the single focus target; the `otpVerified` flag the SequencingGuard needs; resend re-entrancy guard; `router.replace` after success (otp is not reachable via back).

## 4. onboarding/lockout.tsx (MA-04)
1. Route `/onboarding/lockout?lockedUntil=<ISO>`. Blocks "too many attempts" for 5 minutes.
2. Content (centred): 🔒 (48), title "Too many attempts", explanation "Wait 5 minutes, then try again. Contact your gym if you need help sooner.", countdown "Try again in MM:SS" (hidden once expired), "Try again" Button (disabled until expired).
3. Actions: Try again -> `router.replace('/onboarding/phone')`. No back button, iOS swipe disabled (`gestureEnabled: false`), and Android hardware back is swallowed by a `BackHandler` that returns true. The countdown is derived from `lockedUntil - Date.now()` on each 1s tick (it survives backgrounding). On mount: reads the persisted hint (key `gymos.onboarding.lockout`) when there is no context phone, and calls RPC `check_otp_resend_allowed` to resync (a null `locked_until` clears it). The hint is cleared on expiry. Kill: the hint survives but the stack restarts at language, so the member is not returned here (see section 0). SequencingGuard needs `phone` in context to even allow this route; after a cold start, the guard bounces to language or phone.
4. States: locked (countdown), expired (button enabled, countdown hidden), resync in flight (no UI), missing/invalid `lockedUntil` (`remainingSeconds` 0 and `lockedUntil` null: `expired` is false, so the button stays disabled with no countdown, a possible dead end if the resync RPC fails or returns nothing). NOT handled: RPC failure (a `.then` with no catch), an offline indicator, and a "contact gym" action (copy only).
5. Layout: fully centred column (`alignItems: 'center'`, `justifyContent: 'center'`); a 48 emoji, a subtitle heading, secondary-colour explanation, plain-text countdown (no emphasis), and a full-width pill at the bottom of the centred group. Dominant: the emoji and heading; the countdown is the same weight as body copy.
6. Hard-coded: 🔒 emoji at 48; no hex.
7. RTL: everything is centred or `textAlign: 'center'`; the "MM:SS" digits stay LTR. Low risk. The back handler has no directional issue.
8. Constraints: back must stay disabled (EXPERIENCE.md MA-04, both iOS and Android); the server `locked_until` is the source of truth; the countdown must use wall-clock elapsed time, not a decrementing counter; keep clearing the hint on expiry.

## 5. onboarding/profile.tsx (MA-05)
1. Route `/onboarding/profile` (new accounts only). Sets name and optional photo; writes `users.display_name` and `photo_url`, never `members.*`.
2. Fields in order: back `←`, "Step 1 of 4" text, ProgressSteps (1/4), title "Set up your profile", an 80x80 circular photo picker (placeholder text "Add photo (optional)", or the chosen image), a "Remove" link when a photo is set, label "Full name", name TextInput (`autoCapitalize="words"`, no placeholder text, fontSize 16), inline error, Continue. Validation: trimmed name non-empty (the button is disabled otherwise), at most 100 characters (checked on submit and shown as `errorNameTooLong`; there is no `maxLength` on the input), then `profileSetupSchema.safeParse` (a failure shows `errorSaveFailed`). The photo is at most 5 MB, enforced in `pickPhoto`.
3. Actions:
   - Back `router.back()` goes to phone, because OTP used `replace` to reach this screen. With a live session and `otpVerified` true, the member can re-enter a number, which restarts OTP.
   - The photo circle opens the native picker via `openPhotoPicker`: iOS `ActionSheetIOS`, Android `Alert` ("Take Photo", "Choose from Library", Cancel). Permissions are requested at pick time.
   - Continue: `getSession`, upload the photo (`uploadPhoto`), schema parse, UPDATE `users`, then `router.replace('/onboarding/goal')`.
   - Kill: name and photo lost (not saved until Continue).
4. States: submitting (Button loading), `errorPhotoPermissionDenied` (no "open Settings" action), `errorPhotoTooLarge`, `errorPhotoUploadFailed`, `errorNameTooLong`, `errorSaveFailed` (no session, schema fail, update error, thrown). All errors use one shared inline slot. NOT handled: field-level error styling (the input border does not change), the name error clears only on the next action, an offline state, picker loading feedback, remove-photo does not clear the error, no photo-upload progress indicator, and no existing-photo/`display_name` prefill.
5. Layout: top-aligned list (gap 8): step text, 4-segment bar, subtitle title, centred 80px circle, form field, error, button. Dominant: the title and the circle; the accent appears only on the bar and the Continue button. The photo circle is `surfaceElevated` (#1B2A41) with small text.
6. Hard-coded: `#F87171`; photo circle 80/80/40; input fontSize 16; `←`.
7. RTL: "Step 1 of 4" (a translated string with a numeral) and the progress bar are start-aligned; the bar fills from the start edge so it mirrors. The name input has no `textAlign`, so it follows the system direction (OK for names). The `←` glyph does not mirror.
8. Constraints: write to `users`, not `members`; the photo permission and size rules in `lib/photo-upload.ts` (shared with Profile); the iOS `ActionSheetIOS` vs Alert split (a documented crash/watchdog fix, so keep it); `autoCapitalize="words"`; Continue is disabled with an empty name (a name is required even though the photo is optional).

## 6. onboarding/goal.tsx (MA-06)
1. Route `/onboarding/goal`. Single-choice goal (4 options). Local state only.
2. Fields: back `←`, "Step 2 of 4", ProgressSteps (2/4), title "What's your goal?", subtitle "Your coach will use this to personalise your sessions.", 4 option cards in fixed order (Lose Weight, Build Muscle, Improve Fitness, General Wellness), then Continue. Selection: tapping a card selects and shows a 2px accent border plus a trailing `✓` text glyph; `accessibilityState.selected` is set. A card tap does not deselect. Continue is disabled until a goal is set.
3. Actions: back `router.back()` (to profile for new accounts, else phone, with an existing display_name the stack is [language, phone, goal]); Continue `router.push('/onboarding/experience')`. Kill: lost (the goal lives only in context).
4. States: selected or not; the only state with no error path. NOT handled: nothing can fail on this screen, but there is no "skip" and no "other" option.
5. Layout: top-aligned list. Cards are `flexDirection: 'row'`, `justifyContent: 'space-between'`, radius 8, padding 16, with the label on the start edge and `✓` on the end edge. Dominant: the cards; the selected state is a 1px-to-2px border change, which is subtle (no fill, so there is a small layout shift when the width goes 1 -> 2). Cards have no icons or descriptions.
6. Hard-coded: `✓`, `←`; no hex (the accent is derived from the hook); 16 (Spacing.three) is tokenised.
7. RTL: the `✓` sits on the end edge via `space-between` (mirrors correctly). The option labels are start-aligned. The `←` does not mirror. The progress bar mirrors. The card order is vertical, so there is no horizontal order risk.
8. Constraints: the option VALUES (`lose_weight`, `build_muscle`, `improve_fitness`, `general_wellness`) and the fixed order of EXPERIENCE.md MA-06; `MemberGoalInput` type; the accent from `useGymAccentColor` (platform accent, no gym provider); nothing is written until plan confirm.

## 7. onboarding/experience.tsx (MA-07)
1. Route `/onboarding/experience`. Single-choice experience level (3 options). Identical pattern and code shape to goal.
2. Fields: back `←`, "Step 3 of 4", ProgressSteps (3/4), title "What's your experience level?", subtitle (the same sentence as goal), cards Beginner / Intermediate / Advanced, Continue (disabled until selected).
3. Actions: back `router.back()` to goal; Continue `router.push('/onboarding/plan')`. Kill: lost.
4. States, 5. layout, 6. hard-coded, 7. RTL: identical to goal (section 6). Note the subtitle repeats the goal subtitle verbatim, and the options carry no descriptions of what each level means.
8. Constraints: option values `beginner`, `intermediate`, `advanced` (`ExperienceLevelInput`); the plan screen's guard requires `experienceLevel !== null`.

## 8. onboarding/plan.tsx (MA-08)
1. Route `/onboarding/plan`. Review of the gym-assigned plan, then "Confirm and start", which completes onboarding.
2. Fields: back `←`, "Step 4 of 4", ProgressSteps (4/4), title "Your membership plan", a Card with plan name (subtitle), duration (days, or "No fixed duration" for pay-per-session or null), "{{price}} {{currency}} / month|year" (the suffix is `/ year` only for annual, everything else `/ month`), "Active from: {{date}}", "Expires: {{date}}" (or "No expiry"), a note "This plan was set by your gym. Contact them to make changes.", the Confirm button, an inline submit error below the button. Dates use the member's i18n language through `toLocaleDateString` (built from local Y/M/D to avoid the UTC day shift). The price is a raw number with no formatting or grouping (XAF/XOF with no thousands separator).
3. Actions: back `router.back()` to experience; "Try again" in the error cards reloads (`loadPlan`); Confirm: `getSession`, UPDATE `users.preferred_language` (`language ?? i18n.language`), then UPDATE `members` (goal, experience_level, `onboarding_completed_at`), each guarded by a zero-row check, then `router.push('/onboarding/body-profile')`. The write of `onboarding_completed_at` is what flips the root gate: the guard excludes the `onboarding` group once `refreshSession` runs on body-profile's Skip/Save, which is why navigation here is a plain push. Kill after success: relaunch lands in (tabs) (body-profile skipped).
4. States: loading (spinner), `loadError` (card + retry), `noPlanAssigned` (card; its "Try again" retries a query that cannot succeed until the gym assigns a plan, so the member is stuck with no sign-out path), loaded, submitting (Button loading), `submitError` (a text line below the button, with no retry button; tapping Confirm again is the retry). Confirm is disabled while loading or with no plan, goal or experience. NOT handled: offline detection, a sign-out or help action on a dead-end load error, the 2 sequential writes can leave `preferred_language` written but the member not completed (by design), the plan card has no empty-plan illustration.
5. Layout: top-aligned list: step text, bar, title, Card, note, button, error. Dominant: the plan card (surface fill via `Card`); the plan name is subtitle-size uppercase. The details are 4 same-weight body lines with no labels or hierarchy. The button follows the note in flow.
6. Hard-coded: `#F87171`; the `{price} {currency}` JS concatenation (word order not translatable); `←`.
7. RTL: the price + currency + suffix string mixes digits and Latin currency codes with translated text, so it needs bidi isolation; dates via `toLocaleDateString(i18n.language)` follow the locale; the progress bar mirrors; `←` does not.
8. Constraints: the sequenced writes (`preferred_language` first, `onboarding_completed_at` LAST); the zero-row guards; `router.push` (not replace) to body-profile; never call `refreshSession` here (races the root guard, see the long comment); the current-member tie-break query (most recent non-deactivated member).

## 9. onboarding/body-profile.tsx (no MA id; optional step)
1. Route `/onboarding/body-profile`. Optional height and starting weight; ALSO reachable from Profile with `?from=profile`. Reached after plan confirm. Not part of the numbered 4 steps.
2. Fields: title "Your body profile", subtitle "Optional — helps your coach personalise your plan. You can skip this and add it later.", labelled inputs "Height (cm)" and "Starting weight (kg)" (`decimal-pad`), a link "Log your first progress entry" (opens `LogEntrySheet`), inline error, Save button, "Skip" link. Both fields are optional. Validation: `bodyProfileSchema` after trimming (empty becomes null). A failure shows `errorInvalidInput`. There is no inline range hint.
3. Actions:
   - Save: `getSession`, `getCurrentMember`, schema parse, UPDATE `members` (with a zero-row check), then `goHome`.
   - Skip: `goHome` directly.
   - `goHome`: `from=profile` leads to `router.back()`. Otherwise `supabase.auth.refreshSession()` and wait for the shared `isOnboarded` to flip. The root `Stack.Protected` then swaps to (tabs) by itself. There is no imperative navigation across the boundary.
   - The log-entry link opens the `LogEntrySheet` modal.
   - No back button and no progress indicator. Hardware or iOS back-swipe would return to plan (the stack allows it, with no `gestureEnabled: false`).
   - Kill: the fields are lost. If killed before `refreshSession` completes, the next launch is (tabs), since `onboarding_completed_at` was written at plan confirm.
4. States: saving (Button loading), `errorSaveFailed`, `errorInvalidInput`, `redirecting` (a full-screen centred spinner), `redirectTimedOut` after 8s (message + "Try again" link), and `refreshSession` rejection (back to the form with an error). NOT handled: a visible offline state, unit toggle (cm/kg only; the parser takes `decimal-pad`, so a comma decimal separator on French keyboards may be rejected by the schema, unverified), no validation until Save.
5. Layout: top-aligned (gap 16) with NO back arrow and NO ProgressSteps (inconsistent with the sibling screens). Dominant: the title; Save is a full-width pill with Skip as a plain link under it, so the escape hatch is visually quiet.
6. Hard-coded: `#F87171`; `fontSize: 16`; no English literals (the keys are under `progress.bodyProfile`, not `onboarding`).
7. RTL: numeric inputs are LTR digits; the labels follow the system direction; the input text alignment follows the system, so decimals in RTL need explicit LTR handling. Low structural risk (no left/right usage).
8. Constraints: the `isOnboarded` wait (see the long comment: racing it crashes (tabs) screens that need providers); `OfflineSyncProvider` hoisted to root because `LogEntrySheet` needs `useOfflineSync` here; the `?from=profile` dual-use; `getCurrentMember` scoping (multi-gym members); the zero-row guard.

## 10. suspended.tsx (gate)
1. Route `/suspended`; shown when `session && isSuspended` (the member's gym is suspended or deactivated). It replaces the entire app; the member has no navigation.
2. Content (centred): ⏸️ (48), message "GymOS is temporarily unavailable for this gym. Please check back later." (subtitle style, so uppercase 26px, and it is long copy), a plain "Log out" text link. Copy is verbatim from EXPERIENCE.md; no billing language by design (FR-132); do not paraphrase.
3. Actions: Log out opens `Alert.alert(logOutConfirmTitle, undefined, [Log out (destructive), Cancel])`. On confirm it clears the progress, shown-celebration, badges, shield-notice and workout-plan caches, then `supabase.auth.signOut()`; a failure shows `Alert(profile.errorSaveFailed)`. After sign-out the guard drops to onboarding (language). There is no refresh or "check again" action: a member must kill and relaunch (or wait for an auth event) to see the gym reactivated. The screen has no AppState listener (unlike awaiting-registration).
4. States: only the static state. NOT handled: a gym contact, a retry or check-again, a loading state during sign-out, and the offline case. There is no differentiation between suspended and deactivated.
5. Layout: centred column, emoji + heading + one text link. Dominant: the emoji and the uppercase message; the logout link is body text with no button affordance.
6. Hard-coded: ⏸️; no hex; font 48.
7. RTL: all centred; low risk. The subtitle uppercase transform is ineffective in Arabic but harmless.
8. Constraints: no billing or dunning language; log out must clear all the member caches before `signOut` (account-switching hygiene); the mutual exclusivity with the other groups comes from `_layout`.

## 11. awaiting-registration.tsx (gate, Story 18.7)
1. Route `/awaiting-registration`; shown when `session && isAwaitingRegistration && !isSuspended` (a fee gym where staff have not settled the registration fee). The post-OTP landing for these members, so they are blocked before profile, goal, experience and plan (see section 0).
2. Content (centred): title "Registration not complete" (subtitle), message "Your registration isn't complete yet. Please contact your gym to finish it.", an optional note line (`accessibilityRole="alert"`: "Your registration is still not complete." or "Couldn't check right now. Please try again."), a "Check again" link (replaced by a spinner while checking), a "Log out" text link. The copy is marked `[ASSUMPTION]` in the source pending a UX pass (FR-155).
3. Actions: Check again calls `useSession().refresh()`, which re-runs the claims, gym and members lookups. It resolves to whether the member is still awaiting (null = failed). If settled, the root guard moves the member on and this screen unmounts. A foreground transition also triggers `refresh()` automatically (an AppState listener in use-session while awaiting). Log out is the same confirm-then-signOut as suspended (duplicated code). Never shows a payment option (FR-148, FR-155). The member's onboarding progress is not kept (the provider unmounts), but nothing was entered before the gate for a new member.
4. States: idle, checking (spinner with `accessibilityLabel`), `stillAwaiting`, `refreshFailed`. NOT handled: no gym name or gym contact shown (the member is told to "contact your gym" with no phone or address), no last-checked time, no offline-specific copy beyond refreshFailed, and the `note` does not clear on a foreground refresh.
5. Layout: centred column (gap 16): heading, message, optional note, two text links. Dominant: the uppercase title; both actions are links of similar weight (Check again is `type="link"`, Log out is `default`), so the primary action has no button affordance. No emoji or illustration, unlike the other gates.
6. Hard-coded: none (no hex and no glyph). The copy keys are `awaitingRegistration.*`.
7. RTL: all centred, low risk.
8. Constraints: no payment CTA or billing language (FR-148, FR-155); `refresh()` semantics (true = still awaiting, false = settled, null = failed) and the AppState foreground refresh; the suspended-over-awaiting precedence; the same cache-clearing log-out.
