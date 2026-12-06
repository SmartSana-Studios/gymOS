import { StyleSheet } from 'react-native';

import { spacingTokens } from '@/constants/tokens';
import { CHECK_CONTROL } from '@/lib/workoutPlanView';

/** Story 36.7: the one shared StyleSheet of the Workout plan screen and its pieces, in tokens only (no colour, no physical side: colours come from `useTheme().colors` at the
 * piece, sides are `start` and `end`). Ladder look (2026-12-06): the hero card and the plan's `GroupCard` take `screen-margin` themselves; every other block pads itself with
 * `padded`, so no inset is added twice. A row lives inside the card, so it takes the card's 16 at both ends. */
export const workoutStyles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  banners: { paddingHorizontal: spacingTokens['screen-margin'], paddingBottom: spacingTokens['2'], gap: spacingTokens['2'] },
  content: { gap: spacingTokens['3'] },
  padded: { paddingHorizontal: spacingTokens['screen-margin'] },
  hero: { paddingHorizontal: spacingTokens['screen-margin'], paddingTop: spacingTokens['2'] },
  heroLead: { gap: spacingTokens['1'] },
  heroName: { textTransform: 'uppercase' },
  heroAction: { alignSelf: 'flex-start', paddingTop: spacingTokens['1'] },
  heroSkeleton: { paddingHorizontal: spacingTokens['screen-margin'], paddingTop: spacingTokens['2'] },
  refresh: { paddingHorizontal: spacingTokens['screen-margin'], paddingTop: spacingTokens['2'] },
  rowOuter: { paddingStart: spacingTokens['4'] },
  rowContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacingTokens['3'],
    minHeight: spacingTokens['row-min-height'],
    paddingVertical: spacingTokens['3'],
    paddingEnd: spacingTokens['4'],
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowContentLast: { borderBottomWidth: 0 },
  rowText: { flex: 1, flexDirection: 'row', alignItems: 'flex-start', gap: spacingTokens['3'] },
  ordinal: { minWidth: spacingTokens['7'], flexShrink: 0 },
  rowLines: { flex: 1, gap: spacingTokens['1'] },
  check: { width: CHECK_CONTROL.size, height: CHECK_CONTROL.size, borderRadius: CHECK_CONTROL.size / 2, borderWidth: 1, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  checkDisabled: { opacity: 0.4 },
  checkPressed: { opacity: 0.85 },
});
