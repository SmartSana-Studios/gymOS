import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { AuthBrand, AuthScreen } from '@/components/ladder/AuthScreen';
import { PHOTOS } from '@/components/ladder/photos';
import { FocusRing, useFocusRing } from '@/components/ui/FocusRing';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { colorTokens, radiusTokens, spacingTokens } from '@/constants/tokens';
import { detectDeviceLocale, i18n, type MobileLocale } from '@/lib/i18n';
import { LANGUAGE_ROWS, languageRowPosition } from '@/lib/languageRows';
import { useOnboardingProgress } from '@/lib/onboarding-context';

const WHITE = colorTokens['scanner-text'];
const BLACK = colorTokens['scanner-ground'];

const styles = StyleSheet.create({
  heading: { gap: spacingTokens['2'] },
  upper: { textTransform: 'uppercase' },
  choices: { gap: spacingTokens['3'], marginTop: spacingTokens['2'] },
  choice: { minHeight: spacingTokens['control-height'], borderRadius: radiusTokens.full, borderWidth: 1, borderColor: WHITE, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacingTokens['2'], paddingHorizontal: spacingTokens['5'], paddingVertical: spacingTokens['3'] },
  chosen: { backgroundColor: WHITE },
  pressed: { opacity: 0.85 },
  words: { textAlign: 'center', flexShrink: 1 },
});

/** MA-01. First screen of onboarding -- no back button, no separate Continue (a button tap is the choice). Both languages are offered at once, each in its own words
 * (never translated), so a member finds theirs without already reading the other one. The device locale leads the headline and is the filled button. */
export default function LanguageScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { setLanguage } = useOnboardingProgress();
  const [device] = useState<MobileLocale>(() => detectDeviceLocale());
  const [selected, setSelected] = useState<MobileLocale>(device);
  const other: MobileLocale = device === 'fr' ? 'en' : 'fr';

  // One handler for both buttons: the same three calls in the same order, then the push.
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
    <AuthScreen photo={PHOTOS.rack}>
      <AuthBrand />
      <View style={styles.heading}>
        <Text variant="headline" accessibilityRole="header" accessibilityLanguage={device} style={styles.upper}>
          {t('onboarding.language.prompt', { lng: device })}
        </Text>
        <Text variant="body" themeColor="textSecondary" accessibilityLanguage={other}>
          {t('onboarding.language.prompt', { lng: other })}
        </Text>
      </View>
      <View accessibilityRole="radiogroup" style={styles.choices}>
        {LANGUAGE_ROWS.map((row) => (
          <LanguageButton key={row.code} row={row} chosen={selected === row.code} onSelect={selectLanguage} />
        ))}
      </View>
    </AuthScreen>
  );
}

/** One language, in its own words. The spoken label starts with the words on the button (WCAG 2.5.3, so voice control finds it) and adds the position. */
function LanguageButton({ row, chosen, onSelect }: { row: (typeof LANGUAGE_ROWS)[number]; chosen: boolean; onSelect: (code: string) => void }) {
  const { t } = useTranslation();
  const focus = useFocusRing();
  const color = chosen ? BLACK : WHITE;
  const words = t('onboarding.language.continueIn', { lng: row.code });
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: chosen }}
      accessibilityLabel={t('onboarding.language.rowLabel', { lng: row.code, name: words, position: languageRowPosition(row.code), count: LANGUAGE_ROWS.length })}
      accessibilityLanguage={row.code}
      onPress={() => onSelect(row.code)}
      onFocus={focus.onFocus}
      onBlur={focus.onBlur}
      style={({ pressed }) => [styles.choice, chosen && styles.chosen, pressed && styles.pressed]}>
      <Text variant="button" style={[styles.words, { color }]}>
        {words}
      </Text>
      <Icon name="caret-right" size="xs" tint={color} />
      <FocusRing visible={focus.focused} radius={radiusTokens.full} />
    </Pressable>
  );
}
