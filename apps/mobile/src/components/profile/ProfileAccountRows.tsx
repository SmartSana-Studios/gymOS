import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { ProfileEditSection } from '@/components/profile/ProfileEditSection';
import { profileStyles as styles } from '@/components/profile/profileStyles';
import { ListItem } from '@/components/ui/ListItem';
import { useTheme } from '@/hooks/use-theme';

type EditProps = {
  editName: string;
  onChangeName: (name: string) => void;
  phone: string | null;
  editError: string | null;
  canSave: boolean;
  submitting: boolean;
  onSave: () => void | Promise<void>;
};

type Props = {
  editing: boolean;
  onStartEdit: () => void;
  onCancelEdit: () => void;
  edit: EditProps;
  onOpenHistory: () => void;
};

/** Story 36.1 (MA-12): the Account rows at the top of the first card: the Edit profile row (it turns into Cancel while editing), the edit-in-place section under it, and
 * History. The Preferences rows continue the same card (`ProfilePreferences`). Props only. */
export function ProfileAccountRows({ editing, onStartEdit, onCancelEdit, edit, onOpenHistory }: Props) {
  const { t } = useTranslation();
  const theme = useTheme();

  return (
    <>
      <ListItem
        icon="user"
        tint="primary"
        title={t(editing ? 'common.cancel' : 'profile.editProfile')}
        meta={editing ? '×' : '→'}
        onPress={editing ? onCancelEdit : onStartEdit}
      />

      {editing && <ProfileEditSection {...edit} />}

      {/* Story 12.4: completes Story 10.3's explicitly deferred
          History->Profile-row move -- the tab-bar's own `history`
          trigger is removed in this same story, this row is its
          replacement entry point. */}
      <View style={[styles.rowDivider, { borderTopColor: theme.border }]}>
        <ListItem
          icon="clock-counter-clockwise"
          tint="primary"
          title={t('profile.history')}
          meta="→"
          onPress={onOpenHistory}
        />
      </View>
    </>
  );
}
