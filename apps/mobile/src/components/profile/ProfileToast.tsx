import { View } from 'react-native';

import { profileStyles as styles } from '@/components/profile/profileStyles';
import { Toast } from '@/components/ui/Toast';

type Props = {
  /** The message, or null for none (the screen passes the save-failed toast first, then the one-shot toast the goal sheet leaves behind). */
  message: string | null;
  /** Distance of the toast from the bottom edge: the safe-area inset plus the tab bar plus one step. */
  bottom: number;
};

/** Story 36.2: the toast Profile raises (a failed streak reminder save, the goal sheet's one-shot message), drawn as the shared `Toast` (`inverse-surface`) above the tab bar
 * in a polite alert wrapper, as `ClassesToast` does; its 3 s lifetime and timers are the hook's (`useFocusToast`). Props only. */
export function ProfileToast({ message, bottom }: Props) {
  if (!message) return null;
  return (
    <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={[styles.toast, { bottom }]}>
      <Toast message={message} />
    </View>
  );
}
