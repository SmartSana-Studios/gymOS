import { View } from 'react-native';

import { profileStyles as styles } from '@/components/profile/profileStyles';
import { Skeleton, SkeletonGroup } from '@/components/ui/Skeleton';

const GROUP_ROWS = [2, 4, 2];
const HEADER_HEIGHT = 14;
const ROW_HEIGHT = 56;
const AVATAR = 72;
const NAME_HEIGHT = 38;

/** Story 36.2 (UX-DR140): what Profile shows while it loads instead of a spinner, shaped like what replaces it: the avatar block, a name line and a "gym · plan" line,
 * then three section headers with two, four and two row blocks. One `SkeletonGroup` (one shared native-driver opacity; static under Reduce Motion; "Loading" to a screen
 * reader). It replaces only the content under the title: nothing interactive is in it. */
export function ProfileSkeleton() {
  return (
    <SkeletonGroup>
      <View style={styles.identity}>
        <Skeleton shape="block" width={AVATAR} height={AVATAR} />
        <Skeleton width="60%" height={NAME_HEIGHT} />
        <Skeleton width="40%" />
      </View>
      {GROUP_ROWS.map((rows, group) => (
        <View key={group}>
          <View style={styles.skeletonHeader}>
            <Skeleton width="30%" height={HEADER_HEIGHT} />
          </View>
          {Array.from({ length: rows }, (_, row) => (
            <View key={row} style={styles.skeletonRow}>
              <Skeleton shape="block" height={ROW_HEIGHT} />
            </View>
          ))}
        </View>
      ))}
    </SkeletonGroup>
  );
}
