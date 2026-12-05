import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/hooks/use-theme';
import { spacingTokens } from '@/constants/tokens';

const styles = StyleSheet.create({
  block: { paddingHorizontal: spacingTokens['screen-margin'], borderBottomWidth: StyleSheet.hairlineWidth },
  last: { borderBottomWidth: 0 },
});

/** Story 36.2: the slot of one `SwitchRow` among divided rows. The switch row has no inset or divider of its own, so this gives it the same `screen-margin` inset and the
 * `border` hairline under it that a `ListRow` has (none under the last row of a group). */
export function ProfileSwitchBlock({ children, divider = true }: { children: ReactNode; divider?: boolean }) {
  const { colors } = useTheme();
  return <View style={[styles.block, { borderBottomColor: colors.border }, !divider && styles.last]}>{children}</View>;
}
