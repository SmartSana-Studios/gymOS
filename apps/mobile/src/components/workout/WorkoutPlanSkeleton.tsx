import { View } from 'react-native';

import { workoutStyles as styles } from '@/components/workout/workoutStyles';
import { Skeleton, SkeletonGroup } from '@/components/ui/Skeleton';

const NAME_HEIGHT = 38;
const SUMMARY_HEIGHT = 18;
const ROW_HEIGHT = 72;
const ROWS = 5;

/** Story 36.7 (UX-DR140): what the workout plan shows on its first load instead of a spinner, shaped like what replaces it: the plan name, the summary line, the Mark all line
 * and five rows. One `SkeletonGroup` (one shared native-driver opacity; static under Reduce Motion; "Loading" to a screen reader). It replaces only the content under the
 * title row: the back control and the banners are never inside it. */
export function WorkoutPlanSkeleton() {
  return (
    <SkeletonGroup>
      <View style={styles.planHeader}>
        <Skeleton width="60%" height={NAME_HEIGHT} />
        <Skeleton width="30%" height={SUMMARY_HEIGHT} />
        <Skeleton width="40%" height={SUMMARY_HEIGHT} />
      </View>
      {Array.from({ length: ROWS }, (_, row) => (
        <View key={row} style={styles.skeletonRow}>
          <Skeleton shape="block" height={ROW_HEIGHT} />
        </View>
      ))}
    </SkeletonGroup>
  );
}
