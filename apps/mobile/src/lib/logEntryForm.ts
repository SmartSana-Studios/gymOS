import { logProgressEntrySchema } from '@gymos/types';

import { FONT_SCALE_STACK } from '@/lib/a11y';
import { decimalForSchema } from '@/lib/decimalInput';

/**
 * Story 36.3 (UX-DR84, UX-DR154 to UX-DR158; EXPERIENCE "Log entry sheet"): the two rules of the Log entry sheet that are decisions and not drawing, as pure functions
 * so a test runs them. `components/LogEntrySheet.tsx` keeps its save logic as it was (the stable `clientEntryId`, `logProgressEntry` online,
 * `queueOfflineProgressEntry` offline); nothing here calls a service.
 *
 * - `measurementColumns`: Waist, Chest, Hips, Arms and Thighs sit in two columns with a 12 gap above 360 points of window width and up to 130% font scale, and in one
 *   column otherwise (the same `FONT_SCALE_STACK` threshold every stacking rule of the revamp uses, `lib/largeFontLayout.ts`).
 * - `invalidEntryFields`: which typed fields the entry schema would refuse, so the sheet can show the danger field error under each and move focus to the first. It asks
 *   the very schema the services ask (`logProgressEntrySchema`, whose ranges are the only ones) and reads the text the way the services' caller does
 *   (`decimalForSchema`, so a French comma is a valid number). A check made before the save: the services still validate, and still decide.
 */

/** The six numeric fields in the order the sheet draws them: Weight, then the five measurements. */
export const LOG_ENTRY_NUMERIC_FIELDS = ['weightKg', 'waistCm', 'chestCm', 'hipsCm', 'armsCm', 'thighsCm'] as const;
export type LogEntryNumericField = (typeof LOG_ENTRY_NUMERIC_FIELDS)[number];

/** The five measurements, in the order the sheet draws them (two columns when there is room). */
export const LOG_ENTRY_MEASUREMENT_FIELDS = ['waistCm', 'chestCm', 'hipsCm', 'armsCm', 'thighsCm'] as const satisfies readonly LogEntryNumericField[];

export type LogEntryField = LogEntryNumericField | 'note';

/** Every field the sheet draws, top to bottom (the Photo field has no typed text). */
export const LOG_ENTRY_FIELD_ORDER: readonly LogEntryField[] = Object.freeze([...LOG_ENTRY_NUMERIC_FIELDS, 'note']);

/** The window width above which the measurements take two columns. */
export const LOG_ENTRY_TWO_COLUMN_MIN_WIDTH = 360;

/** The gap between the two columns, and between rows (UX-DR84). */
export const LOG_ENTRY_COLUMN_GAP = 12;

export function measurementColumns(windowWidth: number, fontScale: number): 1 | 2 {
  return windowWidth > LOG_ENTRY_TWO_COLUMN_MIN_WIDTH && fontScale <= FONT_SCALE_STACK ? 2 : 1;
}

export type LogEntryText = Readonly<Record<LogEntryField, string>>;

// Any valid uuid: the schema needs one, and no field error depends on it.
const PROBE_ENTRY_ID = '00000000-0000-4000-8000-000000000000';

/** The typed fields the entry schema refuses, in the order the sheet draws them; empty when every typed value is acceptable. Empty fields are never invalid here (the sheet's
 * own "at least one value, note or photo" rule covers an empty entry). */
export function invalidEntryFields(text: LogEntryText): LogEntryField[] {
  const trimmedNote = text.note.trim();
  const parsed = logProgressEntrySchema.safeParse({
    weightKg: decimalForSchema(text.weightKg),
    waistCm: decimalForSchema(text.waistCm),
    chestCm: decimalForSchema(text.chestCm),
    hipsCm: decimalForSchema(text.hipsCm),
    armsCm: decimalForSchema(text.armsCm),
    thighsCm: decimalForSchema(text.thighsCm),
    photoPath: null,
    note: trimmedNote === '' ? null : trimmedNote,
    clientEntryId: PROBE_ENTRY_ID,
  });
  if (parsed.success) return [];
  const bad = new Set<string>();
  for (const issue of parsed.error.issues) {
    const head = issue.path[0];
    if (typeof head === 'string') bad.add(head);
  }
  return LOG_ENTRY_FIELD_ORDER.filter((field) => bad.has(field));
}

/** The photo field's own problems, each with its existing locale key (Story 10.1). A denied permission is neutral and offers "Open settings"; the other two are inline lines. */
export type LogEntryPhotoError = 'permission_denied' | 'too_large' | 'upload_failed';

export const LOG_ENTRY_PHOTO_ERROR_KEYS: Readonly<Record<LogEntryPhotoError, string>> = Object.freeze({
  permission_denied: 'onboarding.profile.errorPhotoPermissionDenied',
  too_large: 'onboarding.profile.errorPhotoTooLarge',
  upload_failed: 'onboarding.profile.errorPhotoUploadFailed',
});

/** What the photo picker returns on a failure, read as one of the three (anything that is not a permission or a size problem is "upload failed", as it always was). */
export function photoErrorOf(error: string): LogEntryPhotoError {
  if (error === 'permission_denied') return 'permission_denied';
  if (error === 'too_large') return 'too_large';
  return 'upload_failed';
}

/** The side of the photo row: above 130% font scale the "Change photo" and "Remove photo" actions drop under the 72 pt thumbnail instead of squeezing beside it. */
export function photoActionsStack(fontScale: number): boolean {
  return fontScale > FONT_SCALE_STACK;
}

/** The photo thumbnail, in points (UX-DR84). */
export const LOG_ENTRY_PHOTO_SIZE = 72;
