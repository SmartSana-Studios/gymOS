import { StyleSheet, View } from 'react-native';

import { radiusTokens, spacingTokens } from '@/constants/tokens';
import { MINI_CELL_SIZE, type MiniCell } from '@/lib/celebrationView';

/** The two colours of the mini month: a lit day's fill (and its border) and an empty day's 1 pt outline. */
export interface MiniMonthColors {
  lit: string;
  empty: string;
}

/** Story 30.7 (MA-20), Story 35.10 (UX-DR65 mini variant), Story 35.11: the read-only mini month of the celebration and of the share image. Lit days only: 28 pt
 * cells with no numerals, a lit day filled in `colors.lit`, an empty day outlined 1 pt in `colors.empty`, no at-risk state, nothing to tap. Decorative: a screen
 * reader skips it (`accessibilityRole: 'none'`). Layout only: `rows` come from lib/celebrationView.ts (buildMiniMonth), Monday first.
 *
 * It takes its colours as a required prop and reads no theme: the celebration screen passes `accent-fill` and `border` of the active theme, and the share image passes
 * the token set's dark values (`shareColors`), so the image is dark on a Light phone. */
export function CelebrationMiniMonth({ rows, colors }: { rows: MiniCell[][]; colors: MiniMonthColors }) {
  const { lit, empty } = colors;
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
