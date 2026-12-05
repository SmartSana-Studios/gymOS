import { StyleSheet, View } from 'react-native';

import { AtRiskHint } from '@/components/AtRiskHint';
import { CountUpNumeral } from '@/components/CountUpNumeral';
import { PHOTOS } from '@/components/ladder/photos';
import { PhotoCard } from '@/components/ladder/PhotoCard';
import { StreakChip } from '@/components/StreakChip';
import { Icon } from '@/components/ui/Icon';
import { Skeleton, SkeletonGroup } from '@/components/ui/Skeleton';
import { Text } from '@/components/ui/Text';
import { radiusTokens, spacingTokens } from '@/constants/tokens';
import { useAccent } from '@/hooks/use-gym-accent-color';
import { useTheme } from '@/hooks/use-theme';
import { weekBarLook, type StreakHeroView } from '@/lib/streakHero';
import type { CardView } from '@/lib/weeklyRing';

const PHOTO_HEIGHT = 260;
/** The bars the placeholder draws before the goal is known. */
const PLACEHOLDER_BARS = [0, 1, 2];

/** Story 35.4 (MA-24 upper half, UX-DR123), in the Ladder look: a photo card with the weeks numeral counting up once (the `CountUpNumeral` of Story 34.4) and
 * "weeks in a row" under it, or with no streak the Home line's sentence; then the week card: the `flame` in the gym colour beside this week's visits, the caption,
 * one bar per visit of the goal (`weekBarLook`: done, waiting to sync, still to do), then the first-week chip or the muted best line. Under it the pending-sync note,
 * the at-risk hint and the settle error as their own lines. Prop-only: `lib/streakHero.ts` and `lib/weeklyRing.ts` decide every number and every word, and the accent
 * is the flame and the bars only (UX-DR180). The block's one accessibility label and the tap that opens the calendar belong to the button around it
 * (WeeklyRingCard.tsx). */
export function StreakHero({ view, hero }: { view: CardView; hero: StreakHeroView }) {
  const theme = useTheme();
  const accent = useAccent();

  return (
    <View style={styles.block}>
      <PhotoCard photo={PHOTOS.sprint} height={PHOTO_HEIGHT} subtitle={hero.numeral !== null ? (hero.caption ?? undefined) : hero.spoken}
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
            <View key={index} style={[styles.bar, weekBarLook(segment, theme.colors, accent)]} />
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

/** The first load of the block, shaped like it under one shared pulse (one `SkeletonGroup`): the photo card, then the week card's two lines and its bars. */
export function StreakHeroSkeleton() {
  return (
    <SkeletonGroup>
      <View style={styles.block}>
        <View style={styles.skeletonPhoto}>
          <Skeleton shape="block" height={PHOTO_HEIGHT} />
        </View>
        {/* No card ground here: the placeholders take the page's colours, and would vanish on a surface. */}
        <View style={styles.weekCard}>
          <Skeleton shape="line" width="45%" height={24} />
          <Skeleton shape="line" width="75%" />
          <View style={styles.bars}>
            {PLACEHOLDER_BARS.map((bar) => (
              <View key={bar} style={styles.skeletonBar}>
                <Skeleton shape="line" height={8} />
              </View>
            ))}
          </View>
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
  skeletonPhoto: { borderRadius: radiusTokens.xl, overflow: 'hidden' },
  skeletonBar: { flex: 1 },
});
