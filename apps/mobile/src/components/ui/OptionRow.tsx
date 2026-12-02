import { memo, useCallback, useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { FocusRing, useFocusRing } from '@/components/ui/FocusRing';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import type { IconName } from '@/constants/icons';
import { spacingTokens } from '@/constants/tokens';
import { useAccent } from '@/hooks/use-gym-accent-color';
import { useTheme } from '@/hooks/use-theme';
import type { LadderLine } from '@/lib/onboardingOptions';
import { OPTION_GRID_CHECK_INSET, OPTION_GRID_GLYPH_SIZE, optionGridSpec, optionLadderSpec, optionRowMinHeight, optionRowSpec } from '@/lib/ui/optionRowSpec';

/**
 * Story 37.1 (UX-DR53; DESIGN.md "Option row"; EXPERIENCE MA-01): one row of a single-choice group, the row variant (the language names of MA-01). Story 37.6 adds the `grid`
 * variant (MA-06: a tile with a 48-point glyph above its label) and the `ladder` variant (MA-07: a rung on a line at the start side, with a description), both over the same pure
 * spec, both a `radio` with the `checked` state; the row variant below is exactly as it was. Full width, no card chrome, content inset by `screen-margin`, the title in `headline` (`titleHeadline`, the language names, each in its own script) or
 * `subheading`, at least 72 or 64 high. Selected: a `check` in `text-primary` at the end edge and a 2-point `accent-fill` underline in place of the `border` divider; the
 * underline is drawn in a slot that is always 2 points high, so selecting never changes the row's size. A tap selects (the caller never deselects). Pressed shows `surface`.
 * The focus ring is drawn inside the row. It is a `radio` with the `checked` state; the caller passes the whole spoken label (name and position) and, on iOS, the language the
 * row is spoken in.
 *
 * The accent is the platform's here: the onboarding screens never mount the gym provider, so `useAccent()` returns the platform accent.
 *
 * Built for the weakest phone: memoised, primitives and one stable `onSelect(value)` as props, no animated value, the styles shared through the spec.
 */
export interface OptionRowProps {
  /** The value `onSelect` gets back (a language code). */
  value: string;
  /** The visible title, in the language it names. */
  label: string;
  selected: boolean;
  onSelect: (value: string) => void;
  /** The whole spoken label (name, position and count); without it the visible title is read. */
  accessibilityLabel?: string;
  /** iOS: the language the row is spoken in (`accessibilityLanguage`); best effort on Android. */
  accessibilityLanguage?: string;
  /** The title is a `headline` (the language rows) and the row is at least 72 high; otherwise `subheading` and 64. */
  titleHeadline?: boolean;
  testID?: string;
  /** Story 37.6: `row` (default, MA-01), `grid` (MA-06) or `ladder` (MA-07). */
  variant?: 'row' | 'grid' | 'ladder';
  /** `grid` and `ladder`: the glyph, a registry name. */
  glyph?: IconName;
  /** `ladder`: the glyph's size in points (24, 32 and 40 with the level). */
  glyphPoints?: number;
  /** `ladder`: the one-line description under the label. */
  description?: string;
  /** `ladder`: where the line runs through this rung. */
  line?: LadderLine;
  /** `grid`: the tile takes the whole width (a large font scale) instead of a bit under half of it. */
  fullWidth?: boolean;
}

const styles = StyleSheet.create({
  row: { width: '100%' },
  content: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacingTokens['3'], paddingVertical: spacingTokens['3'] },
  title: { flex: 1, flexShrink: 1 },
  /** Reserves the check's width whether or not it shows, so selecting never re-wraps the title. */
  checkSlot: { width: 24, height: 24, alignItems: 'center', justifyContent: 'center' },
  slot: { justifyContent: 'flex-end' },
  /** Grid: the glyph above the label, both at the start edge, the check absolute at the end-top corner. */
  tile: { alignItems: 'flex-start', gap: spacingTokens['3'] },
  tileLabel: { alignSelf: 'stretch' },
  tileCheck: { position: 'absolute', top: OPTION_GRID_CHECK_INSET, end: OPTION_GRID_CHECK_INSET },
  /** Ladder: the content row has no vertical padding of its own, so the node column runs the whole rung and the line through it joins its neighbours. */
  rung: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacingTokens['3'] },
  node: { alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
  line: { position: 'absolute' },
  rungText: { flex: 1, flexShrink: 1, gap: spacingTokens['1'], paddingVertical: spacingTokens['3'] },
});

function RowVariant({ value, label, selected, onSelect, accessibilityLabel, accessibilityLanguage, titleHeadline = false, testID }: OptionRowProps) {
  const theme = useTheme();
  const accent = useAccent();
  const focus = useFocusRing();
  const spec = useMemo(() => optionRowSpec(selected, theme.colors, accent), [selected, theme.colors, accent]);
  const handlePress = useCallback(() => onSelect(value), [onSelect, value]);
  const minHeight = optionRowMinHeight(titleHeadline);
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityLanguage={accessibilityLanguage}
      onPress={handlePress}
      onFocus={focus.onFocus}
      onBlur={focus.onBlur}
      testID={testID}
      style={({ pressed }) => [styles.row, { backgroundColor: pressed ? spec.pressedBackground : spec.background }]}>
      <View style={[styles.content, { minHeight: minHeight - spec.underlineSlot, paddingHorizontal: spec.paddingHorizontal }]}>
        <Text variant={titleHeadline ? 'headline' : 'subheading'} style={styles.title}>
          {label}
        </Text>
        <View style={styles.checkSlot}>{spec.showsCheck ? <Icon name="check" size="md" color={spec.checkColor} /> : null}</View>
      </View>
      <View style={[styles.slot, { height: spec.underlineSlot }]}>
        <View style={{ height: spec.lineHeight, backgroundColor: spec.lineColor }} />
      </View>
      <FocusRing visible={focus.focused} radius={0} inside />
    </Pressable>
  );
}

/** The grid tile (MA-06). The border is 1 or 2 points and the padding gives the point back, so the label and the tile's size never move on selection. */
function GridVariant({ value, label, selected, onSelect, accessibilityLabel, glyph = 'star', fullWidth = false, testID }: OptionRowProps) {
  const theme = useTheme();
  const accent = useAccent();
  const focus = useFocusRing();
  const spec = useMemo(() => optionGridSpec(selected, theme.colors, accent), [selected, theme.colors, accent]);
  const handlePress = useCallback(() => onSelect(value), [onSelect, value]);
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={handlePress}
      onFocus={focus.onFocus}
      onBlur={focus.onBlur}
      testID={testID}
      style={({ pressed }) => [
        styles.tile,
        {
          width: fullWidth ? '100%' : '48%',
          minHeight: spec.minHeight,
          borderRadius: spec.radius,
          borderWidth: spec.borderWidth,
          borderColor: spec.borderColor,
          padding: spec.padding,
          backgroundColor: pressed ? spec.pressedBackground : spec.background,
        },
      ]}>
      <Icon name={glyph} size={OPTION_GRID_GLYPH_SIZE} weight={spec.glyphWeight} />
      <Text variant="subheading" style={styles.tileLabel}>
        {label}
      </Text>
      {spec.showsCheck ? (
        <View style={styles.tileCheck}>
          <Icon name="check" size="md" color={spec.checkColor} />
        </View>
      ) : null}
      <FocusRing visible={focus.focused} radius={spec.radius} />
    </Pressable>
  );
}

/** The ladder rung (MA-07): a node column at the start side with the growing glyph on a 2-point line, the label with its description, the check at the end edge, the underline. */
function LadderVariant({ value, label, selected, onSelect, accessibilityLabel, glyph = 'barbell', glyphPoints, description, line, testID }: OptionRowProps) {
  const theme = useTheme();
  const accent = useAccent();
  const focus = useFocusRing();
  const spec = useMemo(() => optionLadderSpec(selected, theme.colors, accent), [selected, theme.colors, accent]);
  const handlePress = useCallback(() => onSelect(value), [onSelect, value]);
  const row = spec.row;
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={handlePress}
      onFocus={focus.onFocus}
      onBlur={focus.onBlur}
      testID={testID}
      style={({ pressed }) => [styles.row, { backgroundColor: pressed ? row.pressedBackground : row.background }]}>
      {({ pressed }) => (
        <>
          <View style={[styles.rung, { minHeight: optionRowMinHeight(false) - row.underlineSlot, paddingHorizontal: spec.paddingHorizontal }]}>
            <View style={[styles.node, { width: spec.nodeWidth }]}>
              <View
                style={[
                  styles.line,
                  {
                    start: spec.lineStart,
                    width: spec.lineWidth,
                    backgroundColor: spec.lineColor,
                    top: line?.startsAtMiddle ? '50%' : 0,
                    bottom: line?.endsAtMiddle ? '50%' : -spec.lineBleed,
                  },
                ]}
              />
              <View style={{ paddingVertical: spec.nodeGap, backgroundColor: pressed ? spec.nodePressedBackground : spec.nodeBackground }}>
                <Icon name={glyph} points={glyphPoints} />
              </View>
            </View>
            <View style={styles.rungText}>
              <Text variant="subheading">{label}</Text>
              {description ? (
                <Text variant="body-small" themeColor="textSecondary">
                  {description}
                </Text>
              ) : null}
            </View>
            <View style={styles.checkSlot}>{row.showsCheck ? <Icon name="check" size="md" color={row.checkColor} /> : null}</View>
          </View>
          <View style={[styles.slot, { height: row.underlineSlot }]}>
            <View style={{ height: row.lineHeight, backgroundColor: row.lineColor }} />
          </View>
          <FocusRing visible={focus.focused} radius={0} inside />
        </>
      )}
    </Pressable>
  );
}

function OptionRowBase(props: OptionRowProps) {
  if (props.variant === 'grid') return <GridVariant {...props} />;
  if (props.variant === 'ladder') return <LadderVariant {...props} />;
  return <RowVariant {...props} />;
}

export const OptionRow = memo(OptionRowBase);
