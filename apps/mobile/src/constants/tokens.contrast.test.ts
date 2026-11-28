import { describe, expect, it } from 'vitest';

import { blend, contrastRatio } from '@/lib/color-contrast';
import { resolveColors, STATUS_ROLES, type Scheme } from '@/lib/themeResolve';

import { colorTokens } from './tokens';

// NFR-031 / UX-DR19: contrast is computed from the token values, not asserted.
// The figures are the DESIGN.md "Computed contrast" rows (WCAG 2.x), checked
// to two decimals; the floors below hold for every pair in both themes.

const SCHEMES: Scheme[] = ['dark', 'light'];
const round2 = (n: number) => Number(n.toFixed(2));

/** Lowest ratio of `fg` over each of the `backgrounds`. */
function lowest(fg: string, backgrounds: string[]): number {
  return Math.min(...backgrounds.map((bg) => contrastRatio(fg, bg)));
}

function surfaces(scheme: Scheme): string[] {
  const c = resolveColors(scheme);
  return [c.background, c.surface, c.surfaceRaised];
}

describe('computed contrast reproduces the DESIGN.md rows', () => {
  const cases: [string, (s: Scheme) => number, { dark: number; light: number }][] = [
    ['text-primary on background', (s) => contrastRatio(resolveColors(s).textPrimary, resolveColors(s).background), { dark: 17.75, light: 15.72 }],
    ['text-secondary, lowest of the three surfaces', (s) => lowest(resolveColors(s).textSecondary, surfaces(s)), { dark: 5.77, light: 6.69 }],
    ['text-tertiary, lowest of the three surfaces', (s) => lowest(resolveColors(s).textTertiary, surfaces(s)), { dark: 4.68, light: 5.01 }],
    ['border-strong, lowest of the three surfaces', (s) => lowest(resolveColors(s).borderStrong, surfaces(s)), { dark: 3.53, light: 3.22 }],
    ['platform accent-fill, lowest of the three surfaces', (s) => lowest(resolveColors(s).accentFill, surfaces(s)), { dark: 5.93, light: 3.05 }],
    ['on-accent on platform accent-fill', (s) => contrastRatio(resolveColors(s).onAccent, resolveColors(s).accentFill), { dark: 8.62, light: 6.02 }],
    // DESIGN.md prints 5.22 (dark, danger on raised, the lowest of the three surfaces) and 6.03 (light,
    // action on background). The light figure is the lowest against `background` only; against all three
    // surfaces it is 5.51 (action on surface), pinned in its own test below. Both clear 4.5.
    ['status text, six roles, lowest (dark: any surface; light: on background)', (s) => Math.min(...STATUS_ROLES.map((r) => lowest(resolveColors(s).status[r].text, s === 'dark' ? surfaces(s) : [resolveColors(s).background]))), { dark: 5.22, light: 6.03 }],
    ['status fill, six roles, lowest against background', (s) => Math.min(...STATUS_ROLES.map((r) => contrastRatio(resolveColors(s).status[r].fill, resolveColors(s).background))), { dark: 4.17, light: 4.62 }],
    ['status on-fill on fill, six roles, lowest', (s) => Math.min(...STATUS_ROLES.map((r) => contrastRatio(resolveColors(s).status[r].onFill, resolveColors(s).status[r].fill))), { dark: 4.56, light: 4.83 }],
    ['status text on its own tint, six roles, lowest', (s) => Math.min(...STATUS_ROLES.map((r) => contrastRatio(resolveColors(s).status[r].text, resolveColors(s).status[r].tint))), { dark: 5.9, light: 5.2 }],
    ['inverse-text on inverse-surface', (s) => contrastRatio(resolveColors(s).inverseText, resolveColors(s).inverseSurface), { dark: 17.75, light: 15.19 }],
    ['focus ring (text-primary), lowest of the three surfaces', (s) => lowest(resolveColors(s).textPrimary, surfaces(s)), { dark: 13.35, light: 14.37 }],
  ];

  for (const [name, measure, expected] of cases) {
    for (const scheme of SCHEMES) {
      it(`${name}, ${scheme}: ${expected[scheme]}`, () => {
        expect(round2(measure(scheme))).toBe(expected[scheme]);
      });
    }
  }

  it('status text, light, lowest of all three surfaces: 5.51 (action on surface), not the 6.03 the spine prints', () => {
    const light = resolveColors('light');
    const all = Math.min(...STATUS_ROLES.map((r) => lowest(light.status[r].text, surfaces('light'))));
    expect(round2(all)).toBe(5.51);
  });

  it('white on the 65% scanner scrim over a white camera frame: 7.00 (theme-invariant)', () => {
    const scrim = /^rgba\(0,0,0,(0?\.\d+)\)$/.exec(colorTokens['scanner-scrim']);
    expect(scrim).not.toBeNull();
    const over = blend(colorTokens['scanner-ground'], colorTokens['scanner-frame'], Number(scrim![1]));
    expect(round2(contrastRatio(colorTokens['scanner-text'], over))).toBe(7);
  });
});

describe('contrast floors hold in both themes', () => {
  for (const scheme of SCHEMES) {
    const c = resolveColors(scheme);

    it(`${scheme}: text roles are at least 4.5 on all three surfaces`, () => {
      for (const text of [c.textPrimary, c.textSecondary, c.textTertiary]) {
        expect(lowest(text, surfaces(scheme))).toBeGreaterThanOrEqual(4.5);
      }
    });

    it(`${scheme}: border-strong and the platform accent fill are at least 3 on all three surfaces`, () => {
      expect(lowest(c.borderStrong, surfaces(scheme))).toBeGreaterThanOrEqual(3);
      expect(lowest(c.accentFill, surfaces(scheme))).toBeGreaterThanOrEqual(3);
    });

    it(`${scheme}: on-accent is at least 4.5 on the accent fill`, () => {
      expect(contrastRatio(c.onAccent, c.accentFill)).toBeGreaterThanOrEqual(4.5);
    });

    it(`${scheme}: every status text is at least 4.5 on all surfaces and on its own tint`, () => {
      for (const role of STATUS_ROLES) {
        const s = c.status[role];
        expect(lowest(s.text, surfaces(scheme))).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(s.text, s.tint)).toBeGreaterThanOrEqual(4.5);
      }
    });

    it(`${scheme}: every status fill is at least 3 on background and surface, and on-fill is at least 4.5 on fill`, () => {
      for (const role of STATUS_ROLES) {
        const s = c.status[role];
        expect(contrastRatio(s.fill, c.background)).toBeGreaterThanOrEqual(3);
        expect(contrastRatio(s.fill, c.surface)).toBeGreaterThanOrEqual(3);
        expect(contrastRatio(s.onFill, s.fill)).toBeGreaterThanOrEqual(4.5);
      }
    });

    it(`${scheme}: inverse-text is at least 4.5 on inverse-surface`, () => {
      expect(contrastRatio(c.inverseText, c.inverseSurface)).toBeGreaterThanOrEqual(4.5);
    });

    it(`${scheme}: the decorative border hairline stays below 3 on every surface, so nobody "fixes" it later`, () => {
      for (const surface of surfaces(scheme)) {
        expect(contrastRatio(c.border, surface)).toBeLessThan(3);
      }
    });
  }
});
