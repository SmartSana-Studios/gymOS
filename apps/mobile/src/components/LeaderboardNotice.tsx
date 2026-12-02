import { ScrollView, StyleSheet, View } from 'react-native';

import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { spacingTokens } from '@/constants/tokens';
import { useTheme } from '@/hooks/use-theme';
import type { NoticeChoice, NoticeView } from '@/lib/leaderboardView';

/** Story 30.6 (MA-19, FR-227), redrawn in Story 35.7 (UX-DR88): the first-open notice, ONE component for both places it appears (in place on /leaderboard, and in a
 * full-screen modal from Profile, whose props are unchanged). Opaque and full height, not a sheet: no swipe, no scrim, and no dismissal of its own (the callers own the
 * way out: the back control and Android back, which leave without marking anything). The root is a `flex: 1` view, so both hosts must give it a bounded height. The
 * words scroll in one `ScrollView`; the two full-width buttons sit below it, outside the scroll and pinned to the bottom, neither preselected. While a call runs both
 * are disabled and the pressed one shows a spinner. Layout only: `view` holds every word.
 *
 * Epic 35 review fix: the root insets itself by `screen-margin` (`inset`, the default). A host that already pads its content (Profile's full-screen modal, whose safe
 * area view has its own horizontal padding) passes `inset={false}` so the notice is not inset twice. */
export function LeaderboardNotice({ view, onChoose, inset = true }: { view: NoticeView; onChoose: (choice: NoticeChoice) => void; inset?: boolean }) {
  const theme = useTheme();
  return (
    <View style={[styles.root, inset ? styles.inset : null, { backgroundColor: theme.colors.background }]}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Icon name="eye-slash" size="xl" color="text-secondary" />
        </View>
        <Text variant="headline" accessibilityRole="header">
          {view.title}
        </Text>
        <Text variant="body">{view.body}</Text>
        <Text variant="body-small" themeColor="textSecondary">
          {view.until}
        </Text>
        <Text variant="body-small" themeColor="textSecondary">
          {view.change}
        </Text>
        {view.error ? <Banner tone="warning" message={view.error} /> : null}
        {view.offlineNote ? (
          <Text variant="body-small" themeColor="textSecondary">
            {view.offlineNote}
          </Text>
        ) : null}
      </ScrollView>

      <View style={styles.buttons}>
        <Button label={view.showLabel} variant="primary" loading={view.busy === 'show'} disabled={view.disabled} onPress={() => onChoose('show')} />
        <Button label={view.hideLabel} variant="secondary" loading={view.busy === 'hide'} disabled={view.disabled} onPress={() => onChoose('hide')} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  inset: {
    paddingHorizontal: spacingTokens['screen-margin'],
  },
  scroll: {
    flex: 1,
  },
  content: {
    gap: spacingTokens['3'],
    paddingTop: spacingTokens['4'],
    paddingBottom: spacingTokens['4'],
  },
  buttons: {
    gap: spacingTokens['2'],
    paddingBottom: spacingTokens['4'],
  },
});
