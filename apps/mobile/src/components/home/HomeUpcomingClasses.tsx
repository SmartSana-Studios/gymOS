import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { ListRow } from '@/components/ui/ListRow';
import { SectionHeader } from '@/components/ui/SectionHeader';
import type { HomeClassRow } from '@/lib/homeView';

/** Story 34.3, rebuilt in Story 34.6: the nearest booked classes (the screen has already dropped cancelled ones and applied the limit) as plain divided rows under a
 * section header whose "See all" opens the bookings. The rows are display only, as they were: the section's "See all" is the one target. Class names ellipsise at two lines. */
export function HomeUpcomingClasses({ rows, onPress }: { rows: readonly HomeClassRow[]; onPress: () => void }) {
  const { t } = useTranslation();
  return (
    <View>
      <SectionHeader title={t('home.upcomingClasses')} onSeeAll={onPress} />
      {rows.map((row, index) => (
        <ListRow key={row.id} icon="calendar-blank" title={row.title} meta={row.meta} truncateTitle divider={index < rows.length - 1} />
      ))}
    </View>
  );
}
