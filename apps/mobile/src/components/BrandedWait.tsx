import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { LiveAlert } from '@/components/ui/LiveAlert';
import { Text } from '@/components/ui/Text';
import { colorTokens, spacingTokens } from '@/constants/tokens';
import { useTheme } from '@/hooks/use-theme';
import { LAUNCH_MARK_HEIGHT, LAUNCH_MARK_WIDTH } from '@/lib/launchOverlay';
import { ThemeScope } from '@/lib/theme-context';

export interface BrandedWaitProps {
  /** The one accessible name of the wait ("Loading"): the mark itself is decorative. */
  label: string;
  /** Set once the wait has taken longer than the screen's timeout: the sentence and the retry appear under the mark. */
  timedOut: boolean;
  /** The warning sentence of the timed-out wait. */
  message: string;
  retryLabel: string;
  onRetry: () => void;
}

const styles = StyleSheet.create({
  ground: { flex: 1, backgroundColor: colorTokens['background-dark'] },
  centre: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  mark: { width: LAUNCH_MARK_WIDTH, height: LAUNCH_MARK_HEIGHT },
  // Starts under the mark, so the mark stays where the native splash and the launch overlay drew it whether or not the tail shows.
  tail: { position: 'absolute', top: '50%', start: 0, end: 0, paddingTop: LAUNCH_MARK_HEIGHT / 2 + spacingTokens['6'], paddingHorizontal: spacingTokens['screen-margin'], gap: spacingTokens['4'], alignItems: 'center' },
  message: { flexDirection: 'row', alignItems: 'flex-start', gap: spacingTokens['2'] },
  messageIcon: { paddingTop: 2 },
  messageText: { flexShrink: 1 },
});

function TimedOutTail({ message, retryLabel, onRetry }: Pick<BrandedWaitProps, 'message' | 'retryLabel' | 'onRetry'>) {
  const { colors } = useTheme();
  return (
    <View style={styles.tail}>
      <LiveAlert message={message} style={styles.message}>
        <View style={styles.messageIcon}>
          <Icon name="warning-circle" size="sm" color="status-warning-text" />
        </View>
        <Text variant="body-small" style={[styles.messageText, { color: colors.status.warning.text }]}>
          {message}
        </Text>
      </LiveAlert>
      <Button label={retryLabel} variant="secondary" onPress={onRetry} />
    </View>
  );
}

/**
 * Story 37.8 (UX-DR89, UX-DR140; EXPERIENCE MA-27 "redirecting", DESIGN "Launch resolve"): the branded wait at the end of onboarding. The whole screen is `background-dark` in both
 * themes with the launch mark of Story 34.2 (the same image at the same size, centred) static on it: no spinner and no other element, because the content is a redirect the shared
 * session flip performs, not data to show. The mark is decorative and the screen is one element named by `label`. After the screen's timeout the warning sentence and the shared secondary retry appear
 * under the mark, in a dark theme scope so the words and the button read on the dark ground in a light-theme app; the mark does not move. Props only: the timer, the retry and the
 * redirect stay in the screen.
 */
function BrandedWaitBase({ label, timedOut, message, retryLabel, onRetry }: BrandedWaitProps) {
  return (
    <View style={styles.ground}>
      <StatusBar style="light" />
      <View style={styles.centre} accessible={!timedOut} accessibilityLabel={timedOut ? undefined : label}>
        <Image style={styles.mark} source={require('@/assets/images/splash-icon.png')} accessible={false} />
      </View>
      {timedOut ? (
        <ThemeScope scheme="dark">
          <TimedOutTail message={message} retryLabel={retryLabel} onRetry={onRetry} />
        </ThemeScope>
      ) : null}
    </View>
  );
}

export const BrandedWait = memo(BrandedWaitBase);
