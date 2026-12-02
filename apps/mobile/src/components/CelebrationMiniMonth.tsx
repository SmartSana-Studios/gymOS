import { StyleSheet, View } from 'react-native';

import { radiusTokens, spacingTokens } from '@/constants/tokens';
import { useGymAccentColor } from '@/hooks/use-gym-accent-color';
import { useTheme } from '@/hooks/use-theme';
import { MINI_CELL_SIZE, type MiniCell } from '@/lib/celebrationView';

/** The two colours of the mini month: a lit day's fill (and its border) and an empty day's 1 pt outline. */
export interface MiniMonthColors {
  lit: string;
  empty: string;
}

/** Story 30.7 (MA-20), Story 35.10 (UX-DR65 mini variant): the read-only mini month of the celebration. Lit days only: 28 pt cells with no numerals, a lit day filled
 * in `colors.lit` (the screen passes `accent-fill`), an empty day outlined 1 pt in `colors.empty` (`border`), no at-risk state, nothing to tap. Decorative: a screen
 * reader skips it (`accessibilityRole: 'none'`). Layout only: `rows` come from lib/celebrationView.ts (buildMiniMonth), Monday first.
 *
 * It takes its colours as a prop so Story 35.11 can pass the dark token set to the share path. Without `colors` it follows the active theme and the gym accent, which is
 * what the share image composition still gets until 35.11 (that file is not edited here); 35.11 then removes the fallback and the two hooks. */
export function CelebrationMiniMonth({ rows, colors }: { rows: MiniCell[][]; colors?: MiniMonthColors }) {
  const theme = useTheme();
  const accent = useGymAccentColor();
  const lit = colors?.lit ?? accent;
  const empty = colors?.empty ?? theme.colors.border;
  return (
    <View accessibilityRole="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.grid}>
      {rows.map((row, index) => (
        <View key={index} style={styles.row}>
          {row.map((cell, column) => (
            <View
              key={column}
              style={[styles.cell, cell.date === null ? styles.blank : cell.lit ? { backgroundColor: lit, borderColor: lit } : { borderColor: empty }]}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    gap: spacingTokens['1'],
    alignItems: 'center',
  },
  row: {
    flexDirection: 'row',
    gap: spacingTokens['1'],
  },
  cell: {
    width: MINI_CELL_SIZE,
    height: MINI_CELL_SIZE,
    borderRadius: radiusTokens.sm,
    borderWidth: 1,
  },
  blank: {
    borderWidth: 0,
  },
});
