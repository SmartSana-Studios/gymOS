import { StyleSheet } from 'react-native';

import { spacingTokens } from '@/constants/tokens';

/** Story 36.8: the one shared StyleSheet of the membership plan screen and its pieces, in tokens only (no colour, no physical side). The detail rows inset themselves by
 * `screen-margin`; every other block pads itself with `padded`, so no inset is added twice. */
export const planStyles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacingTokens['1'], paddingStart: spacingTokens['screen-margin'], paddingEnd: spacingTokens['1'], minHeight: spacingTokens['touch-min'] },
  headerTitle: { flex: 1 },
  content: { gap: spacingTokens['3'] },
  padded: { paddingHorizontal: spacingTokens['screen-margin'] },
  summary: { paddingHorizontal: spacingTokens['screen-margin'], paddingTop: spacingTokens['2'], gap: spacingTokens['2'] },
  notes: { paddingHorizontal: spacingTokens['screen-margin'], gap: spacingTokens['2'] },
  skeletonRow: { paddingHorizontal: spacingTokens['screen-margin'], paddingBottom: spacingTokens['2'] },
});
