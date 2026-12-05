import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Text } from '@/components/ui/Text';
import { statContent, STAT_NUMERAL, uppercaseLabels } from '@/lib/ui/structureSpec';

/**
 * Story 32.11 (UX-DR42; DESIGN.md "Stat numeral"): a figure in `stat-numeral`
 * with a `label` caption below, no box. Three in a row make the Profile stat
 * strip, separated by space (the caller lays them out, one per equal column). A
 * value that is a name (the plan) is set in `heading` and may wrap to two lines;
 * pass `kind="name"`. The whole thing is one accessibility element, read as the
 * value then the caption; pass `spoken` (from `lib/spoken.ts`) when the digits
 * read badly. A value that does not exist (null, undefined, blank, NaN) renders
 * nothing at all rather than "0"; the number 0 is a value. Only for data the
 * screen already shows in words.
 *
 * The numeral style is one line, fits down to 0.6 and stops scaling at 130%
 * (Story 32.3's `Text` does that); the caption wraps.
 */
export interface StatNumeralProps {
  value: string | number | null | undefined;
  caption: string;
  /** `numeral` (default) is `stat-numeral`; `name` is `heading` and wraps. */
  kind?: 'numeral' | 'name';
  /** The figure's spoken form ("12 weeks in a row"); the digits are read as written without it. */
  spoken?: string;
  testID?: string;
}

const styles = StyleSheet.create({
  container: { alignItems: 'flex-start', gap: STAT_NUMERAL.captionGap },
  value: { alignSelf: 'stretch' },
});

function StatNumeralBase({ value, caption, kind = 'numeral', spoken, testID }: StatNumeralProps) {
  const { i18n } = useTranslation();
  const content = statContent(value, caption, spoken);
  if (!content) return null;
  return (
    <View style={styles.container} accessible accessibilityLabel={content.label} testID={testID}>
      <Text variant={kind === 'name' ? STAT_NUMERAL.nameType : STAT_NUMERAL.numeralType} style={styles.value}>
        {content.text}
      </Text>
      <Text
        variant={STAT_NUMERAL.captionType}
        themeColor="textSecondary"
        uppercaseFor={uppercaseLabels(i18n.language) ? 'stat-caption' : undefined}>
        {caption}
      </Text>
    </View>
  );
}

export const StatNumeral = memo(StatNumeralBase);
