import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { inflateSync } from 'node:zlib';

import { describe, expect, it } from 'vitest';

import { colorTokens } from '@/constants/tokens';

// The faults the triage of the Ladder look found that no other test pins (2026-12-04): focus rings, the Streak loading placeholder, the badge wave, photo cards at large text
// and the colour baked into the splash image. The other fixes are pinned beside their subject (week bars, option tiles, step progress, language label, Home's gym logo, money width).

const file = (rel: string) => readFileSync(fileURLToPath(new URL(`../${rel}`, import.meta.url)), 'utf8');
const code = (rel: string) => file(rel).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
const count = (text: string, pattern: RegExp) => [...text.matchAll(pattern)].length;

describe('a focus ring on every control of the Ladder screens', () => {
  it.each([
    ['app/onboarding/language.tsx', 1],
    ['components/profile/ProfileMenu.tsx', 1],
    ['components/profile/ProfileEditSection.tsx', 2],
    ['components/profile/ProfileIdentity.tsx', 2],
    ['components/profile/ProfileVersionLine.tsx', 1],
    ['components/ladder/HomeBar.tsx', 2],
    ['components/home/HomeHero.tsx', 1],
    ['components/ladder/PhotoCard.tsx', 1],
  ])('%s: each of its %i pressables follows keyboard focus and draws the shared ring', (rel, pressables) => {
    const text = code(rel);
    expect(count(text, /<Pressable\b/g)).toBe(pressables);
    expect(count(text, /useFocusRing\(/g)).toBe(pressables);
    expect(count(text, /\bonFocus=\{\w+\.onFocus\}/g)).toBe(pressables);
    expect(count(text, /\bonBlur=\{\w+\.onBlur\}/g)).toBe(pressables);
    expect(count(text, /<FocusRing visible=\{\w+\.focused\}/g)).toBe(pressables);
  });

  it('a control whose container clips draws the ring inside, and one on the accent or on the photo takes a colour that reads there', () => {
    expect(code('components/profile/ProfileMenu.tsx')).toMatch(/<FocusRing visible=\{focus\.focused\} radius=\{radiusTokens\.lg\} inside \/>/);
    expect(code('components/home/HomeHero.tsx')).toMatch(/<FocusRing visible=\{\w+\.focused\}[^>]*inside[^>]*color=\{accent\.onAccent\}|<FocusRing visible=\{\w+\.focused\}[^>]*color=\{accent\.onAccent\}[^>]*inside/);
    expect(code('components/profile/ProfileIdentity.tsx')).toMatch(/<FocusRing visible=\{\w+\.focused\}[^>]*color=\{colorTokens\['scanner-text'\]\}/);
    // Both identity rings are inside: the pencil's disc is on the photo, and the avatar overlaps the cover.
    expect(code('components/profile/ProfileIdentity.tsx').match(/<FocusRing visible=\{\w+\.focused\}[^>]*\binside\b[^>]*\/>/g)).toHaveLength(2);
    // The photo card clips, so its ring is a sibling after the clipping view, still inside the button.
    expect(code('components/ladder/PhotoCard.tsx')).toMatch(/<View style=\{\[styles\.card, styles\.fill, \{ minHeight: height \}\]\}>\{body\}<\/View>\s*<FocusRing visible=\{focus\.focused\}[^>]*\/>\s*<\/Pressable>/);
    // The sideways row of cards clips too: it leaves room above and below for their rings and takes it back outside.
    const upcoming = code('components/home/HomeUpcomingClasses.tsx');
    expect(upcoming).toContain('style={styles.scroll}');
    expect(upcoming).toContain("scroll: { marginVertical: -spacingTokens['1'] },");
    expect(upcoming).toMatch(/row: \{[^}]*paddingVertical: spacingTokens\['1'\]/);
  });
});

describe('the Streak loading placeholder draws what replaces it', () => {
  const hero = code('components/StreakHero.tsx');
  const skeleton = hero.slice(hero.indexOf('export function StreakHeroSkeleton'), hero.indexOf('const styles = StyleSheet.create'));

  it('one group: the photo block at the photo height, then the count, the caption and three week bars 8 high, and no ring', () => {
    expect(skeleton.match(/<SkeletonGroup>/g)).toHaveLength(1);
    expect(skeleton).toContain('<Skeleton shape="block" height={PHOTO_HEIGHT} />');
    expect(skeleton).toContain('PLACEHOLDER_BARS.map(');
    expect(skeleton).toContain('<Skeleton shape="line" height={8} />');
    expect(hero).toContain('const PLACEHOLDER_BARS = [0, 1, 2];');
    expect(skeleton).not.toMatch(/shape="circle"|RING_|borderRadius: 999/);
  });
});

describe('the badge circle on Profile', () => {
  it('its wave is faded for the gym colour and theme in force, so the numeral over it keeps 3:1', () => {
    const ring = code('components/ladder/StatRing.tsx');
    expect(ring).toContain('statWaveOpacity(accent.fill, colors.background, colors.textPrimary)');
    // Both drawn waves take it.
    expect(ring).toMatch(/<Path d=\{water\([^)]*\)\} fill=\{accent\.fill\} fillOpacity=\{opacity\.back\} \/>/);
    expect(ring).toMatch(/<Path d=\{water\([^)]*\)\} fill=\{accent\.fill\} fillOpacity=\{opacity\.front\} \/>/);
  });
});

describe('photo cards at the largest text', () => {
  const card = code('components/ladder/PhotoCard.tsx');

  it('the height is a minimum: the card grows with its words instead of cutting them', () => {
    expect(card).toContain('<View style={[styles.card, { minHeight: height }, style]}>');
    expect(card).toContain('<View style={[styles.card, styles.fill, { minHeight: height }]}>');
    // No style gives it a fixed height.
    expect(card).not.toMatch(/\{ height[ :,}]|[^nx]Height: height\b|\bheight: height\b/);
  });
});

/** The colour of the top left pixel of an 8-bit RGB or RGBA PNG. Every PNG filter predicts the first pixel of the first row from zeros, so its bytes are stored as they are. */
function cornerColour(png: Uint8Array): string {
  const view = new DataView(png.buffer, png.byteOffset, png.byteLength);
  const text = (from: number, to: number) => String.fromCharCode(...png.subarray(from, to));
  expect(text(1, 4)).toBe('PNG');
  expect(png[24]).toBe(8);
  expect([2, 6]).toContain(png[25]);
  const data: number[] = [];
  for (let at = 8; at < png.length; at += 12 + view.getUint32(at)) {
    if (text(at + 4, at + 8) === 'IDAT') for (const byte of png.subarray(at + 8, at + 8 + view.getUint32(at))) data.push(byte);
  }
  const pixel = inflateSync(new Uint8Array(data)).subarray(1, 4);
  return `#${Array.from(pixel, (value) => value.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
}

describe('the splash image', () => {
  it('has the dark page colour baked into its ground, so it does not show as a box on the splash', () => {
    const png = readFileSync(fileURLToPath(new URL('../../assets/images/splash-icon.png', import.meta.url))) as unknown as Uint8Array;
    expect(cornerColour(png)).toBe(colorTokens['background-dark']);
  });
});
