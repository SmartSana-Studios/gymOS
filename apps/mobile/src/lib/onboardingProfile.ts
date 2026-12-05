import type { FieldRule, FormRules } from '@/lib/fieldValidation';

/**
 * Story 37.5 (UX-DR51, UX-DR111; EXPERIENCE MA-05): what the profile step shows, as plain functions. The write (`users.display_name` and `users.photo_url`, never `members`), the
 * photo picker and its platform split, the 5 MB cap and the order upload, schema check, update, replace stay in `app/onboarding/profile.tsx` and `lib/photo-upload.ts` as the
 * same text; only the validation timing, which line shows and in which tone, and which label the photo button takes are decided here, so a test can reach them. Pure.
 */

/** The longest name `profileSetupSchema` accepts (the trimmed name), the one number the screen and the field rule share. */
export const NAME_MAX_LENGTH = 100;

export const PROFILE_NAME_FIELD = 'name';

/** The one rule of the name field for `lib/fieldValidation.ts`: required (Continue is disabled while it is empty) and, when the trimmed name is over the limit, the message. */
export function profileNameRule(tooLongMessage: string): FieldRule {
  return Object.freeze({
    required: true,
    validate: (value: string) => (value.trim().length > NAME_MAX_LENGTH ? tooLongMessage : null),
  });
}

export function profileNameRules(tooLongMessage: string): FormRules {
  return Object.freeze({ [PROFILE_NAME_FIELD]: profileNameRule(tooLongMessage) });
}

/** Every line the step can show besides the name field's own error. */
export type ProfileErrorKind = 'photoPermissionDenied' | 'photoTooLarge' | 'photoUploadFailed' | 'saveFailed';

export const PROFILE_ERROR_KEYS: Readonly<Record<ProfileErrorKind, string>> = Object.freeze({
  photoPermissionDenied: 'onboarding.profile.errorPhotoPermissionDenied',
  photoTooLarge: 'onboarding.profile.errorPhotoTooLarge',
  photoUploadFailed: 'onboarding.profile.errorPhotoUploadFailed',
  saveFailed: 'onboarding.profile.errorSaveFailed',
});

/** A denied permission is the member's choice and is neutral (the notice with its settings action); a failed photo or save is a problem to try again, warning-toned, never red. */
export type ProfileErrorTone = 'neutral' | 'warning';

export function profileErrorTone(kind: ProfileErrorKind): ProfileErrorTone {
  return kind === 'photoPermissionDenied' ? 'neutral' : 'warning';
}

export interface PhotoActions {
  /** The catalogue key of the first button: "Add photo", or "Change photo" once a photo is set. */
  readonly pickKey: 'onboarding.profile.addPhoto' | 'onboarding.profile.changePhoto';
  /** "Remove" shows only once a photo is set. */
  readonly showRemove: boolean;
}

const ADD: PhotoActions = Object.freeze({ pickKey: 'onboarding.profile.addPhoto', showRemove: false });
const CHANGE: PhotoActions = Object.freeze({ pickKey: 'onboarding.profile.changePhoto', showRemove: true });

export function photoActions(hasPhoto: boolean): PhotoActions {
  return hasPhoto ? CHANGE : ADD;
}

/** The avatar's size on this step (DESIGN "Avatar": onboarding uses 96). */
export const PROFILE_AVATAR_SIZE = 96;
