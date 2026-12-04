import { StyleSheet } from 'react-native';

import { colorTokens, radiusTokens, spacingTokens } from '@/constants/tokens';

/** Story 36.2: the one shared StyleSheet of the Profile screen and its pieces, in tokens only (no colour, no physical side: colours come from `useTheme().colors` at the
 * piece, sides are `start` and `end`). `ListRow` insets itself by `screen-margin`; every other block of Profile pads itself with `padded`. */
export const profileStyles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  scrollContent: {},
  cover: { height: 200 },
  coverEdit: { position: 'absolute', top: spacingTokens['3'], end: spacingTokens['4'], width: 48, height: 48, borderRadius: 999, alignItems: 'center', justifyContent: 'center', backgroundColor: colorTokens['scanner-scrim'] },
  name: { textTransform: 'uppercase' },
  coverGym: { flexDirection: 'row', alignItems: 'center', gap: spacingTokens['2'] },
  avatarRing: { alignSelf: 'flex-start', marginTop: -64, padding: spacingTokens['1'], borderRadius: 999 },
  planChip: { flexDirection: 'row', alignItems: 'center', gap: spacingTokens['2'], paddingHorizontal: spacingTokens['3'], paddingVertical: spacingTokens['1'], borderRadius: 999 },
  padded: { paddingHorizontal: spacingTokens['screen-margin'] },
  title: { paddingHorizontal: spacingTokens['screen-margin'], paddingBottom: spacingTokens['4'] },
  identity: { paddingHorizontal: spacingTokens['screen-margin'], gap: spacingTokens['2'], alignItems: 'flex-start' },
  avatarSlot: { width: 72, height: 72, alignSelf: 'flex-start' },
  avatarMark: { position: 'absolute', end: -spacingTokens['1'], bottom: -spacingTokens['1'] },
  stats: { paddingHorizontal: spacingTokens['screen-margin'], paddingTop: spacingTokens['6'], flexDirection: 'row', gap: spacingTokens['4'] },
  statsStacked: { flexDirection: 'column' },
  stat: { flex: 1, alignItems: 'center', gap: spacingTokens['2'] },
  statStacked: { flex: 0 },
  statCaption: { textAlign: 'center' },
  edit: { paddingHorizontal: spacingTokens['screen-margin'], paddingTop: spacingTokens['2'], paddingBottom: spacingTokens['4'], gap: spacingTokens['3'] },
  editActions: { gap: spacingTokens['2'] },
  action: { alignSelf: 'flex-start' },
  preferences: { paddingHorizontal: spacingTokens['4'], paddingBottom: spacingTokens['3'] },
  block: { paddingHorizontal: spacingTokens['screen-margin'], paddingTop: spacingTokens['3'], paddingBottom: spacingTokens['4'], gap: spacingTokens['2'] },
  notificationsError: { paddingHorizontal: spacingTokens['screen-margin'], gap: spacingTokens['2'] },
  logOut: { paddingHorizontal: spacingTokens['screen-margin'], paddingTop: spacingTokens['section-gap'] },
  version: { alignItems: 'center', paddingHorizontal: spacingTokens['screen-margin'], paddingTop: spacingTokens['6'], gap: spacingTokens['1'] },
  versionRow: { flexDirection: 'row', alignItems: 'center', gap: spacingTokens['2'] },
  versionMark: { width: 28, height: 28, borderRadius: radiusTokens.sm },
  versionLink: { minHeight: spacingTokens['touch-min-android'], justifyContent: 'center', paddingHorizontal: spacingTokens['4'] },
  versionLinkText: { textDecorationLine: 'underline' },
  noticeSafeArea: { flex: 1, paddingHorizontal: spacingTokens['screen-margin'] },
  noticeBack: { alignItems: 'flex-start' },
  toast: { position: 'absolute', start: spacingTokens['screen-margin'], end: spacingTokens['screen-margin'] },
  skeletonRow: { paddingHorizontal: spacingTokens['screen-margin'], paddingBottom: spacingTokens['2'] },
  skeletonHeader: { paddingHorizontal: spacingTokens['screen-margin'], paddingTop: spacingTokens['section-gap'], paddingBottom: spacingTokens['2'] },
});
