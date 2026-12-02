import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { profileStyles as styles } from '@/components/profile/profileStyles';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { PermissionNotice } from '@/components/ui/PermissionNotice';
import { Text } from '@/components/ui/Text';

type Props = {
  editName: string;
  onChangeName: (name: string) => void;
  phone: string | null;
  /** The edit error, or null. The photo-permission sentence is shown as the permission notice, not on the field. */
  editError: string | null;
  photoPermissionDenied: boolean;
  /** A photo is chosen or stored: the picker button then says "Change photo" instead of "Add photo". */
  hasPhoto: boolean;
  onPickPhoto: () => void;
  canSave: boolean;
  submitting: boolean;
  onSave: () => void | Promise<void>;
  onCancel: () => void;
};

/** Story 36.2 (MA-12, UX-DR146): the edit-in-place section, shown under the Account header while editing instead of the Edit profile row: the name `Input` with its visible
 * label above, the read-only phone with its "contact your gym" line (shown only here), the photo button (the same picker as the avatar), the permission notice with "Open
 * settings" when photos were denied, Save (the one primary button) and Cancel (tertiary). Props only; the dirty check that enables Save is `lib/profileEdit.ts` and the save
 * itself is in `hooks/use-profile.ts`. */
export function ProfileEditSection({ editName, onChangeName, phone, editError, photoPermissionDenied, hasPhoto, onPickPhoto, canSave, submitting, onSave, onCancel }: Props) {
  const { t } = useTranslation();

  return (
    <View style={styles.edit}>
      <Input
        label={t('onboarding.profile.nameLabel')}
        value={editName}
        onChangeText={onChangeName}
        autoCapitalize="words"
        error={photoPermissionDenied ? null : editError}
      />

      <View>
        <Text variant="body-small" themeColor="textSecondary" accessibilityLabel={`${phone}. ${t('profile.phoneNotEditable')}`}>
          {phone}
        </Text>
        <Text variant="body-small" themeColor="textSecondary">
          {t('profile.phoneNotEditable')}
        </Text>
      </View>

      <View style={styles.action}>
        <Button label={hasPhoto ? t('profile.changePhoto') : t('onboarding.profile.addPhoto')} variant="tertiary" size="compact" onPress={onPickPhoto} />
      </View>
      {photoPermissionDenied && editError ? <PermissionNotice message={editError} /> : null}

      <View style={styles.editActions}>
        <Button label={t('common.save')} disabled={!canSave} loading={submitting} onPress={onSave} />
        <Button label={t('common.cancel')} variant="tertiary" onPress={onCancel} />
      </View>
    </View>
  );
}
