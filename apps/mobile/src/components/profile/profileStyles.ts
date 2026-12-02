import { StyleSheet } from 'react-native';

import { spacingTokens } from '@/constants/tokens';

/** Story 36.2: the one shared StyleSheet of the Profile screen and its pieces, in tokens only (no colour, no physical side: colours come from `useTheme().colors` at the
 * piece, sides are `start` and `end`). `ListRow` insets itself by `screen-margin`; every other block of Profile pads itself with `padded`. */
export const profileStyles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  scrollContent: { paddingTop: spacingTokens['2'] },
  padded: { paddingHorizontal: spacingTokens['screen-margin'] },
  title: { paddingHorizontal: spacingTokens['screen-margin'], paddingBottom: spacingTokens['4'] },
  identity: { paddingHorizontal: spacingTokens['screen-margin'], gap: spacingTokens['2'], alignItems: 'flex-start' },
  avatarSlot: { width: 72, height: 72, alignSelf: 'flex-start' },
  avatarMark: { position: 'absolute', end: -spacingTokens['1'], bottom: -spacingTokens['1'] },
  stats: { paddingHorizontal: spacingTokens['screen-margin'], paddingTop: spacingTokens['section-gap'], flexDirection: 'row', gap: spacingTokens['4'] },
  statsStacked: { flexDirection: 'column' },
  stat: { flex: 1 },
  edit: { paddingHorizontal: spacingTokens['screen-margin'], paddingTop: spacingTokens['2'], paddingBottom: spacingTokens['4'], gap: spacingTokens['3'] },
  editActions: { gap: spacingTokens['2'] },
  action: { alignSelf: 'flex-start' },
  block: { paddingHorizontal: spacingTokens['screen-margin'], paddingTop: spacingTokens['3'], paddingBottom: spacingTokens['4'], gap: spacingTokens['2'] },
  notificationsError: { paddingHorizontal: spacingTokens['screen-margin'], gap: spacingTokens['2'] },
  logOut: { paddingHorizontal: spacingTokens['screen-margin'], paddingTop: spacingTokens['section-gap'] },
  version: { paddingHorizontal: spacingTokens['screen-margin'], paddingTop: spacingTokens['4'] },
  noticeSafeArea: { flex: 1, paddingHorizontal: spacingTokens['screen-margin'] },
  noticeBack: { alignItems: 'flex-start' },
  toast: { position: 'absolute', start: spacingTokens['screen-margin'], end: spacingTokens['screen-margin'] },
  skeletonRow: { paddingHorizontal: spacingTokens['screen-margin'], paddingBottom: spacingTokens['2'] },
  skeletonHeader: { paddingHorizontal: spacingTokens['screen-margin'], paddingTop: spacingTokens['section-gap'], paddingBottom: spacingTokens['2'] },
});
