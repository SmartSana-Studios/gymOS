import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import type { HomeOccupancyBand } from '@/lib/homeView';

// Story 8.5: re-tuned for the dark theme, same semantic hues as
// constants/subscription-status.ts's STATUS_COLORS.
const OCCUPANCY_COLORS: Record<HomeOccupancyBand, { bg: string; text: string }> = {
  low: { bg: '#123321', text: '#4ADE80' },
  medium: { bg: '#3A2A12', text: '#FBBF24' },
  busy: { bg: '#3A1414', text: '#F87171' },
};

/** Story 34.3: the gym's current occupancy band as a small pill. */
export function HomeOccupancyPill({ band }: { band: HomeOccupancyBand }) {
  const { t } = useTranslation();
  return (
    <View style={[styles.occupancyPill, { backgroundColor: OCCUPANCY_COLORS[band].bg }]}>
      <ThemedText type="small" style={{ color: OCCUPANCY_COLORS[band].text }}>
        {t(`home.occupancy.${band}`)}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  occupancyPill: {
    alignSelf: 'flex-start',
    borderRadius: Spacing.four,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half,
  },
});
