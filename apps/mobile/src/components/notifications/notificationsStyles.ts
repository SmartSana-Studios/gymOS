import { StyleSheet } from 'react-native';

import { spacingTokens } from '@/constants/tokens';

/** Story 36.12: the one shared StyleSheet of the Notifications screen and its pieces, in tokens only (no colour, no physical side: colours come from `useTheme().colors` at the
 * piece, sides are `start` and `end`). The rows inset themselves by `screen-margin`; the day headers do the same, and every other block pads itself with `padded`, so no inset
 * is added twice. */
export const notificationsStyles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacingTokens['1'], paddingStart: spacingTokens['screen-margin'], paddingEnd: spacingTokens['1'], minHeight: spacingTokens['touch-min'] },
  title: { flex: 1 },
  summaryRow: { paddingHorizontal: spacingTokens['screen-margin'] },
  list: { flex: 1, marginTop: spacingTokens['2'] },
  state: { paddingHorizontal: spacingTokens['screen-margin'], paddingTop: spacingTokens['hero-top'] },
  capNote: { paddingHorizontal: spacingTokens['screen-margin'], paddingTop: spacingTokens['4'] },
  skeletonHeader: { paddingHorizontal: spacingTokens['screen-margin'], paddingTop: spacingTokens['section-gap'], paddingBottom: spacingTokens['2'] },
  skeletonRow: { paddingHorizontal: spacingTokens['screen-margin'], paddingBottom: spacingTokens['2'] },
  rowOuter: { paddingStart: spacingTokens['screen-margin'] },
  rowContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacingTokens['3'],
    minHeight: spacingTokens['row-min-height'],
    paddingVertical: spacingTokens['3'],
    paddingEnd: spacingTokens['screen-margin'],
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowContentLast: { borderBottomWidth: 0 },
  dotGutter: { width: spacingTokens['2'], alignSelf: 'stretch', justifyContent: 'center' },
  dot: { width: spacingTokens['2'], height: spacingTokens['2'], borderRadius: spacingTokens['1'] },
  rowText: { flex: 1, gap: spacingTokens['1'] },
  rowTitleLine: { flexDirection: 'row', alignItems: 'flex-start', gap: spacingTokens['2'] },
  rowTitle: { flex: 1 },
  rowTime: { flexShrink: 0 },
});
