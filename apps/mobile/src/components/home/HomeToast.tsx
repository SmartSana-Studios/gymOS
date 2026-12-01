import { StyleSheet, View } from 'react-native';

import { Toast } from '@/components/ui/Toast';
import { Spacing } from '@/constants/theme';

/** Story 34.3 / 34.6: the toast a goal saved from here leaves behind, drawn as the shared `Toast` (`inverse-surface`, `body`) in the same place as before, above the tab
 * bar by `bottom`, and for the same 3 s that `useFocusToast` allows. The lifetime is the hook's, so the presentation keeps no timer of its own. */
export function HomeToast({ text, bottom }: { text: string; bottom: number }) {
  return (
    <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={[styles.toast, { bottom }]}>
      <Toast message={text} />
    </View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    start: Spacing.four,
    end: Spacing.four,
  },
});
