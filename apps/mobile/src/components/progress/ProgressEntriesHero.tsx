import { memo } from 'react';
import { View } from 'react-native';

import { CountUpNumeral } from '@/components/CountUpNumeral';
import { progressStyles as styles } from '@/components/progress/progressStyles';
import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import type { EntriesHeroView } from '@/lib/progressEntriesView';

type Props = {
  hero: EntriesHeroView;
};

/** MA-28 in the Ladder look (2026-12-06): a small plain `surface` card on the screen margin (measures stay sober, no photo): the entry count as the numeral (it counts up once,
 * like the Streak numeral), the existing summary sentence under it and the span of dates under that. The card is ONE accessible element read as the sentence and the span,
 * so a screen reader never says the count twice. Props only: `lib/progressEntriesView.ts` (`entriesHero`) decides every number and word. */
function ProgressEntriesHeroBase({ hero }: Props) {
  return (
    <Card style={styles.entriesHero}>
      <View accessible accessibilityLabel={hero.spoken} style={styles.entriesHeroBody}>
        <CountUpNumeral value={hero.count} label={hero.spoken} variant="hero-numeral" />
        <Text variant="body">{hero.line}</Text>
        {hero.range ? (
          <Text variant="body-small" themeColor="textSecondary">
            {hero.range}
          </Text>
        ) : null}
      </View>
    </Card>
  );
}

export const ProgressEntriesHero = memo(ProgressEntriesHeroBase);
