import { colorTokens } from '@/constants/tokens';

const HEX_COLOR_RE = /^#([0-9A-Fa-f]{6})$/;

// Pure black and pure white, from the two theme-invariant scanner tokens (the
// token file is the one place a hex may live, and DESIGN.md has no token named
// for either).
const BLACK = colorTokens['scanner-ground'];
const WHITE = colorTokens['scanner-frame'];

/** Picks pure white or pure black for a label or glyph on `backgroundColor`,
 * whichever contrasts more (a tie takes white). Story 32.6 (UX-DR181) replaced
 * the YIQ pick: it is the `on-accent` rule of `adjustAccent`, so a label on a
 * gym colour reads at least 4.58:1 for any colour. `accent` can be a gym
 * owner's freely-chosen `primary_color` (the dashboard's Settings form only
 * hex-validates it). A value that is not a six-digit hex gets black, the
 * colour the platform accent is designed for. */
export function getContrastTextColor(backgroundColor: string): string {
  if (!HEX_COLOR_RE.test(backgroundColor)) return BLACK;
  return contrastRatio(WHITE, backgroundColor) >= contrastRatio(BLACK, backgroundColor) ? WHITE : BLACK;
}

function channels(hex: string): [number, number, number] {
  const match = HEX_COLOR_RE.exec(hex);
  if (!match) throw new Error(`Expected a six-digit hex colour, got "${hex}"`);
  const value = match[1];
  return [
    parseInt(value.slice(0, 2), 16),
    parseInt(value.slice(2, 4), 16),
    parseInt(value.slice(4, 6), 16),
  ];
}

function linearise(channel: number): number {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/** WCAG 2.x relative luminance of a six-digit hex colour (0 black, 1 white). */
export function relativeLuminance(hex: string): number {
  const [r, g, b] = channels(hex);
  return 0.2126 * linearise(r) + 0.7152 * linearise(g) + 0.0722 * linearise(b);
}

/** WCAG 2.x contrast ratio between two six-digit hex colours, 1 to 21,
 * the same whichever is passed first. */
export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const lighter = Math.max(la, lb);
  const darker = Math.min(la, lb);
  return (lighter + 0.05) / (darker + 0.05);
}

/** The opaque colour a `foreground` of the given `alpha` (0 to 1) shows as
 * over an opaque `background`, as a six-digit upper-case hex. Used to
 * measure contrast over a scrim. */
export function blend(foreground: string, background: string, alpha: number): string {
  const f = channels(foreground);
  const b = channels(background);
  const out = f.map((value, i) => Math.round(value * alpha + b[i] * (1 - alpha)));
  return `#${out.map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
}
