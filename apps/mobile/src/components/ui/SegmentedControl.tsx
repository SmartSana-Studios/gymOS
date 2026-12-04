import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, Easing, I18nManager, Platform, Pressable, StyleSheet, useWindowDimensions, View, type LayoutChangeEvent } from 'react-native';

import { FocusRing, useFocusRing } from '@/components/ui/FocusRing';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { motionEasings } from '@/constants/motion';
import { radiusTokens, spacingTokens } from '@/constants/tokens';
import { useAccent } from '@/hooks/use-gym-accent-color';
import { useReduceMotion } from '@/hooks/use-reduce-motion';
import { useTheme } from '@/hooks/use-theme';
import {
  SEGMENT_GAP,
  SEGMENT_INSET,
  segmentedContainerRole,
  segmentedLayout,
  segmentedSpec,
  segmentHint,
  segmentMinHeight,
  segmentPosition,
  segmentRole,
  segmentWidth,
  selectedSegmentIndex,
  STACKED_ROW_MIN_HEIGHT,
  thumbOffset,
  type SegmentedLayout,
  type SegmentedSpec,
} from '@/lib/ui/segmentedSpec';

export interface SegmentedControlOption<T extends string> {
  value: T;
  label: string;
}

export interface SegmentedControlProps<T extends string> {
  options: SegmentedControlOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Story 36.2: the group's name (the visible label above the control, "Appearance"). It names the container and is joined to every option's position hint. */
  label?: string;
  /** PREVIEW (2026-12-04): a shorter control for a settings card. The hit area keeps the touch minimum through `hitSlop`. */
  compact?: boolean;
}

/**
 * Story 32.9 (UX-DR46, UX-DR155; DESIGN.md "Segmented control"). Same props as
 * before. A pill track on `surface` with a `border`; the selected segment is a
 * `surface-raised` thumb with a 2-pt `accent-fill` outline (an outline, not a
 * fill, so a screen with this control and a primary button shows one filled
 * accent element) and a `body-strong` label. The thumb slides over
 * `duration-quick` (it jumps under Reduce Motion). Labels wrap; above a font
 * scale of 1.3 the options stack into radio rows. A screen reader hears the
 * role (`tab`, or `radio` when stacked), the selected state and "1 of 3".
 *
 * Every look is `lib/ui/segmentedSpec.ts`; the spec is memoised per theme and
 * accent so a render builds nothing.
 */
export function SegmentedControl<T extends string>({ options, value, onChange, label, compact }: SegmentedControlProps<T>) {
  const theme = useTheme();
  const accent = useAccent();
  const { fontScale } = useWindowDimensions();
  const layout = segmentedLayout(fontScale);
  const spec = useMemo(() => segmentedSpec(theme.colors, accent), [theme.colors, accent]);
  // -1 when `value` matches no option: nothing is drawn as selected (the first option is not picked for it).
  const selectedIndex = selectedSegmentIndex(options, value);
  if (options.length === 0) return null;
  return layout === 'stack' ? (
    <StackedRows options={options} selectedIndex={selectedIndex} onChange={onChange} spec={spec} groupLabel={label} />
  ) : (
    <SegmentRow options={options} selectedIndex={selectedIndex} onChange={onChange} spec={spec} groupLabel={label} compact={compact} />
  );
}

interface PartProps<T extends string> {
  options: SegmentedControlOption<T>[];
  selectedIndex: number;
  onChange: (value: T) => void;
  spec: SegmentedSpec;
  groupLabel?: string;
  compact?: boolean;
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', borderWidth: 1, padding: SEGMENT_INSET, gap: SEGMENT_GAP },
  thumb: { position: 'absolute', top: SEGMENT_INSET, bottom: SEGMENT_INSET, start: SEGMENT_INSET },
  option: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 8,
    // Story 32.5: hit area at least 44 on iOS and 48 on Android (DoD-S5). Labels wrap instead of clipping at large text sizes and in French.
    minHeight: segmentMinHeight(Platform.OS),
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionCompact: { minHeight: 34, paddingVertical: 4 },
  label: { textAlign: 'center' },
  stack: { gap: spacingTokens['touch-gap'] },
  row: { minHeight: STACKED_ROW_MIN_HEIGHT, flexDirection: 'row', alignItems: 'center', gap: spacingTokens['4'], borderRadius: radiusTokens.control },
  rowLabel: { flex: 1 },
});

const COMPACT_SLOP = { top: 7, bottom: 7 };
const SLIDE_EASING = Easing.bezier(...motionEasings.standard);
const RTL = I18nManager.isRTL;

function useMark(position: { index: number; count: number }, groupLabel?: string) {
  const { t } = useTranslation();
  return segmentHint(t('controls.positionOf', position), groupLabel);
}

function SegmentRow<T extends string>({ options, selectedIndex, onChange, spec, groupLabel, compact }: PartProps<T>) {
  const reduceMotion = useReduceMotion();
  const [optionWidth, setOptionWidth] = useState(0);
  const [x] = useState(() => new Animated.Value(0));
  const laidOut = useRef(false);

  const handleLayout = (event: LayoutChangeEvent) => {
    setOptionWidth(segmentWidth(event.nativeEvent.layout.width, options.length));
  };

  useEffect(() => {
    if (optionWidth === 0 || selectedIndex < 0) return;
    const target = thumbOffset(selectedIndex, optionWidth + SEGMENT_GAP, RTL);
    if (!laidOut.current || reduceMotion) {
      laidOut.current = true;
      x.setValue(target);
      return;
    }
    const slide = Animated.timing(x, { toValue: target, duration: spec.slideMs, easing: SLIDE_EASING, useNativeDriver: true });
    slide.start();
    return () => slide.stop();
  }, [selectedIndex, optionWidth, reduceMotion, spec.slideMs, x]);

  const trackStyle = useMemo(
    () => [styles.track, { backgroundColor: spec.trackBackground, borderColor: spec.trackBorder, borderRadius: spec.trackRadius }],
    [spec],
  );
  const thumbStyle = useMemo(
    () => [
      styles.thumb,
      {
        backgroundColor: spec.thumbBackground,
        borderColor: spec.thumbBorder,
        borderWidth: spec.thumbBorderWidth,
        borderRadius: spec.trackRadius,
        width: optionWidth,
        transform: [{ translateX: x }],
      },
    ],
    [spec, optionWidth, x],
  );

  return (
    <View style={trackStyle} accessibilityRole={segmentedContainerRole('row')} accessibilityLabel={groupLabel} onLayout={handleLayout}>
      {optionWidth > 0 && selectedIndex >= 0 ? <Animated.View pointerEvents="none" style={thumbStyle} /> : null}
      {options.map((option, index) => (
        <Segment
          key={option.value}
          label={option.label}
          selected={index === selectedIndex}
          position={segmentPosition(index, options.length)}
          layout="row"
          groupLabel={groupLabel}
          spec={spec}
          // Before the first layout the thumb is not drawn yet, so the selected segment draws its own thumb colours.
          bare={optionWidth === 0 || selectedIndex < 0}
          compact={compact}
          onPress={() => onChange(option.value)}
        />
      ))}
    </View>
  );
}

function Segment({
  label,
  selected,
  position,
  layout,
  groupLabel,
  spec,
  bare,
  compact,
  onPress,
}: {
  label: string;
  selected: boolean;
  position: { index: number; count: number };
  layout: SegmentedLayout;
  groupLabel?: string;
  spec: SegmentedSpec;
  bare: boolean;
  compact?: boolean;
  onPress: () => void;
}) {
  const focus = useFocusRing();
  const hint = useMark(position, groupLabel);
  const bareStyle = useMemo(
    () => (bare && selected ? { backgroundColor: spec.thumbBackground, borderColor: spec.thumbBorder, borderWidth: spec.thumbBorderWidth, borderRadius: spec.trackRadius } : null),
    [bare, selected, spec],
  );
  const labelStyle = useMemo(() => [styles.label, { color: selected ? spec.selectedLabel : spec.unselectedLabel }], [selected, spec]);
  return (
    <Pressable
      accessibilityRole={segmentRole(layout)}
      accessibilityState={{ selected }}
      accessibilityHint={hint}
      onPress={onPress}
      onFocus={focus.onFocus}
      onBlur={focus.onBlur}
      hitSlop={compact ? COMPACT_SLOP : undefined}
      style={[styles.option, compact && styles.optionCompact, bareStyle]}>
      <Text variant={compact ? (selected ? 'body-small-strong' : 'body-small') : selected ? spec.selectedType : spec.unselectedType} style={labelStyle}>
        {label}
      </Text>
      <FocusRing visible={focus.focused} radius={spec.trackRadius} />
    </Pressable>
  );
}

function StackedRows<T extends string>({ options, selectedIndex, onChange, spec, groupLabel }: PartProps<T>) {
  return (
    <View style={styles.stack} accessibilityRole={segmentedContainerRole('stack')} accessibilityLabel={groupLabel}>
      {options.map((option, index) => (
        <StackedRow
          key={option.value}
          label={option.label}
          selected={index === selectedIndex}
          position={segmentPosition(index, options.length)}
          groupLabel={groupLabel}
          spec={spec}
          onPress={() => onChange(option.value)}
        />
      ))}
    </View>
  );
}

function StackedRow({
  label,
  selected,
  position,
  groupLabel,
  spec,
  onPress,
}: {
  label: string;
  selected: boolean;
  position: { index: number; count: number };
  groupLabel?: string;
  spec: SegmentedSpec;
  onPress: () => void;
}) {
  const focus = useFocusRing();
  const hint = useMark(position, groupLabel);
  const borderWidth = selected ? spec.thumbBorderWidth : 1;
  const rowStyle = useMemo(
    () => [
      styles.row,
      {
        backgroundColor: selected ? spec.thumbBackground : spec.trackBackground,
        borderColor: selected ? spec.thumbBorder : spec.trackBorder,
        borderWidth,
        // The border grows from 1 to 2 when selected; the padding gives that point back so the label does not move.
        paddingHorizontal: spacingTokens['4'] - borderWidth,
        paddingVertical: spacingTokens['2'],
      },
    ],
    [selected, spec, borderWidth],
  );
  const labelStyle = useMemo(() => [styles.rowLabel, { color: selected ? spec.selectedLabel : spec.unselectedLabel }], [selected, spec]);
  return (
    <Pressable
      accessibilityRole={segmentRole('stack')}
      accessibilityState={{ selected, checked: selected }}
      accessibilityHint={hint}
      onPress={onPress}
      onFocus={focus.onFocus}
      onBlur={focus.onBlur}
      style={rowStyle}>
      <Text variant={selected ? spec.selectedType : spec.unselectedType} style={labelStyle}>
        {label}
      </Text>
      {selected ? <Icon name="check" size="md" /> : null}
      <FocusRing visible={focus.focused} radius={radiusTokens.control} />
    </Pressable>
  );
}
