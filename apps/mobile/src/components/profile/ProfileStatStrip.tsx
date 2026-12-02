import { View } from 'react-native';

import { profileStyles as styles } from '@/components/profile/profileStyles';
import { StatNumeral } from '@/components/ui/StatNumeral';
import type { ProfileStat } from '@/lib/profileStats';

type Props = {
  /** From `lib/profileStats.ts`: up to three, already left out where a value does not exist, and empty when the engagement area is off. */
  stats: readonly ProfileStat[];
  /** Above 130% font scale (`lib/profileLayout.ts`): one column of full-width stats instead of three equal columns. */
  stacked: boolean;
};

/** Story 36.2 (MA-12, UX-DR42): the stat strip under the identity block, up to three `StatNumeral`s with captions in equal columns and no borders (one column when
 * `stacked`). It repeats only facts the groups below show in words, and is absent (renders nothing) when there is no stat. Props only. */
export function ProfileStatStrip({ stats, stacked }: Props) {
  if (stats.length === 0) return null;
  return (
    <View style={[styles.stats, stacked && styles.statsStacked]}>
      {stats.map((stat) => (
        <View key={stat.key} style={stacked ? undefined : styles.stat}>
          <StatNumeral value={stat.value} caption={stat.caption} spoken={stat.spoken} />
        </View>
      ))}
    </View>
  );
}
