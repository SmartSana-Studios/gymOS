import { StyleSheet } from 'react-native';

import { spacingTokens } from '@/constants/tokens';

/** Story 36.8: the one shared StyleSheet of the payment receipt screen and its pieces, in tokens only (no colour, no physical side). The hero card and the rows' card sit on `screen-margin`
 * (`GroupCard` takes it itself); every other block pads itself with `padded`, so no inset is added twice. */
export const receiptStyles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  content: { gap: spacingTokens['3'] },
  padded: { paddingHorizontal: spacingTokens['screen-margin'] },
  summary: { marginHorizontal: spacingTokens['screen-margin'], marginTop: spacingTokens['2'], padding: spacingTokens['5'], gap: spacingTokens['4'] },
  summarySkeleton: { paddingHorizontal: spacingTokens['screen-margin'], paddingTop: spacingTokens['2'] },
  identity: { flexDirection: 'row', alignItems: 'center', gap: spacingTokens['3'] },
  identityName: { flex: 1 },
  amountBlock: { gap: spacingTokens['2'] },
  skeletonRow: { paddingHorizontal: spacingTokens['screen-margin'], paddingBottom: spacingTokens['2'] },
});
