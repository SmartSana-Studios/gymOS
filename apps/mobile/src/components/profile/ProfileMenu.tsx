import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type AccessibilityRole } from 'react-native';

import { Card } from '@/components/ui/Card';
import { FocusRing, useFocusRing } from '@/components/ui/FocusRing';
import { Icon } from '@/components/ui/Icon';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Text } from '@/components/ui/Text';
import type { IconName } from '@/constants/icons';
import { radiusTokens, spacingTokens } from '@/constants/tokens';
import { useAccent } from '@/hooks/use-gym-accent-color';
import { useTheme } from '@/hooks/use-theme';

/** Owner's phone pass, 2026-12-04: a group of rows in one rounded card, each row with its glyph in a tinted tile, after the grouped settings lists the owner
 * pointed at on Mobbin (Runna, Withings). */
export function ProfileMenu({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <SectionHeader title={title} />
      <Card style={styles.card}>{children}</Card>
    </>
  );
}

export function ProfileMenuRow({
  icon,
  title,
  meta,
  onPress,
  accessibilityLabel,
  accessibilityRole = 'button',
  divider = true,
}: {
  icon: IconName;
  title: string;
  meta?: string;
  onPress: () => void;
  accessibilityLabel?: string;
  accessibilityRole?: AccessibilityRole;
  divider?: boolean;
}) {
  const { colors } = useTheme();
  const accent = useAccent();
  const focus = useFocusRing();
  return (
    <Pressable
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      onFocus={focus.onFocus}
      onBlur={focus.onBlur}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surfaceRaised }]}>
      <View style={[styles.tile, { backgroundColor: accent.muted }]}>
        <Icon name={icon} size="sm" tint={accent.text} />
      </View>
      <View style={[styles.body, { borderBottomColor: colors.border }, !divider && styles.last]}>
        <View style={styles.words}>
          <Text variant="body-strong">{title}</Text>
          {meta ? (
            <Text variant="body-small" themeColor="textSecondary">
              {meta}
            </Text>
          ) : null}
        </View>
        <Icon name="caret-right" size="xs" color="text-secondary" />
      </View>
      {/* Inside the row: the card clips what is drawn outside it. */}
      <FocusRing visible={focus.focused} radius={radiusTokens.lg} inside />
    </Pressable>
  );
}

const TILE = 36;

const styles = StyleSheet.create({
  card: { marginHorizontal: spacingTokens['screen-margin'], padding: 0, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacingTokens['3'], paddingStart: spacingTokens['3'] },
  tile: { width: TILE, height: TILE, borderRadius: radiusTokens.control, alignItems: 'center', justifyContent: 'center' },
  body: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacingTokens['2'],
    minHeight: spacingTokens['row-min-height'],
    paddingVertical: spacingTokens['2'],
    paddingEnd: spacingTokens['4'],
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  last: { borderBottomWidth: 0 },
  words: { flex: 1 },
});
