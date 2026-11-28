/**
 * Story 32.9 (UX-DR51; EXPERIENCE.md Interaction Primitives, "Validation
 * timing"): the one rule for when a form field shows an error, as a pure state
 * machine, so every screen that adopts it behaves the same.
 *
 * - A field is validated when it loses focus after it has been edited, and when
 *   the form is submitted. Never per keystroke.
 * - The error stays until an edit makes the value valid; more typing that is
 *   still invalid leaves the same message in place (so a screen reader is not
 *   told again for every key).
 * - Submit is disabled only while a required field is empty (the label already
 *   says what is needed) or, where the only rule is "at least one value", while
 *   none is present, with a persistent helper line that says so. Once a value
 *   has been entered the button is enabled; a submit with an invalid field does
 *   not go through: it hands back the first invalid field to focus and its
 *   message to announce.
 *
 * No React, no react-native: a screen keeps a `FormState` in `useState` and
 * replaces it with what these functions return. A rule's `validate` returns the
 * message to show (already translated by the caller) or null when the value is
 * fine; it is only called on a non-empty value, because an empty required field
 * is the disabled button's business, not an error line's.
 */

export interface FieldRule {
  /** The field must hold a value before submit is enabled. */
  readonly required?: boolean;
  /** The message for a non-empty value that is not acceptable, or null. */
  readonly validate?: (value: string) => string | null;
  /** The message shown if a submit still reaches an empty required field (the button is disabled then, so this is the safety net). */
  readonly requiredMessage?: string;
}

export interface FieldState {
  readonly value: string;
  /** The member has changed the value at least once since it was set. */
  readonly edited: boolean;
  /** The error showing under the field, or null. */
  readonly error: string | null;
}

export type FormState = Readonly<Record<string, FieldState>>;
export type FormRules = Readonly<Record<string, FieldRule>>;

export function initialField(value = ''): FieldState {
  return Object.freeze({ value, edited: false, error: null });
}

export function initialForm(values: Readonly<Record<string, string>>): FormState {
  const state: Record<string, FieldState> = {};
  for (const name of Object.keys(values)) state[name] = initialField(values[name]);
  return Object.freeze(state);
}

/** A value with nothing but whitespace counts as empty. */
export function isEmpty(value: string): boolean {
  return value.trim() === '';
}

function messageFor(rule: FieldRule | undefined, value: string): string | null {
  if (!rule?.validate || isEmpty(value)) return null;
  return rule.validate(value);
}

/** The value changed. Typing never creates an error. An error that is showing clears the moment the value is valid and otherwise stays exactly as it was. */
export function changeField(field: FieldState, value: string, rule?: FieldRule): FieldState {
  if (field.error === null) return Object.freeze({ value, edited: true, error: null });
  const stillInvalid = messageFor(rule, value) !== null;
  return Object.freeze({ value, edited: true, error: stillInvalid ? field.error : null });
}

/** The field lost focus. Only a field that was edited is validated; a field that was just focused and left is left alone. */
export function blurField(field: FieldState, rule?: FieldRule): FieldState {
  if (!field.edited) return field;
  const message = messageFor(rule, field.value);
  return message === field.error ? field : Object.freeze({ ...field, error: message });
}

export interface SubmitResult {
  /** The form with every field validated (errors set where invalid). */
  readonly form: FormState;
  /** True when nothing is invalid and the submit may go ahead. */
  readonly ok: boolean;
  /** The first invalid field, in `order`, to move focus to; null when ok. */
  readonly focus: string | null;
  /** Its message, to announce; null when ok or when it has none. */
  readonly announce: string | null;
}

/** The form is submitted. Every field is validated at once (two invalid fields both show their error); the first invalid one in `order` is returned to focus. */
export function submitForm(form: FormState, rules: FormRules, order: readonly string[] = Object.keys(form)): SubmitResult {
  const next: Record<string, FieldState> = {};
  const invalid: string[] = [];
  for (const name of Object.keys(form)) {
    const field = form[name];
    const rule = rules[name];
    let error = messageFor(rule, field.value);
    const missing = rule?.required === true && isEmpty(field.value);
    if (missing) error = rule?.requiredMessage ?? null;
    next[name] = error === field.error ? field : Object.freeze({ ...field, error });
    if (error !== null || missing) invalid.push(name);
  }
  const first = order.find((name) => invalid.includes(name)) ?? invalid[0] ?? null;
  const frozen = Object.freeze(next);
  return Object.freeze({ form: frozen, ok: first === null, focus: first, announce: first === null ? null : (frozen[first]?.error ?? null) });
}

/** "At least one value" rules: the field names that count, and the helper line that explains the disabled button. */
export interface AtLeastOneRule {
  readonly fields: readonly string[];
  readonly helper: string;
  /** Something outside the fields satisfies the rule too (a photo, a note held elsewhere). */
  readonly otherPresent?: boolean;
}

export interface SubmitState {
  readonly disabled: boolean;
  /** A persistent line under the button; shown only while the button is disabled for the "at least one" rule. */
  readonly helper: string | null;
}

/** UX-DR51: the submit button's state. Disabled only while a required field is empty, or while an "at least one" rule has nothing to count. */
export function submitState(form: FormState, rules: FormRules, atLeastOne?: AtLeastOneRule): SubmitState {
  for (const name of Object.keys(rules)) {
    if (rules[name].required === true && isEmpty(form[name]?.value ?? '')) return DISABLED_PLAIN;
  }
  if (atLeastOne) {
    const present = atLeastOne.otherPresent === true || atLeastOne.fields.some((name) => !isEmpty(form[name]?.value ?? ''));
    if (!present) return Object.freeze({ disabled: true, helper: atLeastOne.helper });
  }
  return ENABLED;
}

const DISABLED_PLAIN: SubmitState = Object.freeze({ disabled: true, helper: null });
const ENABLED: SubmitState = Object.freeze({ disabled: false, helper: null });
