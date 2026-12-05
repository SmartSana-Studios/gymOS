import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, Pressable, StyleSheet, View, type HostInstance } from 'react-native';

import { ComebackCard } from '@/components/ComebackCard';
import { ShieldChip } from '@/components/ShieldChip';
import { ShieldExplainerSheet } from '@/components/ShieldExplainerSheet';
import { ShieldNoticeRow } from '@/components/ShieldNoticeRow';
import { StreakHero, StreakHeroSkeleton } from '@/components/StreakHero';
import { ErrorFace } from '@/components/ui/ErrorFace';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { Spacing } from '@/constants/theme';
import { spacingTokens } from '@/constants/tokens';
import { TOUCH_MIN } from '@/lib/a11y';
import type { StreakHeroView } from '@/lib/streakHero';
import type { CardView, HomeEngagementView } from '@/lib/weeklyRing';

export interface WeeklyRingSectionProps {
  view: HomeEngagementView;
  /** Story 35.4: the hero block's words and numbers (`buildStreakHero`); null for every face but a card. */
  hero: StreakHeroView | null;
  onGoalPress: () => void;
  /** Tapping the one-time default-goal hint dismisses it. */
  onGoalHintPress: () => void;
  /** The whole block opens the calendar (Story 30.5). The goal row and the goal hint above it stay separate targets. */
  onPressCard: () => void;
  /** Story 31.1: the member dismissed the Shield notice row with this id. */
  onDismissNotice: (id: string) => void;
  /** Story 35.4: "Try again" on the error face reloads the ring (the screen's `loadRing`). */
  onRetry: () => void;
}

const TARGET = Platform.OS === 'android' ? TOUCH_MIN.android : TOUCH_MIN.ios;

/** Story 30.4 / MA-09 N1, redrawn in Story 35.4 (MA-24 upper half): the Streak tab's top section: the goal row, the one-time default-goal hint, then the hero block
 * (`StreakHero`: the photo card and the week card with one bar per visit of the goal), with no card and no heading row (the tab's own title is the heading). Layout only: `view`
 * (lib/weeklyRing.ts) and `hero` (lib/streakHero.ts) hold every decision and every word. The block is one button that opens the calendar (Story 30.5, `onPressCard`);
 * the skeleton and the error face are not. Story 31.1 adds, BESIDE that button (siblings, so their taps never open the calendar), the Shield chip with its
 * next-Shield line, one notice banner and the comeback card (restyled in Story 35.5); the daily chip stays unrendered. */
export function WeeklyRingSection({ view, hero, onGoalPress, onGoalHintPress, onPressCard, onDismissNotice, onRetry }: WeeklyRingSectionProps) {
  const { t } = useTranslation();
  if (view.kind === 'hidden') return null;

  return (
    <View style={styles.section}>
      {view.kind === 'card' && (
        <Pressable accessibilityRole="button" onPress={onGoalPress} style={styles.goalRow}>
          <Text variant="body-small-strong" themeColor="textSecondary" style={styles.goalText}>
            {view.goalButton.label}
          </Text>
          <Icon name="pencil-simple" size="xs" color="text-secondary" />
        </Pressable>
      )}

      {view.kind === 'card' && view.goalHint && (
        <Pressable accessibilityRole="button" onPress={onGoalHintPress} style={styles.hintRow}>
          <Text variant="body-small" themeColor="textSecondary">
            {view.goalHint}
          </Text>
        </Pressable>
      )}

      {view.kind === 'card' && hero && (
        // The whole block is one button: its label carries the ring sentence and the at-risk sentence, so nothing a screen reader read before is lost.
        <Pressable accessibilityRole="button" accessibilityLabel={view.cardLabel} accessibilityHint={view.cardHint} onPress={onPressCard}>
          <StreakHero view={view} hero={hero} />
        </Pressable>
      )}
      {view.kind === 'skeleton' && <StreakHeroSkeleton />}
      {view.kind === 'error' && <ErrorFace title={t('engage.streak.errorTitle')} body={view.message} onRetry={onRetry} />}

      {view.kind === 'card' && <ShieldArea view={view} onDismissNotice={onDismissNotice} />}
    </View>
  );
}

/** Story 31.1, restyled in Story 35.5 (MA-24 Shield, notice and comeback sections): everything Shield and comeback under the hero button, as its siblings (so their taps never
 * open the calendar). The row (chip first, then the next-Shield line), one notice banner and the comeback card, in that order. The explainer sheet opens from the chip and
 * returns focus to it. */
function ShieldArea({ view, onDismissNotice }: { view: CardView; onDismissNotice: (id: string) => void }) {
  const [explainerOpen, setExplainerOpen] = useState(false);
  const chipRef = useRef<HostInstance>(null);
  const { chip, nextLine, notice, explainer, comeback } = view.shield;
  return (
    <>
      {(chip || nextLine) && (
        <View style={styles.shieldRow}>
          {chip && <ShieldChip ref={chipRef} chip={chip} onPress={() => setExplainerOpen(true)} />}
          {nextLine && (
            <Text variant="body-small" themeColor="textSecondary" style={styles.shieldLine}>
              {nextLine}
            </Text>
          )}
        </View>
      )}
      {notice && <ShieldNoticeRow notice={notice} onDismiss={onDismissNotice} />}
      {comeback && <ComebackCard view={comeback} />}
      {chip && <ShieldExplainerSheet visible={explainerOpen} view={explainer} onClose={() => setExplainerOpen(false)} returnFocusRef={chipRef} />}
    </>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacingTokens['4'],
  },
  goalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacingTokens['2'],
    minHeight: TARGET,
  },
  goalText: {
    flexShrink: 1,
  },
  hintRow: {
    justifyContent: 'center',
    minHeight: TARGET,
  },
  shieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    columnGap: Spacing.three,
    rowGap: spacingTokens['2'],
  },
  shieldLine: {
    flexShrink: 1,
  },
});
