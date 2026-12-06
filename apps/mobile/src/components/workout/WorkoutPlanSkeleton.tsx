import { View } from 'react-native';

import { workoutStyles as styles } from '@/components/workout/workoutStyles';
import { Skeleton, SkeletonGroup } from '@/components/ui/Skeleton';

const HERO_HEIGHT = 240;
const ROW_HEIGHT = 72;
const ROWS = 4;

/** Story 36.7 (UX-DR140), Ladder look (2026-12-06): what the workout plan shows on its first load instead of a spinner, shaped like what replaces it: the hero photo card and one
 * block for the card of exercise rows (the placeholders take the page's colours, so no card ground sits under them). One `SkeletonGroup` (one shared native-driver opacity; static
 * under Reduce Motion; "Loading" to a screen reader). It replaces only the content under the title row: the back control and the banners are never inside it. */
export function WorkoutPlanSkeleton() {
  return (
    <SkeletonGroup>
      <View style={styles.heroSkeleton}>
        <Skeleton shape="block" height={HERO_HEIGHT} />
      </View>
      <View style={styles.heroSkeleton}>
        <Skeleton shape="block" height={ROW_HEIGHT * ROWS} />
      </View>
    </SkeletonGroup>
  );
}
