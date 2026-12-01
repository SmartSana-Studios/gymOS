import { StyleSheet } from 'react-native';

import { Spacing } from '@/constants/theme';

/** Story 35.1: the styles of the Classes screen and its two list components, moved out of app/(tabs)/classes/index.tsx without a change of value. They sit in one
 * file so the screen's hex literals keep one entry in eslint/hex-allowlist.json (Story 35.2 restyles them onto tokens and deletes this file's colours). */
export const classesStyles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    paddingHorizontal: Spacing.four,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.two,
  },
  segmentedControl: {
    marginTop: Spacing.three,
  },
  offlineBanner: {
    marginTop: Spacing.three,
    backgroundColor: '#3A2A12',
    borderWidth: 1,
    borderColor: '#5C4420',
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  offlineBannerText: {
    color: '#FBBF24',
  },
  loadingIndicator: {
    marginTop: Spacing.four,
  },
  card: {
    marginTop: Spacing.three,
    borderWidth: 1,
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
    gap: Spacing.one,
  },
  error: {
    color: '#F87171',
  },
  listContent: {
    marginTop: Spacing.three,
    gap: Spacing.two,
    flexGrow: 1,
  },
  emptyState: {
    marginTop: Spacing.six,
    alignItems: 'center',
    gap: Spacing.two,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  rowInfo: {
    flex: 1,
    gap: Spacing.half,
  },
  rowAction: {
    marginLeft: Spacing.two,
  },
  description: {
    marginTop: Spacing.half,
  },
  disabledText: {
    opacity: 0.5,
  },
  pillButton: {
    borderRadius: 999,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.one,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillButtonDanger: {
    borderWidth: 1,
    borderColor: '#5C1F1F',
    backgroundColor: '#3A1414',
  },
  pillButtonDangerText: {
    color: '#F87171',
  },
  toast: {
    position: 'absolute',
    left: Spacing.four,
    right: Spacing.four,
    backgroundColor: '#1F2937',
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    alignItems: 'center',
  },
  toastText: {
    color: '#F9FAFB',
  },
});
