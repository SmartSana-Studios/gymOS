import { StyleSheet, View } from 'react-native';

import { Toast } from '@/components/ui/Toast';
import { spacingTokens } from '@/constants/tokens';

/** Story 35.4: the toast the goal sheet leaves behind (`useFocusToast`, which keeps its 3 s timer), drawn as the shared `Toast` (`inverse-surface`, `body`) above the tab
 * bar by `bottom`, as `ClassesToast` does. A separate file so `streak/index.tsx` itself imports no `ui/Toast`. */
export function StreakToast({ text, bottom }: { text: string; bottom: number }) {
  return (
    <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={[styles.toast, { bottom }]}>
      <Toast message={text} />
    </View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    start: spacingTokens['screen-margin'],
    end: spacingTokens['screen-margin'],
  },
});
