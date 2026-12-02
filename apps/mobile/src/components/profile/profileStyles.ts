import { StyleSheet } from 'react-native';

import { Spacing } from '@/constants/theme';

/** Story 36.1: the one shared StyleSheet of the Profile screen and its pieces, moved out of `app/(tabs)/profile.tsx` with every value unchanged (the pieces keep the old
 * look; Story 36.2 restyles and deletes what it replaces). Kept in one file so the three colour literals the old screen held (`error`, `toast`, `toastText`) are one entry
 * of `eslint/hex-allowlist.json` instead of one per piece, as `classesStyles.ts` was for Classes. */
export const profileStyles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.four,
    gap: Spacing.three,
  },
  loadingIndicator: {
    marginTop: Spacing.four,
  },
  card: {
    gap: Spacing.one,
  },
  error: {
    color: '#F87171',
  },
  centered: {
    textAlign: 'center',
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: 64,
    height: 64,
  },
  avatarPlaceholderText: {
    textAlign: 'center',
    paddingHorizontal: Spacing.one,
  },
  activitySection: {
    gap: Spacing.two,
  },
  rowDivider: {
    borderTopWidth: 1,
    paddingTop: Spacing.two,
  },
  notificationRow: {
    marginTop: Spacing.two,
  },
  editSection: {
    marginTop: Spacing.three,
    gap: Spacing.two,
  },
  nameInput: {
    borderWidth: 1,
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
    fontSize: 16,
  },
  saveButton: {
    marginTop: Spacing.two,
    marginBottom: Spacing.two,
  },
  noticeModal: {
    flex: 1,
  },
  noticeSafeArea: {
    flex: 1,
    paddingHorizontal: Spacing.three,
  },
  noticeBack: {
    minWidth: 44,
    minHeight: 44,
    justifyContent: 'center',
  },
  goalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: 44,
  },
  goalRowText: {
    flex: 1,
    gap: Spacing.half,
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
  languageToggle: {
    flexDirection: 'row',
    gap: Spacing.one,
  },
  languageOption: {
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
    borderRadius: Spacing.one,
  },
});
