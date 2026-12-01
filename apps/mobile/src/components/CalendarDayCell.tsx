import { memo } from 'react';
import { Animated, Pressable, StyleSheet, View, type ViewStyle } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import type { IconName } from '@/constants/icons';
import { radiusTokens } from '@/constants/tokens';
import { useAtRiskPulse } from '@/hooks/use-at-risk-pulse';
import { useAccent } from '@/hooks/use-gym-accent-color';
import { useTheme } from '@/hooks/use-theme';
import type { HitSlop } from '@/lib/a11y';
import { cornerMarkBoxes, cornerMarksVisible, MARK_SIZE, type CornerMarkBox } from '@/lib/calendarLayout';
import type { DayCellView } from '@/lib/calendarView';

const OUTLINE = 2;
const RING_GAP = 3;
const MAX_FONT_SCALE = 1.3;
/** The Icon registry's smallest size is 16; the 12 and 14 pt corner glyphs are that glyph scaled inside a box of the mark's own size. */
const ICON_NATURAL = 16;

const styles = StyleSheet.create({
  column: { flex: 1, alignItems: 'center', minWidth: 0 },
  selectedColumn: { zIndex: 1 },
  cell: { borderRadius: radiusTokens.chip, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  outline: { position: 'absolute', top: -1, bottom: -1, start: -1, end: -1, borderWidth: OUTLINE, borderRadius: radiusTokens.chip + 1 },
  dashed: { borderStyle: 'dashed' },
  ring: {
    position: 'absolute',
    top: -(RING_GAP + OUTLINE),
    bottom: -(RING_GAP + OUTLINE),
    start: -(RING_GAP + OUTLINE),
    end: -(RING_GAP + OUTLINE),
    borderWidth: OUTLINE,
    borderRadius: radiusTokens.chip + RING_GAP + OUTLINE,
  },
  mark: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  shieldMark: { borderRadius: 3 },
});

function boxStyle(box: CornerMarkBox): ViewStyle {
  return { start: box.start, top: box.top, width: box.width, height: box.height };
}

/** A corner glyph at its box: the 16 pt registry glyph, centred in the box and scaled down to the mark's size. Hidden from assistive technology (the cell's label
 * carries the words). */
function CornerGlyph({ name, points, box, tint, background }: { name: IconName; points: number; box: CornerMarkBox; tint: string; background?: string }) {
  const scaled = { transform: [{ scale: points / ICON_NATURAL }] };
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.mark, boxStyle(box), background ? [styles.shieldMark, { backgroundColor: background }] : null]}>
      <View style={scaled}>
        <Icon name={name} size="xs" tint={tint} />
      </View>
    </View>
  );
}

export interface CalendarDayCellProps {
  cell: DayCellView;
  /** The visual size from `calendarCellSize`. */
  size: number;
  /** The 44 pt (48 Android) hit from `hitSlopFor(size, size, Platform.OS)`, computed once by the grid. */
  hitSlop: Readonly<HitSlop>;
  onPress: (date: string) => void;
}

/** Story 35.3 (UX-DR65; MA-18): one day of the month grid, a fixed square centred in its column. Layout only: `cell` (lib/calendarView.ts) holds every state and every
 * word. Each state is told by shape as well as colour: empty is a `border` outline; lit is an `accent.fill` square with an `on-accent` numeral and the check at the
 * end-top corner; today has a 2 pt `text-primary` outline; at risk a 2 pt warning outline (pulsing, finite) with the `clock` at the start-top and the hours in `caption`;
 * a milestone day adds the `star` at the start-top; the Shield Sunday a `shield` at the end-bottom on a `surface` fill; a visit waiting to sync a 2 pt dashed
 * `border-strong` outline; a future day is `text-tertiary` with no outline and cannot be tapped (no opacity dim). The tapped day keeps a 2 pt `text-primary` ring 3 pt
 * outside the cell. Below 32 pt no corner mark and no hours text is drawn. */
function CalendarDayCellBase({ cell, size, hitSlop, onPress }: CalendarDayCellProps) {
  const theme = useTheme();
  const accent = useAccent();
  const marks = cornerMarksVisible(size);
  const boxes = marks ? cornerMarkBoxes(size) : null;

  const numeralColor = cell.lit ? accent.onAccent : cell.faded ? theme.colors.textTertiary : cell.bold ? theme.colors.textPrimary : theme.colors.textSecondary;
  const frame: ViewStyle[] = [
    styles.cell,
    { width: size, height: size },
    cell.lit
      ? { backgroundColor: accent.fill, borderColor: accent.fill }
      : cell.faded
        ? { borderColor: 'transparent' }
        : { borderColor: theme.colors.border },
  ];

  const body = (
    <>
      {cell.atRisk ? (
        <PulsingOutline />
      ) : cell.outline === 'dashed' ? (
        <View pointerEvents="none" style={[styles.outline, styles.dashed, { borderColor: theme.colors.borderStrong }]} />
      ) : cell.outline !== 'none' ? (
        <View pointerEvents="none" style={[styles.outline, { borderColor: theme.colors.textPrimary }]} />
      ) : null}
      {cell.selected && <View pointerEvents="none" style={[styles.ring, { borderColor: theme.colors.textPrimary }]} />}
      <Text variant="body-small-strong" maxFontSizeMultiplier={MAX_FONT_SCALE} style={{ color: numeralColor }}>
        {cell.numeral}
      </Text>
      {boxes && cell.glyph === 'check' && <CornerGlyph name="check" points={MARK_SIZE.check} box={boxes.check} tint={accent.onAccent} />}
      {boxes && cell.glyph === 'clock' && <CornerGlyph name="clock" points={MARK_SIZE.clock} box={boxes.clock} tint={theme.colors.status.warning.text} />}
      {boxes && cell.milestone !== null && <CornerGlyph name="star" points={MARK_SIZE.star} box={boxes.star} tint={accent.onAccent} />}
      {boxes && cell.shield && (
        <CornerGlyph name="shield" points={MARK_SIZE.shield} box={boxes.shield} tint={theme.colors.textSecondary} background={theme.colors.surface} />
      )}
      {boxes && cell.hoursText && (
        <Text
          variant="caption"
          maxFontSizeMultiplier={MAX_FONT_SCALE}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={[styles.mark, { start: boxes.hours.start, top: boxes.hours.top, height: boxes.hours.height, color: theme.colors.status.warning.text }]}>
          {cell.hoursText}
        </Text>
      )}
    </>
  );

  const columnStyle = cell.selected ? [styles.column, styles.selectedColumn] : styles.column;

  if (!cell.tappable) {
    return (
      <View style={columnStyle}>
        <View accessible accessibilityLabel={cell.accessibilityLabel} accessibilityState={DISABLED} style={frame}>
          {body}
        </View>
      </View>
    );
  }

  return (
    <View style={columnStyle}>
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

/** The at-risk cell's 2 pt warning outline: it pulses three times on focus (the shared `useAtRiskPulse`), then stays; with reduce-motion on it never moves. */
function PulsingOutline() {
  const { opacity } = useAtRiskPulse();
  const theme = useTheme();
  return <Animated.View pointerEvents="none" style={[styles.outline, { borderColor: theme.colors.status.warning.fill, opacity }]} />;
}

export const CalendarDayCell = memo(CalendarDayCellBase);
