import { blend, contrastRatio } from '@/lib/color-contrast';

/**
 * The badges circle of the Profile stat strip (`components/ladder/StatRing.tsx`): two waves of the gym colour behind the numeral. Where they overlap the ground is
 * at its strongest, and the numeral (large text) must still reach 3:1 against it. The approved strengths are kept for every colour that passes; for a gym colour
 * that does not, both waves fade by the same factor, in steps of one twentieth, until the overlap passes. Pure: no react-native import.
 */

export const STAT_WAVE_OPACITY = Object.freeze({ back: 0.25, front: 0.5 });
/** The floor for large text. */
export const STAT_NUMERAL_FLOOR = 3;
const STEPS = 20;

export interface StatWaveOpacity {
  readonly back: number;
  readonly front: number;
}

/** The opacity of the two waves together, where both are drawn. */
export function overlapOpacity({ back, front }: StatWaveOpacity): number {
  return 1 - (1 - back) * (1 - front);
}

/** `fill` is the gym colour, `ground` what the circle sits on, `numeral` the colour of the number over it; all six-digit hex. */
export function statWaveOpacity(fill: string, ground: string, numeral: string): StatWaveOpacity {
  for (let step = STEPS; step > 0; step -= 1) {
    const waves = { back: (STAT_WAVE_OPACITY.back * step) / STEPS, front: (STAT_WAVE_OPACITY.front * step) / STEPS };
    if (contrastRatio(numeral, blend(fill, ground, overlapOpacity(waves))) >= STAT_NUMERAL_FLOOR) return waves;
  }
  return { back: 0, front: 0 };
}
