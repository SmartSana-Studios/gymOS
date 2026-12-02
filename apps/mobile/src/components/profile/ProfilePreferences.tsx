import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { AppearanceControl } from '@/components/AppearanceControl';
import { profileStyles as styles } from '@/components/profile/profileStyles';
import { ThemedText } from '@/components/themed-text';
import { ListItem } from '@/components/ui/ListItem';
import { useTheme } from '@/hooks/use-theme';
import { getContrastTextColor } from '@/lib/color-contrast';
import type { MobileLocale } from '@/lib/i18n';

type Props = {
  language: string;
  langPending: boolean;
  /** The gym accent (the screen reads it from the branding context). */
  accent: string;
  onChangeLanguage: (code: MobileLocale) => void;
};

/** Story 36.1 (MA-12): the Preferences rows that close the first card: the language selector exactly as it is today (two options, the selected one on the gym accent)
 * and then the Appearance control as Story 32.5 left it. Props only: the optimistic write with rollback is `handleLanguageChange` in `hooks/use-profile.ts`. */
export function ProfilePreferences({ language, langPending, accent, onChangeLanguage }: Props) {
  const { t } = useTranslation();
  const theme = useTheme();

  return (
    <>
      <View style={[styles.rowDivider, { borderTopColor: theme.border }]}>
        <ListItem
          icon="globe"
          tint="primary"
          title={t('profile.language')}
          trailing={
            <View style={styles.languageToggle}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: language === 'en', disabled: langPending }}
                disabled={langPending}
                onPress={() => onChangeLanguage('en')}
                style={[
                  styles.languageOption,
                  { backgroundColor: theme.surfaceElevated },
                  language === 'en' && { backgroundColor: accent },
                ]}>
                <ThemedText
                  type="smallBold"
                  style={language === 'en' && { color: getContrastTextColor(accent) }}>
                  {t('profile.languageEn')}
                </ThemedText>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: language === 'fr', disabled: langPending }}
                disabled={langPending}
                onPress={() => onChangeLanguage('fr')}
                style={[
                  styles.languageOption,
                  { backgroundColor: theme.surfaceElevated },
                  language === 'fr' && { backgroundColor: accent },
                ]}>
                <ThemedText
                  type="smallBold"
                  style={language === 'fr' && { color: getContrastTextColor(accent) }}>
                  {t('profile.languageFr')}
                </ThemedText>
              </Pressable>
            </View>
          }
        />
      </View>
      <AppearanceControl withDivider />
    </>
  );
}
