import { View } from 'react-native';

import { historyStyles as styles } from '@/components/history/historyStyles';
import { Skeleton, SkeletonGroup } from '@/components/ui/Skeleton';

const HEADER_HEIGHT = 14;
const ROW_HEIGHT = 72;
const ROWS = 4;

/** Story 36.9 (UX-DR140): what a History segment shows on its first load instead of a spinner, shaped like what replaces it: a month header and four divided rows. One
 * `SkeletonGroup` (one shared native-driver opacity; static under Reduce Motion; "Loading" to a screen reader). It replaces only the list under the title row, the summary row
 * and the segmented control: those are never inside it. */
export function HistorySkeleton() {
  return (
    <SkeletonGroup>
      <View style={styles.skeletonHeader}>
        <Skeleton width="40%" height={HEADER_HEIGHT} />
      </View>
      {Array.from({ length: ROWS }, (_, row) => (
        <View key={row} style={styles.skeletonRow}>
          <Skeleton shape="block" height={ROW_HEIGHT} />
        </View>
      ))}
    </SkeletonGroup>
  );
}
