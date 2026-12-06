import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { radiusTokens, spacingTokens } from '@/constants/tokens';
import { useAccent } from '@/hooks/use-gym-accent-color';
import { useTheme } from '@/hooks/use-theme';
import { leaderboardVisitsBelow } from '@/lib/largeFontLayout';
import type { GapView, RowView } from '@/lib/leaderboardView';

/** Story 30.6 (MA-19), redrawn in Story 35.7 (UX-DR69, UX-DR19, FR-228): one row of the board, and the separator where positions are not consecutive. Layout only:
 * `row` (lib/leaderboardView.ts) holds every word and every number, all of them the server's. Rows are not tappable (no profile exists to open, no id reaches the
 * device). A row is one accessible element with `row.accessibilityLabel`: at least 56 high and growing with the text (labels wrap, never truncate), a rank column 40
 * wide at the start, a 36 pt round person chip (a `user` glyph, an `eye-slash` for an anonymous row, never a photo), the label ("You" on the member's own row, said once) with its "Tied" tag as a bordered
 * pill, and the visit count at the end. No crown, medal, tint, size or weight differs by rank. The member's own row has the accent wash across the card (Ladder look, 2026-12-06: the 2 pt border went, the card clips it), and
 * its text stays `text-primary` (no accent-coloured text); its name slot says "You", so it never rests on colour alone. `row.below` is not drawn
 * here: the own-rank block above the list shows the same sentence, and it stays inside the accessibility label. Above 130% font scale the visit count moves under the
 * label (`lib/largeFontLayout.ts`). */
export function LeaderboardRow({ row, divider = false }: { row: RowView; divider?: boolean }) {
  const accent = useAccent();
  const theme = useTheme();
  const own = row.isSelf;
  // Epic 35 review fix: above 130% font scale the visits text sits under the label (inside the text column) instead of taking the end of the row, so the label keeps a
  // readable width beside the rank and the chip. The row's one accessibility label is unchanged.
  const visitsBelow = leaderboardVisitsBelow(useWindowDimensions().fontScale);
  return (
    <View accessible accessibilityLabel={row.accessibilityLabel} style={[styles.outer, own ? { backgroundColor: accent.muted } : null]}>
      <View style={[styles.row, divider && styles.divided, { borderBottomColor: theme.colors.border }]}>
        <Text variant="body-strong" maxFontSizeMultiplier={MAX_FONT_SCALE} style={styles.rankColumn}>
          {row.rankText}
        </Text>
        <View style={[styles.chip, { backgroundColor: theme.colors.status.neutral.tint }]}>
          <Icon name={row.icon} size="sm" color="text-secondary" />
        </View>
        <View style={styles.text}>
          <View style={styles.labelLine}>
            <Text variant="body-strong">{row.label}</Text>
            {row.tied ? (
              <View style={[styles.pill, { borderColor: theme.colors.borderStrong }]}>
                <Text variant="body-small" themeColor="textSecondary">
                  {row.tied}
                </Text>
              </View>
            ) : null}
          </View>
          {row.hiddenSelf ? (
            <Text variant="body-small" themeColor="textSecondary">
              {row.hiddenSelf}
            </Text>
          ) : null}
          {visitsBelow ? <Text variant="body">{row.visitsText}</Text> : null}
        </View>
        {visitsBelow ? null : <Text variant="body">{row.visitsText}</Text>}
      </View>
    </View>
  );
}

/** The line between two rows whose positions are not consecutive: a glyph and the catalogue's "Rows between are not shown", one element. */
export function LeaderboardGap({ gap, divider = false }: { gap: GapView; divider?: boolean }) {
  const theme = useTheme();
  return (
    <View accessible accessibilityLabel={gap.accessibilityLabel} style={styles.outer}>
      <View style={[styles.gap, divider && styles.divided, { borderBottomColor: theme.colors.border }]}>
        <Icon name="dots-three" size="xs" color="text-secondary" />
        <Text variant="body-small" themeColor="textSecondary">
          {gap.accessibilityLabel}
        </Text>
      </View>
    </View>
  );
}

const MAX_FONT_SCALE = 1.3;
const CHIP_SIZE = 36;

const styles = StyleSheet.create({
  // Ladder look (2026-12-06): a row lives inside the board's `GroupCard`, so it takes the card's 16 at both ends, and its hairline runs from the content edge to the card's edge.
  outer: { paddingStart: spacingTokens['4'] },
  row: {
    minHeight: spacingTokens['row-min-height'],
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacingTokens['3'],
    paddingEnd: spacingTokens['4'],
    paddingVertical: spacingTokens['1'],
  },
  divided: { borderBottomWidth: StyleSheet.hairlineWidth },
  rankColumn: {
    width: spacingTokens['8'],
    fontVariant: ['tabular-nums'],
  },
  chip: {
    width: CHIP_SIZE,
    height: CHIP_SIZE,
    borderRadius: CHIP_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flex: 1,
    gap: spacingTokens['1'],
  },
  labelLine: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    columnGap: spacingTokens['2'],
  },
  pill: {
    borderWidth: 1,
    borderRadius: radiusTokens.pill,
    paddingHorizontal: spacingTokens['2'],
  },
  gap: {
    minHeight: spacingTokens['7'],
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacingTokens['2'],
    paddingEnd: spacingTokens['4'],
  },
});
