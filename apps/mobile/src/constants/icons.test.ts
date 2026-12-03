import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import * as generator from '../../scripts/icons/generate-icons.mjs';
import { ICON_COLORS, ICON_COLOR_NAMES, iconFill, ICON_NAMES, ICON_PATHS, ICON_SIZES, ICON_VIEW_BOX, type IconName } from '@/constants/icons';
import { colorTokens, type ColorTokenName } from '@/constants/tokens';
import { resolveColors } from '@/lib/themeResolve';

// Story 32.7 (FR-265, UX-DR29 to UX-DR31): the icon registry. The names below are typed out from UX-DR30 on purpose, so a glyph dropped from the registry
// fails here even if the generator list drifts with it.

const UX_DR30 = {
  tabs: ['house', 'scan', 'calendar-blank', 'flame', 'user'],
  navigation: ['arrow-left', 'caret-left', 'caret-right', 'x', 'dots-three'],
  status: ['check', 'check-circle', 'warning', 'warning-circle', 'info', 'clock', 'hourglass', 'ticket', 'gift', 'question', 'prohibit', 'x-circle', 'lock-simple', 'pause'],
  domain: [
    'bell', 'bell-ringing', 'barbell', 'users-three', 'ranking', 'medal', 'trophy', 'shield', 'star', 'flag', 'scales', 'chart-line', 'wallet', 'globe',
    'clock-counter-clockwise', 'sign-out', 'eye-slash', 'arrows-clockwise', 'pencil-simple', 'plus-circle', 'camera', 'trash', 'user', 'calendar-blank', 'flame',
  ],
} as const;

const GOAL_GLYPHS = ['scales', 'barbell', 'chart-line', 'star'] as const;
const BADGE_GLYPHS = ['flag', 'star', 'medal', 'trophy', 'shield'] as const;

const { GLYPHS, WEIGHTS, buildIconPathsSource, readCore, pathDataOf } = generator as {
  GLYPHS: string[];
  WEIGHTS: string[];
  buildIconPathsSource: (readAsset: (relative: string) => string, version: string) => string;
  readCore: () => { version: string; readAsset: (relative: string) => string };
  pathDataOf: (svg: string, label: string) => string;
};

describe('the glyph registry', () => {
  const all = [...new Set(Object.values(UX_DR30).flat())];

  it('holds every UX-DR30 name, in both weights, as non-empty path data', () => {
    for (const name of all) {
      const paths = (ICON_PATHS as Record<string, { regular: string; fill: string }>)[name];
      expect(paths, name).toBeDefined();
      expect(paths.regular.length, `${name} regular`).toBeGreaterThan(20);
      expect(paths.fill.length, `${name} fill`).toBeGreaterThan(20);
      expect(paths.regular, `${name} differs by weight`).not.toBe(paths.fill);
    }
  });

  it('has the four goal glyphs and the five badge glyphs (UX-DR31)', () => {
    for (const name of [...GOAL_GLYPHS, ...BADGE_GLYPHS]) expect(ICON_NAMES, name).toContain(name);
  });

  it('is exactly the UX-DR30 set, nothing else (46 glyphs)', () => {
    expect([...ICON_NAMES].sort()).toEqual([...all].sort());
    expect(ICON_NAMES).toHaveLength(46);
  });

  it('draws plain SVG path data only: commands and numbers, no markup', () => {
    for (const name of ICON_NAMES) {
      for (const weight of WEIGHTS) {
        const d = ICON_PATHS[name][weight as 'regular' | 'fill'];
        expect(d, `${name} ${weight}`).toMatch(/^M[MmLlHhVvCcSsQqTtAaZz0-9.,\- ]+$/);
      }
    }
  });

  it('an unknown name is a type error', () => {
    // @ts-expect-error 'chevron-right' is a Material name, not a registry name
    const unknown: IconName = 'chevron-right';
    expect(ICON_NAMES).not.toContain(unknown);
  });
});

describe('the size table and viewBox', () => {
  it('is exact: xs 16, sm 20, md 24, lg 32, xl 48', () => {
    expect({ ...ICON_SIZES }).toEqual({ xs: 16, sm: 20, md: 24, lg: 32, xl: 48 });
    expect(Object.isFrozen(ICON_SIZES)).toBe(true);
  });

  it('every glyph is drawn in the 256 by 256 box', () => {
    expect(ICON_VIEW_BOX).toBe('0 0 256 256');
  });
});

describe('colour is a token name, never a hex', () => {
  it('no colour name is a literal', () => {
    for (const name of ICON_COLOR_NAMES) expect(name, name).toMatch(/^[a-z]+(-[a-z]+)*$/);
  });

  it.each(['dark', 'light'] as const)('every name resolves in %s to the token file value of that role', (scheme) => {
    const resolved = resolveColors(scheme);
    const table = ICON_COLORS[scheme];
    for (const name of ICON_COLOR_NAMES) {
      const fixed = name in colorTokens;
      const expected = fixed ? colorTokens[name as ColorTokenName] : colorTokens[`${name}-${scheme}` as ColorTokenName];
      // Epic 32 review: a renamed or removed token makes both sides undefined and the line above pass; every entry must be a real hex colour.
      expect(expected, name).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(table[name], name).toBe(expected);
    }
    // The ones a screen already reads through useTheme agree with it.
    expect(table['text-primary']).toBe(resolved.textPrimary);
    expect(table['text-secondary']).toBe(resolved.textSecondary);
    expect(table['status-warning-text']).toBe(resolved.status.warning.text);
    expect(table['status-danger-text']).toBe(resolved.status.danger.text);
    expect(table['scanner-frame']).toBe(resolved.scannerFrame);
  });

  it('iconFill: a resolved tint wins over the colour name, in both themes and under Increase Contrast', () => {
    for (const scheme of ['dark', 'light'] as const) {
      expect(iconFill(scheme, 'text-primary', '#123456', false)).toBe('#123456');
      expect(iconFill(scheme, 'text-tertiary', '#123456', true)).toBe('#123456');
    }
  });

  it('iconFill: without a tint it takes the colour of the scheme in force', () => {
    expect(iconFill('dark', 'text-primary', undefined, false)).toBe(ICON_COLORS.dark['text-primary']);
    expect(iconFill('light', 'text-primary', undefined, false)).toBe(ICON_COLORS.light['text-primary']);
    expect(iconFill('dark', 'status-danger-text', undefined, false)).toBe(ICON_COLORS.dark['status-danger-text']);
  });

  it('iconFill: Increase Contrast reads text-tertiary as text-secondary and leaves every other name alone', () => {
    expect(iconFill('dark', 'text-tertiary', undefined, true)).toBe(ICON_COLORS.dark['text-secondary']);
    expect(iconFill('light', 'text-tertiary', undefined, true)).toBe(ICON_COLORS.light['text-secondary']);
    expect(iconFill('dark', 'text-tertiary', undefined, false)).toBe(ICON_COLORS.dark['text-tertiary']);
    for (const name of ICON_COLOR_NAMES) {
      if (name === 'text-tertiary') continue;
      expect(iconFill('dark', name, undefined, true), name).toBe(ICON_COLORS.dark[name]);
    }
  });

  it('the two themes differ for a themed role and agree for the fixed scanner colours', () => {
    expect(ICON_COLORS.dark['text-primary']).not.toBe(ICON_COLORS.light['text-primary']);
    expect(ICON_COLORS.dark['scanner-frame']).toBe(ICON_COLORS.light['scanner-frame']);
  });
});

describe('the generated path file', () => {
  const core = readCore();
  const onDisk = readFileSync(fileURLToPath(new URL('./iconPaths.ts', import.meta.url)), 'utf8');

  it('equals what the generator produces from the installed Phosphor core (run `node scripts/icons/generate-icons.mjs` after a change)', () => {
    expect(onDisk).toBe(buildIconPathsSource(core.readAsset, core.version));
  });

  it('names the core version and the licence', () => {
    expect(onDisk).toContain(`Phosphor Icons ${core.version}`);
    expect(onDisk).toContain('MIT licence');
    expect(core.version).toBe('2.1.1');
  });

  it('the generator list and the registry are the same set', () => {
    expect([...GLYPHS].sort()).toEqual([...ICON_NAMES].sort());
  });

  it('the generator refuses a glyph it cannot draw as one plain path', () => {
    expect(() => pathDataOf('<svg><circle cx="1"/><path d="M0,0"/></svg>', 'x')).toThrow(/exactly one <path>/);
    expect(() => pathDataOf('<svg><path d="M0,0" fill-rule="evenodd"/></svg>', 'x')).toThrow(/unexpected path attributes/);
    expect(pathDataOf('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256"><path d="M1,2L3,4Z"/></svg>', 'x')).toBe('M1,2L3,4Z');
  });

  // Story 38.3 (Epic 32 closure review): a glyph that is not drawn in the 256 grid, or a name listed twice, never reaches iconPaths.ts quietly.
  it('the generator refuses a glyph whose viewBox is not 0 0 256 256, or has none', () => {
    expect(() => pathDataOf('<svg viewBox="0 0 24 24"><path d="M1,2L3,4Z"/></svg>', 'house regular')).toThrow(/house regular: expected viewBox "0 0 256 256", found "0 0 24 24"/);
    expect(() => pathDataOf('<svg><path d="M1,2L3,4Z"/></svg>', 'x')).toThrow(/found none/);
    expect(() => pathDataOf('<svg viewBox="0 0 256 256"><path d="M1,2L3,4Z"/></svg>', 'x')).not.toThrow();
  });

  it('the generator refuses a name listed twice in GLYPHS, and a wrong viewBox in a built list', () => {
    const svg = '<svg viewBox="0 0 256 256"><path d="M1,2L3,4Z"/></svg>';
    const build = buildIconPathsSource as (read: (relative: string) => string, version: string, glyphs?: string[]) => string;
    expect(() => build(() => svg, '1.0.0', ['house', 'scan', 'house'])).toThrow(/names a glyph twice: house/);
    expect(build(() => svg, '1.0.0', ['house', 'scan'])).toContain("'scan': {");
    expect(() => build((relative) => (relative.startsWith('fill/') ? '<svg viewBox="0 0 32 32"><path d="M1,2Z"/></svg>' : svg), '1.0.0', ['house'])).toThrow(/house fill: expected viewBox/);
  });
});
