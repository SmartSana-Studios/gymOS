import { StyleSheet } from 'react-native';

import { spacingTokens } from '@/constants/tokens';

/** Story 36.11: the one shared StyleSheet of Renew, Pay for session and their pieces, in tokens only (no colour, no physical side). It replaces the old 36.10 file with its one
 * red hex literal. `FormFrame` insets the scroll content and the pinned action by `screen-margin` itself; every block outside it pads itself with `padded`, so no inset is
 * added twice. */
export const paymentStyles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacingTokens['1'], paddingStart: spacingTokens['screen-margin'], paddingEnd: spacingTokens['1'], minHeight: spacingTokens['touch-min'] },
  headerTitle: { flex: 1 },
  padded: { paddingHorizontal: spacingTokens['screen-margin'], paddingTop: spacingTokens['2'] },
  face: { gap: spacingTokens['4'], alignItems: 'flex-start' },
  amountBlock: { gap: spacingTokens['2'] },
  body: { gap: spacingTokens['5'] },
  phoneBlock: { gap: spacingTokens['2'] },
  messageBlock: { gap: spacingTokens['2'] },
  errorLine: { flexDirection: 'row', alignItems: 'flex-start', gap: spacingTokens['2'] },
  errorIcon: { paddingTop: 2 },
  errorText: { flex: 1 },
  actions: { gap: spacingTokens['2'] },
  skeletonGroup: { gap: spacingTokens['3'] },
});
