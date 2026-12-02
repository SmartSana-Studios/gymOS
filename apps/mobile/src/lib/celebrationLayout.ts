import { spacingTokens } from '@/constants/tokens';
import { showMiniCalendar } from '@/lib/celebrationView';

/** Story 35.10 (UX-DR72, UX-DR136, MA-20): the pure layout rules the milestone celebration adds to the frozen view model (`lib/celebrationView.ts`, which still decides
 * the milestone, the motion plan, every word and the mini month rows). No I/O and no date work. The window size and the font scale come in as arguments (the screen
 * reads them from `useWindowDimensions`), so every rule here is a plain function a test can run. */

/** The gym logo is shown up to 120 points wide (UX-DR72, UX-DR185). */
export const LOGO_MAX_SIZE = 120;

/** The width of the centred column: the window less the two screen margins, at most the shared content width (480), never below 0. */
export function celebrationContentWidth(windowWidth: number): number {
  const inner = windowWidth - 2 * spacingTokens['screen-margin'];
  return Math.max(0, Math.min(spacingTokens['content-max-width'], Number.isFinite(inner) ? inner : 0));
}

/** The logo's side: the column's width rounded down, at most 120, never below 0, so a very narrow column makes the logo smaller and never wider than the column. */
export function celebrationLogoSize(contentWidth: number): number {
  if (!Number.isFinite(contentWidth)) return 0;
  return Math.max(0, Math.min(LOGO_MAX_SIZE, Math.floor(contentWidth)));
}

/** The mini month is wanted when the gym-local month is known and `showMiniCalendar` (celebrationView.ts, unchanged: a window at least 640 high and a font scale
 * under 1.3) says there is room. Whether it is drawn also needs the lit days to have been read, which the screen checks. */
export function miniMonthWanted(month: string | null, windowHeight: number, fontScale: number): boolean {
  return month !== null && showMiniCalendar(windowHeight, fontScale);
}

export interface BackdropLayers {
  /** The one stock image, already a duotone in `brand-navy` as a file. */
  image: boolean;
  /** `celebration-scrim` (`background` at 75%), over the image only. */
  scrim: boolean;
}

/** UX-DR35 image 2: with no image nothing is drawn (the plain `background` shows and nothing moves); with one, the image and the scrim over it. The scrim never
 * draws alone. */
export function backdropLayers(hasImage: boolean): BackdropLayers {
  return hasImage ? { image: true, scrim: true } : { image: false, scrim: false };
}
