import { FONT_SCALE_STACK } from '@/lib/a11y';

/**
 * Story 36.2 (MA-12, DoD-S5, UX-DR155): the pure layout rules of the redesigned Profile. The font scale comes in as an argument (the screen reads it from
 * `useWindowDimensions`), and the threshold is the shared `FONT_SCALE_STACK` (1.3, which is not itself above it), as in `lib/largeFontLayout.ts`. Presentation only: nothing
 * here changes a number, a label or a hit area.
 */

/** The groups of the Profile screen, top to bottom (after the identity block and the stat strip, before Log out and the version line). The screen renders its pieces in this
 * order and `lib/profileLayout.source.test.ts` pins it. */
export const PROFILE_GROUPS = ['account', 'training', 'preferences', 'notifications'] as const;
export type ProfileGroup = (typeof PROFILE_GROUPS)[number];

/** The stat strip is three equal columns until the text is large enough to squeeze a caption ("weeks in a row", "semaines d'affilée") in a third of the width: above 130% it
 * is one column of full-width stats, so a caption never loses its width. The numerals themselves stop scaling at 130% (the `Text` component). */
export function statStripStacks(fontScale: number): boolean {
  return fontScale > FONT_SCALE_STACK;
}

/** UX-DR158: a language switch re-announces the screen title. The words to announce when the language changed after the screen was first drawn, otherwise null (the first
 * render says nothing, an unchanged language says nothing, a blank title says nothing). */
export function announcementOnChange(previous: string, current: string, message: string): string | null {
  if (previous === current) return null;
  return message.trim() === '' ? null : message;
}
