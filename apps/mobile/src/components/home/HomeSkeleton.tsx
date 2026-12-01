import { StyleSheet, View } from 'react-native';

import { Skeleton, SkeletonGroup } from '@/components/ui/Skeleton';
import { spacingTokens } from '@/constants/tokens';

const ROWS = [0, 1, 2];

/** Story 34.6 (UX-DR140): what Home shows on its first load instead of a spinner, shaped like what replaces it: the hero block, a section header and three rows. One `SkeletonGroup`,
 * so one shared native-driver opacity value for every block; it is static under Reduce Motion and "Loading" to a screen reader (the group's own label). It sits under the
 * header, which is already real. */
export function HomeSkeleton({ topSpace }: { topSpace: number }) {
  return (
    <SkeletonGroup>
      <View style={[styles.padded, { marginTop: topSpace }]}>
        <Skeleton shape="block" height={HERO_HEIGHT} />
      </View>
      <View style={[styles.padded, styles.section]}>
        <Skeleton width="40%" />
      </View>
      {ROWS.map((row) => (
        <View key={row} style={[styles.padded, styles.row]}>
          <Skeleton shape="block" height={ROW_HEIGHT} />
        </View>
      ))}
    </SkeletonGroup>
  );
}

const HERO_HEIGHT = 280;
const ROW_HEIGHT = 40;

const styles = StyleSheet.create({
  padded: { paddingHorizontal: spacingTokens['screen-margin'] },
  section: { marginTop: spacingTokens['section-gap'], marginBottom: spacingTokens['2'] },
  row: { marginTop: spacingTokens['3'] },
});
