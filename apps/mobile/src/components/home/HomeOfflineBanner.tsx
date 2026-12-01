import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';

/** Story 34.3: the "check-ins waiting to sync" banner. `text` is built by the screen (the session wording for a charged member). */
export function HomeOfflineBanner({ text }: { text: string }) {
  return (
    <View style={styles.offlineBanner}>
      <ThemedText type="small" style={styles.offlineBannerText}>
        {text}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  offlineBanner: {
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
});
