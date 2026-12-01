import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { INFO_STATUS } from '@/constants/info-status';
import { spacingTokens } from '@/constants/tokens';
import { useTheme } from '@/hooks/use-theme';
import type { HomeSessionsText } from '@/lib/homeView';

/** Story 34.4: the guest sessions line and its lapse caption, a plain row under the hero (Story 34.6 replaces it with the session-chip block). The words come
 * built from `lib/homeView.ts` (`buildSessionsText`); this only draws them, the tone picking a theme colour. */
export function HomeSessionsRow({ sessions }: { sessions: HomeSessionsText }) {
  const theme = useTheme();
  const color =
    sessions.tone === 'success' ? theme.colors.status.success.text : sessions.tone === 'neutral' ? theme.colors.textSecondary : theme.colors.status[INFO_STATUS].text;
  return (
    <View style={styles.block}>
      <View style={styles.line}>
        <Icon name="ticket" size="xs" tint={color} />
        <Text variant="body-small" style={[styles.text, { color }]}>
          {sessions.text}
        </Text>
      </View>
      {sessions.lapseCaption && (
        <Text variant="body-small" themeColor="textSecondary">
          {sessions.lapseCaption}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  block: {
    gap: spacingTokens['1'],
  },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacingTokens['1'],
  },
  text: {
    flexShrink: 1,
  },
});
