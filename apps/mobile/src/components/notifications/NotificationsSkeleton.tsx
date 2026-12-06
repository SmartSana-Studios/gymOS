import { View } from 'react-native';

import { notificationsStyles as styles } from '@/components/notifications/notificationsStyles';
import { Skeleton, SkeletonGroup } from '@/components/ui/Skeleton';

const HERO_HEIGHT = 120;
const HEADER_HEIGHT = 14;
const ROW_HEIGHT = 72;
const ROWS = 5;

/** Story 36.12 (UX-DR140): what Notifications shows on its first load instead of a spinner, shaped like what replaces it: the hero card, a day header and one block for the
 * day's rows (the placeholders take the page's colours, so no card ground sits under them). One `SkeletonGroup` (one shared native-driver opacity; static under Reduce Motion;
 * "Loading" to a screen reader). It replaces only the list under the title row: the title is never inside it, and it holds no control. */
export function NotificationsSkeleton() {
  return (
    <SkeletonGroup>
      <View style={styles.heroSkeleton}>
        <Skeleton shape="block" height={HERO_HEIGHT} />
      </View>
      <View style={styles.skeletonHeader}>
        <Skeleton width="30%" height={HEADER_HEIGHT} />
      </View>
      <View style={styles.skeletonRow}>
        <Skeleton shape="block" height={ROW_HEIGHT * ROWS} />
      </View>
    </SkeletonGroup>
  );
}
