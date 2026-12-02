import { memo, useMemo } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { FocusRing, useFocusRing } from '@/components/ui/FocusRing';
import { Text } from '@/components/ui/Text';
import { radiusTokens } from '@/constants/tokens';
import { useTheme } from '@/hooks/use-theme';
import { hitSlopFor, TOUCH_MIN } from '@/lib/a11y';
import { SECTION_HEADER, uppercaseLabels } from '@/lib/ui/structureSpec';

/**
 * Story 32.11 (UX-DR41; DESIGN.md Components "section-header"): the title of a
 * section, in `label` and `text-secondary`, `section-gap` (32) above and 8
 * below, with an optional "See all" at the end edge. Role `header`, so a screen
 * reader's headings list finds it. English draws it in capitals through the
 * `label` style; French (and Arabic later) shows the catalogue text as written
 * (`[ASSUMPTION]` for the owner to confirm on a device). The "See all" text is
 * `text-primary` and underlined (the gym accent is never used on a heading row,
 * which `accent.source.test.ts` pins) with a 44 (48 on Android) hit area.
 */
export interface SectionHeaderProps {
  title: string;
  /** Shows "See all" at the end edge and calls this when it is tapped. */
  onSeeAll?: () => void;
  /** What a screen reader says for "See all" when the visible words are not enough ("See all classes"). */
  seeAllLabel?: string;
  /** Story 36.3: no horizontal inset, for a header inside a host that already insets its content by `screen-margin` (a sheet), so the two are never added. */
  flush?: boolean;
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 12,
    paddingTop: SECTION_HEADER.paddingTop,
    paddingBottom: SECTION_HEADER.paddingBottom,
    paddingHorizontal: SECTION_HEADER.paddingHorizontal,
  },
  title: { flex: 1 },
  action: { justifyContent: 'center', minHeight: TOUCH_MIN.ios, borderRadius: radiusTokens.control },
  underline: { textDecorationLine: 'underline' },
  flush: { paddingHorizontal: 0 },
});

const FLUSH_CONTAINER = [styles.container, styles.flush];
const ACTION_SLOP = hitSlopFor(TOUCH_MIN.android, TOUCH_MIN.ios, Platform.OS);

function SeeAll({ onPress, label }: { onPress: () => void; label?: string }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const focus = useFocusRing();
  const labelStyle = useMemo(() => [styles.underline, { color: theme.colors.textPrimary }], [theme.colors.textPrimary]);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      onFocus={focus.onFocus}
      onBlur={focus.onBlur}
      hitSlop={ACTION_SLOP}
      style={styles.action}>
      <Text variant="body-small-strong" style={labelStyle}>
        {t('common.seeAll')}
      </Text>
      <FocusRing visible={focus.focused} radius={radiusTokens.control} />
    </Pressable>
  );
}

function SectionHeaderBase({ title, onSeeAll, seeAllLabel, flush }: SectionHeaderProps) {
  const { i18n } = useTranslation();
  return (
    <View style={flush ? FLUSH_CONTAINER : styles.container}>
      <Text
        variant="label"
        themeColor="textSecondary"
        accessibilityRole="header"
        uppercaseFor={uppercaseLabels(i18n.language) ? 'section-header' : undefined}
        style={styles.title}>
        {title}
      </Text>
      {onSeeAll ? <SeeAll onPress={onSeeAll} label={seeAllLabel} /> : null}
    </View>
  );
}

export const SectionHeader = memo(SectionHeaderBase);
