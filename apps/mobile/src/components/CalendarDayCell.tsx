import { memo } from 'react';
import { Animated, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import type { IconName } from '@/constants/icons';
import { radiusTokens } from '@/constants/tokens';
import { useAtRiskPulse } from '@/hooks/use-at-risk-pulse';
import { useAccent } from '@/hooks/use-gym-accent-color';
import { useTheme } from '@/hooks/use-theme';
import type { HitSlop } from '@/lib/a11y';
import { bandBox, markKind, marksVisible, MARK_GLYPH, selectedLook, type RunPosition } from '@/lib/calendarLayout';
import type { DayCellView } from '@/lib/calendarView';

const RING = 2;
const INNER_RING_GAP = 3;
const MAX_FONT_SCALE = 1.3;
/** The Icon registry's smallest size is 16; the 10 pt mark is that glyph scaled inside a box of the mark's own size. */
const ICON_NATURAL = 16;

const styles = StyleSheet.create({
  column: { flex: 1, alignItems: 'center', minWidth: 0 },
  band: { position: 'absolute', top: 0, bottom: 0 },
  cell: { borderRadius: radiusTokens.full, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', top: 0, bottom: 0, start: 0, end: 0, borderWidth: RING, borderRadius: radiusTokens.full },
  dashed: { borderStyle: 'dashed' },
  innerRing: {
    position: 'absolute',
    top: INNER_RING_GAP,
    bottom: INNER_RING_GAP,
    start: INNER_RING_GAP,
    end: INNER_RING_GAP,
    borderWidth: RING,
    borderRadius: radiusTokens.full,
  },
  mark: { width: MARK_GLYPH, height: MARK_GLYPH, alignItems: 'center', justifyContent: 'center' },
});

/** The mark under the numeral: the 16 pt registry glyph, centred in a box of the mark's own size and scaled down to it. Hidden from assistive technology (the cell's label
 * carries the words). */
function Mark({ name, tint }: { name: IconName; tint: string }) {
  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.mark}>
      <View style={{ transform: [{ scale: MARK_GLYPH / ICON_NATURAL }] }}>
        <Icon name={name} size="xs" tint={tint} />
      </View>
    </View>
  );
}

export interface CalendarDayCellProps {
  cell: DayCellView;
  /** The visual size from `calendarCellSize`. */
  size: number;
  /** The width of the cell's column (`calendarColumnWidth`): a visit day's band reaches out to it, so side by side it joins its neighbour's. */
  columnWidth: number;
  /** Where the cell sits in a run of visit days in its row (`runPositions`), null when it is not a visit day. */
  run: RunPosition | null;
  /** The 44 pt (48 Android) hit from `hitSlopFor(size, size, Platform.OS)`, computed once by the grid. */
  hitSlop: Readonly<HitSlop>;
  onPress: (date: string) => void;
}

/** One day of the month grid (redesign 2026-12-15, from the owner's "bizarre" at the phone QA): a plain numeral, with nothing round it unless the day has something to say.
 * Layout only: `cell` (lib/calendarView.ts) holds every state and every word. A visit day is a solid `accent.fill` circle with the `on-accent` numeral, and visit days side
 * by side in one row join into one rounded band (`runPositions`, `bandBox`: logical start and end, never across a row). Today is a 2 pt `text-primary` ring on the circle
 * edge; at risk it is a pulsing warning ring, with a visit waiting to sync a dashed `border-strong` ring. The tapped day is a `border` circle behind the numeral (white `surface-raised` vanishes on the light background),
 * or on a visit day a 2 pt `on-accent` ring 3 pt inside the circle. A milestone day carries the star, the Shield Sunday the shield and the at-risk day its hours, one mark
 * under the numeral and never more. A future day is `text-tertiary` and cannot be tapped (no opacity dim). Below 36 pt, or when the text scale makes the stack taller than the cell, no mark is drawn. */
function CalendarDayCellBase({ cell, size, columnWidth, run, hitSlop, onPress }: CalendarDayCellProps) {
  const theme = useTheme();
  const accent = useAccent();
  const { fontScale } = useWindowDimensions();
  const look = selectedLook(cell);
  const mark = markKind(cell, marksVisible(size, fontScale));

  const numeralColor = cell.lit ? accent.onAccent : cell.faded ? theme.colors.textTertiary : cell.bold ? theme.colors.textPrimary : theme.colors.textSecondary;
  const frame = [styles.cell, { width: size, height: size }, look === 'fill' ? { backgroundColor: theme.colors.border } : null];
  const band = run !== null && cell.lit ? bandBox(run, size, columnWidth) : null;
  const radius = size / 2;

  const markView = mark === 'hours' ? (
    <Text
      variant="caption"
      maxFontSizeMultiplier={MAX_FONT_SCALE}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ color: theme.colors.status.warning.text }}>
      {cell.hoursText}
    </Text>
  ) : mark === 'star' ? (
    <Mark name="star" tint={accent.onAccent} />
  ) : mark === 'shield' ? (
    <Mark name="shield" tint={cell.lit ? accent.onAccent : theme.colors.textSecondary} />
  ) : null;

  const body = (
    <>
      {cell.atRisk ? (
        <PulsingRing />
      ) : cell.outline === 'dashed' ? (
        <View pointerEvents="none" style={[styles.ring, styles.dashed, { borderColor: theme.colors.borderStrong }]} />
      ) : cell.outline !== 'none' ? (
        <View pointerEvents="none" style={[styles.ring, { borderColor: theme.colors.textPrimary }]} />
      ) : null}
      {look === 'ring' && <View pointerEvents="none" style={[styles.innerRing, { borderColor: accent.onAccent }]} />}
      <Text variant="body-small-strong" maxFontSizeMultiplier={MAX_FONT_SCALE} style={{ color: numeralColor }}>
        {cell.numeral}
      </Text>
      {markView}
    </>
  );

  const columnStyle = styles.column;
  const bandView =
    band !== null ? (
      <View
        pointerEvents="none"
        style={[
          styles.band,
          {
            start: band.startInset,
            end: band.endInset,
            backgroundColor: accent.fill,
            borderTopStartRadius: band.roundStart ? radius : 0,
            borderBottomStartRadius: band.roundStart ? radius : 0,
            borderTopEndRadius: band.roundEnd ? radius : 0,
            borderBottomEndRadius: band.roundEnd ? radius : 0,
          },
        ]}
      />
    ) : null;

  if (!cell.tappable) {
    return (
      <View style={columnStyle}>
        {bandView}
        <View accessible accessibilityLabel={cell.accessibilityLabel} accessibilityState={DISABLED} style={frame}>
          {body}
        </View>
      </View>
    );
  }

  return (
    <View style={columnStyle}>
      {bandView}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={cell.accessibilityLabel}
        accessibilityState={cell.selected ? SELECTED : NOT_SELECTED}
        hitSlop={hitSlop}
        onPress={() => onPress(cell.date)}
        style={frame}>
        {body}
      </Pressable>
    </View>
  );
}

const DISABLED = Object.freeze({ disabled: true });
const SELECTED = Object.freeze({ selected: true });
const NOT_SELECTED = Object.freeze({ selected: false });

/** The at-risk cell's 2 pt warning ring: it pulses three times on focus (the shared `useAtRiskPulse`), then stays; with reduce-motion on it never moves. */
function PulsingRing() {
  const { opacity } = useAtRiskPulse();
  const theme = useTheme();
  return <Animated.View pointerEvents="none" style={[styles.ring, { borderColor: theme.colors.status.warning.fill, opacity }]} />;
}

export const CalendarDayCell = memo(CalendarDayCellBase);
