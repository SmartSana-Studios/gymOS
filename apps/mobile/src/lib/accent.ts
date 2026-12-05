import { colorTokens } from '@/constants/tokens';
import { blend, contrastRatio, getContrastTextColor } from '@/lib/color-contrast';
import { resolveColors, type Scheme } from '@/lib/themeResolve';

/**
 * Gym accent adjustment (Story 32.6, FR-260, NFR-031, UX-DR181; DESIGN.md
 * Colors, "Gym accent adjustment"). A gym owner picks any colour in the
 * dashboard; this keeps it on screen as close to the pick as the contrast
 * floors allow:
 *
 * - `fill` (a button, a selection outline, a progress bar) reaches 3:1 against
 *   the three backgrounds the accent can sit on (`background`, `surface`,
 *   `surface-raised` of the active theme),
 * - `text` (accent-coloured text and links) reaches 4.5:1 against the same
 *   three, never closer to the background than `fill`,
 * - `onAccent` is pure white or pure black, whichever contrasts more with the
 *   final `fill`.
 *
 * The colour moves in OKLCH, hue and chroma kept, lightness in 0.005 steps
 * toward white in dark and toward black in light, and stops at the first step
 * that passes, so it moves as little as it can. When a step leaves the sRGB
 * range, chroma is lowered until it fits. The conversion is inline (no new
 * dependency) and is a port of `.working/contrast.py` in the UX folder; the
 * ten fixture colours in `accent.test.ts` are that script's own output.
 *
 * Pure maths, no React: `createAccentResolver` runs it once per colour and
 * scheme and hands back the same frozen object afterwards (the performance
 * reference phone is the weakest supported one, so nothing here runs per
 * render).
 */

/** What a gym colour becomes in one theme. */
export interface AdjustedAccent {
  readonly fill: string;
  readonly text: string;
  readonly onAccent: string;
}

/** `AdjustedAccent` plus `muted`, the quiet selection wash (14% of `fill` over
 * the theme's `surface`). This is what `useAccent()` returns. */
export interface AccentColors extends AdjustedAccent {
  readonly muted: string;
}

const HEX_RE = /^#[0-9A-Fa-f]{6}$/;

/** Contrast floors (NFR-031): UI fills and strokes, and text. */
export const FILL_TARGET = 3;
export const TEXT_TARGET = 4.5;

/** The lightness step and the chroma step of the algorithm. */
const LIGHTNESS_STEP = 0.005;
const CHROMA_STEP = 0.002;
const GAMUT_TOLERANCE = 1e-4;
const MUTED_ALPHA = 0.14;

const HEX3_RE = /^#[0-9A-Fa-f]{3}$/;

/**
 * Upper-case six-digit hex, or null when the value is missing or malformed. The choices (Story 34.5, Epic 32 closure item 4), on purpose:
 * - surrounding whitespace is trimmed (" #E0971F " is "#E0971F"): a pasted value is the owner's colour, not a malformed one;
 * - `#RGB` shorthand is expanded ("#E91" is "#EE9911"): it names exactly one colour, so nothing is guessed;
 * - alpha forms (`#RGBA`, `#RRGGBBAA`) are rejected, so the gym shows the platform accent: an accent is an opaque fill, and the colour the owner sees
 *   depends on what it is drawn over, which this function cannot know. Dropping the alpha would show a stronger colour than the one picked.
 * Anything else (no `#`, a colour name, `rgb(...)`) is rejected too.
 */
export function normaliseHex(value: string | null | undefined): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (HEX_RE.test(trimmed)) return trimmed.toUpperCase();
  if (HEX3_RE.test(trimmed)) return `#${trimmed[1]}${trimmed[1]}${trimmed[2]}${trimmed[2]}${trimmed[3]}${trimmed[3]}`.toUpperCase();
  return null;
}

// --- OKLab / OKLCH (Bjorn Ottosson's matrices, as in contrast.py) ----------

function toLinear(channel: number): number {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function fromLinear(value: number): number {
  const x = Math.max(0, Math.min(1, value));
  return 255 * (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055);
}

/** Round half to even, as Python's `round` does, so the port reproduces the
 * reference script's hex on an exact half. */
function roundHalfEven(value: number): number {
  const floor = Math.floor(value);
  const diff = value - floor;
  if (diff < 0.5) return floor;
  if (diff > 0.5) return floor + 1;
  return floor % 2 === 0 ? floor : floor + 1;
}

function toOklch(hex: string): { L: number; C: number; H: number } {
  const r = toLinear(parseInt(hex.slice(1, 3), 16));
  const g = toLinear(parseInt(hex.slice(3, 5), 16));
  const b = toLinear(parseInt(hex.slice(5, 7), 16));
  const l = (0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b) ** (1 / 3);
  const m = (0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b) ** (1 / 3);
  const s = (0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b) ** (1 / 3);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return { L, C: Math.hypot(a, bb), H: Math.atan2(bb, a) };
}

function oklabToLinearRgb(L: number, a: number, b: number): [number, number, number] {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

function inGamut(rgb: readonly number[]): boolean {
  return rgb.every((v) => v >= -GAMUT_TOLERANCE && v <= 1 + GAMUT_TOLERANCE);
}

function oklchToHex(L: number, C: number, H: number): string {
  let c = C;
  while (c >= 0) {
    if (inGamut(oklabToLinearRgb(L, c * Math.cos(H), c * Math.sin(H)))) break;
    c -= CHROMA_STEP;
  }
  const chroma = Math.max(c, 0);
  const rgb = oklabToLinearRgb(L, chroma * Math.cos(H), chroma * Math.sin(H));
  return `#${rgb
    .map((v) => roundHalfEven(fromLinear(v)).toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase()}`;
}

/** The backgrounds a gym accent can sit on in a theme: background, surface and
 * surface-raised. */
function backgroundsOf(scheme: Scheme): readonly string[] {
  const c = resolveColors(scheme);
  return [c.background, c.surface, c.surfaceRaised];
}

/** The lowest contrast ratio of `hex` against the three backgrounds of a theme. */
export function lowestContrast(hex: string, scheme: Scheme): number {
  return Math.min(...backgroundsOf(scheme).map((bg) => contrastRatio(hex, bg)));
}

/** Moves `hex` in lightness until it reaches `target` against every
 * background; returns it unchanged when it already does. */
function moveToTarget(hex: string, backgrounds: readonly string[], target: number, scheme: Scheme): string {
  const passes = (candidate: string) => Math.min(...backgrounds.map((bg) => contrastRatio(candidate, bg))) >= target;
  if (passes(hex)) return hex;
  const { L: startL, C, H } = toOklch(hex);
  const step = scheme === 'dark' ? LIGHTNESS_STEP : -LIGHTNESS_STEP;
  let L = startL;
  let current = hex;
  while (L >= 0 && L <= 1) {
    L += step;
    current = oklchToHex(Math.min(Math.max(L, 0), 1), C, H);
    if (passes(current)) return current;
  }
  return current;
}

/** The accent roles for a gym colour in one theme (UX-DR181). A missing or
 * malformed input is the platform accent, which runs the same steps (in light
 * its fill is `#BC7C06` and its text `#956100`, with black on top). */
export function adjustAccent(hex: string | null | undefined, scheme: Scheme): AdjustedAccent {
  const input = normaliseHex(hex) ?? colorTokens['platform-accent'];
  const backgrounds = backgroundsOf(scheme);
  const fill = moveToTarget(input, backgrounds, FILL_TARGET, scheme);
  let text = moveToTarget(input, backgrounds, TEXT_TARGET, scheme);
  // "Never closer to the background than fill": a text that came out weaker than
  // the fill (a rounding corner in the colour range) takes the fill instead.
  if (lowestOf(text, backgrounds) < lowestOf(fill, backgrounds)) text = fill;
  return Object.freeze({ fill, text, onAccent: getContrastTextColor(fill) });
}

function lowestOf(hex: string, backgrounds: readonly string[]): number {
  return Math.min(...backgrounds.map((bg) => contrastRatio(hex, bg)));
}

/** `accent-muted`: `fill` at 14% over the surface it sits on. For the platform
 * accent over `surface` this is `#332A1C` in dark and `#E9E0CA` in light. */
export function accentMutedOver(fill: string, surfaceHex: string): string {
  return blend(fill, surfaceHex, MUTED_ALPHA);
}

/** Computes the accent roles. Injectable so a test can count the calls. */
export type AccentCompute = (hex: string | null, scheme: Scheme) => AdjustedAccent;

/**
 * A memo of `AccentColors` by (colour, scheme). The maths runs once per pair;
 * every later call, from any number of renders, is two Map lookups and returns
 * the same frozen object (so a consumer comparing by reference sees no
 * change). A missing or malformed colour shares the platform accent's entry.
 * Memory is bounded by the gyms this phone signs into times two themes, in
 * memory only: nothing is persisted (UX-DR190).
 */
export function createAccentResolver(compute: AccentCompute = adjustAccent) {
  const memo: Record<Scheme, Map<string, AccentColors>> = { dark: new Map(), light: new Map() };
  return function resolve(hex: string | null | undefined, scheme: Scheme): AccentColors {
    const key = normaliseHex(hex) ?? '';
    const forScheme = memo[scheme];
    const found = forScheme.get(key);
    if (found) return found;
    const adjusted = compute(key === '' ? null : key, scheme);
    const colors: AccentColors = Object.freeze({
      ...adjusted,
      muted: accentMutedOver(adjusted.fill, resolveColors(scheme).surface),
    });
    forScheme.set(key, colors);
    return colors;
  };
}

/** The app's resolver: `useAccent()` reads through it. */
export const resolveAccent = createAccentResolver();
