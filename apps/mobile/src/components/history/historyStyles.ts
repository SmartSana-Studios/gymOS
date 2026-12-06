import { StyleSheet } from 'react-native';

import { spacingTokens } from '@/constants/tokens';

/** Story 36.9: the one shared StyleSheet of the History screen and its pieces, in tokens only (no colour, no physical side: colours come from `useTheme().colors` at the piece,
 * sides are `start` and `end`). `SectionHeader` and `GroupCard` take `screen-margin` themselves; every other block pads itself with `padded`, so no inset is added twice. */
export const historyStyles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacingTokens['1'], paddingHorizontal: spacingTokens['1'], minHeight: spacingTokens['touch-min'] },
  title: { flex: 1 },
  hero: { paddingHorizontal: spacingTokens['screen-margin'], paddingTop: spacingTokens['2'] },
  // A tertiary button has no side padding, so "View Plan" starts on the margin like the card above it.
  viewPlan: { alignSelf: 'flex-start' },
  padded: { paddingHorizontal: spacingTokens['screen-margin'] },
  segmented: { paddingHorizontal: spacingTokens['screen-margin'], paddingTop: spacingTokens['3'] },
  banner: { paddingHorizontal: spacingTokens['screen-margin'], paddingTop: spacingTokens['3'] },
  list: { flex: 1, marginTop: spacingTokens['2'] },
  listContent: { flexGrow: 1 },
  state: { paddingHorizontal: spacingTokens['screen-margin'], paddingTop: spacingTokens['hero-top'] },
  footer: { paddingHorizontal: spacingTokens['screen-margin'], paddingTop: spacingTokens['4'], gap: spacingTokens['2'] },
  pageError: { gap: spacingTokens['1'], alignItems: 'flex-start' },
  chip: { alignSelf: 'center' },
  heroSkeleton: { paddingHorizontal: spacingTokens['screen-margin'], paddingTop: spacingTokens['2'] },
  skeletonHeader: { paddingHorizontal: spacingTokens['screen-margin'], paddingTop: spacingTokens['section-gap'], paddingBottom: spacingTokens['2'] },
  skeletonRow: { paddingHorizontal: spacingTokens['screen-margin'], paddingBottom: spacingTokens['2'] },
});
