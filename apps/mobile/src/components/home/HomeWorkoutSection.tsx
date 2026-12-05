import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { ListRow } from '@/components/ui/ListRow';
import { SectionHeader } from '@/components/ui/SectionHeader';

/** Story 13.3, drawn from props in Story 34.3, rebuilt in Story 34.6: "My workout plan" as a section header over one plain row (the plan's name, ellipsised at two
 * lines, a caret), the whole row a button to the plan. No mockup covers a workout-plan entry point on the member app, so it mirrors the upcoming classes precedent
 * (shown only when applicable, not an always-visible empty state). The screen leaves it out when the plan has no name. */
export function HomeWorkoutSection({ planName, onPress }: { planName: string; onPress: () => void }) {
  const { t } = useTranslation();
  return (
    <View>
      <SectionHeader title={t('home.myWorkoutPlan')} />
      <ListRow icon="barbell" title={planName} truncateTitle divider={false} onPress={onPress} accessibilityRole="button" />
    </View>
  );
}
