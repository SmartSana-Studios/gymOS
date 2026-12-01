import { memo, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { StampSegments } from '@/components/StampSegments';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/hooks/use-theme';
import { loyaltyProgressSpec } from '@/lib/homeStackSpec';
import { loyaltyShape } from '@/lib/homeView';

/**
 * Story 34.6 (UX-DR68; DESIGN.md "loyalty-progress"): "n / N" in `stat-numeral`, then N segments (the shared `StampSegments`, which the comeback card also uses) of height 8 with a 4 gap (a continuous bar of the same height
 * above 12), the filled part in the gym accent, then the caption. The whole block is ONE accessibility element read as `label` (the existing
 * `home.rewards.guestLabel` or `subscriberLabel` sentence); everything inside is hidden from assistive technology. Prop-only: `RewardsCard` words it.
 */
export interface LoyaltyProgressProps {
  current: number;
  total: number;
  /** The "n / N" text (`home.rewards.counter`). */
  counter: string;
  /** What a screen reader says for the whole block. */
  label: string;
  caption: string;
  /** The adjusted gym accent (`useAccent().fill`). */
  accent: string;
}

const styles = StyleSheet.create({
  bar: { overflow: 'hidden' },
  block: {},
});

function LoyaltyProgressBase({ current, total, counter, label, caption, accent }: LoyaltyProgressProps) {
  const theme = useTheme();
  const spec = loyaltyProgressSpec(theme.colors);
  const shape = loyaltyShape(current, total);
  const blockStyle = useMemo(() => [styles.block, { gap: spec.blockGap }], [spec.blockGap]);
  const barStyle = useMemo(() => [styles.bar, { height: spec.segmentHeight, borderRadius: spec.radius, backgroundColor: spec.track }], [spec]);
  const captionStyle = useMemo(() => ({ color: spec.captionColor }), [spec.captionColor]);
  return (
    <View accessible accessibilityLabel={label}>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={blockStyle}>
        <Text variant={spec.numeralType}>{counter}</Text>
        {shape.kind === 'segments' ? (
          <StampSegments total={shape.total} done={shape.done} color={accent} height={spec.segmentHeight} />
        ) : (
          <View style={barStyle}>
            <View style={{ height: spec.segmentHeight, borderRadius: spec.radius, backgroundColor: accent, width: `${shape.fraction * 100}%` }} />
          </View>
        )}
        <Text variant={spec.captionType} style={captionStyle}>
          {caption}
        </Text>
      </View>
    </View>
  );
}

export const LoyaltyProgress = memo(LoyaltyProgressBase);
