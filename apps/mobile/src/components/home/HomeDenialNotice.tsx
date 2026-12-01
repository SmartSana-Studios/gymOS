import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Icon } from '@/components/ui/Icon';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { INFO_STATUS } from '@/constants/info-status';
import { useTheme } from '@/hooks/use-theme';

/** Story 34.3: the one notice for refused offline session scans. `text` is built by the screen (latest scan time and "+N more"). */
export function HomeDenialNotice({ text, onDismiss }: { text: string; onDismiss: () => void }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const info = theme.colors.status[INFO_STATUS];
  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={[styles.denialNotice, { backgroundColor: info.tint, borderColor: info.fill }]}>
      <Icon name="ticket" size="sm" tint={info.text} />
      <View style={styles.denialNoticeText}>
        <ThemedText type="small" style={{ color: info.text }}>
          {text}
        </ThemedText>
      </View>
      <Pressable accessibilityRole="button" hitSlop={Spacing.two} onPress={onDismiss}>
        <ThemedText type="small" style={{ color: info.text, fontWeight: '600' }}>
          {t('home.sessionDeniedGotIt')}
        </ThemedText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  denialNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    borderWidth: 1,
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  denialNoticeText: {
    flex: 1,
  },
});
