import { StyleSheet, View } from 'react-native';

import { Skeleton, SkeletonGroup } from '@/components/ui/Skeleton';
import { spacingTokens } from '@/constants/tokens';

const STRIP_CELLS = [0, 1, 2, 3, 4, 5, 6];
const SECTIONS = [3, 2];
const HEADER_HEIGHT = 14;
const ROW_HEIGHT = 72;
const STRIP_CELL_HEIGHT = 48;

/** Story 35.2 (UX-DR140): what a Classes sub-tab shows on its first load instead of a spinner, shaped like what replaces it: on Available seven day-strip blocks, then
 * two day headers with three and two rows each. One `SkeletonGroup`, so one shared native-driver opacity value for every block; it is static under Reduce Motion
 * and "Loading" to a screen reader (the group's own label). Nothing in it is read as text. */
export function ClassesSkeleton({ withStrip }: { withStrip: boolean }) {
  return (
    <SkeletonGroup>
      {withStrip ? (
        <View style={styles.strip}>
          {STRIP_CELLS.map((cell) => (
            <View key={cell} style={styles.stripCell}>
              <Skeleton shape="block" height={STRIP_CELL_HEIGHT} />
            </View>
          ))}
        </View>
      ) : null}
      {SECTIONS.map((rows, section) => (
        <View key={section}>
          <View style={styles.header}>
            <Skeleton width="40%" height={HEADER_HEIGHT} />
          </View>
          {Array.from({ length: rows }, (_, row) => (
            <View key={row} style={styles.row}>
              <Skeleton shape="block" height={ROW_HEIGHT} />
            </View>
          ))}
        </View>
      ))}
    </SkeletonGroup>
  );
}

const styles = StyleSheet.create({
  strip: { flexDirection: 'row', gap: spacingTokens['1'], paddingHorizontal: spacingTokens['screen-margin'] },
  stripCell: { flex: 1 },
  header: { paddingHorizontal: spacingTokens['screen-margin'], paddingTop: spacingTokens['section-gap'], paddingBottom: spacingTokens['2'] },
  row: { paddingHorizontal: spacingTokens['screen-margin'], paddingBottom: spacingTokens['2'] },
});
