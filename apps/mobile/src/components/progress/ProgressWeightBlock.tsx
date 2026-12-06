import type { Ref } from 'react';
import { View, type HostInstance } from 'react-native';

import { PillButton } from '@/components/ladder/PillButton';
import { progressStyles as styles } from '@/components/progress/progressStyles';
import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/hooks/use-theme';
import type { ProgressHeroView } from '@/lib/progressView';

type Props = {
  hero: ProgressHeroView;
  logLabel: string;
  onLog: () => void;
  /** The native element of "Log", so the screen reader's focus returns to it when the sheet closes. */
  logRef: Ref<HostInstance>;
  /** Above 130% font scale (`progressHeaderStacks`) Log drops under the numeral. */
  stacked: boolean;
};

/** Story 36.5 (MA-15, UX-DR137), in the Ladder look (2026-12-06): the weight block above the chart is a plain `surface` card on the screen margin (money and measures stay sober,
 * no photo). The current weight is the card's numeral at `hero-numeral` (one line, shrinks to fit, stops scaling at 130%: `Text` does that for a numeral style), the "since
 * start" change under it in the status text of its role (green only toward the goal, the quiet grey otherwise, never red, and always with its words and its sign, so never colour
 * alone), and "Log" the one primary action as a compact pill at the end edge of the label line (so a long weight keeps the card's full width, as in French at 360 wide). The numeral and the change are ONE accessible element that reads the label, the weight and then the change (the drawn label is hidden from a screen reader so it is not read twice); Log stays its own
 * control. Props only: `lib/progressView.ts` (`progressHero`) decides every number and word. */
export function ProgressWeightBlock({ hero, logLabel, onLog, logRef, stacked }: Props) {
  const { colors } = useTheme();
  return (
    <Card style={styles.heroCard}>
      <View style={styles.weightColumn}>
        <View style={[styles.weightHead, stacked && styles.weightStacked]}>
          <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={stacked ? undefined : styles.weightLabel}>
            <Text variant="label" themeColor="textSecondary">
              {hero.label}
            </Text>
          </View>
          <View style={stacked ? styles.logAction : undefined}>
            <PillButton ref={logRef} size="compact" label={logLabel} onPress={onLog} />
          </View>
        </View>
        <View accessible accessibilityLabel={hero.spoken} style={styles.weightText}>
          {hero.weight != null ? <Text variant="hero-numeral">{hero.weight}</Text> : <Text variant="body">{hero.noWeight}</Text>}
          {hero.delta != null ? (
            <Text variant="body" style={{ color: colors.status[hero.deltaRole].text }}>
              {hero.delta}
            </Text>
          ) : null}
        </View>
      </View>
    </Card>
  );
}
