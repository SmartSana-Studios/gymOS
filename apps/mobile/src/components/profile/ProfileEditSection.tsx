import { useTranslation } from 'react-i18next';
import { TextInput, View } from 'react-native';

import { profileStyles as styles } from '@/components/profile/profileStyles';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/Button';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  editName: string;
  onChangeName: (name: string) => void;
  phone: string | null;
  editError: string | null;
  canSave: boolean;
  submitting: boolean;
  onSave: () => void | Promise<void>;
};

/** Story 36.1 (MA-12): the edit-in-place section, shown under the Edit row while editing: the name field, the read-only phone with its explanation, the error line and
 * Save. Props only; the dirty check that enables Save is `lib/profileEdit.ts` and the save itself is in `hooks/use-profile.ts`. */
export function ProfileEditSection({ editName, onChangeName, phone, editError, canSave, submitting, onSave }: Props) {
  const { t } = useTranslation();
  const theme = useTheme();

  return (
    <View style={styles.editSection}>
      <ThemedText type="small">{t('onboarding.profile.nameLabel')}</ThemedText>
      <TextInput
        value={editName}
        onChangeText={onChangeName}
        autoCapitalize="words"
        placeholderTextColor={theme.textSecondary}
        style={[styles.nameInput, { borderColor: theme.border, color: theme.text }]}
      />

      <ThemedText
        type="small"
        themeColor="textSecondary"
        accessibilityLabel={`${phone}. ${t('profile.phoneNotEditable')}`}>
        {phone}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {t('profile.phoneNotEditable')}
      </ThemedText>

      {editError && (
        <ThemedText type="small" style={styles.error}>
          {editError}
        </ThemedText>
      )}

      <View style={styles.saveButton}>
        <Button
          label={t('common.save')}
          disabled={!canSave}
          loading={submitting}
          onPress={onSave}
        />
      </View>
    </View>
  );
}
