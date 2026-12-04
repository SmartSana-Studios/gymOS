import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Skeleton, SkeletonGroup } from '@/components/ui/Skeleton';
import { radiusTokens, spacingTokens } from '@/constants/tokens';
import { useTheme } from '@/hooks/use-theme';

const NAME_HEIGHT = 34;
const PRICE_HEIGHT = 52;
const ROW_HEIGHT = 56;
const ROWS = 3;

const styles = StyleSheet.create({
  summary: { gap: spacingTokens['4'] },
  card: { gap: spacingTokens['4'], padding: spacingTokens['5'], borderRadius: radiusTokens.xl },
  price: { gap: spacingTokens['1'] },
  rows: { gap: spacingTokens['2'] },
});

/** Story 37.7 (UX-DR140): what the plan step shows on its first load instead of a spinner, shaped like what replaces it: the plan name, the price block and three rows. One
 * `SkeletonGroup` (one shared native-driver opacity; static under Reduce Motion; "Loading" to a screen reader). It replaces only what is under the title, so the back control, the
 * progress and the title are never inside it. Props only. */
function OnboardingPlanSkeletonBase() {
  const { colors } = useTheme();
  return (
    // `surface`: the blocks take the raised fill, so they show on the summary card as well as on the page.
    <SkeletonGroup parent="surface" style={styles.summary}>
      <View style={[styles.card, { backgroundColor: colors.surface }]}>
        <Skeleton width="60%" height={NAME_HEIGHT} />
        <View style={styles.price}>
          <Skeleton width="70%" height={PRICE_HEIGHT} />
          <Skeleton width="30%" />
        </View>
      </View>
      <View style={styles.rows}>
        {Array.from({ length: ROWS }, (_, row) => (
          <Skeleton key={row} shape="block" height={ROW_HEIGHT} />
        ))}
      </View>
    </SkeletonGroup>
  );
}

export const OnboardingPlanSkeleton = memo(OnboardingPlanSkeletonBase);
