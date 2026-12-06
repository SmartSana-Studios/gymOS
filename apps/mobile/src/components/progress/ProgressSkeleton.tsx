import { View } from 'react-native';

import { progressStyles as styles } from '@/components/progress/progressStyles';
import { Skeleton, SkeletonGroup } from '@/components/ui/Skeleton';
import { CHART_HEIGHT } from '@/lib/progressView';

const LABEL_HEIGHT = 14;
const HERO_HEIGHT = 150;
const ROW_HEIGHT = 56;
const ROWS = 3;
const THUMB = 72;
const THUMBS = 3;

/** Story 36.5 (UX-DR140): what Progress shows on its first load instead of a spinner, shaped like what replaces it: the weight card (label, numeral, change, Log), the chart's
 * 160 pt band, one block for the card of three measurement rows and a row of three 72 pt photo thumbnails under their header. One `SkeletonGroup` (one shared native-driver opacity; static under
 * Reduce Motion; "Loading" to a screen reader). It replaces only the content under the title row: the back control is never inside it. */
export function ProgressSkeleton() {
  return (
    <SkeletonGroup>
      <View style={styles.block}>
        <Skeleton shape="block" height={HERO_HEIGHT} />
      </View>
      <View style={styles.block}>
        <Skeleton shape="block" height={CHART_HEIGHT} />
      </View>
      <View style={styles.skeletonHeader}>
        <Skeleton width="30%" height={LABEL_HEIGHT} />
      </View>
      <View style={styles.skeletonRow}>
        <Skeleton shape="block" height={ROW_HEIGHT * ROWS} />
      </View>
      <View style={styles.skeletonHeader}>
        <Skeleton width="30%" height={LABEL_HEIGHT} />
      </View>
      <View style={styles.skeletonThumbs}>
        {Array.from({ length: THUMBS }, (_, thumb) => (
          <Skeleton key={thumb} shape="block" width={THUMB} height={THUMB} />
        ))}
      </View>
    </SkeletonGroup>
  );
}
