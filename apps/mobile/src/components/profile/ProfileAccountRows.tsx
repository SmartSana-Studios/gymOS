import { useTranslation } from 'react-i18next';

import { ProfileEditSection } from '@/components/profile/ProfileEditSection';
import { ListRow } from '@/components/ui/ListRow';
import { SectionHeader } from '@/components/ui/SectionHeader';

type EditProps = {
  editName: string;
  onChangeName: (name: string) => void;
  phone: string | null;
  editError: string | null;
  photoPermissionDenied: boolean;
  hasPhoto: boolean;
  onPickPhoto: () => void;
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

/** Story 36.2 (MA-12): the Account group: the section header, Edit profile (a plain row; while editing the edit section takes its place) and History. History is the
 * entry point Story 12.4 moved here when the tab bar's own `history` trigger was removed. Props only. */
export function ProfileAccountRows({ editing, onStartEdit, onCancelEdit, edit, onOpenHistory }: Props) {
  const { t } = useTranslation();

  return (
    <>
      <SectionHeader title={t('profile.sections.account')} />
      {editing ? <ProfileEditSection {...edit} onCancel={onCancelEdit} /> : <ListRow title={t('profile.editProfile')} onPress={onStartEdit} />}
      <ListRow title={t('profile.history')} onPress={onOpenHistory} divider={false} />
    </>
  );
}
