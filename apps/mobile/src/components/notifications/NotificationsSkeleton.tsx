import { View } from 'react-native';

import { notificationsStyles as styles } from '@/components/notifications/notificationsStyles';
import { Skeleton, SkeletonGroup } from '@/components/ui/Skeleton';

const HEADER_HEIGHT = 14;
const ROW_HEIGHT = 72;
const ROWS = 5;

/** Story 36.12 (UX-DR140): what Notifications shows on its first load instead of a spinner, shaped like what replaces it: a day header and five divided rows. One `SkeletonGroup`
 * (one shared native-driver opacity; static under Reduce Motion; "Loading" to a screen reader). It replaces only the list under the title row and the summary line: those are
 * never inside it, and it holds no control. */
export function NotificationsSkeleton() {
  return (
    <SkeletonGroup>
      <View style={styles.skeletonHeader}>
        <Skeleton width="30%" height={HEADER_HEIGHT} />
      </View>
      {Array.from({ length: ROWS }, (_, row) => (
        <View key={row} style={styles.skeletonRow}>
          <Skeleton shape="block" height={ROW_HEIGHT} />
        </View>
      ))}
    </SkeletonGroup>
  );
}
