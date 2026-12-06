import { StyleSheet } from 'react-native';

import { spacingTokens } from '@/constants/tokens';

/** Story 36.5: the one shared StyleSheet of the Progress screen and its pieces, in tokens only (no colour, no physical side: colours come from `useTheme().colors` at the
 * piece, sides are `start` and `end`). `SectionHeader`, `GroupCard` and the hero cards inset themselves by `screen-margin`; every other block pads itself with `padded`, so no inset is added
 * twice. */
export const progressStyles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  content: { gap: spacingTokens['3'] },
  padded: { paddingHorizontal: spacingTokens['screen-margin'] },
  block: { paddingHorizontal: spacingTokens['screen-margin'], gap: spacingTokens['2'] },
  heroCard: { marginHorizontal: spacingTokens['screen-margin'], padding: spacingTokens['5'] },
  weightColumn: { gap: spacingTokens['1'] },
  weightHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacingTokens['3'] },
  weightLabel: { flex: 1 },
  weightText: { gap: spacingTokens['1'] },
  weightStacked: { flexDirection: 'column', alignItems: 'stretch' },
  logAction: { alignSelf: 'flex-start' },
  chartEmpty: { paddingHorizontal: spacingTokens['screen-margin'] },
  photoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacingTokens['2'], paddingHorizontal: spacingTokens['screen-margin'] },
  photosEmpty: { paddingHorizontal: spacingTokens['screen-margin'] },
  viewAll: { paddingHorizontal: spacingTokens['screen-margin'], alignItems: 'flex-start' },
  refresh: { paddingHorizontal: spacingTokens['screen-margin'], paddingTop: spacingTokens['2'] },
  skeletonHeader: { paddingHorizontal: spacingTokens['screen-margin'], paddingTop: spacingTokens['section-gap'], paddingBottom: spacingTokens['2'] },
  skeletonRow: { paddingHorizontal: spacingTokens['screen-margin'], paddingBottom: spacingTokens['2'] },
  entriesHero: { marginHorizontal: spacingTokens['screen-margin'], marginBottom: spacingTokens['2'], padding: spacingTokens['4'] },
  entriesHeroBody: { gap: spacingTokens['1'] },
  entriesHeader: { paddingHorizontal: spacingTokens['screen-margin'], paddingBottom: spacingTokens['2'] },
  entriesList: { flexGrow: 1 },
  entriesFooter: { paddingHorizontal: spacingTokens['screen-margin'], paddingTop: spacingTokens['4'] },
  viewerContent: { gap: spacingTokens['3'] },
  viewerError: { flexDirection: 'row', alignItems: 'flex-start', gap: spacingTokens['2'], paddingHorizontal: spacingTokens['screen-margin'] },
  viewerErrorIcon: { paddingTop: 2 },
  viewerErrorText: { flex: 1 },
  skeletonThumbs: { flexDirection: 'row', gap: spacingTokens['2'], paddingHorizontal: spacingTokens['screen-margin'] },
});
