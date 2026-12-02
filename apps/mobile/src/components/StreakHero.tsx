import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { AtRiskHint } from '@/components/AtRiskHint';
import { CountUpNumeral } from '@/components/CountUpNumeral';
import { GoalRing } from '@/components/GoalRing';
import { StreakChip } from '@/components/StreakChip';
import { Icon } from '@/components/ui/Icon';
import { Skeleton, SkeletonGroup } from '@/components/ui/Skeleton';
import { Text } from '@/components/ui/Text';
import { spacingTokens } from '@/constants/tokens';
import { useAccent } from '@/hooks/use-gym-accent-color';
import { streakHeroLayout, type StreakHeroView } from '@/lib/streakHero';
import { RING_DIAMETER, type CardView } from '@/lib/weeklyRing';

/** Story 35.4 (MA-24 upper half, UX-DR123 "Numeral hero"): the hero block of the Streak tab, plain type on `background` with no card. With a streak it is the weeks
 * numeral in `display-numeral` counting up once (the `CountUpNumeral` of Story 34.4), the `flame` and "weeks in a row" under it at the start, and the goal ring at the
 * end; stacked (the ring under the numeral, start-aligned) when the window is narrow, the text is large or the weeks would not fit beside the ring. With no streak the
 * ring is the block: the visits in its centre, "of 3" under them, the Home line's sentence as the caption, then the first-week chip or the muted best line. Under it,
 * `view.caption`, the pending-sync note, the at-risk hint and the settle error as their own lines. Prop-only: `lib/streakHero.ts` and `lib/weeklyRing.ts` decide every
 * number and every word, and the accent is the flame and the ring fill only (UX-DR180). The card's one accessibility label and the tap that opens the calendar
 * belong to the button around it (WeeklyRingCard.tsx). */
export function StreakHero({ view, hero }: { view: CardView; hero: StreakHeroView }) {
  const { width, fontScale } = useWindowDimensions();
  const accent = useAccent();
  const stacked = streakHeroLayout(width, fontScale, hero.numeral) === 'stacked';
  const ringCentre = hero.ringCentre !== null && hero.ringOf !== null ? { value: hero.ringCentre, of: hero.ringOf } : null;

  return (
    <View style={styles.block}>
      {/* Epic 35 review fix: the ring is ONE element at a fixed place (second child of this one parent) whichever branch is showing, so a flip between "has a streak"
          and "no streak" (cache then fresh, a first week) updates it in place and never remounts it, which would replay the sweep. Only its neighbours come and go. */}
      <View style={hero.numeral !== null ? [styles.main, stacked ? styles.mainStacked : styles.mainRow] : styles.ringColumn}>
        {hero.numeral !== null ? (
          <View style={[styles.numeralColumn, !stacked && styles.numeralColumnRow]}>
            <CountUpNumeral value={hero.numeral} label={hero.spoken} variant="display-numeral" />
            <View style={styles.captionRow}>
              <Icon name="flame" size="xs" weight="fill" tint={accent.fill} />
              <Text variant="body-small" themeColor="textSecondary" style={styles.caption}>
                {hero.caption}
              </Text>
            </View>
          </View>
        ) : null}
        <GoalRing ring={view.ring} centre={hero.numeral !== null ? null : ringCentre} />
        {hero.numeral === null ? (
          <>
            <Text variant="body" accessibilityLabel={hero.spoken}>
              {hero.spoken}
            </Text>
            {hero.chip && <StreakChip label={hero.chip} />}
            {hero.best && (
              <Text variant="body-small" themeColor="textSecondary">
                {hero.best}
              </Text>
            )}
          </>
        ) : null}
      </View>

      <Text variant="body">{view.caption}</Text>
      {view.pendingSyncNote && (
        <View style={styles.noteRow}>
          <Icon name="arrows-clockwise" size="xs" color="status-warning-text" />
          <Text variant="body-small" themeColor="textSecondary" style={styles.noteText}>
            {view.pendingSyncNote}
          </Text>
        </View>
      )}
      {view.hint && <AtRiskHint hint={view.hint} />}
      {view.settleError && (
        <Text variant="body-small" themeColor="textSecondary">
          {view.settleError}
        </Text>
      )}
    </View>
  );
}

/** The first load of the block: a numeral-sized block, a caption line and a ring-sized circle under one shared pulse (one `SkeletonGroup`). */
export function StreakHeroSkeleton() {
  return (
    <SkeletonGroup>
      <View style={styles.skeletonRow}>
        <View style={styles.skeletonText}>
          <Skeleton shape="block" width="55%" height={72} />
          <Skeleton shape="line" width="70%" />
        </View>
        <View style={styles.skeletonCircle}>
          <Skeleton shape="block" width={RING_DIAMETER} height={RING_DIAMETER} />
        </View>
      </View>
    </SkeletonGroup>
  );
}

const styles = StyleSheet.create({
  block: {
    gap: spacingTokens['3'],
  },
  main: {
    gap: spacingTokens['4'],
  },
  mainRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  mainStacked: {
    alignItems: 'flex-start',
  },
  numeralColumn: {
    gap: spacingTokens['1'],
  },
  numeralColumnRow: {
    flex: 1,
  },
  captionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacingTokens['1'],
  },
  caption: {
    flexShrink: 1,
  },
  ringColumn: {
    alignItems: 'flex-start',
    gap: spacingTokens['3'],
  },
  noteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacingTokens['1'],
  },
  noteText: {
    flexShrink: 1,
  },
  skeletonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacingTokens['4'],
  },
  skeletonText: {
    flex: 1,
    gap: spacingTokens['3'],
  },
  skeletonCircle: {
    width: RING_DIAMETER,
    height: RING_DIAMETER,
    borderRadius: RING_DIAMETER / 2,
    overflow: 'hidden',
  },
});
