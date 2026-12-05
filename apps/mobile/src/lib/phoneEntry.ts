/**
 * Story 37.1 (UX-DR51, UX-DR99, EXPERIENCE "Validation timing"): the outcomes MA-02 can show under the phone field, as data. The flow in `phone.tsx` is frozen; only what it
 * shows changed, so each failure point sets one of these kinds and the screen draws the line. The invalid format and a number nobody registered are the member's to fix, so they
 * are danger (the field's border turns with them); a failed send is not their mistake, so it is warning, never red, and when the phone knows it is offline it says that instead.
 */

export type PhoneErrorKind = 'invalid' | 'notRegistered' | 'network' | 'offline';

export type PhoneErrorTone = 'danger' | 'warning';

export const PHONE_ERROR_KEYS: Readonly<Record<PhoneErrorKind, string>> = Object.freeze({
  invalid: 'onboarding.phone.errorInvalidFormat',
  notRegistered: 'onboarding.phone.errorNotRegistered',
  network: 'onboarding.phone.errorNetwork',
  offline: 'onboarding.phone.errorOffline',
});

export function phoneErrorTone(kind: PhoneErrorKind): PhoneErrorTone {
  return kind === 'invalid' || kind === 'notRegistered' ? 'danger' : 'warning';
}

/** A failed send: the offline line when the connectivity flag says the phone is offline at that moment, the shared network sentence otherwise. */
export function sendFailureKind(isConnected: boolean): PhoneErrorKind {
  return isConnected ? 'network' : 'offline';
}

/** The field shows its danger border for a danger error only (a warning line sits under a field that is fine). */
export function phoneFieldInvalid(kind: PhoneErrorKind | null): boolean {
  return kind !== null && phoneErrorTone(kind) === 'danger';
}

/** The blur rule (validated when it loses focus after it has been edited, never per keystroke): an invalid-format error shows when the field was edited, is not empty, and does
 * not hold a valid number. An empty field says nothing (the label already says what is needed). */
export function showInvalidOnBlur(edited: boolean, fieldEmpty: boolean, phone: string | null): boolean {
  return edited && !fieldEmpty && phone === null;
}

/** The edit rule: an edit that leaves a valid number clears whichever error shows; an edit that leaves it invalid keeps the error as it is. */
export function errorAfterEdit(current: PhoneErrorKind | null, phone: string | null): PhoneErrorKind | null {
  return phone === null ? current : null;
}
