import { memo, type ReactNode } from 'react';
import { Pressable, StyleSheet, View, type AccessibilityRole, type ViewStyle } from 'react-native';

import { FocusRing, useFocusRing } from '@/components/ui/FocusRing';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import type { IconName } from '@/constants/icons';
import { useTheme } from '@/hooks/use-theme';
import { listRowSpec, type ListRowSpec } from '@/lib/ui/structureSpec';

/**
 * Story 32.11 (UX-DR40; DESIGN.md "Divided list row"): one row of a divided
 * list. Minimum height 56, content inset by `screen-margin`, a `border` divider
 * that starts at the content edge (not full width), an optional 24-pt
 * `text-secondary` icon only where the caller passes one, a `body-strong` title
 * that wraps, an optional `body-small` `text-secondary` meta line, a trailing
 * value or `caret-right`, a pressed state of `surface`. No box and no icon chip;
 * the whole row is the tap target. A row is not a card: the screen draws no
 * container around a list of them.
 *
 * Built for long lists on the weakest phone: memoised, every style a module
 * constant or an object shared by all rows through the colour set
 * (`lib/ui/structureSpec.ts` and the two caches below), no animated value, and a
 * plain row has no state at all. Only a pressable row keeps one boolean for its
 * keyboard focus ring.
 *
 * `ListItem` (the icon chip and the string-sniffed `'→'` and `'×'` meta) stays
 * for the screens that still use it; Story 38.3 removes it.
 */
export interface ListRowProps {
  title: string;
  /** A second line in `body-small`, `text-secondary`. */
  meta?: string;
  icon?: IconName;
  /** A trailing value in `body`, `text-secondary` ("English", "12 members"). */
  value?: string;
  /** A trailing control (a badge, a status chip, a button). Wins over `value` and over the caret. */
  trailing?: ReactNode;
  /** Draws `caret-right` at the end. Defaults to true for a pressable row with no value and no trailing node; pass false to hide it. */
  caret?: boolean;
  /** False on the last row of a list. */
  divider?: boolean;
  onPress?: () => void;
  /** Story 34.6: a gym-authored name (a class, a plan) ellipsises at two lines instead of growing the row. Default: the title wraps in full. */
  truncateTitle?: boolean;
  /** The spoken label when the visible words are not enough. */
  accessibilityLabel?: string;
  accessibilityRole?: AccessibilityRole;
  testID?: string;
}

const styles = StyleSheet.create({
  outer: { minHeight: 56 },
  content: { flexDirection: 'row', alignItems: 'center', minHeight: 56, borderBottomWidth: StyleSheet.hairlineWidth },
  noDivider: { borderBottomWidth: 0 },
  glyph: { alignSelf: 'center' },
  text: { flex: 1 },
  end: { flexShrink: 1, maxWidth: '50%' },
});

interface RowStyles {
  readonly rest: readonly [ViewStyle, ViewStyle];
  readonly pressed: readonly [ViewStyle, ViewStyle];
  readonly content: readonly [ViewStyle, ViewStyle];
  readonly contentLast: readonly [ViewStyle, ViewStyle, ViewStyle];
}

const rowStyleCache = new WeakMap<ListRowSpec, RowStyles>();

/** Built once per colour set and shared by every row, so a long list allocates no style per row. */
function rowStyles(spec: ListRowSpec): RowStyles {
  let cached = rowStyleCache.get(spec);
  if (!cached) {
    const content: ViewStyle = {
      minHeight: spec.minHeight,
      paddingVertical: spec.paddingVertical,
      paddingEnd: spec.insetEnd,
      gap: spec.gap,
      borderBottomColor: spec.divider,
    };
    cached = Object.freeze({
      rest: [styles.outer, { paddingStart: spec.insetStart, backgroundColor: spec.background }] as const,
      pressed: [styles.outer, { paddingStart: spec.insetStart, backgroundColor: spec.pressedBackground }] as const,
      content: [styles.content, content] as const,
      contentLast: [styles.content, content, styles.noDivider] as const,
    });
    rowStyleCache.set(spec, cached);
  }
  return cached;
}

interface RowBodyProps {
  title: string;
  meta?: string;
  icon?: IconName;
  value?: string;
  trailing?: ReactNode;
  showCaret: boolean;
  divider: boolean;
  truncateTitle: boolean;
}

function RowBody({ title, meta, icon, value, trailing, showCaret, divider, truncateTitle }: RowBodyProps) {
  const spec = listRowSpec(useTheme().colors);
  const shared = rowStyles(spec);
  const hasTrailing = trailing !== undefined && trailing !== null;
  return (
    <View style={divider ? shared.content : shared.contentLast}>
      {icon ? (
        <View style={styles.glyph}>
          <Icon name={icon} size={spec.icon} color="text-secondary" />
        </View>
      ) : null}
      <View style={styles.text}>
        <Text variant={spec.titleType} truncate={truncateTitle ? 'two-lines' : 'none'}>
          {title}
        </Text>
        {meta ? (
          <Text variant={spec.metaType} themeColor="textSecondary">
            {meta}
          </Text>
        ) : null}
      </View>
      {hasTrailing ? (
        trailing
      ) : value ? (
        <Text variant={spec.valueType} themeColor="textSecondary" style={styles.end}>
          {value}
        </Text>
      ) : null}
      {!hasTrailing && showCaret ? <Icon name="caret-right" size={spec.caret} color="text-secondary" /> : null}
    </View>
  );
}

type OuterProps = Pick<ListRowProps, 'onPress' | 'accessibilityLabel' | 'accessibilityRole' | 'testID'>;

function PressableRow({ onPress, accessibilityLabel, accessibilityRole, testID, ...body }: RowBodyProps & OuterProps) {
  const shared = rowStyles(listRowSpec(useTheme().colors));
  const focus = useFocusRing();
  return (
    <Pressable
      accessibilityRole={accessibilityRole ?? 'button'}
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      onFocus={focus.onFocus}
      onBlur={focus.onBlur}
      testID={testID}
      style={({ pressed }) => (pressed ? shared.pressed : shared.rest)}>
      <RowBody {...body} />
      <FocusRing visible={focus.focused} radius={0} />
    </Pressable>
  );
}

function StaticRow({ accessibilityLabel, accessibilityRole, testID, ...body }: RowBodyProps & OuterProps) {
  const shared = rowStyles(listRowSpec(useTheme().colors));
  // A row with no control of its own is read as one element (title, meta, value); one that holds a control keeps its parts separate.
  const grouped = body.trailing === undefined || body.trailing === null;
  return (
    <View style={shared.rest} accessible={grouped} accessibilityRole={accessibilityRole} accessibilityLabel={accessibilityLabel} testID={testID}>
      <RowBody {...body} />
    </View>
  );
}

function ListRowBase({ title, meta, icon, value, trailing, caret, divider = true, truncateTitle = false, onPress, accessibilityLabel, accessibilityRole, testID }: ListRowProps) {
  const hasTrailing = trailing !== undefined && trailing !== null;
  const body: RowBodyProps = {
    title,
    meta,
    icon,
    value,
    trailing,
    showCaret: caret ?? (onPress !== undefined && !hasTrailing && !value),
    divider,
    truncateTitle,
  };
  return onPress ? (
    <PressableRow {...body} onPress={onPress} accessibilityLabel={accessibilityLabel} accessibilityRole={accessibilityRole} testID={testID} />
  ) : (
    <StaticRow {...body} accessibilityLabel={accessibilityLabel} accessibilityRole={accessibilityRole} testID={testID} />
  );
}

export const ListRow = memo(ListRowBase);
