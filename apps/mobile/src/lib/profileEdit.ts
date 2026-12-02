/** Story 36.1 (MA-12): the three expressions Profile's edit-in-place section is drawn from, moved out of `app/(tabs)/profile.tsx` as the same text so the dirty check can be
 * tested. Pure: no React, no I/O. The save itself (trim, length limit, schema, row-count check) stays in `hooks/use-profile.ts`.
 *
 * - `displayPhotoUri`: while editing, the photo just picked (if any) over the stored one; otherwise always the stored one (a picked photo is never shown outside edit).
 * - `isDirty`: the trimmed name differs from the stored name (null reads as `''`), or a photo was picked. A change of trailing spaces only is not a change.
 * - `canSave`: dirty, a non-empty trimmed name, and no save in flight. */
export interface ProfileEditInput {
  editing: boolean;
  editName: string;
  editPhotoUri: string | null;
  displayName: string | null;
  photoUrl: string | null;
  submitting: boolean;
}

export interface ProfileEditView {
  displayPhotoUri: string | null;
  isDirty: boolean;
  canSave: boolean;
}

export function profileEditView({ editing, editName, editPhotoUri, displayName, photoUrl, submitting }: ProfileEditInput): ProfileEditView {
  const displayPhotoUri = editing ? (editPhotoUri ?? photoUrl) : photoUrl;
  const isDirty = editName.trim() !== (displayName ?? '') || editPhotoUri !== null;
  const canSave = isDirty && editName.trim().length > 0 && !submitting;
  return { displayPhotoUri, isDirty, canSave };
}
