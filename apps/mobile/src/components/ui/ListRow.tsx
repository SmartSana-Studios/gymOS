import { memo, type ReactNode } from 'react';
import { Pressable, StyleSheet, View, type AccessibilityRole, type ViewStyle } from 'react-native';

import { FocusRing, useFocusRing } from '@/components/ui/FocusRing';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import type { IconName } from '@/constants/icons';
import { spacingTokens } from '@/constants/tokens';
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
 * The old row with the icon chip and the string-sniffed arrow and cross meta was
 * removed by Story 38.3 once nothing imported it.
 *
 * Story 35.2 (Classes) added four optional props, none of which changes a row that
 * does not pass them: `leading` (a start-edge time or figure in `heading`),
 * `detail` (a second `body-small` line under `meta`, two lines at most),
 * `minHeight` (a taller minimum than 56) and `bodyPress` (the text column becomes
 * its own button with an expanded state, while `trailing` stays a separate control
 * beside it; the whole row is then not one tap target).
 *
 * Story 35.6 added one more, `leadingNumeral` (a start-edge figure in `stat-numeral`, which the Text component caps at 130% font scale, such as the member's own
 * rank on the Streak tab). It sits before `leading` and the text column, never shrinks, and a row that does not pass it is unchanged.
 *
 * Story 36.8 added `variant="detail"` (UX-DR40; DESIGN.md "Label and value"): a static label-and-value row for the plan and receipt screens (and, in Story 37.7, the onboarding
 * plan). `title` is the label (`body-small`, `text-secondary`, at the start) and `value` the value (`body-strong`, at the end); both wrap in full and neither ellipsises. A
 * value too long to share the line with its label drops to a second line that starts at the start edge (the row wraps, so it needs no stacking rule at large font sizes). It
 * takes no press, icon, caret or trailing control, and a row that does not pass `variant` is unchanged.
 */
/** Epic 35 review fix: `stackTrailing` (set by the Classes lists above 130% font scale, `lib/classRowLayout.ts`) puts the `trailing` control on its own line under the
 * leading figure and the text column, at the start edge, instead of beside them, so the class name keeps the full row width. Additive: a row that does not pass it is unchanged. */
export interface BodyPress {
  onPress: () => void;
  expanded: boolean;
  label: string;
}

export type ListRowVariant = 'default' | 'detail';

export interface ListRowProps {
  /** Story 36.8: `detail` draws a static label-and-value row (`title` is the label, `value` the value). Default: the standard row. */
  variant?: ListRowVariant;
  title: string;
  /** A second line in `body-small`, `text-secondary`. */
  meta?: string;
  /** Story 35.2: a start-edge figure in `heading`, such as a class's start time, before the text column. */
  leading?: string;
  /** Story 35.6: a start-edge figure in `stat-numeral` (the Streak tab's own rank), before the text column. Not read on its own: the row's `accessibilityLabel` carries it. */
  leadingNumeral?: string;
  /** Story 35.2: a third line in `body-small`, `text-secondary`, two lines then an ellipsis (a gym-authored description). */
  detail?: string;
  /** Story 35.2: a minimum height above the default 56 (Classes rows are 72). Anything lower is the default. */
  minHeight?: number;
  /** Story 35.2: makes the text column its own button that toggles something inline (a description). `label` is what a screen reader says for it, `expanded` its
   * state. `trailing` stays a separate control. Takes the place of `onPress`: a row has one or the other. */
  bodyPress?: BodyPress;
  icon?: IconName;
  /** A trailing value in `body`, `text-secondary` ("English", "12 members"). */
  value?: string;
  /** A trailing control (a badge, a status chip, a button). Wins over `value` and over the caret. */
  trailing?: ReactNode;
  /** Draws `caret-right` at the end. Defaults to true for a pressable row with no value and no trailing node; pass false to hide it. */
  caret?: boolean;
  /** Epic 35 review fix: the `trailing` control drops under the text (see the note above `BodyPress`). Has no effect without `trailing`. */
  stackTrailing?: boolean;
  /** False on the last row of a list. */
  divider?: boolean;
  /** Story 36.2: a row that cannot be used now: not pressable, read as disabled, its title in `text-tertiary`, no pressed fill. Say why in `meta`. */
  disabled?: boolean;
  onPress?: () => void;
  /** Story 34.6: a gym-authored name (a class, a plan) ellipsises at two lines instead of growing the row. Default: the title wraps in full. */
  truncateTitle?: boolean;
  /** The spoken label when the visible words are not enough. */
  accessibilityLabel?: string;
  accessibilityRole?: AccessibilityRole;
  testID?: string;
  /** Ladder cards (2026-12-06): the row sits inside a `Card`, so it brings the card's own 16 padding at both ends instead of the screen margin, draws no ground of its own
   * (the card's shows) and presses to `surface-raised`. Its divider still starts at the content edge and runs to the card's edge. A row that does not pass it is unchanged. */
  inCard?: boolean;
}

/** The padding of a row inside a card, at both ends. */
const CARD_INSET = spacingTokens['4'];

const styles = StyleSheet.create({
  outer: { minHeight: 56 },
  content: { flexDirection: 'row', alignItems: 'center', minHeight: 56, borderBottomWidth: StyleSheet.hairlineWidth },
  noDivider: { borderBottomWidth: 0 },
  glyph: { alignSelf: 'center' },
  text: { flex: 1 },
  bodyLine: { flexDirection: 'row', alignItems: 'flex-start' },
  cueClosed: { flexShrink: 0, marginStart: spacingTokens['2'], marginTop: spacingTokens['1'], transform: [{ rotate: '90deg' }] },
  cueOpen: { flexShrink: 0, marginStart: spacingTokens['2'], marginTop: spacingTokens['1'], transform: [{ rotate: '-90deg' }] },
  leading: { flexShrink: 0 },
  end: { flexShrink: 1, maxWidth: '50%' },
  stacked: { flexDirection: 'column', alignItems: 'stretch' },
  stackTop: { flexDirection: 'row', alignItems: 'center' },
  stackTrailing: { alignSelf: 'flex-start' },
  // Story 36.8, the `detail` variant: the label and the value share a line while they fit and wrap onto a second, start-aligned line when they do not.
  detailWrap: { flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', rowGap: spacingTokens['1'] },
  detailLabel: { flexShrink: 1 },
  detailValue: { flexShrink: 1 },
});

const EXPANDED = Object.freeze({ expanded: true });
const COLLAPSED = Object.freeze({ expanded: false });
const DISABLED = Object.freeze({ disabled: true });

interface RowStyles {
  readonly rest: readonly [ViewStyle, ViewStyle];
  readonly pressed: readonly [ViewStyle, ViewStyle];
  readonly content: readonly [ViewStyle, ViewStyle];
  readonly contentLast: readonly [ViewStyle, ViewStyle, ViewStyle];
  readonly contentStacked: readonly [ViewStyle, ViewStyle, ViewStyle];
  readonly contentLastStacked: readonly [ViewStyle, ViewStyle, ViewStyle, ViewStyle];
  readonly detail: readonly [ViewStyle, ViewStyle, ViewStyle];
  readonly detailLast: readonly [ViewStyle, ViewStyle, ViewStyle, ViewStyle];
  readonly stackTop: readonly [ViewStyle, ViewStyle];
  readonly bodyPressed: readonly [ViewStyle, ViewStyle];
}

interface RowStyleSet {
  readonly standard: RowStyles;
  /** Story 35.2: the same styles with a taller minimum, one set per height ever asked for (Classes asks for one). */
  readonly taller: Map<number, RowStyles>;
}

const rowStyleCache = new WeakMap<ListRowSpec, RowStyleSet>();
/** The same sets for a row inside a card. */
const cardRowStyleCache = new WeakMap<ListRowSpec, RowStyleSet>();

function buildRowStyles(spec: ListRowSpec, minHeight: number, inCard = false): RowStyles {
  const content: ViewStyle = {
    minHeight,
    paddingVertical: spec.paddingVertical,
    paddingEnd: inCard ? CARD_INSET : spec.insetEnd,
    gap: spec.gap,
    borderBottomColor: spec.divider,
  };
  return Object.freeze({
    rest: [styles.outer, { paddingStart: inCard ? CARD_INSET : spec.insetStart, backgroundColor: inCard ? 'transparent' : spec.background }] as const,
    pressed: [styles.outer, { paddingStart: inCard ? CARD_INSET : spec.insetStart, backgroundColor: inCard ? spec.cardPressedBackground : spec.pressedBackground }] as const,
    content: [styles.content, content] as const,
    contentLast: [styles.content, content, styles.noDivider] as const,
    contentStacked: [styles.content, content, styles.stacked] as const,
    contentLastStacked: [styles.content, content, styles.noDivider, styles.stacked] as const,
    detail: [styles.content, content, styles.detailWrap] as const,
    detailLast: [styles.content, content, styles.noDivider, styles.detailWrap] as const,
    stackTop: [styles.stackTop, { gap: spec.gap }] as const,
    bodyPressed: [styles.text, { backgroundColor: inCard ? spec.cardPressedBackground : spec.pressedBackground }] as const,
  });
}

/** Built once per colour set (and once per extra minimum height) and shared by every row, so a long list allocates no style per row. */
function rowStyles(spec: ListRowSpec, minHeight?: number, inCard = false): RowStyles {
  const caches = inCard ? cardRowStyleCache : rowStyleCache;
  let cached = caches.get(spec);
  if (!cached) {
    cached = Object.freeze({ standard: buildRowStyles(spec, spec.minHeight, inCard), taller: new Map<number, RowStyles>() });
    caches.set(spec, cached);
  }
  if (minHeight === undefined || !(minHeight > spec.minHeight)) return cached.standard;
  let taller = cached.taller.get(minHeight);
  if (!taller) {
    taller = buildRowStyles(spec, minHeight, inCard);
    cached.taller.set(minHeight, taller);
  }
  return taller;
}

interface RowBodyProps {
  detailRow: boolean;
  title: string;
  meta?: string;
  leading?: string;
  leadingNumeral?: string;
  detail?: string;
  minHeight?: number;
  bodyPress?: BodyPress;
  icon?: IconName;
  value?: string;
  trailing?: ReactNode;
  showCaret: boolean;
  divider: boolean;
  truncateTitle: boolean;
  stackTrailing: boolean;
  disabled: boolean;
  inCard: boolean;
}

function BodyPressable({ press, shared, children }: { press: BodyPress; shared: RowStyles; children: ReactNode }) {
  const focus = useFocusRing();
  const spec = listRowSpec(useTheme().colors);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={press.label}
      accessibilityState={press.expanded ? EXPANDED : COLLAPSED}
      onPress={press.onPress}
      onFocus={focus.onFocus}
      onBlur={focus.onBlur}
      style={({ pressed }) => (pressed ? shared.bodyPressed : styles.text)}>
      <View style={styles.bodyLine}>
        <View style={styles.text}>{children}</View>
        {/* A drawer cue: the caret points down while the text is folded and up once it is open (the glyph is turned, not a second icon). */}
        <View style={press.expanded ? styles.cueOpen : styles.cueClosed}>
          <Icon name="caret-right" size={spec.caret} color="text-secondary" />
        </View>
      </View>
      <FocusRing visible={focus.focused} radius={0} />
    </Pressable>
  );
}

function RowBody({ detailRow, title, meta, leading, leadingNumeral, detail, minHeight, bodyPress, icon, value, trailing, showCaret, divider, truncateTitle, stackTrailing, disabled, inCard }: RowBodyProps) {
  const spec = listRowSpec(useTheme().colors);
  const shared = rowStyles(spec, minHeight, inCard);
  if (detailRow) {
    return (
      <View style={divider ? shared.detail : shared.detailLast}>
        <Text variant={spec.detailLabelType} themeColor="textSecondary" style={styles.detailLabel}>
          {title}
        </Text>
        {value ? (
          <Text variant={spec.detailValueType} style={styles.detailValue}>
            {value}
          </Text>
        ) : null}
      </View>
    );
  }
  const hasTrailing = trailing !== undefined && trailing !== null;
  const lines = (
    <>
      <Text variant={spec.titleType} truncate={truncateTitle ? 'two-lines' : 'none'} style={disabled ? { color: spec.disabledTitle } : undefined}>
        {title}
      </Text>
      {meta ? (
        <Text variant={spec.metaType} themeColor="textSecondary">
          {meta}
        </Text>
      ) : null}
      {detail ? (
        <Text variant={spec.metaType} themeColor="textSecondary" truncate="two-lines">
          {detail}
        </Text>
      ) : null}
    </>
  );
  const head = (
    <>
      {icon ? (
        <View style={styles.glyph}>
          <Icon name={icon} size={spec.icon} color="text-secondary" />
        </View>
      ) : null}
      {leadingNumeral ? (
        <Text variant="stat-numeral" style={styles.leading}>
          {leadingNumeral}
        </Text>
      ) : null}
      {leading ? (
        <Text variant="heading" style={styles.leading}>
          {leading}
        </Text>
      ) : null}
      {bodyPress ? (
        <BodyPressable press={bodyPress} shared={shared}>
          {lines}
        </BodyPressable>
      ) : (
        <View style={styles.text}>{lines}</View>
      )}
    </>
  );
  if (stackTrailing && hasTrailing) {
    return (
      <View style={divider ? shared.contentStacked : shared.contentLastStacked}>
        <View style={shared.stackTop}>{head}</View>
        <View style={styles.stackTrailing}>{trailing}</View>
      </View>
    );
  }
  return (
    <View style={divider ? shared.content : shared.contentLast}>
      {head}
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
  const shared = rowStyles(listRowSpec(useTheme().colors), undefined, body.inCard);
  const focus = useFocusRing({ disabled: body.disabled });
  return (
    <Pressable
      accessibilityRole={accessibilityRole ?? 'button'}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={body.disabled ? DISABLED : undefined}
      disabled={body.disabled}
      onPress={onPress}
      onFocus={focus.onFocus}
      onBlur={focus.onBlur}
      testID={testID}
      style={({ pressed }) => (pressed && !body.disabled ? shared.pressed : shared.rest)}>
      <RowBody {...body} />
      {/* Story 36.2: a full-bleed row runs to the screen edge, so its ring is drawn inside it (outside it the edge would clip it). */}
      <FocusRing visible={focus.focused} radius={0} inside />
    </Pressable>
  );
}

function StaticRow({ accessibilityLabel, accessibilityRole, testID, ...body }: RowBodyProps & OuterProps) {
  const shared = rowStyles(listRowSpec(useTheme().colors), undefined, body.inCard);
  // A row with no control of its own is read as one element (title, meta, value); one that holds a control keeps its parts separate.
  // A row whose text is its own button (Story 35.2) keeps its parts separate too.
  const grouped = (body.trailing === undefined || body.trailing === null) && !body.bodyPress;
  return (
    <View style={shared.rest} accessible={grouped} accessibilityRole={accessibilityRole} accessibilityLabel={accessibilityLabel} testID={testID}>
      <RowBody {...body} />
    </View>
  );
}

function ListRowBase({
  variant = 'default',
  title,
  meta,
  leading,
  leadingNumeral,
  detail,
  minHeight,
  bodyPress,
  icon,
  value,
  trailing,
  caret,
  divider = true,
  truncateTitle = false,
  stackTrailing = false,
  disabled = false,
  onPress: onPressProp,
  accessibilityLabel,
  accessibilityRole,
  testID,
  inCard = false,
}: ListRowProps) {
  const detailRow = variant === 'detail';
  // A detail row is never pressable: it ignores `onPress`.
  const onPress = detailRow ? undefined : onPressProp;
  const hasTrailing = trailing !== undefined && trailing !== null;
  const body: RowBodyProps = {
    detailRow,
    title,
    meta,
    leading,
    leadingNumeral,
    detail,
    minHeight,
    bodyPress,
    icon,
    value,
    trailing,
    showCaret: !detailRow && (caret ?? (onPress !== undefined && !hasTrailing && !value)),
    divider,
    truncateTitle,
    stackTrailing,
    disabled,
    inCard,
  };
  return onPress && !bodyPress ? (
    <PressableRow {...body} onPress={onPress} accessibilityLabel={accessibilityLabel} accessibilityRole={accessibilityRole} testID={testID} />
  ) : (
    <StaticRow {...body} accessibilityLabel={accessibilityLabel} accessibilityRole={accessibilityRole} testID={testID} />
  );
}

export const ListRow = memo(ListRowBase);
