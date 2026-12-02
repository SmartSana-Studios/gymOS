import { StyleSheet } from 'react-native';

import { Spacing } from '@/constants/theme';

// Story 36.10: the old Renew and Pay for session styling, moved here unchanged so the two screens share one copy while the story only extracts. Story 36.11 restyles
// the payment views and removes this file with its one hex literal and its hex-allowlist entry.
export const paymentStyles = StyleSheet.create({
  card: {
    gap: Spacing.two,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  error: {
    color: '#F87171',
  },
});
