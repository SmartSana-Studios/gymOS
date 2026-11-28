import { useState } from 'react';
import { useWindowDimensions, View, type LayoutChangeEvent } from 'react-native';

import { Text } from '@/components/ui/Text';
import { amountFit, UNIT_GAP } from '@/lib/numeralFit';

export interface AmountTextProps {
  /** The already formatted digits ("120,000"); `formatFcfa` (Story 33.1) supplies it. */
  value: string;
  /** Count of digits in `value`. */
  digits: number;
  /** Count of separators in `value`. */
  separators: number;
  /** The currency unit, already translated ("FCFA"). */
  unit: string;
  /** Skips measuring when the caller already knows the width. */
  availableWidth?: number;
}

/**
 * Story 32.3 (UX-DR24): a payment amount, the number in `display-numeral` and
 * the unit in `heading`, on the number's baseline when it fits and on its own
 * line below when not (`amountFit`). Until the width is measured the unit sits
 * below, which is always safe.
 */
export function AmountText({ value, digits, separators, unit, availableWidth }: AmountTextProps) {
  const { fontScale } = useWindowDimensions();
  const [measured, setMeasured] = useState<number | null>(null);
  const width = availableWidth ?? measured;

  const fit =
    width === null ? null : amountFit({ digits, separators, fontScale, availableWidth: width });
  const inline = fit?.unitPlacement === 'inline';

  function onLayout(event: LayoutChangeEvent) {
    const next = event.nativeEvent.layout.width;
    if (availableWidth === undefined && next !== measured) setMeasured(next);
  }

  return (
    <View
      onLayout={onLayout}
      style={inline ? { flexDirection: 'row', alignItems: 'baseline', gap: UNIT_GAP } : undefined}
    >
      <Text variant="display-numeral">{value}</Text>
      <Text variant="heading" themeColor="textSecondary">
        {unit}
      </Text>
    </View>
  );
}
