import { View } from 'react-native';

import { progressStyles as styles } from '@/components/progress/progressStyles';
import { Skeleton, SkeletonGroup } from '@/components/ui/Skeleton';

const HERO_HEIGHT = 84;
const ROW_HEIGHT = 56;
const ROWS = 5;

/** Story 36.6 (UX-DR140): what the entries list shows on its first load instead of a spinner, shaped like what replaces it: the hero card and one block for the card of five divided rows (the placeholders take the page's colours). One
 * `SkeletonGroup` (one shared native-driver opacity; static under Reduce Motion; "Loading" to a screen reader). It replaces only the content under the title row: the back
 * control and the offline banner are never inside it. */
export function ProgressEntriesSkeleton() {
  return (
    <SkeletonGroup>
      <View style={styles.skeletonRow}>
        <Skeleton shape="block" height={HERO_HEIGHT} />
      </View>
      <View style={styles.skeletonRow}>
        <Skeleton shape="block" height={ROW_HEIGHT * ROWS} />
      </View>
    </SkeletonGroup>
  );
}
