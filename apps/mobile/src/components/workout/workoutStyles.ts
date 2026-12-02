import { StyleSheet } from 'react-native';

import { spacingTokens } from '@/constants/tokens';

/** Story 36.7: the one shared StyleSheet of the Workout plan screen and its pieces, in tokens only (no colour, no physical side: colours come from `useTheme().colors` at the
 * piece, sides are `start` and `end`). The rows and the plan header inset themselves by `screen-margin`; every other block pads itself with `padded`, so no inset is added
 * twice. */
export const workoutStyles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacingTokens['1'], paddingHorizontal: spacingTokens['1'], minHeight: spacingTokens['touch-min'] },
  headerTitle: { flex: 1 },
  banners: { paddingHorizontal: spacingTokens['screen-margin'], paddingBottom: spacingTokens['2'], gap: spacingTokens['2'] },
  content: { gap: spacingTokens['3'] },
  padded: { paddingHorizontal: spacingTokens['screen-margin'] },
  planHeader: { paddingHorizontal: spacingTokens['screen-margin'], paddingTop: spacingTokens['2'], gap: spacingTokens['2'] },
  markAll: { alignSelf: 'flex-start' },
  refresh: { paddingHorizontal: spacingTokens['screen-margin'], paddingTop: spacingTokens['2'] },
  skeletonRow: { paddingHorizontal: spacingTokens['screen-margin'], paddingBottom: spacingTokens['2'] },
  rowOuter: { paddingStart: spacingTokens['screen-margin'] },
  rowContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacingTokens['3'],
    minHeight: spacingTokens['row-min-height'],
    paddingVertical: spacingTokens['3'],
    paddingEnd: spacingTokens['screen-margin'],
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowContentLast: { borderBottomWidth: 0 },
  rowContentStacked: { flexDirection: 'column', alignItems: 'stretch' },
  rowText: { flexDirection: 'row', alignItems: 'flex-start', gap: spacingTokens['3'] },
  rowTextBeside: { flex: 1 },
  ordinal: { minWidth: spacingTokens['7'], flexShrink: 0 },
  rowLines: { flex: 1, gap: spacingTokens['1'] },
  rowAction: { flexShrink: 1, maxWidth: '45%' },
  rowActionStacked: { alignSelf: 'flex-start' },
});
