import { StyleSheet, View } from 'react-native';

import { Toast } from '@/components/ui/Toast';
import { spacingTokens } from '@/constants/tokens';

/** Story 35.2: the toast the Classes hook raises (a failed refresh, a lost race, the neutral suspended wording), drawn as the shared `Toast` (`inverse-surface`, `body`)
 * above the tab bar by `bottom`, as `HomeToast` does. The 3 s lifetime and the timer are the hook's (`hooks/use-classes.ts`), so this keeps none. It is a separate file
 * so `classes/index.tsx` itself does not import `ui/Toast`. */
export function ClassesToast({ text, bottom }: { text: string; bottom: number }) {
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
