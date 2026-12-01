import { memo, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { useTheme } from '@/hooks/use-theme';
import { OCCUPANCY_SEGMENT_COUNT } from '@/lib/homeView';
import { occupancyMeterSpec } from '@/lib/homeStackSpec';

/**
 * Story 34.6 (UX-DR10, UX-DR63; DESIGN.md "occupancy-meter"): how busy the gym is, as three small segments filled from the start (`filled` of three) with the
 * word beside them. It is information, not status or progress, so it uses a neutral text colour: no gym accent and no traffic-light colour (`lib/homeStackSpec.ts`).
 * The segments are hidden from assistive technology; the word is the label, so the row reads as the word alone. The caller leaves it out when there is no band.
 */
export interface OccupancyMeterProps {
  /** Segments filled, 1 to 3 (`occupancySegments` in `lib/homeView.ts`). */
  filled: number;
  /** The word beside the meter ("Not busy", "Moderately busy", "Busy"). */
  word: string;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  segments: { flexDirection: 'row', alignItems: 'center' },
  word: { flexShrink: 1 },
});

const SEGMENT_INDEXES = Array.from({ length: OCCUPANCY_SEGMENT_COUNT }, (_, index) => index);

function OccupancyMeterBase({ filled, word }: OccupancyMeterProps) {
  const theme = useTheme();
  const spec = occupancyMeterSpec(theme.colors);
  const rowStyle = useMemo(() => [styles.row, { gap: spec.wordGap }], [spec.wordGap]);
  const segmentsStyle = useMemo(() => [styles.segments, { gap: spec.gap }], [spec.gap]);
  const segmentStyle = useMemo(
    () => ({ width: spec.segmentWidth, height: spec.segmentHeight, borderRadius: spec.segmentRadius }),
    [spec.segmentWidth, spec.segmentHeight, spec.segmentRadius],
  );
  const wordStyle = useMemo(() => [styles.word, { color: spec.wordColor }], [spec.wordColor]);
  return (
    <View style={rowStyle} accessible accessibilityLabel={word}>
      <View style={segmentsStyle} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {SEGMENT_INDEXES.map((index) => (
          <View key={index} style={[segmentStyle, { backgroundColor: index < filled ? spec.filled : spec.empty }]} />
        ))}
      </View>
      <Text variant={spec.wordType} style={wordStyle}>
        {word}
      </Text>
    </View>
  );
}

export const OccupancyMeter = memo(OccupancyMeterBase);
