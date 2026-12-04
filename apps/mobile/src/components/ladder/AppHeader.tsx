import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { BackControl } from '@/components/ui/BackControl';
import { Text } from '@/components/ui/Text';
import { spacingTokens } from '@/constants/tokens';

/** PREVIEW (owner's phone pass, 2026-12-04): the one header bar of every screen. It sits above the scroll view so it never moves. The bar is compact (one touch target high); the
 * space under it is a margin, not part of its height. Back sits at the start of a pushed screen, Close at the end of a modal; a tab may pass its own `start` and `end`. */
export function AppHeader({
  title,
  subtitle,
  onBack,
  onClose,
  start,
  end,
}: {
  title: string;
  subtitle?: string | null;
  onBack?: () => void;
  onClose?: () => void;
  start?: ReactNode;
  end?: ReactNode;
}) {
  return (
    <View style={[styles.bar, onBack ? styles.startTight : null, onClose || end ? styles.endTight : null]}>
      {onBack ? <BackControl kind="back" onPress={onBack} /> : start}
      <View style={styles.words}>
        {title ? (
          <Text variant="heading" accessibilityRole="header">
            {title}
          </Text>
        ) : null}
        {subtitle ? (
          <Text variant="body-small" themeColor="textSecondary">
            {subtitle}
          </Text>
        ) : null}
      </View>
      {onClose ? <BackControl kind="close" onPress={onClose} /> : end}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacingTokens['3'],
    minHeight: spacingTokens['touch-min-android'],
    paddingHorizontal: spacingTokens['screen-margin'],
    marginBottom: spacingTokens['3'],
  },
  startTight: { paddingStart: spacingTokens['2'], gap: spacingTokens['1'] },
  endTight: { paddingEnd: spacingTokens['2'] },
  words: { flex: 1 },
});
