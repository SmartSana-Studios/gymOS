import { View } from 'react-native';

import { planStyles as styles } from '@/components/plan/planStyles';
import { Skeleton, SkeletonGroup } from '@/components/ui/Skeleton';

const NAME_HEIGHT = 38;
const CHIP_HEIGHT = 28;
const ROW_HEIGHT = 56;
const ROWS = 5;

/** Story 36.8 (UX-DR140): what the plan screen shows on its first load instead of a spinner, shaped like what replaces it: the plan name, the status chip, the summary line and
 * five detail rows. One `SkeletonGroup` (one shared native-driver opacity; static under Reduce Motion; "Loading" to a screen reader). It replaces only the content under the
 * title row: the title and the close control are never inside it. */
export function PlanSkeleton() {
  return (
    <SkeletonGroup>
      <View style={styles.summary}>
        <Skeleton width="60%" height={NAME_HEIGHT} />
        <Skeleton width="30%" height={CHIP_HEIGHT} />
        <Skeleton width="50%" />
      </View>
      {Array.from({ length: ROWS }, (_, row) => (
        <View key={row} style={styles.skeletonRow}>
          <Skeleton shape="block" height={ROW_HEIGHT} />
        </View>
      ))}
    </SkeletonGroup>
  );
}
