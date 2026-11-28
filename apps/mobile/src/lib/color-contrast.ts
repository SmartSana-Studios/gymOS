const HEX_COLOR_RE = /^#([0-9A-Fa-f]{6})$/;

/** Picks readable black or white label text for an arbitrary background hex
 * color (YIQ perceived-brightness formula) -- needed because `accent` can be
 * a gym owner's freely-chosen `primary_color` (apps/dashboard's Settings
 * form only hex-validates it, no contrast check), unlike the platform's own
 * fixed, designed-for-black-text `Brand.accent`. */
export function getContrastTextColor(backgroundColor: string): '#000000' | '#FFFFFF' {
  const match = HEX_COLOR_RE.exec(backgroundColor);
  if (!match) return '#000000';

  const hex = match[1];
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  const yiq = (r * 299 + g * 587 + b * 114) / 1000;

  return yiq >= 128 ? '#000000' : '#FFFFFF';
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
