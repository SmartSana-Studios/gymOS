import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { spacingTokens } from '@/constants/tokens';

type Props = {
  name: string;
  /** The price as one string ("25,000 FCFA"), from the shared formatter. */
  price: string;
  /** "per month" or "per year". */
  period: string;
  /** The price and its period said as one amount ("25,000 francs CFA per month"). */
  spoken: string;
};

const styles = StyleSheet.create({
  block: { gap: spacingTokens['3'] },
  price: { gap: spacingTokens['1'] },
});

/**
 * Story 37.7 (MA-08, UX-DR24, UX-DR114): the plan name at `title` (a header, wrapping in full) and, under it, the price: the dominant element at `hero-numeral` (one line, shrunk to
 * fit, never scaled past 130%, never split at a digit group) with its period under it at `body` in `text-secondary`. The price and the period are ONE accessible element carrying
 * the spoken amount, so a screen reader never reads the digits or the period on their own. Props only.
 */
function OnboardingPlanSummaryBase({ name, price, period, spoken }: Props) {
  return (
    <View style={styles.block}>
      <Text variant="title" accessibilityRole="header">
        {name}
      </Text>
      <View accessible accessibilityLabel={spoken} style={styles.price}>
        <Text variant="hero-numeral">{price}</Text>
        <Text variant="body" themeColor="textSecondary">
          {period}
        </Text>
      </View>
    </View>
  );
}

export const OnboardingPlanSummary = memo(OnboardingPlanSummaryBase);
