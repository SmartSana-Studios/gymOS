import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AmountText } from '@/components/ui/AmountText';
import { Text } from '@/components/ui/Text';
import { Spacing } from '@/constants/theme';
import { TYPOGRAPHY_NAMES, typographyTokens } from '@/constants/typography';
import { useBoldText } from '@/hooks/use-bold-text';
import { useTheme } from '@/hooks/use-theme';

// Story 32.3: the dev-only design check page (not one of the 31 production
// routes). `gymos://dev/design-check` on a development build. It is registered
// in the root Stack only when `__DEV__` is true (app/_layout.tsx) and this
// screen renders nothing otherwise. Each later Epic 32 story adds its section.
// The copy here is English on purpose: the page is for the owner's device
// checks and never ships to a member.

const SAMPLE = 'Hello, GymOS';

export default function DesignCheckScreen() {
  if (!__DEV__) return null;
  return <DesignCheck />;
}

function DesignCheck() {
  const theme = useTheme();
  const bold = useBoldText();
  const { fontScale } = useWindowDimensions();

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.colors.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text variant="title">Design check</Text>

        <Text variant="heading" style={styles.section}>
          Type
        </Text>
        <Text variant="body-small" themeColor="textSecondary">
          {`Font scale ${fontScale.toFixed(2)}, Bold Text ${bold ? 'on' : 'off'}`}
        </Text>

        <Text variant="subheading" style={styles.section}>
          Amounts
        </Text>
        <AmountText value="120,000" digits={6} separators={1} unit="FCFA" />
        <View style={styles.gap} />
        <AmountText value="25,000" digits={5} separators={1} unit="FCFA" />

        <Text variant="subheading" style={styles.section}>
          Every style
        </Text>
        {TYPOGRAPHY_NAMES.map((name) => {
          const token = typographyTokens[name];
          const isNumeral = token.numeral;
          return (
            <View key={name} style={styles.row}>
              <Text variant="caption" themeColor="textTertiary">
                {`${name}  ${token.fontSize}/${token.lineHeight}  w${token.fontWeight}`}
              </Text>
              <Text variant={name} uppercaseFor={name === 'label' ? 'section-header' : undefined}>
                {isNumeral ? '120,000' : SAMPLE}
              </Text>
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: Spacing.three, paddingBottom: Spacing.six },
  section: { marginTop: Spacing.five },
  gap: { height: Spacing.three },
  row: { marginTop: Spacing.three },
});
