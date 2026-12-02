import { useRouter } from 'expo-router';
import { Fragment, useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { OptionRow } from '@/components/ui/OptionRow';
import { Text } from '@/components/ui/Text';
import { spacingTokens } from '@/constants/tokens';
import { useTheme } from '@/hooks/use-theme';
import { detectDeviceLocale, i18n, type MobileLocale } from '@/lib/i18n';
import { LANGUAGE_LABEL, LANGUAGE_LABEL_WORDS, LANGUAGE_ROWS, languageRowPosition } from '@/lib/languageRows';
import { useOnboardingProgress } from '@/lib/onboarding-context';

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scroll: { flexGrow: 1, paddingTop: spacingTokens['hero-top'], paddingBottom: spacingTokens['4'] },
  column: { width: '100%', maxWidth: spacingTokens['content-max-width'], alignSelf: 'center' },
  label: { paddingHorizontal: spacingTokens['screen-margin'], paddingBottom: spacingTokens['3'] },
});

/** MA-01. First screen of onboarding -- no back button, no Continue button
 * (a row tap is the action, EXPERIENCE.md). Both language names are shown
 * at once, each in its own language (never translated), so a member finds their
 * option without already reading the other language. The row the device locale
 * gives is pre-selected; nothing happens until a tap. */
export default function LanguageScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { colors } = useTheme();
  const { setLanguage } = useOnboardingProgress();
  const [selected, setSelected] = useState<MobileLocale>(() => detectDeviceLocale());

  // One stable handler for both rows (the rows are memoised): the same three calls in today's order, then the push.
  const selectLanguage = useCallback(
    (value: string) => {
      const language = value as MobileLocale;
      setSelected(language);
      setLanguage(language);
      void i18n.changeLanguage(language);
      router.push('/onboarding/phone');
    },
    [router, setLanguage],
  );

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <SafeAreaView style={styles.screen}>
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.column}>
            {/* One small label line, each word tagged with its own language; it is the group's label and a heading. */}
            <Text variant="body-small-strong" themeColor="textSecondary" accessibilityRole="header" style={styles.label}>
              {LANGUAGE_LABEL_WORDS.map((word, index) => (
                <Fragment key={word.code}>
                  {index > 0 ? ' / ' : null}
                  <Text variant="body-small-strong" themeColor="textSecondary" accessibilityLanguage={word.code}>
                    {word.text}
                  </Text>
                </Fragment>
              ))}
            </Text>
            <View accessibilityRole="radiogroup" accessibilityLabel={LANGUAGE_LABEL}>
              {LANGUAGE_ROWS.map((row) => (
                <OptionRow
                  key={row.code}
                  value={row.code}
                  label={row.name}
                  selected={selected === row.code}
                  onSelect={selectLanguage}
                  accessibilityLabel={t('onboarding.language.rowLabel', { name: row.name, position: languageRowPosition(row.code), count: LANGUAGE_ROWS.length })}
                  accessibilityLanguage={row.code}
                  titleHeadline
                />
              ))}
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}
