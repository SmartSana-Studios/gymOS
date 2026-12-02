import { memo } from 'react';
import { View } from 'react-native';

import { historyStyles as styles } from '@/components/history/historyStyles';
import { BackControl } from '@/components/ui/BackControl';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';

type Props = {
  title: string;
  /** The one summary sentence of the active segment, or null when it has none. */
  summary: string | null;
  viewPlanLabel: string;
  onBack: () => void;
  onViewPlan: () => void;
};

/** MA-11 (UX-DR125): the title row (Back at the start, the title in `headline`, a header for a screen reader) and, under it, the summary line in `body` `text-secondary` with
 * "View Plan" as a compact tertiary button at the end edge. The summary row wraps, so at a large font scale the button drops to its own line instead of squeezing the
 * sentence. Neither row is ever inside the skeleton. Props only. */
function HistoryHeaderBase({ title, summary, viewPlanLabel, onBack, onViewPlan }: Props) {
  return (
    <>
      <View style={styles.titleRow}>
        <BackControl kind="back" onPress={onBack} />
        <Text variant="headline" accessibilityRole="header" style={styles.title}>
          {title}
        </Text>
      </View>
      <View style={styles.summaryRow}>
        {summary ? (
          <Text variant="body" themeColor="textSecondary" style={styles.summaryText}>
            {summary}
          </Text>
        ) : null}
        <View style={styles.viewPlan}>
          <Button label={viewPlanLabel} variant="tertiary" size="compact" onPress={onViewPlan} />
        </View>
      </View>
    </>
  );
}

export const HistoryHeader = memo(HistoryHeaderBase);
