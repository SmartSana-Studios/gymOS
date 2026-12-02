import { StyleSheet } from 'react-native';

import { spacingTokens } from '@/constants/tokens';

/** Story 36.9: the one shared StyleSheet of the History screen and its pieces, in tokens only (no colour, no physical side: colours come from `useTheme().colors` at the piece,
 * sides are `start` and `end`). `ListRow` and `SectionHeader` inset themselves by `screen-margin`; every other block pads itself with `padded`, so no inset is added twice. */
export const historyStyles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacingTokens['1'], paddingHorizontal: spacingTokens['1'], minHeight: spacingTokens['touch-min'] },
  title: { flex: 1 },
  summaryRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacingTokens['2'], paddingHorizontal: spacingTokens['screen-margin'] },
  summaryText: { flexShrink: 1 },
  viewPlan: { marginStart: 'auto' },
  padded: { paddingHorizontal: spacingTokens['screen-margin'] },
  segmented: { paddingHorizontal: spacingTokens['screen-margin'], paddingTop: spacingTokens['3'] },
  banner: { paddingHorizontal: spacingTokens['screen-margin'], paddingTop: spacingTokens['3'] },
  list: { flex: 1, marginTop: spacingTokens['2'] },
  listContent: { flexGrow: 1 },
  state: { paddingHorizontal: spacingTokens['screen-margin'], paddingTop: spacingTokens['hero-top'] },
  footer: { paddingHorizontal: spacingTokens['screen-margin'], paddingTop: spacingTokens['4'], gap: spacingTokens['2'] },
  pageError: { gap: spacingTokens['1'], alignItems: 'flex-start' },
  chip: { alignSelf: 'center' },
  skeletonHeader: { paddingHorizontal: spacingTokens['screen-margin'], paddingTop: spacingTokens['section-gap'], paddingBottom: spacingTokens['2'] },
  skeletonRow: { paddingHorizontal: spacingTokens['screen-margin'], paddingBottom: spacingTokens['2'] },
});
