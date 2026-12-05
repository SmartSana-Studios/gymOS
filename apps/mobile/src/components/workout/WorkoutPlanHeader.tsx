import { View } from 'react-native';

import { workoutStyles as styles } from '@/components/workout/workoutStyles';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';

type Props = {
  name: string;
  /** The one summary line ("6 exercises"). */
  summary: string;
  /** Absent for a plan with no exercise. */
  markAllLabel: string | null;
  markAllLoading: boolean;
  markAllDisabled: boolean;
  onMarkAll: () => void;
};

/** MA-26 (UX-DR132): the plan name is the dominant element at `headline` (a header, wrapping in full), one `body` `text-secondary` summary line under it, and "Mark all
 * complete" as a tertiary button on its own line at the start edge, so a long plan name never wraps against it. Props only. */
export function WorkoutPlanHeader({ name, summary, markAllLabel, markAllLoading, markAllDisabled, onMarkAll }: Props) {
  return (
    <View style={styles.planHeader}>
      <Text variant="headline" accessibilityRole="header">
        {name}
      </Text>
      <Text variant="body" themeColor="textSecondary">
        {summary}
      </Text>
      {markAllLabel !== null ? (
        <View style={styles.markAll}>
          <Button label={markAllLabel} variant="tertiary" loading={markAllLoading} disabled={markAllDisabled} onPress={onMarkAll} />
        </View>
      ) : null}
    </View>
  );
}
