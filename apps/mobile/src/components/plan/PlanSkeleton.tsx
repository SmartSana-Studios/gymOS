import { View } from 'react-native';

import { planStyles as styles } from '@/components/plan/planStyles';
import { Skeleton, SkeletonGroup } from '@/components/ui/Skeleton';

const HERO_HEIGHT = 220;
const ROW_HEIGHT = 56;
const ROWS = 5;

/** Story 36.8 (UX-DR140): what the plan screen shows on its first load instead of a spinner, shaped like what replaces it: the photo card and, in one block, five detail rows.
 * One `SkeletonGroup` (one shared native-driver opacity; static under Reduce Motion; "Loading" to a screen reader). It replaces only the content under the title row: the title
 * and the close control are never inside it. */
export function PlanSkeleton() {
  return (
    <SkeletonGroup>
      <View style={styles.summary}>
        <Skeleton shape="block" height={HERO_HEIGHT} />
      </View>
      <View style={styles.skeletonRow}>
        <Skeleton shape="block" height={ROW_HEIGHT * ROWS} />
      </View>
    </SkeletonGroup>
  );
}
