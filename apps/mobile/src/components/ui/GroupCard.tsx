import type { ReactNode } from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { Card } from '@/components/ui/Card';
import { spacingTokens } from '@/constants/tokens';

/** Ladder cards (2026-12-06): the card the Profile menu draws, for a group of rows on any screen: the flat `Card` (radius 16, `surface`, hairline border) on the screen margin,
 * with no padding of its own and its corners clipping the rows. Rows inside bring their own padding (`ListRow` with `inCard`), so a divider starts at the content edge and runs
 * to the card's right edge, never to the screen edge. */
export function GroupCard({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <Card style={[styles.card, style]}>{children}</Card>;
}

const styles = StyleSheet.create({
  card: { marginHorizontal: spacingTokens['screen-margin'], padding: 0, overflow: 'hidden' },
});
