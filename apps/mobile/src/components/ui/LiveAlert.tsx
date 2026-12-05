import { useEffect, type ReactNode } from 'react';
import { Platform, View, type StyleProp, type ViewStyle } from 'react-native';

import { announce, liveRegionProps } from '@/lib/a11y';

export interface LiveAlertProps {
  /** What a screen reader says when this block appears (and again only if the words change): one sentence, or the parts (a title and its body), joined by the component. */
  message: string | readonly string[];
  /** Pass `alert` for an error face or a retry row, nothing for an inline field error. */
  role?: 'alert';
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}

/**
 * Epic 36 review (UX-DR158): a block that appears when something fails (an error face, an inline retry row, a field error) and must be spoken. A polite live region
 * on Android (`liveRegionProps`), and `announce()` on iOS, which has no live regions, once when the block appears. One of the two for a given message, never both, the same
 * rule as `Banner` and `Toast`. The caller mounts it only while the failure shows, so mounting is "the error appeared". It adds no layout: a `View` with the caller's style.
 */
export function LiveAlert({ message, role, style, children }: LiveAlertProps) {
  const spoken = typeof message === 'string' ? message : message.join('. ');
  useEffect(() => {
    if (Platform.OS !== 'android') announce(spoken);
  }, [spoken]);
  return (
    <View style={style} accessibilityRole={role} {...liveRegionProps('polite', Platform.OS)}>
      {children}
    </View>
  );
}
