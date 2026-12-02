import { describe, expect, it } from 'vitest';

import { blurField, changeField, initialField, submitForm, submitState } from '@/lib/fieldValidation';
import {
  NAME_MAX_LENGTH,
  PROFILE_AVATAR_SIZE,
  PROFILE_ERROR_KEYS,
  PROFILE_NAME_FIELD,
  photoActions,
  profileErrorTone,
  profileNameRule,
  profileNameRules,
  type ProfileErrorKind,
} from './onboardingProfile';
import { avatarContent } from '@/lib/ui/avatarContent';

const TOO_LONG = 'Name must be 100 characters or fewer';
const rule = profileNameRule(TOO_LONG);
const rules = profileNameRules(TOO_LONG);
const long = (length: number) => 'a'.repeat(length);

describe('the name rule (the one validation rule of Story 32.9, applied to MA-05)', () => {
  it('the limit is 100 characters of the trimmed name', () => {
    expect(NAME_MAX_LENGTH).toBe(100);
    expect(rule.validate?.(long(100))).toBeNull();
    expect(rule.validate?.(long(101))).toBe(TOO_LONG);
    expect(rule.validate?.(`  ${long(100)}  `)).toBeNull();
    expect(rule.validate?.(`${long(100)} b`)).toBe(TOO_LONG);
  });

  it('typing never creates an error; leaving the field after an edit shows it; an edit that makes it valid clears it and one that does not leaves the same words', () => {
    let field = initialField('');
    field = changeField(field, long(101), rule);
    expect(field.error).toBeNull();
    field = blurField(field, rule);
    expect(field.error).toBe(TOO_LONG);
    const same = changeField(field, long(120), rule);
    expect(same.error).toBe(TOO_LONG);
    expect(changeField(same, long(40), rule).error).toBeNull();
  });

  it('a field that was never edited is not validated on blur', () => {
    const field = initialField(long(150));
    expect(blurField(field, rule)).toBe(field);
  });

  it('Continue is disabled only while the trimmed name is empty', () => {
    expect(submitState({ [PROFILE_NAME_FIELD]: initialField('') }, rules).disabled).toBe(true);
    expect(submitState({ [PROFILE_NAME_FIELD]: initialField('   ') }, rules).disabled).toBe(true);
    expect(submitState({ [PROFILE_NAME_FIELD]: initialField('A') }, rules).disabled).toBe(false);
    // Over the limit it is still enabled: the tap shows the error and does not submit.
    expect(submitState({ [PROFILE_NAME_FIELD]: initialField(long(101)) }, rules).disabled).toBe(false);
  });

  it('a Continue tap with a name over the limit does not go through, hands back the field to focus and its message to announce', () => {
    const result = submitForm({ [PROFILE_NAME_FIELD]: initialField(long(101)) }, rules, [PROFILE_NAME_FIELD]);
    expect(result.ok).toBe(false);
    expect(result.focus).toBe(PROFILE_NAME_FIELD);
    expect(result.announce).toBe(TOO_LONG);
    expect(result.form[PROFILE_NAME_FIELD].error).toBe(TOO_LONG);
    expect(submitForm({ [PROFILE_NAME_FIELD]: initialField('Amara') }, rules, [PROFILE_NAME_FIELD]).ok).toBe(true);
  });
});

describe('the lines the step can show', () => {
  const kinds = Object.keys(PROFILE_ERROR_KEYS) as ProfileErrorKind[];

  it('each kind has its existing sentence key, and the keys are the ones the old screen used', () => {
    expect(PROFILE_ERROR_KEYS).toEqual({
      photoPermissionDenied: 'onboarding.profile.errorPhotoPermissionDenied',
      photoTooLarge: 'onboarding.profile.errorPhotoTooLarge',
      photoUploadFailed: 'onboarding.profile.errorPhotoUploadFailed',
      saveFailed: 'onboarding.profile.errorSaveFailed',
    });
  });

  it('a denied permission is neutral; a photo or save that failed is warning, never red', () => {
    expect(profileErrorTone('photoPermissionDenied')).toBe('neutral');
    for (const kind of kinds.filter((k) => k !== 'photoPermissionDenied')) expect(profileErrorTone(kind)).toBe('warning');
  });
});

describe('the photo button', () => {
  it('reads "Add photo" with no Remove until a photo is set, then "Change photo" with Remove', () => {
    expect(photoActions(false)).toEqual({ pickKey: 'onboarding.profile.addPhoto', showRemove: false });
    expect(photoActions(true)).toEqual({ pickKey: 'onboarding.profile.changePhoto', showRemove: true });
  });
});

describe('the avatar of the step', () => {
  it('is 96 and shows the silhouette until a name is typed, then its first letter, then the photo', () => {
    expect(PROFILE_AVATAR_SIZE).toBe(96);
    expect(avatarContent('', null).kind).toBe('silhouette');
    expect(avatarContent('   ', null).kind).toBe('silhouette');
    expect(avatarContent('amara diop', null)).toEqual({ kind: 'letter', letter: 'A' });
    expect(avatarContent('amara', 'file:///photo.jpg')).toEqual({ kind: 'photo', uri: 'file:///photo.jpg' });
  });
});
