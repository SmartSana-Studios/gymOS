import type { Ref } from 'react';
import { View, type HostInstance } from 'react-native';

import { progressStyles as styles } from '@/components/progress/progressStyles';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/hooks/use-theme';
import type { DeltaRole } from '@/lib/progressView';

type Props = {
  /** "Current weight". */
  label: string;
  /** The current weight as written ("72.4 kg"), or null when none is logged yet. */
  weight: string | null;
  /** "No weight logged yet", shown in place of the numeral when `weight` is null. */
  noWeight: string;
  /** "+1.5 kg since start", or null with no change to show. */
  delta: string | null;
  /** The delta's role from `resolveDeltaColor`: success or neutral, never a danger one. */
  deltaRole: DeltaRole;
  logLabel: string;
  onLog: () => void;
  /** The native element of "Log", so the screen reader's focus returns to it when the sheet closes. */
  logRef: Ref<HostInstance>;
  /** Above 130% font scale (`progressHeaderStacks`) Log drops under the numeral. */
  stacked: boolean;
};

/** Story 36.5 (MA-15, UX-DR137): the weight block above the chart. The current weight is the chart's caption at `hero-numeral` (one line, shrinks to fit, stops scaling at 130%:
 * `Text` does that for a numeral style), the "since start" change under it in the status text of its role (green only toward the goal, the quiet grey otherwise, never red,
 * and always with its words and its sign, so never colour alone), and "Log" the one primary button at the end edge. Props only. */
export function ProgressWeightBlock({ label, weight, noWeight, delta, deltaRole, logLabel, onLog, logRef, stacked }: Props) {
  const { colors } = useTheme();
  return (
    <View style={[styles.padded, styles.weightRow, stacked && styles.weightStacked]}>
      <View style={styles.weightText}>
        <Text variant="label" themeColor="textSecondary">
          {label}
        </Text>
        {weight != null ? <Text variant="hero-numeral">{weight}</Text> : <Text variant="body">{noWeight}</Text>}
        {delta != null ? (
          <Text variant="body" style={{ color: colors.status[deltaRole].text }}>
            {delta}
          </Text>
        ) : null}
      </View>
      <View style={stacked ? styles.logAction : undefined}>
        <Button ref={logRef} label={logLabel} onPress={onLog} />
      </View>
    </View>
  );
}
