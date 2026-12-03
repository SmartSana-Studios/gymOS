import { describe, expect, it } from 'vitest';

import { ICON_SIZES } from '@/constants/icons';
import { radiusTokens, spacingTokens } from '@/constants/tokens';
import { isForegroundReturn } from '@/lib/appForeground';
import { contrastRatio } from '@/lib/color-contrast';
import { resolveColors, type ResolvedColors, type Scheme } from '@/lib/themeResolve';
import {
  AVATAR_SIZES,
  avatarSpec,
  backControlSpec,
  gymLogoSpec,
  listRowOnRaisedSpec,
  listRowSpec,
  logoSource,
  SECTION_HEADER,
  statContent,
  STAT_NUMERAL,
  uppercaseLabels,
} from './structureSpec';

// Story 32.11 AC 1 to 4 (UX-DR40, UX-DR41, UX-DR42, UX-DR64, UX-DR81, UX-DR185): the looks of the structure components are pure data, proven over both themes.

const SCHEMES: readonly Scheme[] = ['dark', 'light'];
const GROUNDS = (c: ResolvedColors) => [c.background, c.surface, c.surfaceRaised];

describe('listRowSpec (AC 1)', () => {
  it.each(SCHEMES)('%s: min height 56, inset by screen-margin, border divider, pressed surface, 24-pt icon', (scheme) => {
    const colors = resolveColors(scheme);
    const spec = listRowSpec(colors);
    expect(spec.minHeight).toBe(56);
    expect(spec.minHeight).toBe(spacingTokens['row-min-height']);
    expect(spec.insetStart).toBe(spacingTokens['screen-margin']);
    expect(spec.insetEnd).toBe(spacingTokens['screen-margin']);
    expect(spec.divider).toBe(colors.border);
    expect(spec.pressedBackground).toBe(colors.surface);
    expect(spec.icon).toBe('md');
    expect(ICON_SIZES[spec.icon]).toBe(24);
    expect(spec.titleType).toBe('body-strong');
    expect(spec.metaType).toBe('body-small');
  });

  it.each(SCHEMES)('%s: Story 36.2 a disabled row title is text-tertiary', (scheme) => {
    const colors = resolveColors(scheme);
    expect(listRowSpec(colors).disabledTitle).toBe(colors.textTertiary);
  });

  it('Story 36.8: the detail variant reads body-small for the label and body-strong for the value, and the row keeps its other values', () => {
    for (const scheme of SCHEMES) {
      const spec = listRowSpec(resolveColors(scheme));
      expect(spec.detailLabelType).toBe('body-small');
      expect(spec.detailValueType).toBe('body-strong');
      expect(spec.titleType).toBe('body-strong');
      expect(spec.valueType).toBe('body');
    }
  });

  it('is cached and frozen, so every row of a list shares one object', () => {
    const colors = resolveColors('light');
    expect(listRowSpec(colors)).toBe(listRowSpec(colors));
    expect(Object.isFrozen(listRowSpec(colors))).toBe(true);
  });

  it.each(SCHEMES)('%s: text-secondary meta reads at 4.5:1 on the page grounds', (scheme) => {
    const colors = resolveColors(scheme);
    for (const ground of GROUNDS(colors)) expect(contrastRatio(colors.textSecondary, ground)).toBeGreaterThanOrEqual(4.5);
  });
});

describe('listRowOnRaisedSpec (Epic 37 review)', () => {
  it.each(SCHEMES)('%s: no side inset, no ground, pressed in the surface tone, the rest as the list row', (scheme) => {
    const colors = resolveColors(scheme);
    const spec = listRowOnRaisedSpec(colors);
    expect(spec.insetStart).toBe(0);
    expect(spec.insetEnd).toBe(0);
    expect(spec.background).toBe('transparent');
    expect(spec.pressedBackground).toBe(colors.surface);
    expect(spec.pressedBackground).not.toBe(colors.surfaceRaised);
    const plain = listRowSpec(colors);
    expect({ ...spec, insetStart: 0, insetEnd: 0, background: plain.background, pressedBackground: plain.pressedBackground }).toEqual({ ...plain, insetStart: 0, insetEnd: 0 });
  });

  it('leaves listRowSpec as it was, and is cached and frozen', () => {
    const colors = resolveColors('dark');
    expect(listRowSpec(colors).insetStart).toBe(spacingTokens['screen-margin']);
    expect(listRowSpec(colors).background).toBe(colors.background);
    expect(listRowOnRaisedSpec(colors)).toBe(listRowOnRaisedSpec(colors));
    expect(Object.isFrozen(listRowOnRaisedSpec(colors))).toBe(true);
  });
});

describe('section header (AC 1)', () => {
  it('is label with section-gap above and 8 below, inset by screen-margin', () => {
    expect(SECTION_HEADER).toMatchObject({ paddingTop: 32, paddingBottom: 8, paddingHorizontal: 20, type: 'label' });
    expect(SECTION_HEADER.paddingTop).toBe(spacingTokens['section-gap']);
  });

  it('is capitals in English only; French and Arabic render the catalogue text', () => {
    expect(uppercaseLabels('en')).toBe(true);
    expect(uppercaseLabels('en-US')).toBe(true);
    expect(uppercaseLabels('fr')).toBe(false);
    expect(uppercaseLabels('fr-FR')).toBe(false);
    expect(uppercaseLabels('ar')).toBe(false);
    expect(uppercaseLabels('english')).toBe(false);
    expect(uppercaseLabels(undefined)).toBe(false);
    expect(uppercaseLabels(null)).toBe(false);
  });
});

describe('statContent (AC 2)', () => {
  it('a value that does not exist is not rendered', () => {
    for (const missing of [null, undefined, '', '   ', Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(statContent(missing as never, 'Badges'), String(missing)).toBeNull();
    }
  });

  it('zero is a value, not a missing one', () => {
    expect(statContent(0, 'Badges')).toEqual({ text: '0', label: '0, Badges' });
  });

  it('one spoken label: the value then the caption', () => {
    expect(statContent(12, 'Streak')).toEqual({ text: '12', label: '12, Streak' });
  });

  it('uses the spoken form when the caller gives one', () => {
    expect(statContent(12, 'Streak', '12 weeks in a row')).toEqual({ text: '12', label: '12 weeks in a row, Streak' });
    expect(statContent(12, 'Streak', '  ')?.label).toBe('12, Streak');
  });

  it('a name value keeps its text; a blank caption leaves just the value', () => {
    expect(statContent('Premium', 'Plan')).toEqual({ text: 'Premium', label: 'Premium, Plan' });
    expect(statContent('Premium', '')?.label).toBe('Premium');
  });

  it('a number is the stat-numeral style and a name is heading, with a label caption', () => {
    expect(STAT_NUMERAL).toMatchObject({ numeralType: 'stat-numeral', nameType: 'heading', captionType: 'label' });
  });
});

describe('avatarSpec (AC 2)', () => {
  it('has the three sizes 36, 72 and 96', () => {
    expect([...AVATAR_SIZES]).toEqual([36, 72, 96]);
  });

  it.each(SCHEMES)('%s: a circle on surface-raised with a border hairline, heading text-primary letter, text-secondary silhouette', (scheme) => {
    const colors = resolveColors(scheme);
    for (const size of AVATAR_SIZES) {
      const spec = avatarSpec(size, colors);
      expect(spec.circle).toMatchObject({ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.surfaceRaised, borderColor: colors.border });
      expect(spec.letterType).toBe('heading');
      expect(spec.letterStyle.color).toBe(colors.textPrimary);
      expect(spec.silhouetteColor).toBe(colors.textSecondary);
    }
  });

  it.each(SCHEMES)('%s: the letter and the silhouette are legible on surface-raised', (scheme) => {
    const colors = resolveColors(scheme);
    expect(contrastRatio(colors.textPrimary, colors.surfaceRaised)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(colors.textSecondary, colors.surfaceRaised)).toBeGreaterThanOrEqual(4.5);
  });

  it('the silhouette fits the circle and the 36-pt letter cannot overflow at 200%', () => {
    const colors = resolveColors('dark');
    for (const size of AVATAR_SIZES) expect(ICON_SIZES[avatarSpec(size, colors).silhouette]).toBeLessThan(size);
    // heading is 28 high; 28 * scale must stay inside the 36-pt circle.
    expect(28 * avatarSpec(36, colors).letterMaxScale).toBeLessThanOrEqual(36);
  });

  it('the gym accent is nowhere in it', () => {
    const colors = resolveColors('dark');
    const spec = avatarSpec(72, colors);
    expect(JSON.stringify(spec)).not.toContain(colors.accentFill);
  });

  it('refuses a size the design does not have', () => {
    expect(() => avatarSpec(48 as never, resolveColors('dark'))).toThrow(/36, 72 or 96/);
  });
});

describe('gym logo (AC 3)', () => {
  it.each(SCHEMES)('%s: contain on surface-raised with radius sm, and no tint to recolour it', (scheme) => {
    const colors = resolveColors(scheme);
    const spec = gymLogoSpec(colors);
    expect(spec.contentFit).toBe('contain');
    expect(spec.background).toBe(colors.surfaceRaised);
    expect(spec.radius).toBe(radiusTokens.sm);
    expect(Object.keys(spec).sort()).toEqual(['background', 'contentFit', 'radius']);
  });

  it('draws nothing without a logo address or after that address failed', () => {
    expect(logoSource(null, null)).toBeNull();
    expect(logoSource(undefined, null)).toBeNull();
    expect(logoSource('   ', null)).toBeNull();
    expect(logoSource('https://cdn.example/a.png', 'https://cdn.example/a.png')).toBeNull();
  });

  it('a failure belongs to an address: another gym after a switch is tried afresh', () => {
    expect(logoSource('https://cdn.example/a.png', null)).toBe('https://cdn.example/a.png');
    expect(logoSource('https://cdn.example/b.png', 'https://cdn.example/a.png')).toBe('https://cdn.example/b.png');
    expect(logoSource(' https://cdn.example/b.png ', 'https://cdn.example/a.png')).toBe('https://cdn.example/b.png');
  });
});

// Story 34.5 (Epic 32 closure item 3): a failed logo is not latched hidden. GymLogo clears its failed address when isForegroundReturn says the app came back.
describe('a failed logo is tried again on a foreground return (closure item 3)', () => {
  const uri = 'https://cdn.example/a.png';

  it('hidden after a failure, drawn again once the failed address is cleared by a return from the background', () => {
    let failed: string | null = uri;
    expect(logoSource(uri, failed)).toBeNull();
    if (isForegroundReturn('background', 'active')) failed = null;
    expect(logoSource(uri, failed)).toBe(uri);
  });

  it('stays hidden while the app only moves between states that are not a return', () => {
    let failed: string | null = uri;
    for (const [from, to] of [['active', 'inactive'], ['inactive', 'background'], ['active', 'active']] as const) {
      if (isForegroundReturn(from, to)) failed = null;
    }
    expect(logoSource(uri, failed)).toBeNull();
  });
});

describe('backControlSpec (AC 4)', () => {
  it('back is arrow-left labelled common.back at the start; close is x labelled common.close at the end', () => {
    expect(backControlSpec('back', 'ios')).toMatchObject({ icon: 'arrow-left', labelKey: 'common.back', end: 'start' });
    expect(backControlSpec('close', 'ios')).toMatchObject({ icon: 'x', labelKey: 'common.close', end: 'end' });
  });

  it('the hit area is 44 by 44, and 48 on Android', () => {
    expect(backControlSpec('back', 'ios').hit).toBe(44);
    expect(backControlSpec('close', 'ios').hit).toBe(44);
    expect(backControlSpec('back', 'android').hit).toBe(48);
    expect(backControlSpec('close', 'android').hit).toBe(48);
  });

  it('the glyph is 24 points', () => {
    for (const kind of ['back', 'close'] as const) expect(ICON_SIZES[backControlSpec(kind, 'ios').iconSize]).toBe(24);
  });

  it('refuses a kind the design does not have', () => {
    expect(() => backControlSpec('forward' as never, 'ios')).toThrow(/Unknown back control kind/);
  });
});
