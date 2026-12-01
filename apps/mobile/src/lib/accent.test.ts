import { describe, expect, it, vi } from 'vitest';

import { colorTokens } from '@/constants/tokens';
import {
  accentMutedOver,
  adjustAccent,
  createAccentResolver,
  lowestContrast,
  normaliseHex,
  resolveAccent,
  type AdjustedAccent,
} from './accent';
import { ACCENT_FIXTURES, fixtureHex } from './accentFixtures';
import { contrastRatio, getContrastTextColor } from './color-contrast';
import { resolveColors, type Scheme } from './themeResolve';


// The property loops cover 4,096 colours in both themes; on a loaded machine they pass the 5 s default.
vi.setConfig({ testTimeout: 30_000 });
// Story 32.6 AC 1 and 2: the TypeScript port reproduces `.working/accent_test.py`
// (UX folder, `uv run python accent_test.py` and `tab_bar_check.py`). The table
// below is that script's own output: name, input, theme, fill, lowest ratio of
// fill, text, lowest ratio of text, on-accent, its ratio on the fill, then the
// two tab bar figures against the `surface` bar (label = text on the bar,
// indicator and iOS icon = fill on the bar).

type Row = readonly [string, string, Scheme, string, string, string, string, string, string, string, string];

const FIXTURES: readonly Row[] = [
  ['platform gold', '#E0971F', 'dark', '#E0971F', '5.93', '#E0971F', '5.93', '#000000', '8.62', '6.79', '6.79'],
  ['very pale yellow', '#FFF3B0', 'dark', '#FFF3B0', '12.86', '#FFF3B0', '12.86', '#000000', '18.70', '14.74', '14.74'],
  ['very dark navy', '#12122E', 'dark', '#6D7093', '3.02', '#8A8EB2', '4.53', '#FFFFFF', '4.78', '5.20', '3.46'],
  ['near black', '#050505', 'dark', '#737373', '3.05', '#909090', '4.52', '#FFFFFF', '4.74', '5.19', '3.49'],
  ['pure white', '#FFFFFF', 'dark', '#FFFFFF', '14.44', '#FFFFFF', '14.44', '#000000', '21.00', '16.56', '16.56'],
  ['mid green', '#2E8B57', 'dark', '#2E8B57', '3.40', '#46A16B', '4.52', '#000000', '4.95', '5.18', '3.90'],
  ['royal blue', '#1E40AF', 'dark', '#426CDE', '3.05', '#5F8CFF', '4.60', '#FFFFFF', '4.74', '5.27', '3.49'],
  ['hot pink', '#FF2D87', 'dark', '#FF2D87', '4.11', '#FF4D90', '4.62', '#000000', '5.98', '5.29', '4.71'],
  ['grey', '#808080', 'dark', '#808080', '3.66', '#909090', '4.52', '#000000', '5.32', '5.19', '4.19'],
  ['red', '#D32F2F', 'dark', '#D73332', '3.03', '#FB5851', '4.55', '#FFFFFF', '4.76', '5.22', '3.48'],
  ['platform gold', '#E0971F', 'light', '#BC7C06', '3.05', '#956100', '4.60', '#000000', '6.02', '4.60', '3.05'],
  ['very pale yellow', '#FFF3B0', 'light', '#978B4B', '3.00', '#796D2D', '4.55', '#000000', '6.11', '4.55', '3.00'],
  ['very dark navy', '#12122E', 'light', '#12122E', '15.94', '#12122E', '15.94', '#FFFFFF', '18.23', '15.94', '15.94'],
  ['near black', '#050505', 'light', '#050505', '17.82', '#050505', '17.82', '#FFFFFF', '20.38', '17.82', '17.82'],
  ['pure white', '#FFFFFF', 'light', '#8A8A8A', '3.02', '#6D6D6D', '4.52', '#000000', '6.08', '4.52', '3.02'],
  ['mid green', '#2E8B57', 'light', '#2E8B57', '3.71', '#197C49', '4.57', '#000000', '4.95', '4.57', '3.71'],
  ['royal blue', '#1E40AF', 'light', '#1E40AF', '7.62', '#1E40AF', '7.62', '#FFFFFF', '8.72', '7.62', '7.62'],
  ['hot pink', '#FF2D87', 'light', '#FF2D87', '3.07', '#D3056B', '4.58', '#000000', '5.98', '4.58', '3.07'],
  ['grey', '#808080', 'light', '#808080', '3.45', '#6D6D6D', '4.52', '#000000', '5.32', '4.52', '3.45'],
  ['red', '#D32F2F', 'light', '#D32F2F', '4.35', '#CF2B2C', '4.55', '#FFFFFF', '4.98', '4.55', '4.35'],
] as unknown as readonly Row[];

const SCHEMES: readonly Scheme[] = ['dark', 'light'];

describe('ten fixtures, both themes (AC 2): every hex exactly, every ratio to two decimals', () => {
  it('has the 20 lines of the script', () => {
    expect(FIXTURES).toHaveLength(20);
  });

  for (const [name, input, scheme, fill, fillRatio, text, textRatio, on, onRatio] of FIXTURES) {
    it(`${name} ${input} in ${scheme}`, () => {
      const got = adjustAccent(input, scheme);
      expect(got.fill).toBe(fill);
      expect(got.text).toBe(text);
      expect(got.onAccent).toBe(on);
      expect(lowestContrast(got.fill, scheme).toFixed(2)).toBe(fillRatio);
      expect(lowestContrast(got.text, scheme).toFixed(2)).toBe(textRatio);
      expect(contrastRatio(got.onAccent, got.fill).toFixed(2)).toBe(onRatio);
    });
  }
});

describe('the design check page fixtures are the script\'s ten colours', () => {
  it('same names and hex, in order', () => {
    const fromTable = FIXTURES.slice(0, 10).map(([name, input]) => [name, input]);
    expect(ACCENT_FIXTURES.map((f) => [f.name, fixtureHex(f.rgb)])).toEqual(fromTable);
  });
});

describe('the DESIGN.md rows', () => {
  const at = (hex: string, scheme: Scheme) => {
    const a = adjustAccent(hex, scheme);
    return {
      ...a,
      fillRatio: lowestContrast(a.fill, scheme).toFixed(2),
      textRatio: lowestContrast(a.text, scheme).toFixed(2),
      onRatio: contrastRatio(a.onAccent, a.fill).toFixed(2),
    };
  };

  it('#12122E very dark navy in dark: fill #6D7093 (3.02), text #8A8EB2 (4.53), white (4.78)', () => {
    expect(at('#12122E', 'dark')).toMatchObject({ fill: '#6D7093', fillRatio: '3.02', text: '#8A8EB2', textRatio: '4.53', onAccent: '#FFFFFF', onRatio: '4.78' });
  });

  it('#FFF3B0 very pale yellow in light: fill #978B4B (3.00), text #796D2D (4.55), black (6.11)', () => {
    expect(at('#FFF3B0', 'light')).toMatchObject({ fill: '#978B4B', fillRatio: '3.00', text: '#796D2D', textRatio: '4.55', onAccent: '#000000', onRatio: '6.11' });
  });

  it('#2E8B57 mid green: dark text #46A16B (4.52), light text #197C49 (4.57), fill kept in both', () => {
    expect(at('#2E8B57', 'dark')).toMatchObject({ fill: '#2E8B57', text: '#46A16B', textRatio: '4.52' });
    expect(at('#2E8B57', 'light')).toMatchObject({ fill: '#2E8B57', text: '#197C49', textRatio: '4.57' });
  });

  it('the platform accent: unchanged in dark, #BC7C06 and #956100 with black in light', () => {
    expect(at(colorTokens['platform-accent'], 'dark')).toMatchObject({ fill: '#E0971F', text: '#E0971F', onAccent: '#000000' });
    expect(at(colorTokens['platform-accent'], 'light')).toMatchObject({ fill: '#BC7C06', text: '#956100', onAccent: '#000000' });
  });

  it('the platform accent agrees with the token file in both themes, muted included', () => {
    for (const scheme of SCHEMES) {
      const c = resolveColors(scheme);
      const got = adjustAccent(null, scheme);
      expect(got.fill).toBe(c.accentFill);
      expect(got.text).toBe(c.accentText);
      expect(got.onAccent).toBe(c.onAccent);
      expect(accentMutedOver(got.fill, c.surface)).toBe(c.accentMuted);
    }
    expect(accentMutedOver('#E0971F', colorTokens['surface-dark'])).toBe('#31302E');
    expect(accentMutedOver('#BC7C06', colorTokens['surface-light'])).toBe('#E9E0CA');
  });
});

describe('malformed or missing input falls back to the platform accent (AC 1)', () => {
  it('null, undefined, empty, short, no hash, text and a named colour', () => {
    for (const scheme of SCHEMES) {
      const platform = adjustAccent(colorTokens['platform-accent'], scheme);
      for (const bad of [null, undefined, '', '#FF', 'E0971F', '#GGGGGG', 'red', '#12345678', '#E0971F80', '#E918', 'rgb(224,151,31)', '   ']) {
        expect(adjustAccent(bad, scheme)).toEqual(platform);
      }
    }
  });

  it('lower-case input gives the same result as upper-case, in upper case', () => {
    expect(adjustAccent('#12122e', 'dark')).toEqual(adjustAccent('#12122E', 'dark'));
    expect(adjustAccent('#e0971f', 'dark').fill).toBe('#E0971F');
    expect(normaliseHex('#abcdef')).toBe('#ABCDEF');
    expect(normaliseHex('abcdef')).toBeNull();
  });
});

// Story 34.5 (Epic 32 closure item 4): the hex inputs the dashboard or a hand edit can produce, each handled or rejected on purpose (see normaliseHex).
describe('normaliseHex: whitespace, #RGB shorthand and alpha', () => {
  it('trims surrounding whitespace: " #E0971F " is the owner\'s colour', () => {
    expect(normaliseHex(' #E0971F ')).toBe('#E0971F');
    expect(normaliseHex('\n#e0971f\t')).toBe('#E0971F');
    expect(adjustAccent(' #E0971F ', 'dark')).toEqual(adjustAccent('#E0971F', 'dark'));
  });

  it('expands #RGB shorthand to the one colour it names: "#E91" is "#EE9911"', () => {
    expect(normaliseHex('#E91')).toBe('#EE9911');
    expect(normaliseHex('#abc')).toBe('#AABBCC');
    expect(adjustAccent('#E91', 'light')).toEqual(adjustAccent('#EE9911', 'light'));
  });

  it('rejects alpha (#RGBA, #RRGGBBAA): an accent is opaque, so the gym shows the platform accent', () => {
    expect(normaliseHex('#E0971F80')).toBeNull();
    expect(normaliseHex('#E918')).toBeNull();
    for (const scheme of SCHEMES) {
      expect(adjustAccent('#E0971F80', scheme)).toEqual(adjustAccent(null, scheme));
    }
  });

  it('shares one resolver entry between spellings of the same colour', () => {
    expect(resolveAccent(' #e91 ', 'dark')).toBe(resolveAccent('#EE9911', 'dark'));
  });
});

describe('tab bar figures from tab_bar_check.py, against the surface bar (AC 2)', () => {
  for (const [name, input, scheme, fill, , , , on, onRatio, labelBar, indicatorBar] of FIXTURES) {
    it(`${name} in ${scheme}: label at least 4.5, indicator and iOS icon at least 3, Android icon on indicator at least 4.5`, () => {
      const bar = resolveColors(scheme).surface;
      const got = adjustAccent(input, scheme);
      expect(got.fill).toBe(fill);
      expect(contrastRatio(got.text, bar).toFixed(2)).toBe(labelBar);
      expect(contrastRatio(got.fill, bar).toFixed(2)).toBe(indicatorBar);
      expect(contrastRatio(got.text, bar)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(got.fill, bar)).toBeGreaterThanOrEqual(3);
      expect(contrastRatio(got.onAccent, got.fill)).toBeGreaterThanOrEqual(4.5);
      expect(on).toBe(got.onAccent);
      expect(contrastRatio(got.onAccent, got.fill).toFixed(2)).toBe(onRatio);
    });
  }
});

/** A small seeded generator, so the property tests are the same on every run. */
function lcg(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function randomColours(count: number): string[] {
  const next = lcg(32060);
  const out: string[] = [];
  // The corners first, then the rest uniformly over the cube.
  for (const corner of ['#000000', '#FFFFFF', '#FF0000', '#00FF00', '#0000FF', '#FFFF00', '#00FFFF', '#FF00FF']) out.push(corner);
  while (out.length < count) {
    const channel = () => Math.floor(next() * 256).toString(16).padStart(2, '0');
    out.push(`#${channel()}${channel()}${channel()}`.toUpperCase());
  }
  return out;
}

describe('property tests over 4,096 colours in both themes (AC 2)', () => {
  const colours = randomColours(4096);
  const results = new Map<string, AdjustedAccent>();
  for (const scheme of SCHEMES) for (const hex of colours) results.set(`${scheme}${hex}`, adjustAccent(hex, scheme));

  it('on-accent reads at least 4.58:1 against the fill', () => {
    let lowest = Infinity;
    for (const scheme of SCHEMES) {
      for (const hex of colours) {
        const r = results.get(`${scheme}${hex}`)!;
        lowest = Math.min(lowest, contrastRatio(r.onAccent, r.fill));
      }
    }
    expect(lowest).toBeGreaterThanOrEqual(4.58);
  });

  it('fill reaches 3:1 and text reaches 4.5:1 against all three backgrounds', () => {
    for (const scheme of SCHEMES) {
      for (const hex of colours) {
        const r = results.get(`${scheme}${hex}`)!;
        expect(lowestContrast(r.fill, scheme), `${hex} ${scheme} fill`).toBeGreaterThanOrEqual(3);
        expect(lowestContrast(r.text, scheme), `${hex} ${scheme} text`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it('text is never closer to the background than fill', () => {
    for (const scheme of SCHEMES) {
      for (const hex of colours) {
        const r = results.get(`${scheme}${hex}`)!;
        expect(lowestContrast(r.text, scheme), `${hex} ${scheme}`).toBeGreaterThanOrEqual(lowestContrast(r.fill, scheme));
      }
    }
  });

  it('is idempotent: an adjusted colour adjusts to itself', () => {
    for (const scheme of SCHEMES) {
      for (const hex of colours) {
        const r = results.get(`${scheme}${hex}`)!;
        expect(adjustAccent(r.fill, scheme).fill, `${hex} ${scheme} fill`).toBe(r.fill);
        expect(adjustAccent(r.text, scheme).text, `${hex} ${scheme} text`).toBe(r.text);
      }
    }
  }, 30_000);

  it('a colour that already passes is kept exactly', () => {
    for (const scheme of SCHEMES) {
      for (const hex of colours) {
        if (lowestContrast(hex, scheme) >= 3) expect(results.get(`${scheme}${hex}`)!.fill, `${hex} ${scheme}`).toBe(hex);
      }
    }
  });

  it('text-primary on accent-muted: a white and a black accent, at least 8.56 in dark and 10.41 in light', () => {
    const floor: Record<Scheme, number> = { dark: 8.56, light: 10.41 };
    for (const scheme of SCHEMES) {
      const c = resolveColors(scheme);
      for (const hex of ['#FFFFFF', '#000000']) {
        const { fill } = adjustAccent(hex, scheme);
        const muted = accentMutedOver(fill, c.surface);
        // The story's figures are the two-decimal values (10.41 is 10.4089).
        expect(Number(contrastRatio(c.textPrimary, muted).toFixed(2)), `${hex} ${scheme}`).toBeGreaterThanOrEqual(floor[scheme]);
      }
    }
  });
});

describe('getContrastTextColor is the white-or-black-by-higher-contrast rule (AC 3)', () => {
  it('matches adjustAccent().onAccent for every fixture fill, fixture input and the extreme colours', () => {
    const hexes = new Set<string>(['#FFFFFF', '#000000', '#808080', '#777777', '#757575']);
    for (const [, input, , fill, , text] of FIXTURES) {
      hexes.add(input);
      hexes.add(fill);
      hexes.add(text);
    }
    for (const hex of hexes) {
      const white = contrastRatio('#FFFFFF', hex);
      const black = contrastRatio('#000000', hex);
      expect(getContrastTextColor(hex), hex).toBe(white >= black ? '#FFFFFF' : '#000000');
    }
    for (const scheme of SCHEMES) {
      for (const [, input] of FIXTURES) {
        const { fill, onAccent } = adjustAccent(input, scheme);
        expect(getContrastTextColor(fill)).toBe(onAccent);
      }
    }
  });

  it('is no longer the YIQ pick: a mid blue that YIQ called dark gets white or black by contrast', () => {
    // #1E88E5: YIQ 114 < 128 picked white; the higher contrast is black (6.4 against 3.3).
    expect(getContrastTextColor('#1E88E5')).toBe('#000000');
    // #808080: black 5.32, white 3.95.
    expect(getContrastTextColor('#808080')).toBe('#000000');
  });

  it('a tie takes white and anything that is not a six-digit hex gets black', () => {
    expect(getContrastTextColor('nope')).toBe('#000000');
    expect(getContrastTextColor('#FFF')).toBe('#000000');
    expect(getContrastTextColor('#757575')).toBe('#FFFFFF');
  });
});

describe('the resolver runs the maths once per colour and theme (AC 3)', () => {
  function counting() {
    const calls: [string | null, Scheme][] = [];
    const resolve = createAccentResolver((hex, scheme) => {
      calls.push([hex, scheme]);
      return adjustAccent(hex, scheme);
    });
    return { calls, resolve };
  }

  it('many renders of one pair compute once and hand back the same object', () => {
    const { calls, resolve } = counting();
    const first = resolve('#12122E', 'dark');
    for (let i = 0; i < 5000; i++) expect(resolve('#12122E', 'dark')).toBe(first);
    expect(calls).toHaveLength(1);
  });

  it('a theme change computes the other theme once, and going back computes nothing', () => {
    const { calls, resolve } = counting();
    const dark = resolve('#12122E', 'dark');
    const light = resolve('#12122E', 'light');
    expect(calls).toHaveLength(2);
    for (let i = 0; i < 100; i++) {
      expect(resolve('#12122E', 'dark')).toBe(dark);
      expect(resolve('#12122E', 'light')).toBe(light);
    }
    expect(calls).toHaveLength(2);
    expect(dark.fill).not.toBe(light.fill);
  });

  it('upper and lower case are one entry; a gym with another colour is a new one', () => {
    const { calls, resolve } = counting();
    resolve('#2e8b57', 'light');
    resolve('#2E8B57', 'light');
    expect(calls).toHaveLength(1);
    resolve('#1E40AF', 'light');
    expect(calls).toHaveLength(2);
  });

  it('missing and malformed colours share the platform accent entry and never recompute', () => {
    const { calls, resolve } = counting();
    const a = resolve(null, 'dark');
    expect(resolve(undefined, 'dark')).toBe(a);
    expect(resolve('not a colour', 'dark')).toBe(a);
    expect(calls).toEqual([[null, 'dark']]);
  });

  it('returns muted over the theme surface, frozen, and the default resolver agrees with adjustAccent', () => {
    const got = resolveAccent('#FFF3B0', 'light');
    expect(Object.isFrozen(got)).toBe(true);
    expect(got).toEqual({ ...adjustAccent('#FFF3B0', 'light'), muted: accentMutedOver(got.fill, resolveColors('light').surface) });
  });
});
