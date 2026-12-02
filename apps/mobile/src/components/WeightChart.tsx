import { memo, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View, type GestureResponderEvent } from 'react-native';
import { Circle, Line, Path, Svg } from 'react-native-svg';

import { Text } from '@/components/ui/Text';
import { radiusTokens, spacingTokens } from '@/constants/tokens';
import { useTheme } from '@/hooks/use-theme';
import { CHART_HEIGHT, CHART_PADDING, nearestPointIndex, tooltipStart, tooltipStripHeight, type ChartPoint } from '@/lib/progressView';

/**
 * Story 36.5 (UX-DR77; DESIGN.md "weight-chart" and "Weight chart"): the weight line. 160 high, full width, drawn with `react-native-svg` (no chart library): three `border`
 * gridlines (the top and the bottom of the padded box and the middle), one `accent-fill` line at 2.5 with round joins and caps, 8-pt dots (the selected one larger, with a
 * `background` ring), the highest and lowest weight in a gutter at the start edge and the first and last date under the plot, both `caption` in `text-secondary`, and a
 * tooltip above the plot in `inverse-surface` and `inverse-text` ("date · N kg"), centred on the picked point and held inside the plot.
 *
 * The plot is one touch target: a tap picks the nearest point along the time axis (`nearestPointIndex`), so the 44-pt hit area of every point is the whole 160-pt band and
 * no tap misses. For assistive technology the chart is one element, role `image`, with one sentence (first value, latest value, change); the gutter, the axis row and the dots
 * are hidden from it, and the entries list (Story 36.6) is its equivalent. Props only: the screen owns the geometry (`buildWeightChartGeometry`), the width, the
 * selection and every word. Cheap on the weakest phone: the geometry arrives memoised, one handler on the plot (none per dot), and the only per-selection work is two dots.
 * Right-to-left mirroring of the time axis is the RTL epic's (EXPERIENCE marks it `[ASSUMPTION]`).
 */

export interface WeightChartProps {
  path: string;
  points: ChartPoint[];
  /** The plot's width in points, 0 until it has been measured. */
  width: number;
  onWidth: (width: number) => void;
  selectedIndex: number | null;
  onSelect: (index: number) => void;
  /** The one sentence for assistive technology. */
  accessibilityLabel: string;
  /** "date · N kg" for the selected point, or null with none selected. */
  tooltip: string | null;
  /** The line and dot colour: the gym's adjusted accent fill (the screen reads it from `useGymAccentColor()`, so this piece needs no hook of its own). */
  accent: string;
  /** The axis words: the highest and lowest weight (the number only) and the first and last date. */
  axis: { highest: string; lowest: string; firstDate: string; lastDate: string };
}

const DOT = 4;
const DOT_SELECTED = 6;
const LINE_WIDTH = 2.5;

const styles = StyleSheet.create({
  block: { flexDirection: 'row', paddingHorizontal: spacingTokens['screen-margin'] },
  gutter: { height: CHART_HEIGHT, justifyContent: 'space-between', paddingEnd: spacingTokens['2'], paddingVertical: CHART_PADDING - 8 },
  column: { flex: 1 },
  strip: { justifyContent: 'center' },
  tooltip: { position: 'absolute', top: 0, paddingVertical: spacingTokens['1'], paddingHorizontal: spacingTokens['2'], borderRadius: radiusTokens.sm },
  plot: { height: CHART_HEIGHT },
  axis: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: spacingTokens['1'] },
});

function WeightChartBase({ path, points, width, onWidth, selectedIndex, onSelect, accessibilityLabel, tooltip, accent, axis }: WeightChartProps) {
  const { colors } = useTheme();
  const [tooltipWidth, setTooltipWidth] = useState(0);
  // The strip and the gutter's top margin are one value that grows with the font (a 32 pt strip clipped the scaled tooltip text).
  const strip = tooltipStripHeight(useWindowDimensions().fontScale);
  const selected = selectedIndex != null ? points[selectedIndex] : null;

  const handlePress = (event: GestureResponderEvent) => {
    const index = nearestPointIndex(points, event.nativeEvent.locationX);
    if (index != null) onSelect(index);
  };

  const top = CHART_PADDING;
  const bottom = CHART_HEIGHT - CHART_PADDING;
  const middle = (top + bottom) / 2;

  return (
    <View style={styles.block}>
      <View style={[styles.gutter, { marginTop: strip }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Text variant="caption" themeColor="textSecondary">
          {axis.highest}
        </Text>
        <Text variant="caption" themeColor="textSecondary">
          {axis.lowest}
        </Text>
      </View>
      <View style={styles.column}>
        <View style={[styles.strip, { height: strip }]} pointerEvents="none">
          {tooltip != null && selected != null ? (
            <View
              onLayout={(event) => setTooltipWidth(event.nativeEvent.layout.width)}
              style={[styles.tooltip, { start: tooltipStart(selected.x, tooltipWidth, width), backgroundColor: colors.inverseSurface }]}>
              <Text variant="body-small" style={{ color: colors.inverseText }}>
                {tooltip}
              </Text>
            </View>
          ) : null}
        </View>
        <Pressable accessible accessibilityRole="image" accessibilityLabel={accessibilityLabel} onPress={handlePress} onLayout={(event) => onWidth(event.nativeEvent.layout.width)} style={styles.plot}>
          {width > 0 ? (
            <Svg width={width} height={CHART_HEIGHT} pointerEvents="none">
              {[top, middle, bottom].map((y) => (
                <Line key={y} x1={0} x2={width} y1={y} y2={y} stroke={colors.border} strokeWidth={1} />
              ))}
              <Path d={path} stroke={accent} strokeWidth={LINE_WIDTH} strokeLinejoin="round" strokeLinecap="round" fill="none" />
              {points.map((point, index) => (
                <Circle key={`${point.loggedAt}-${index}`} cx={point.x} cy={point.y} r={DOT} fill={accent} />
              ))}
              {selected ? <Circle cx={selected.x} cy={selected.y} r={DOT_SELECTED} fill={accent} stroke={colors.background} strokeWidth={2} /> : null}
            </Svg>
          ) : null}
        </Pressable>
        <View style={styles.axis} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Text variant="caption" themeColor="textSecondary">
            {axis.firstDate}
          </Text>
          <Text variant="caption" themeColor="textSecondary">
            {axis.lastDate}
          </Text>
        </View>
      </View>
    </View>
  );
}

export const WeightChart = memo(WeightChartBase);
