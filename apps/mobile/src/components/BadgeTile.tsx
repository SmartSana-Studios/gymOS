import { memo, useCallback } from 'react';
import { StyleSheet, View, type HostInstance } from 'react-native';

import { Tile } from '@/components/Tile';
import { Icon } from '@/components/ui/Icon';
import { IconChip } from '@/components/ui/IconChip';
import { Skeleton, SkeletonGroup } from '@/components/ui/Skeleton';
import { Text } from '@/components/ui/Text';
import type { IconName } from '@/constants/icons';
import { radiusTokens, spacingTokens } from '@/constants/tokens';
import { useAccent } from '@/hooks/use-gym-accent-color';
import { useTheme } from '@/hooks/use-theme';
import type { BadgeCode } from '@/lib/badgeCodes';
import type { BadgeTileView } from '@/lib/badgesView';

/** Story 31.3 (MA-21), rebuilt in Story 35.9 (UX-DR44, UX-DR135): one badge on the shared `Tile`, in two variants. The hero (the latest earned badge) is full width, at least
 * 160 high, a 72 pt glyph box, the name in `headline` and the line in `body` `text-secondary`; a grid tile has a 48 pt glyph box, the name in `body-strong` and the line in
 * `body-small`, both wrapping so the tile grows with the text. The glyph box is the `IconChip` in the accent when earned, and for a locked badge a same-size 1 pt `border`
 * outline with the glyph in `text-secondary` and no fill (never a padlock, never "locked" alone: the line is the progress sentence); the name and line of a locked badge
 * are `text-secondary`. An earned tile (hero included) shows a 20 pt accent dot with a `check` at the end-top corner (`top` and `end`, never left or right) on top of the
 * Tile's 2 pt accent border, so the shape always accompanies the colour. Each tile is one accessibility element (`tile.accessibilityLabel`, unchanged) and its glyph and dot are
 * hidden from assistive technology. Layout only: `tile` (lib/badgesView.ts) holds every word. */
export interface BadgeTileProps {
  tile: BadgeTileView;
  /** The hero variant; the grid tile otherwise. */
  hero?: boolean;
  onPress: (code: BadgeCode) => void;
  /** Hands the tile's host node to the screen, so the detail sheet can return the screen reader's focus to it. */
  onRef?: (code: BadgeCode, node: HostInstance | null) => void;
}

const HERO_MIN_HEIGHT = 160;
const GRID_SKELETON_HEIGHT = 140;
const DOT = 20;
const GLYPH = { hero: { box: 72, radius: 16, size: 'xl' as const }, grid: { box: 48, radius: 10, size: 'md' as const } };

const styles = StyleSheet.create({
  content: { gap: spacingTokens['2'], alignItems: 'flex-start' },
  glyphBox: { alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  dot: { position: 'absolute', top: spacingTokens['2'], end: spacingTokens['2'], width: DOT, height: DOT, borderRadius: radiusTokens.full, alignItems: 'center', justifyContent: 'center' },
  skeleton: { gap: spacingTokens['3'] },
  skeletonRow: { flexDirection: 'row', gap: spacingTokens['3'] },
  skeletonCell: { flex: 1 },
});

/** The glyph box, hidden from assistive technology: the accent `IconChip` when earned, a same-size 1 pt `border` outline with the glyph in `text-secondary` and no fill when
 * locked. `large` is the 72 pt box (the hero and the detail sheet), else 48. */
export const BadgeGlyph = memo(function BadgeGlyph({ glyph, earned, large = false }: { glyph: IconName; earned: boolean; large?: boolean }) {
  const theme = useTheme();
  const look = large ? GLYPH.hero : GLYPH.grid;
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {earned ? (
        <IconChip icon={glyph} tint="accent" size={large ? 'large' : 'tile'} />
      ) : (
        <View style={[styles.glyphBox, { width: look.box, height: look.box, borderRadius: look.radius, borderColor: theme.colors.border }]}>
          <Icon name={glyph} size={look.size} color="text-secondary" />
        </View>
      )}
    </View>
  );
});

function BadgeTileBase({ tile, hero = false, onPress, onRef }: BadgeTileProps) {
  const accent = useAccent();
  const { code } = tile;
  const press = useCallback(() => onPress(code), [onPress, code]);
  const setRef = useCallback((node: HostInstance | null) => onRef?.(code, node), [onRef, code]);
  const quiet = tile.earned ? undefined : 'textSecondary';
  return (
    <Tile ref={setRef} earned={tile.earned} minHeight={hero ? HERO_MIN_HEIGHT : undefined} onPress={press} accessibilityLabel={tile.accessibilityLabel}>
      <View style={styles.content}>
        <BadgeGlyph glyph={tile.glyph} earned={tile.earned} large={hero} />
        <Text variant={hero ? 'headline' : 'body-strong'} themeColor={quiet}>
          {tile.name}
        </Text>
        {tile.line !== '' ? (
          <Text variant={hero ? 'body' : 'body-small'} themeColor="textSecondary">
            {tile.line}
          </Text>
        ) : null}
      </View>
      {tile.earned ? (
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[styles.dot, { backgroundColor: accent.fill }]}>
          <Icon name="check" size="xs" tint={accent.onAccent} />
        </View>
      ) : null}
    </Tile>
  );
}

export const BadgeTile = memo(BadgeTileBase);

const ONE_COLUMN = [[0], [1], [2], [3]] as const;
const TWO_COLUMNS = [
  [0, 1],
  [2, 3],
] as const;

/** The loading face: the hero block (160 high) and four tile blocks, one `SkeletonGroup` with one shared pulse. The tiles lay out as the grid will, in the same columns. */
export function BadgeShelfSkeleton({ columns }: { columns: 1 | 2 }) {
  const rows = columns === 1 ? ONE_COLUMN : TWO_COLUMNS;
  return (
    <SkeletonGroup style={styles.skeleton}>
      <Skeleton shape="block" height={HERO_MIN_HEIGHT} />
      {rows.map((row) => (
        <View key={row[0]} style={styles.skeletonRow}>
          {row.map((index) => (
            <View key={index} style={styles.skeletonCell}>
              <Skeleton shape="block" height={GRID_SKELETON_HEIGHT} />
            </View>
          ))}
        </View>
      ))}
    </SkeletonGroup>
  );
}
