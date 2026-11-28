import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { SegmentedControl, type SegmentedControlOption } from '@/components/ui/SegmentedControl';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { setThemePreference, useThemePreference } from '@/lib/theme-context';
import { THEME_PREFERENCE_VALUES, type ThemePreference } from '@/lib/themePreference';

/**
 * Story 32.5 (FR-259, UX-DR203): the Appearance row. Three options, System,
 * Light and Dark, with the stored choice selected; a tap applies it at once
 * and saves it (no restart, no remount). Rendered by one line under the
 * language row in Profile and on the design check page; Story 36.2 moves it
 * into the redesigned Preferences group.
 *
 * `withDivider` draws the hairline above the row when it sits under another
 * row of a card.
 */
export function AppearanceControl({ withDivider = false }: { withDivider?: boolean }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const preference = useThemePreference();

  const options: SegmentedControlOption<ThemePreference>[] = THEME_PREFERENCE_VALUES.map((value) => ({
    value,
    label: t(`profile.appearance.${value}`),
  }));

  return (
    <View style={[styles.row, withDivider && { borderTopWidth: 1, borderTopColor: theme.border }]}>
      <ThemedText type="smallBold">{t('profile.appearance.title')}</ThemedText>
      <SegmentedControl options={options} value={preference} onChange={setThemePreference} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { gap: Spacing.two, paddingTop: Spacing.two },
});
