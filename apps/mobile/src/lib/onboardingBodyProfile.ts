import { bodyProfileSchema } from '@gymos/types';

import { decimalForSchema } from '@/lib/decimalInput';
import type { FieldRule, FormRules } from '@/lib/fieldValidation';

/**
 * Story 37.8 (UX-DR51, UX-DR89; EXPERIENCE MA-27): what the body-profile step shows, as plain functions. What the screen saves (the `members` columns `height_cm` and
 * `starting_weight_kg`), how it reads the typed text (`decimalForSchema`, so a comma decimal works) and what the schema accepts stay in `app/onboarding/body-profile.tsx`,
 * `lib/decimalInput.ts` and `@gymos/types` as the same text; only the validation timing, which field shows its error and which face the screen is in are decided here, so a test
 * can reach them. Pure: no React, no theme, no network.
 */

export const HEIGHT_FIELD = 'height';
export const WEIGHT_FIELD = 'weight';

/** The two fields, top to bottom: the first invalid one takes focus. */
export const BODY_FIELD_ORDER = Object.freeze([HEIGHT_FIELD, WEIGHT_FIELD] as const);

export type BodyField = (typeof BODY_FIELD_ORDER)[number];

/** The schema key each field fills, so the issue the schema raises can be traced back to the field that holds it. */
const SCHEMA_KEY: Readonly<Record<BodyField, 'heightCm' | 'startingWeightKg'>> = Object.freeze({
  [HEIGHT_FIELD]: 'heightCm',
  [WEIGHT_FIELD]: 'startingWeightKg',
});

function readFields(heightText: string, weightText: string) {
  return bodyProfileSchema.safeParse({ heightCm: decimalForSchema(heightText), startingWeightKg: decimalForSchema(weightText) });
}

/**
 * The fields the unchanged `bodyProfileSchema` rejects for this typed text, in screen order. An empty field is not invalid (both are optional), and a comma and a point read
 * alike (`decimalForSchema`). The same schema and the same reading the save uses, so what shows an error here is exactly what the save would refuse.
 */
export function invalidBodyFields(heightText: string, weightText: string): readonly BodyField[] {
  const parsed = readFields(heightText, weightText);
  if (parsed.success) return [];
  const rejected = new Set(parsed.error.issues.map((issue) => issue.path[0]));
  return BODY_FIELD_ORDER.filter((field) => rejected.has(SCHEMA_KEY[field]));
}

function fieldRule(field: BodyField, invalidMessage: string): FieldRule {
  return Object.freeze({
    // Only a non-empty value is ever checked by the shared rule; the other field is read as empty so one field's text never decides the other's error.
    validate: (value: string) => (invalidBodyFields(field === HEIGHT_FIELD ? value : '', field === WEIGHT_FIELD ? value : '').includes(field) ? invalidMessage : null),
  });
}

/** The two field rules for `lib/fieldValidation.ts` (neither field is required: Save stays enabled with both empty). */
export function bodyProfileRules(invalidMessage: string): FormRules {
  return Object.freeze({
    [HEIGHT_FIELD]: fieldRule(HEIGHT_FIELD, invalidMessage),
    [WEIGHT_FIELD]: fieldRule(WEIGHT_FIELD, invalidMessage),
  });
}

/** Whether the saved values are in the fields: only `ready` may be edited and saved. */
export type SavedBodyRead = 'reading' | 'failed' | 'ready';

/** A saved value as the text of its field: nothing saved is an empty field, and French shows its decimal comma. Every digit is kept, so an unedited field saves what it read. */
export function savedBodyText(value: number | null, language: string): string {
  if (value === null) return '';
  const text = String(value);
  return language === 'fr' ? text.replace('.', ',') : text;
}

/** The three faces of the screen: the form, the branded wait, and the wait once the redirect has taken longer than the timeout. */
export type BodyProfileFace = 'form' | 'wait' | 'waitTimedOut';

export function bodyProfileFace(redirecting: boolean, redirectTimedOut: boolean): BodyProfileFace {
  if (!redirecting) return 'form';
  return redirectTimedOut ? 'waitTimedOut' : 'wait';
}
