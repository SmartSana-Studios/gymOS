import { useMemo, useState } from 'react';
import { useWindowDimensions, View, type LayoutChangeEvent } from 'react-native';

import { Text } from '@/components/ui/Text';
import { amountCounts, amountFit, UNIT_GAP } from '@/lib/numeralFit';

export interface AmountTextProps {
  /** The already formatted digits ("120,000"); `formatFcfa` (Story 33.1) supplies it. */
  value: string;
  /** Story 36.11: optional overrides. The counts are derived from `value` (`amountCounts`), so one string is the one source; pass them only to measure something else. */
  digits?: number;
  separators?: number;
  /** The currency unit, already translated ("FCFA"). */
  unit: string;
  /** Story 36.11: the real width of `unit` in em when it is not "FCFA" (the default, `FCFA_UNIT_EM`), so the inline-or-below choice uses the unit's own width. */
  unitEm?: number;
  /** Story 36.11: what a screen reader says for the amount and its unit as one element ("25,000 francs CFA"); defaults to the value and the unit. */
  label?: string;
  /** Skips measuring when the caller already knows the width. */
  availableWidth?: number;
}

/**
 * Story 32.3 (UX-DR24): a payment amount, the number in `display-numeral` and
 * the unit in `heading`, on the number's baseline when it fits and on its own
 * line below when not (`amountFit`). Until the width is measured the unit sits
 * below, which is always safe. Story 36.11: the whole amount is one accessible element
 * (`label`, or the value and the unit), the counts come from `value`, and `unitEm` takes the
 * unit's real width.
 */
export function AmountText({ value, digits, separators, unit, unitEm, label, availableWidth }: AmountTextProps) {
  const { fontScale } = useWindowDimensions();
  const [measured, setMeasured] = useState<number | null>(null);
  const width = availableWidth ?? measured;

  const counts = useMemo(() => amountCounts(value), [value]);
  const fit =
    width === null
      ? null
      : amountFit({ digits: digits ?? counts.digits, separators: separators ?? counts.separators, fontScale, availableWidth: width, unitEm });
  // The unit shares the line only when the whole amount fits there; a number that cannot fit even shrunk keeps the unit below.
  const inline = fit !== null && fit.fits && fit.unitPlacement === 'inline';

  function onLayout(event: LayoutChangeEvent) {
    const next = event.nativeEvent.layout.width;
    if (availableWidth === undefined && next !== measured) setMeasured(next);
  }

  return (
    <View
      accessible
      accessibilityLabel={label ?? `${value} ${unit}`}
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
