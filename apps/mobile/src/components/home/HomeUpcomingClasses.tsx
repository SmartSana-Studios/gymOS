import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';

import { PHOTOS } from '@/components/ladder/photos';
import { PhotoCard } from '@/components/ladder/PhotoCard';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { spacingTokens } from '@/constants/tokens';
import type { HomeClassRow } from '@/lib/homeView';

const ART = [PHOTOS.back, PHOTOS.headphones, PHOTOS.ropes];

/** 2026-12-04: the nearest booked classes as a sideways row of photo cards, after Ladder on Mobbin. */
export function HomeUpcomingClasses({ rows, onPress }: { rows: readonly HomeClassRow[]; onPress: () => void }) {
  const { t } = useTranslation();
  return (
    <View>
      <SectionHeader title={t('home.upcomingClasses')} onSeeAll={onPress} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scroll} contentContainerStyle={styles.row}>
        {rows.map((row, index) => (
          <PhotoCard key={row.id} photo={ART[index % ART.length]!} height={220} title={row.title} subtitle={row.meta} onPress={onPress} style={styles.card} />
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  // The scroll view clips: room above and below for the cards' focus ring, taken back outside so nothing moves.
  scroll: { marginVertical: -spacingTokens['1'] },
  row: { paddingHorizontal: spacingTokens['screen-margin'], paddingVertical: spacingTokens['1'], gap: spacingTokens['3'] },
  card: { width: 260 },
});
