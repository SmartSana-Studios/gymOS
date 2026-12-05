import { memo, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';

import { FocusRing, useFocusRing } from '@/components/ui/FocusRing';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { spacingTokens } from '@/constants/tokens';
import { useTheme } from '@/hooks/use-theme';
import { flagEmoji } from '@/lib/countrySearch';
import type { ResolvedColors } from '@/lib/themeResolve';
import { listRowOnRaisedSpec } from '@/lib/ui/structureSpec';

/**
 * Story 37.2 (UX-DR33, UX-DR40; DESIGN.md "Sheet: country picker" and "Divided list row"; EXPERIENCE MA-02 "Country picker"): one row of the country picker, built on the `list-row`
 * pattern (`listRowOnRaisedSpec`, the list row for the body of a sheet: minimum height 56, no side inset of its own because the sheet already pads by `screen-margin`, no ground, a `border` divider, pressed `surface`). In order: the flag
 * emoji at a fixed 24 pt (decorative, silent to assistive technology: the only place flag emoji remain), the country name at `body-strong` (wraps in full), the dial code
 * at `body-small` `text-secondary` at the end edge, and a 24-pt slot that holds the `check` (`text-primary`) on the selected row and nothing otherwise, so selecting never
 * re-wraps the name. Above 130% font scale (`stacked`, `lib/largeFontLayout.ts` `countryRowStacks`) the dial code sits under the name instead. One spoken label,
 * "Côte d'Ivoire plus 225" (one catalogue message), with the selected state.
 *
 * Built for the weakest phone and a list of 50 or so: memoised, primitives and one stable `onSelect(code)` as props, every style a module constant or shared by all rows
 * through the colour set (the two caches below), no animated value; its only state is the keyboard focus ring.
 */
export interface CountryRowProps {
  /** The ISO 3166-1 alpha-2 code `onSelect` gets back, and the flag. */
  code: string;
  name: string;
  /** The dial code without the plus ("225"). */
  callingCode: string;
  selected: boolean;
  /** Above 130% font scale: the dial code goes under the name. */
  stacked: boolean;
  onSelect: (code: string) => void;
}

const FLAG_SIZE = 24;
const CHECK_SLOT = 24;

const styles = StyleSheet.create({
  flag: { width: FLAG_SIZE + 8, fontSize: FLAG_SIZE, lineHeight: FLAG_SIZE + 8, textAlign: 'center' },
  text: { flex: 1, flexShrink: 1 },
  /** Reserves the check's width whether or not it shows, so selecting never re-wraps the name. */
  checkSlot: { width: CHECK_SLOT, height: CHECK_SLOT, alignItems: 'center', justifyContent: 'center' },
  code: { flexShrink: 0 },
});

interface Styles {
  readonly rest: ViewStyle;
  readonly pressed: ViewStyle;
  readonly content: ViewStyle;
}
const styleCache = new WeakMap<object, Styles>();

/** Built once per colour set and shared by every row, so a long list allocates no style per row. */
function rowStyles(colors: ResolvedColors): Styles {
  const spec = listRowOnRaisedSpec(colors);
  let cached = styleCache.get(spec);
  if (!cached) {
    cached = Object.freeze({
      rest: Object.freeze({ minHeight: spec.minHeight, paddingStart: spec.insetStart, backgroundColor: spec.background }),
      pressed: Object.freeze({ minHeight: spec.minHeight, paddingStart: spec.insetStart, backgroundColor: spec.pressedBackground }),
      content: Object.freeze({
        flex: 1,
        flexDirection: 'row' as const,
        alignItems: 'center' as const,
        minHeight: spec.minHeight,
        paddingVertical: spec.paddingVertical,
        paddingEnd: spec.insetEnd,
        gap: spacingTokens['2'],
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: spec.divider,
      }),
    });
    styleCache.set(spec, cached);
  }
  return cached;
}

function CountryRowBase({ code, name, callingCode, selected, stacked, onSelect }: CountryRowProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const focus = useFocusRing();
  const shared = rowStyles(theme.colors);
  const handlePress = useCallback(() => onSelect(code), [onSelect, code]);
  const accessibilityState = useMemo(() => ({ selected }), [selected]);
  const dial = `+${callingCode}`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('phoneInput.countryRow', { name, code: callingCode })}
      accessibilityState={accessibilityState}
      onPress={handlePress}
      onFocus={focus.onFocus}
      onBlur={focus.onBlur}
      style={({ pressed }) => (pressed ? shared.pressed : shared.rest)}>
      <View style={shared.content}>
        <Text style={styles.flag} allowFontScaling={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {flagEmoji(code)}
        </Text>
        <View style={styles.text}>
          <Text variant="body-strong">{name}</Text>
          {stacked ? (
            <Text variant="body-small" themeColor="textSecondary">
              {dial}
            </Text>
          ) : null}
        </View>
        {stacked ? null : (
          <Text variant="body-small" themeColor="textSecondary" style={styles.code}>
            {dial}
          </Text>
        )}
        <View style={styles.checkSlot}>{selected ? <Icon name="check" size="md" color="text-primary" /> : null}</View>
      </View>
      <FocusRing visible={focus.focused} radius={0} inside />
    </Pressable>
  );
}

export const CountryRow = memo(CountryRowBase);
