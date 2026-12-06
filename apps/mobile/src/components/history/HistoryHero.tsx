import { memo } from 'react';
import { View } from 'react-native';

import { CountUpNumeral } from '@/components/CountUpNumeral';
import { historyStyles as styles } from '@/components/history/historyStyles';
import { PHOTOS } from '@/components/ladder/photos';
import { PhotoCard } from '@/components/ladder/PhotoCard';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import type { HistoryHeroView } from '@/lib/historyView';

const HERO_HEIGHT = 220;

type Props = {
  hero: HistoryHeroView;
  viewPlanLabel: string;
  onViewPlan: () => void;
};

/** MA-11, in the Ladder look (2026-12-06): a photo card on the screen margin (the `dumbbell` photo, no faces) with "check-ins this month" as its tag, the count as the display
 * numeral (it counts up once, like the Streak numeral; "20+" is plain text, as it is a lower bound) and the last-payment line as its subtitle. The card is ONE accessible element
 * that reads both sentences. "View Plan" stays a tertiary text action under the card, in the title column. Props only: `lib/historyView.ts` decides every number and word. */
function HistoryHeroBase({ hero, viewPlanLabel, onViewPlan }: Props) {
  return (
    <View style={styles.hero}>
      <View accessible accessibilityLabel={hero.spoken}>
        <PhotoCard
          photo={PHOTOS.dumbbell}
          height={HERO_HEIGHT}
          tag={hero.tag}
          subtitle={hero.line ?? undefined}
          lead={hero.atLeast ? <Text variant="display-numeral">{`${hero.count}+`}</Text> : <CountUpNumeral value={hero.count} label={hero.spoken} variant="display-numeral" />}
        />
      </View>
      <ViewPlanLink label={viewPlanLabel} onPress={onViewPlan} />
    </View>
  );
}

/** The "View Plan" link alone: what stays above the error face when no hero can be drawn. */
export function ViewPlanLink({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <View style={styles.viewPlan}>
      <Button label={label} variant="tertiary" size="compact" onPress={onPress} />
    </View>
  );
}

export const HistoryHero = memo(HistoryHeroBase);
