import { View } from 'react-native';

import { StatRing } from '@/components/ladder/StatRing';
import { profileStyles as styles } from '@/components/profile/profileStyles';
import { Text } from '@/components/ui/Text';
import type { ProfileStat } from '@/lib/profileStats';

type Props = {
  /** From `lib/profileStats.ts`: up to three, already left out where a value does not exist, and empty when the engagement area is off. */
  stats: readonly ProfileStat[];
  /** Above 130% font scale (`lib/profileLayout.ts`): one column of full-width stats instead of three equal columns. */
  stacked: boolean;
};

/** PREVIEW (2026-12-04): the stats as a row of rings with the numeral inside, after the Ladder and WHOOP profiles on Mobbin. */
export function ProfileStatStrip({ stats, stacked }: Props) {
  if (stats.length === 0) return null;
  return (
    <View style={[styles.stats, stacked && styles.statsStacked]}>
      {stats.map((stat) => (
        <View key={stat.key} accessible accessibilityLabel={stat.spoken} style={[styles.stat, stacked && styles.statStacked]}>
          <StatRing kind={stat.key} value={stat.value} />
          <Text variant="body-small" themeColor="textSecondary" style={styles.statCaption}>
            {stat.caption}
          </Text>
        </View>
      ))}
    </View>
  );
}
