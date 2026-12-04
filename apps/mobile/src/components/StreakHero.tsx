import { StyleSheet, View } from 'react-native';

import { AtRiskHint } from '@/components/AtRiskHint';
import { CountUpNumeral } from '@/components/CountUpNumeral';
import { PHOTOS } from '@/components/ladder/photos';
import { PhotoCard } from '@/components/ladder/PhotoCard';
import { StreakChip } from '@/components/StreakChip';
import { Icon } from '@/components/ui/Icon';
import { Skeleton, SkeletonGroup } from '@/components/ui/Skeleton';
import { Text } from '@/components/ui/Text';
import { spacingTokens } from '@/constants/tokens';
import { useAccent } from '@/hooks/use-gym-accent-color';
import { useTheme } from '@/hooks/use-theme';
import type { StreakHeroView } from '@/lib/streakHero';
import { RING_DIAMETER, type CardView } from '@/lib/weeklyRing';

/** Story 35.4 (MA-24 upper half, UX-DR123 "Numeral hero"): the hero block of the Streak tab, plain type on `background` with no card. With a streak it is the weeks
 * numeral in `display-numeral` counting up once (the `CountUpNumeral` of Story 34.4), the `flame` and "weeks in a row" under it at the start, and the goal ring at the
 * end; stacked (the ring under the numeral, start-aligned) when the window is narrow, the text is large or the weeks would not fit beside the ring. With no streak the
 * ring is the block: the visits in its centre, "of 3" under them, the Home line's sentence as the caption, then the first-week chip or the muted best line. Under it,
 * `view.caption`, the pending-sync note, the at-risk hint and the settle error as their own lines. Prop-only: `lib/streakHero.ts` and `lib/weeklyRing.ts` decide every
 * number and every word, and the accent is the flame and the ring fill only (UX-DR180). The card's one accessibility label and the tap that opens the calendar
 * belong to the button around it (WeeklyRingCard.tsx). */
export function StreakHero({ view, hero }: { view: CardView; hero: StreakHeroView }) {
  const theme = useTheme();
  const accent = useAccent();

  // PREVIEW (2026-12-04), after Ladder on Mobbin: a photo banner with the weeks numeral, then the "weekly streak" card with one bar per visit of the goal.
  return (
    <View style={styles.block}>
      <PhotoCard photo={PHOTOS.sprint} height={260} subtitle={hero.numeral !== null ? (hero.caption ?? undefined) : hero.spoken}
        lead={hero.numeral !== null ? <CountUpNumeral value={hero.numeral} label={hero.spoken} variant="display-numeral" /> : null}
      />

      <View style={[styles.weekCard, { backgroundColor: theme.colors.surface }]}>
        <View style={styles.captionRow}>
          <Icon name="flame" size="md" weight="fill" tint={accent.fill} />
          <Text variant="heading">{view.ring.centre}</Text>
          <Text variant="body-small" themeColor="textSecondary" style={styles.caption}>
            {view.ring.unit}
          </Text>
        </View>
        <Text variant="body">{view.caption}</Text>
        <View style={styles.bars}>
          {view.ring.segments.map((segment, index) => (
            <View key={index} style={[styles.bar, { backgroundColor: segment === 'filled' || segment === 'success' ? accent.fill : segment === 'dashed' ? accent.muted : theme.colors.surfaceRaised }]} />
          ))}
        </View>
        {hero.chip && <StreakChip label={hero.chip} />}
        {hero.best && (
          <Text variant="body-small" themeColor="textSecondary">
            {hero.best}
          </Text>
        )}
      </View>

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
  weekCard: { borderRadius: 20, padding: spacingTokens['4'], gap: spacingTokens['3'] },
  bars: { flexDirection: 'row', gap: spacingTokens['2'] },
  bar: { flex: 1, height: 8, borderRadius: 4 },
  captionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacingTokens['1'],
  },
  caption: {
    flexShrink: 1,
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
