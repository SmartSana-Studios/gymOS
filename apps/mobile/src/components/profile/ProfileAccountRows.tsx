import type { ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';

import { ProfileEditSection } from '@/components/profile/ProfileEditSection';
import { ProfileMenu, ProfileMenuRow } from '@/components/profile/ProfileMenu';

type EditProps = Omit<ComponentProps<typeof ProfileEditSection>, 'visible' | 'onCancel'>;

type Props = {
  editing: boolean;
  onStartEdit: () => void;
  onCancelEdit: () => void;
  edit: EditProps;
  onOpenHistory: () => void;
};

/** Story 36.2 (MA-12): the Account group: the section header, Edit profile (a plain row that opens the edit drawer) and History. History is the entry point Story 12.4
 * moved here when the tab bar's own `history` trigger was removed. Props only. */
export function ProfileAccountRows({ editing, onStartEdit, onCancelEdit, edit, onOpenHistory }: Props) {
  const { t } = useTranslation();

  return (
    <ProfileMenu title={t('profile.sections.account')}>
      <ProfileMenuRow icon="pencil-simple" title={t('profile.editProfile')} onPress={onStartEdit} />
      <ProfileMenuRow icon="clock-counter-clockwise" title={t('profile.history')} onPress={onOpenHistory} divider={false} />
      <ProfileEditSection {...edit} visible={editing} onCancel={onCancelEdit} />
    </ProfileMenu>
  );
}
