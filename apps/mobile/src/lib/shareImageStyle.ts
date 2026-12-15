import { radiusTokens, spacingTokens } from '@/constants/tokens';
import { typographyTokens } from '@/constants/typography';
import { MINI_CELL_SIZE } from '@/lib/celebrationView';
import { resolveAccent, normaliseHex } from '@/lib/accent';
import { resolveColors } from '@/lib/themeResolve';
import type { ShareComposition, ShareNode } from '@/lib/shareImage';

/** Story 35.11 (UX-DR17, UX-DR73, NFR-031): the pure style rules of the share image. The image is fixed dark in both themes, so its colours are the token set's
 * dark values read here, explicitly, and never from the theme-following hooks (`useTheme`, `useScheme`, `useAccent`): a Light phone, a missing `ThemeScope` or
 * Increase Contrast cannot change the picture. No React, no I/O, nothing computed per render (one memoised object per gym colour). */

/** The gym logo is shown up to 120 points on the image (UX-DR72), and never smaller than the 48 it has always been. */
export const SHARE_LOGO_MAX_SIZE = 120;
export const SHARE_LOGO_MIN_SIZE = 48;

/** The padding around the composition and the gap between its nodes, in points. */
export const SHARE_PADDING = spacingTokens['6'];
export const SHARE_GAP = spacingTokens['2'];

/** The badge glyph box (the 72 pt `large` chip of the old image) and its corner. */
export const SHARE_GLYPH_BOX = 72;
export const SHARE_GLYPH_RADIUS = radiusTokens.lg;
/** The logo's corner: the shared unclipped look (`gymLogoSpec`: `surface-raised`, radius `sm`). */
export const SHARE_LOGO_RADIUS = radiusTokens.sm;

/** Fix pass 2026-12-15 (owner phone QA: "its our brand, people have to see it"): the GymOS mark closes every share image, a fixed footer under the content, clear of the
 * gym's own logo and name at the top. The app icon at 20 pt (the label line's height) beside the word, drawn in the dark set. The word is a brand name, not a sentence, so it is a constant and not a
 * translation key; it reads the same in English and French. The footer's height and the gap above it are taken off the room the logo may use, so the composition still fits. */
export const SHARE_BRAND_NAME = 'GymOS';
export const SHARE_BRAND_ICON_SIZE = 20;
export const SHARE_BRAND_ICON_RADIUS = radiusTokens.sm;
/** The footer is one line: as high as the icon or the word's line, whichever is taller, so the word is never clipped by a footer sized to the icon alone. */
export const SHARE_FOOTER_HEIGHT = Math.max(SHARE_BRAND_ICON_SIZE, typographyTokens.label.lineHeight);
export const SHARE_FOOTER_GAP = spacingTokens['3'];
/** The vertical room the footer takes inside the padding: its own height and the gap above it. */
export const SHARE_FOOTER_RESERVE = SHARE_FOOTER_HEIGHT + SHARE_FOOTER_GAP;

export interface ShareColors {
  /** `background-dark`. */
  readonly background: string;
  /** `text-primary-dark`. */
  readonly text: string;
  /** `text-secondary-dark`. */
  readonly textSecondary: string;
  /** `border-dark`: an empty day's outline and the glyph box hairline. */
  readonly border: string;
  /** `surface-raised-dark`: behind the unclipped logo. */
  readonly logoBackground: string;
  /** The gym colour adjusted for dark (`accent-fill-dark` when the gym has none): lit days and the glyph box. */
  readonly lit: string;
  /** The label colour on `lit`. */
  readonly onLit: string;
}

const memo = new Map<string, ShareColors>();

/** The dark colour set for one gym colour. High contrast is never applied (the image does not depend on the phone). The same frozen object comes back for the same
 * colour; a missing or malformed colour shares the platform accent's entry. */
export function shareColors(gymHex: string | null | undefined): ShareColors {
  const key = normaliseHex(gymHex) ?? '';
  const found = memo.get(key);
  if (found) return found;
  const dark = resolveColors('dark', false);
  const accent = resolveAccent(key === '' ? null : key, 'dark');
  const colors: ShareColors = Object.freeze({
    background: dark.background,
    text: dark.textPrimary,
    textSecondary: dark.textSecondary,
    border: dark.border,
    logoBackground: dark.surfaceRaised,
    lit: accent.fill,
    onLit: accent.onAccent,
  });
  memo.set(key, colors);
  return colors;
}

const LINES = {
  gymName: { line: typographyTokens.subheading.lineHeight, lines: 1 },
  numeral: { line: typographyTokens['celebration-numeral'].lineHeight, lines: 1 },
  unit: { line: typographyTokens.label.lineHeight, lines: 1 },
  // The French milestone line wraps: two lines are budgeted, never one.
  headline: { line: typographyTokens.title.lineHeight, lines: 2 },
  badgeName: { line: typographyTokens.title.lineHeight, lines: 2 },
  date: { line: typographyTokens['body-small'].lineHeight, lines: 1 },
  caption: { line: typographyTokens['body-small'].lineHeight, lines: 3 },
} as const;

/** The height one node is budgeted at (the logo is the node being solved for, so it has none here). */
function nodeHeight(node: ShareNode): number {
  switch (node.kind) {
    case 'logo':
      return 0;
    case 'glyph':
      return SHARE_GLYPH_BOX;
    case 'calendar':
      return node.rows.length === 0 ? 0 : node.rows.length * MINI_CELL_SIZE + (node.rows.length - 1) * spacingTokens['1'];
    case 'text': {
      const budget = LINES[node.role];
      return budget.line * budget.lines;
    }
  }
}

/** The logo's side: the room left in the 640 high composition once every other node and the GymOS footer are budgeted at their worst case, rounded down, at most 120 and at least 48.
 * A milestone with no month gets 120; a six-week month takes room from the logo, never from the words. */
export function shareLogoSize(composition: Pick<ShareComposition, 'height' | 'nodes'>): number {
  const others = composition.nodes.filter((node) => node.kind !== 'logo');
  const hasLogo = others.length !== composition.nodes.length;
  const used = others.reduce((sum, node) => sum + nodeHeight(node), 0);
  const gaps = (others.length + (hasLogo ? 1 : 0) - 1) * SHARE_GAP;
  const room = composition.height - 2 * SHARE_PADDING - SHARE_FOOTER_RESERVE - used - Math.max(0, gaps);
  return Math.max(SHARE_LOGO_MIN_SIZE, Math.min(SHARE_LOGO_MAX_SIZE, Math.floor(room)));
}

/** The budgeted total height of a composition with the logo at `shareLogoSize` (a test proves it stays inside 640 wherever the minimum is not what binds). */
export function shareBudgetedHeight(composition: Pick<ShareComposition, 'height' | 'nodes'>): number {
  const hasLogo = composition.nodes.some((node) => node.kind === 'logo');
  const used = composition.nodes.reduce((sum, node) => sum + nodeHeight(node), 0) + (hasLogo ? shareLogoSize(composition) : 0);
  return used + (composition.nodes.length - 1) * SHARE_GAP + 2 * SHARE_PADDING + SHARE_FOOTER_RESERVE;
}
