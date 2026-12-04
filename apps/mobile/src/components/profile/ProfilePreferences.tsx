import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppearanceControl } from '@/components/AppearanceControl';
import { TextSizeControl } from '@/components/TextSizeControl';
import { profileStyles as styles } from '@/components/profile/profileStyles';
import { ProfileMenu } from '@/components/profile/ProfileMenu';
import { SegmentedControl, type SegmentedControlOption } from '@/components/ui/SegmentedControl';
import { Text } from '@/components/ui/Text';
import type { MobileLocale } from '@/lib/i18n';

type Props = {
  language: string;
  onChangeLanguage: (code: MobileLocale) => void;
};

/** Story 36.2 (MA-12, FR-259, UX-DR46): the Preferences group: the section header, then Language and Appearance, each a label with a full-width `SegmentedControl`
 * below it. Language keeps the two options it has today (each in its own script) and the unchanged `handleLanguageChange` (optimistic with rollback, in
 * `hooks/use-profile.ts`, which ignores a tap while `langPending`); Appearance is `AppearanceControl` as Story 32.5 built it, placed once, after Language. Props only. */
export function ProfilePreferences({ language, onChangeLanguage }: Props) {
  const { t } = useTranslation();
  const options: SegmentedControlOption<MobileLocale>[] = [
    { value: 'en', label: t('profile.languageEn') },
    { value: 'fr', label: t('profile.languageFr') },
  ];

  return (
    <ProfileMenu title={t('profile.sections.preferences')}>
      <View style={[styles.block, styles.preferences]}>
        <Text variant="body-strong">{t('profile.language')}</Text>
        <SegmentedControl compact options={options} value={language as MobileLocale} onChange={onChangeLanguage} label={t('profile.language')} />
        <AppearanceControl withDivider />
        <TextSizeControl />
      </View>
    </ProfileMenu>
  );
}
