import { describe, expect, it } from 'vitest';

import { profileEditView, type ProfileEditInput } from './profileEdit';

// Story 36.1: every row of the spec's I/O matrix for the edit-in-place section. The expressions are the ones Profile held inline before the split.

const BASE: ProfileEditInput = {
  editing: true,
  editName: 'Ama Diallo',
  editPhotoUri: null,
  displayName: 'Ama Diallo',
  photoUrl: 'https://cdn.example/p.jpg',
  submitting: false,
};

const view = (patch: Partial<ProfileEditInput>) => profileEditView({ ...BASE, ...patch });

describe('profileEditView', () => {
  it('an untouched edit is not dirty and cannot be saved', () => {
    expect(view({})).toMatchObject({ isDirty: false, canSave: false });
  });

  it('a changed name is dirty and can be saved', () => {
    expect(view({ editName: 'Ama D.' })).toMatchObject({ isDirty: true, canSave: true });
  });

  it('a name that differs only by surrounding spaces is not a change (the compare is on the trimmed name)', () => {
    expect(view({ editName: '  Ama Diallo  ' })).toMatchObject({ isDirty: false, canSave: false });
  });

  it('a picked photo with the name unchanged is dirty and can be saved', () => {
    expect(view({ editPhotoUri: 'file:///new.jpg' })).toMatchObject({ isDirty: true, canSave: true });
  });

  it('a blank name cannot be saved even with a photo picked (the name is required)', () => {
    expect(view({ editName: '   ', editPhotoUri: 'file:///new.jpg' })).toMatchObject({ isDirty: true, canSave: false });
    expect(view({ editName: '' })).toMatchObject({ isDirty: true, canSave: false });
  });

  it('a member with no stored name reads it as an empty string', () => {
    expect(view({ displayName: null, editName: '' })).toMatchObject({ isDirty: false, canSave: false });
    expect(view({ displayName: null, editName: 'Ama' })).toMatchObject({ isDirty: true, canSave: true });
  });

  it('nothing can be saved while a save is in flight', () => {
    expect(view({ editName: 'Ama D.', submitting: true })).toMatchObject({ isDirty: true, canSave: false });
  });

  it('while editing the picked photo is shown over the stored one, and the stored one when none is picked', () => {
    expect(view({ editPhotoUri: 'file:///new.jpg' }).displayPhotoUri).toBe('file:///new.jpg');
    expect(view({}).displayPhotoUri).toBe('https://cdn.example/p.jpg');
    expect(view({ photoUrl: null }).displayPhotoUri).toBeNull();
  });

  it('outside edit the stored photo is shown even if a picked one is left over', () => {
    expect(view({ editing: false, editPhotoUri: 'file:///new.jpg' }).displayPhotoUri).toBe('https://cdn.example/p.jpg');
    expect(view({ editing: false, photoUrl: null, editPhotoUri: 'file:///new.jpg' }).displayPhotoUri).toBeNull();
  });
});
