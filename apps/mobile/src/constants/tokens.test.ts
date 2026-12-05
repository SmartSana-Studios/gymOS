import { describe, expect, it } from 'vitest';

import { designSpineBlock, px } from '@/lib/designSpine.testsupport';

import { colorTokens, elevationTokens, radiusTokens, spacingTokens } from './tokens';

// UX-DR11 / FR-252: the token file and the DESIGN.md frontmatter must agree
// name for name and value for value, so a value changed after a device review
// reaches the app only by editing both on purpose.

describe('tokens match the DESIGN.md frontmatter', () => {
  it('colours: same names and same values', () => {
    expect(colorTokens).toEqual(designSpineBlock('colors'));
  });

  it('radius: same names and same values, in points', () => {
    const spine = designSpineBlock('rounded');
    expect(Object.fromEntries(Object.entries(spine).map(([k, v]) => [k, px(v)]))).toEqual(radiusTokens);
  });

  it('spacing: same names and same values, in points', () => {
    const spine = designSpineBlock('spacing');
    expect(Object.fromEntries(Object.entries(spine).map(([k, v]) => [k, px(v)]))).toEqual(spacingTokens);
  });

  it('elevation: same names, and the shadow layers equal the spine shadows', () => {
    const spine = designSpineBlock('elevation');
    expect(Object.keys(spine).sort()).toEqual(Object.keys(elevationTokens).sort());

    for (const name of ['raised-light', 'sheet-light'] as const) {
      const layers = [...spine[name].matchAll(/(-?\d+)(?:px)? (-?\d+)px (\d+)px (rgba\([^)]*\))/g)].map((m) => ({
        offsetX: Number(m[1]),
        offsetY: Number(m[2]),
        blur: Number(m[3]),
        color: m[4],
      }));
      expect(layers.length).toBe(name === 'raised-light' ? 2 : 1);
      expect(elevationTokens[name].shadow).toEqual(layers);
    }
  });

  it('elevation: dark is flat, with no shadow and a border or lighter surface instead', () => {
    expect(elevationTokens['raised-dark'].shadow).toEqual([]);
    expect(elevationTokens['sheet-dark'].shadow).toEqual([]);
    const spine = designSpineBlock('elevation');
    expect(spine['raised-dark']).toContain('no shadow');
    expect(spine['sheet-dark']).toContain('top border 1px {colors.border-strong}');
  });
});

describe('token set is complete for both themes', () => {
  it('has every themed role in both dark and light', () => {
    const dark = Object.keys(colorTokens).filter((k) => k.endsWith('-dark')).map((k) => k.slice(0, -5));
    const light = Object.keys(colorTokens).filter((k) => k.endsWith('-light')).map((k) => k.slice(0, -6));
    expect(dark.sort()).toEqual(light.sort());
    expect(dark).toEqual(
      expect.arrayContaining([
        'inverse-surface',
        'inverse-text',
        'scrim',
        'celebration-scrim',
        'status-success-text',
        'status-neutral-tint',
        'status-action-on-fill',
      ]),
    );
  });

  it('keeps the six status roles with text, fill, on-fill and tint', () => {
    for (const role of ['success', 'warning', 'danger', 'info', 'action', 'neutral']) {
      for (const part of ['text', 'fill', 'on-fill', 'tint']) {
        for (const scheme of ['dark', 'light']) {
          expect(colorTokens).toHaveProperty([`status-${role}-${part}-${scheme}`]);
        }
      }
    }
  });

  it('pins the theme-invariant values', () => {
    expect(colorTokens['platform-accent']).toBe('#E0971F');
    expect(colorTokens['brand-navy']).toBe('#1B2A41');
    expect(colorTokens['scanner-ground']).toBe('#000000');
    expect(colorTokens['scanner-scrim']).toBe('rgba(0,0,0,0.65)');
  });

  it('pins the named radius and spacing values the story lists', () => {
    expect(radiusTokens).toMatchObject({ sm: 8, chip: 8, md: 12, control: 12, lg: 16, xl: 24, sheet: 24, full: 9999, pill: 9999, 'hero-notch': 4 });
    expect(spacingTokens).toMatchObject({
      'screen-margin': 20,
      'section-gap': 32,
      'hero-top': 48,
      'row-min-height': 56,
      'touch-min': 44,
      'touch-min-android': 48,
      'control-height': 52,
      'chip-height': 36,
      'option-row-height': 64,
      'touch-gap': 8,
      'calendar-grid-inset': 16,
      'content-max-width': 480,
    });
  });
});
