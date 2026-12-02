import { View } from 'react-native';

import { profileStyles as styles } from '@/components/profile/profileStyles';
import { ThemedText } from '@/components/themed-text';

type Props = {
  /** The message, or null for none (the screen passes the save-failed toast first, then the one-shot toast the goal sheet leaves behind). */
  message: string | null;
  /** Distance of the toast from the bottom edge: the safe-area inset plus the tab bar plus one step. */
  bottom: number;
};

/** Story 36.1 (MA-12): the hand-rolled toast Profile has always drawn (a polite alert), moved as it was. Props only. */
export function ProfileToast({ message, bottom }: Props) {
  if (!message) return null;
  return (
    <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={[styles.toast, { bottom }]}>
      <ThemedText type="small" style={styles.toastText}>
        {message}
      </ThemedText>
    </View>
  );
}
