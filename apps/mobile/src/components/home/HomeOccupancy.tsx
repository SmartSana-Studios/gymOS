import { useTranslation } from 'react-i18next';

import { OccupancyMeter } from '@/components/home/OccupancyMeter';
import { occupancySegments, type HomeOccupancyBand } from '@/lib/homeView';

/** Story 34.3 / 34.6: the gym's current occupancy as a plain row, the three-segment meter with the existing word (`home.occupancy.low|medium|busy`). The screen
 * leaves it out when the band is null or its read failed. */
export function HomeOccupancy({ band }: { band: HomeOccupancyBand }) {
  const { t } = useTranslation();
  return <OccupancyMeter filled={occupancySegments(band)} word={t(`home.occupancy.${band}`)} />;
}
