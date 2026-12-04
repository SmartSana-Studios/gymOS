import { parsePhoneNumberFromString } from 'libphonenumber-js';

import { formatCountdown } from '@/lib/localeFormat';
import { spokenCountdown, type SpokenTranslate } from '@/lib/spoken';
import type { InputFlags } from '@/lib/ui/inputSpec';

/**
 * Story 37.3 (UX-DR50, UX-DR103, UX-DR105, UX-DR109, UX-DR143; EXPERIENCE MA-03, DESIGN "Input" OTP paragraph): what the code screen shows, as plain functions. The verification
 * itself (`verifyOtp`, the user lookup, the resend and its guard, the lockout redirect, the countdown, the digit filter) stays in `app/onboarding/otp.tsx` as the same text;
 * only what is drawn and which cue plays are decided here, so a test can reach them. Pure apart from `maskPhone`, which parses with `libphonenumber-js`.
 */

// ---------------------------------------------------------------------------------------------------------------------------------------------
// The masked phone line (moved unchanged from the screen)
// ---------------------------------------------------------------------------------------------------------------------------------------------

// Cameroon's own "+237" is 4 chars -- the only fallback length this app ever
// had before Story 16.2, kept as the fallback for the (should-be-unreachable)
// case where `phone` somehow fails to parse here, since it already passed
// E.164 validation upstream (phone.tsx/phoneEntrySchema) before reaching this
// screen.
const FALLBACK_COUNTRY_CODE_LENGTH = 4;

export function maskPhone(phone: string): string {
  // "Sent to +237 ***** XXXX" (country code + last 4 digits shown, rest
  // masked) -- EXPERIENCE.md MA-03. Country code must stay visible: masking
  // it too (as an earlier version of this function did) contradicted both
  // locale files' own helper text ("+237 6 XX XX XX XX") and this
  // function's own original comment (Review finding, 2026-07-17). Works on
  // the raw E.164 digit string, not a formatted display value (this app has
  // no phone formatting library).
  //
  // Story 16.2: the country-code length can no longer be hardcoded to 4 --
  // that assumed every number was Cameroon's "+237". Derived per-number from
  // its actual parsed calling code (`+1` is 2 chars, `+33`/`+254` are 3-4),
  // falling back to the old constant only if parsing unexpectedly fails.
  const parsedCallingCodeLength = parsePhoneNumberFromString(phone)?.countryCallingCode.length;
  // +1 for the leading "+" itself, which isn't part of countryCallingCode.
  const countryCodeLength = parsedCallingCodeLength !== undefined ? parsedCallingCodeLength + 1 : FALLBACK_COUNTRY_CODE_LENGTH;
  const visibleStart = phone.slice(0, countryCodeLength);
  const visibleEnd = phone.slice(-4);
  const masked = phone.slice(countryCodeLength, -4).replace(/\d/g, '*');
  return `${visibleStart}${masked}${visibleEnd}`;
}

/** What a screen reader says for the masked line: the asterisks are read one by one, so it hears the last four digits instead. */
export function phoneLastDigits(phone: string): string {
  return phone.slice(-4);
}

// ---------------------------------------------------------------------------------------------------------------------------------------------
// The boxes
// ---------------------------------------------------------------------------------------------------------------------------------------------

/** Below this window width the boxes are 40 wide (six boxes and five gaps are then 280, the usable width at 320). */
export const OTP_COMPACT_WIDTH = 360;
export const OTP_BOX_WIDTH = 44;
export const OTP_BOX_WIDTH_COMPACT = 40;
export const OTP_BOX_HEIGHT = 56;
export const OTP_BOX_GAP = 8;

export interface OtpBoxMetrics {
  readonly boxWidth: number;
  readonly boxHeight: number;
  readonly gap: number;
  /** The whole row: `length` boxes and `length - 1` gaps. */
  readonly rowWidth: number;
}

const METRICS_CACHE = new Map<string, OtpBoxMetrics>();

/** UX-DR50: 44 by 56 with a gap of 8 (304 for six), 40 wide under 360 pt of window width (280). The row is always laid out left to right. */
export function otpBoxMetrics(windowWidth: number, length = 6): OtpBoxMetrics {
  const boxWidth = windowWidth < OTP_COMPACT_WIDTH ? OTP_BOX_WIDTH_COMPACT : OTP_BOX_WIDTH;
  const key = `${boxWidth}:${length}`;
  const cached = METRICS_CACHE.get(key);
  if (cached) return cached;
  const metrics = Object.freeze({ boxWidth, boxHeight: OTP_BOX_HEIGHT, gap: OTP_BOX_GAP, rowWidth: length * boxWidth + (length - 1) * OTP_BOX_GAP });
  METRICS_CACHE.set(key, metrics);
  return metrics;
}

export type OtpBoxState = 'empty' | 'filled' | 'invalid' | 'disabled';

export interface OtpBoxFlags {
  /** The code field is not editable (a verification is running). */
  readonly disabled: boolean;
  /** A wrong code is showing and nothing has been typed since. */
  readonly invalid: boolean;
}

/** One box's look. Disabled wins (a verification is running), then invalid (a wrong code with nothing typed yet), then filled (the 2-pt accent selection border), then empty. */
export function otpBoxState(index: number, filledCount: number, { disabled, invalid }: OtpBoxFlags): OtpBoxState {
  if (disabled) return 'disabled';
  if (invalid) return 'invalid';
  return index < filledCount ? 'filled' : 'empty';
}

/** The shared `input` states each box look is drawn from: filled is the input's accent-border state (the selection border), the rest are the same as the field. */
export const OTP_BOX_INPUT_FLAGS: Readonly<Record<OtpBoxState, InputFlags>> = Object.freeze({
  empty: Object.freeze({ focused: false, filled: false, error: false, disabled: false }),
  filled: Object.freeze({ focused: true, filled: true, error: false, disabled: false }),
  invalid: Object.freeze({ focused: false, filled: false, error: true, disabled: false }),
  disabled: Object.freeze({ focused: false, filled: true, error: false, disabled: true }),
});

/** The box that carries the focus ring while the hidden input is focused: the next empty one, or the last one once the code is full. */
export function otpActiveBox(filledCount: number, length: number): number {
  return Math.min(Math.max(0, filledCount), length - 1);
}

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Failures and feedback
// ---------------------------------------------------------------------------------------------------------------------------------------------

export type OtpErrorKind = 'incorrect' | 'network' | 'offline';

export type OtpErrorTone = 'danger' | 'warning';

export const OTP_ERROR_KEYS: Readonly<Record<OtpErrorKind, string>> = Object.freeze({
  incorrect: 'onboarding.otp.errorIncorrect',
  network: 'onboarding.otp.errorNetwork',
  offline: 'onboarding.otp.errorOffline',
});

/** UX-DR7: the danger tone is for the member's own mistake, a wrong code, and nothing else on the screen; a failed network call is not their mistake, so it is warning. */
export function otpErrorTone(kind: OtpErrorKind): OtpErrorTone {
  return kind === 'incorrect' ? 'danger' : 'warning';
}

/** A failed network call: the offline line when the connectivity flag is false at the moment it fails, the shared network sentence otherwise. */
export function otpFailureKind(isConnected: boolean): OtpErrorKind {
  return isConnected ? 'network' : 'offline';
}

export interface WrongCodeFeedback {
  /** The 200 ms shake. */
  readonly shake: boolean;
  /** The Warning haptic (UX-DR105, an `[ASSUMPTION]`). */
  readonly haptic: boolean;
}

const FEEDBACK = Object.freeze({
  full: Object.freeze({ shake: true, haptic: true }),
  reduced: Object.freeze({ shake: false, haptic: true }),
});

/** UX-DR103: under Reduce Motion the shake is not played and the static line carries the failure; the haptic is played either way, so the failure still has a cue that is not visual. */
export function wrongCodeFeedback(reduceMotion: boolean): WrongCodeFeedback {
  return reduceMotion ? FEEDBACK.reduced : FEEDBACK.full;
}

// ---------------------------------------------------------------------------------------------------------------------------------------------
// After a correct code
// ---------------------------------------------------------------------------------------------------------------------------------------------

/** The sign-up step a correct code leads to when the member still has sign-up to do. */
export type SignUpStep = '/onboarding/goal' | '/onboarding/profile';

/** The step to open now, from the one held since the code was accepted and the account state in force: none for a member whose sign-up is finished, whose gym is suspended or
 * whose registration is awaited, because the root guards take them out of onboarding. A state that could not be read leaves all three false, so the step opens. */
export function signUpStepToOpen(held: SignUpStep | null, account: { isOnboarded: boolean; isSuspended: boolean; isAwaitingRegistration: boolean }): SignUpStep | null {
  return account.isOnboarded || account.isSuspended || account.isAwaitingRegistration ? null : held;
}

// ---------------------------------------------------------------------------------------------------------------------------------------------
// The resend row
// ---------------------------------------------------------------------------------------------------------------------------------------------

/** "0:42": whole minutes, a colon and two-digit seconds (the shared formatter; never the old "00:42"). */
export function resendCountdownText(seconds: number): string {
  return formatCountdown(seconds);
}

/** The countdown line shows only while the seconds run; at zero the button stands alone. */
export function resendLineVisible(seconds: number): boolean {
  return seconds > 0;
}

// ---------------------------------------------------------------------------------------------------------------------------------------------
// The lockout screen (Story 37.4, MA-04)
// ---------------------------------------------------------------------------------------------------------------------------------------------

/** MA-04: the centred block's vertical centre is at 40% of the free height, so the region it is centred in is 80% of it. */
export const LOCKOUT_REGION_SHARE = 0.8;

/** "04:59": two-digit minutes and seconds (the old screen's `formatCountdown`, moved unchanged: the same arithmetic, so a clamped negative shows "00:00"). */
export function lockoutCountdownText(totalSeconds: number): string {
  const clamped = Math.max(0, totalSeconds);
  const m = Math.floor(clamped / 60).toString().padStart(2, '0');
  const s = (clamped % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

/** UX-DR159: what a screen reader says for the numeral ("4 minutes 59 seconds"), the shared spoken form so it exists once. */
export function lockoutSpokenCountdown(t: SpokenTranslate, totalSeconds: number): string {
  return spokenCountdown(t, totalSeconds);
}

export type LockoutAnnouncement = 'start' | 'expired' | 'none';

/**
 * UX-DR159: the lockout is announced exactly twice, once when it starts and once when it expires, and never per second. A start is the first moment a lock exists with seconds
 * left; an expiry is only the end of a lock whose start was announced, so a lock that was already over on arrival, the first frame (zero seconds before the first tick) and a
 * resync that finds no lock say nothing.
 */
export function lockoutAnnouncement(startAnnounced: boolean, remainingSeconds: number, hasLock: boolean): LockoutAnnouncement {
  if (!hasLock) return 'none';
  if (!startAnnounced) return remainingSeconds > 0 ? 'start' : 'none';
  return remainingSeconds <= 0 ? 'expired' : 'none';
}

/** The free height: the window less the top and bottom safe areas, never below 0 (a non-finite input counts as 0). */
export function lockoutFreeHeight(windowHeight: number, topInset: number, bottomInset: number): number {
  const free = (Number.isFinite(windowHeight) ? windowHeight : 0) - (Number.isFinite(topInset) ? topInset : 0) - (Number.isFinite(bottomInset) ? bottomInset : 0);
  return Math.max(0, free);
}

/** The height of the region the lockout block is centred in: 80% of the free height, so the block's centre is at 40%. Used as a minimum, so a tall block (a large font) grows it and the screen scrolls. */
export function lockoutRegionHeight(windowHeight: number, topInset: number, bottomInset: number): number {
  return Math.round(lockoutFreeHeight(windowHeight, topInset, bottomInset) * LOCKOUT_REGION_SHARE);
}
