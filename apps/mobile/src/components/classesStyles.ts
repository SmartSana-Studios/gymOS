import { StyleSheet } from 'react-native';

import { spacingTokens } from '@/constants/tokens';

/** Story 35.2: the layout of the Classes screen and its list components, on spacing tokens only (no colour: every colour comes from the shared components). The
 * lists run edge to edge because `ListRow` and `SectionHeader` inset themselves; the title, the segmented control and the banner take the screen margin. */
export const classesStyles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  padded: {
    paddingHorizontal: spacingTokens['screen-margin'],
  },
  header: {
    marginTop: spacingTokens['2'],
  },
  segmentedControl: {
    marginTop: spacingTokens['3'],
  },
  banner: {
    marginTop: spacingTokens['3'],
  },
  list: {
    flex: 1,
    marginTop: spacingTokens['2'],
  },
  listContent: {
    flexGrow: 1,
  },
  state: {
    paddingHorizontal: spacingTokens['screen-margin'],
  },
  stateTop: {
    paddingTop: spacingTokens['hero-top'],
  },
  // "Cancellation closed" sits at the end of the row like the controls beside it, and wraps instead of growing the row.
  closed: {
    flexShrink: 1,
  },
  refresh: {
    paddingHorizontal: spacingTokens['screen-margin'],
    marginTop: spacingTokens['section-gap'],
  },
});
