import { memo } from 'react';
import { View } from 'react-native';

import { PHOTOS } from '@/components/ladder/photos';
import { PillButton } from '@/components/ladder/PillButton';
import { PhotoCard } from '@/components/ladder/PhotoCard';
import { Text } from '@/components/ui/Text';
import { workoutStyles as styles } from '@/components/workout/workoutStyles';
import type { WorkoutHeroView } from '@/lib/workoutPlanView';

const HERO_HEIGHT = 240;

type Props = {
  hero: WorkoutHeroView;
  /** Absent for a plan with no exercise. */
  markAllLabel: string | null;
  markAllLoading: boolean;
  markAllDisabled: boolean;
  onMarkAll: () => void;
};

/** MA-26 in the Ladder look (2026-12-06): a photo card on the screen margin (the `headphones` photo, which shows a bodybuilder). The summary line is its tag, the plan name its large uppercase
 * title and "done of total" ("1/4") the numeral lead in `display-numeral` (one plain text node: a numeral input beside other text would take the width of its own field on the web). The name and the numeral are ONE accessible element that reads the plan name
 * and the sentence "2 of 4 exercises done" (it is the screen's header); "Mark all complete" is a compact pill in the card and stays its own control. A plan with no exercise
 * draws no numeral and no pill. Props only: `lib/workoutPlanView.ts` decides every number and word. */
function WorkoutHeroBase({ hero, markAllLabel, markAllLoading, markAllDisabled, onMarkAll }: Props) {
  return (
    <View style={styles.hero}>
      <PhotoCard
        photo={PHOTOS.headphones}
        height={HERO_HEIGHT}
        tag={hero.tag}
        lead={
          <View accessible accessibilityRole="header" accessibilityLabel={hero.spoken} style={styles.heroLead}>
            <Text variant="headline" style={styles.heroName}>
              {hero.name}
            </Text>
            {hero.showNumeral ? (
              <Text variant="display-numeral">{hero.numeral}</Text>
            ) : null}
          </View>
        }>
        {markAllLabel !== null ? (
          <View style={styles.heroAction}>
            <PillButton size="compact" label={markAllLabel} loading={markAllLoading} disabled={markAllDisabled} onPress={onMarkAll} />
          </View>
        ) : null}
      </PhotoCard>
    </View>
  );
}

export const WorkoutHero = memo(WorkoutHeroBase);
