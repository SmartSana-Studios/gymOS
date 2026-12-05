import { spacingTokens } from '@/constants/tokens';

/** Story 34.4 (UX-DR39): Home's hero starts `hero-top` (48) under the header, or 24 when the window is under 700 high, so the primary action stays above the
 * fold on the smallest phones (360 x 640). Pure: the screen reads the height from `useWindowDimensions` and hands it in. */
export const HERO_COMPACT_HEIGHT = 700;
export const HERO_COMPACT_TOP = spacingTokens['6'];

/** A height that is 0, negative or NaN is a window not measured yet: the large value, not the compact one. */
export function heroTopSpace(windowHeight: number): number {
  if (!(windowHeight > 0)) return spacingTokens['hero-top'];
  return windowHeight < HERO_COMPACT_HEIGHT ? HERO_COMPACT_TOP : spacingTokens['hero-top'];
}
