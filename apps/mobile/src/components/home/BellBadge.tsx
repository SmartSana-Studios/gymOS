import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { useTheme } from '@/hooks/use-theme';
import { bellBadgeText } from '@/lib/homeView';

/**
 * Story 34.5 (UX-DR83; DESIGN.md "bell-badge"): the unread count on the Home bell. `inverse-surface` fill with `inverse-text`, at least 20 by 20, on the
 * end-top corner of the bell, the count in `caption`, capped at "9+". Nothing at 0. Neither a status colour nor the gym accent. It is hidden from assistive
 * technology: the number is in the bell's own accessibility label (`bellLabel`), so it is never read twice. Absolutely placed, so the parent must be the bell's
 * box.
 */
const styles = StyleSheet.create({
  badge: { position: 'absolute', top: 2, end: 2, minWidth: 20, minHeight: 20, borderRadius: 10, paddingHorizontal: 4, alignItems: 'center', justifyContent: 'center' },
});

const HIDDEN = Object.freeze({ accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' } as const);

function BellBadgeBase({ count }: { count: number }) {
  const theme = useTheme();
  const text = bellBadgeText(count);
  if (text === null) return null;
  return (
    <View {...HIDDEN} style={[styles.badge, { backgroundColor: theme.colors.inverseSurface }]}>
      <Text variant="caption" themeColor="inverseText">
        {text}
      </Text>
    </View>
  );
}

export const BellBadge = memo(BellBadgeBase);
