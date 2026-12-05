import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it, vi } from 'vitest';

import { colorTokens } from '@/constants/tokens';

import {
  legacyColors,
  resolveColors,
  resolveTheme,
  STATUS_ROLES,
  type Scheme,
} from './themeResolve';

const SCHEMES: Scheme[] = ['dark', 'light'];

function allKeys(value: unknown, out: string[] = []): string[] {
  if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      out.push(k);
      allKeys(v, out);
    }
  }
  return out;
}

describe('resolveColors', () => {
  it('returns every role under its unsuffixed name', () => {
    const dark = resolveColors('dark');
    expect(dark.background).toBe('#0B0B0D');
    expect(dark.surface).toBe('#17181B');
    expect(dark.surfaceRaised).toBe('#232428');
    expect(dark.border).toBe('#2E3035');
    expect(dark.textPrimary).toBe('#F5F6F7');
    expect(dark.inverseSurface).toBe('#F5F6F7');
    expect(dark.scrim).toBe('rgba(0,0,0,0.60)');
    expect(dark.celebrationScrim).toBe('rgba(10,15,23,0.75)');

    const light = resolveColors('light');
    expect(light.background).toBe('#FAFAF7');
    expect(light.surface).toBe('#F0F0EA');
    expect(light.textPrimary).toBe('#14202F');
    expect(light.accentFill).toBe('#BC7C06');
    expect(light.accentText).toBe('#956100');
  });

  it('leaks no -dark or -light suffix and no token-file key names', () => {
    for (const scheme of SCHEMES) {
      const keys = allKeys(resolveColors(scheme));
      expect(keys.filter((k) => /-(dark|light)$|-/.test(k))).toEqual([]);
      expect(keys.filter((k) => /(Dark|Light)$/.test(k))).toEqual([]);
    }
  });

  it('groups the six status roles, each with text, fill, onFill and tint, from the token file', () => {
    for (const scheme of SCHEMES) {
      const { status } = resolveColors(scheme);
      expect(Object.keys(status).sort()).toEqual([...STATUS_ROLES].sort());
      for (const role of STATUS_ROLES) {
        expect(status[role]).toEqual({
          text: colorTokens[`status-${role}-text-${scheme}`],
          fill: colorTokens[`status-${role}-fill-${scheme}`],
          onFill: colorTokens[`status-${role}-on-fill-${scheme}`],
          tint: colorTokens[`status-${role}-tint-${scheme}`],
        });
      }
    }
  });

  it('keeps the theme-invariant values identical in both schemes', () => {
    const dark = resolveColors('dark');
    const light = resolveColors('light');
    for (const key of [
      'platformAccent',
      'brandNavy',
      'scannerGround',
      'scannerFrame',
      'scannerText',
      'scannerScrim',
    ] as const) {
      expect(dark[key]).toBe(light[key]);
    }
    expect(dark.platformAccent).toBe('#E0971F');
    expect(dark.brandNavy).toBe('#1B2A41');
  });

  it('uses the platform accent for the accent roles in dark (the gym adjustment is Story 32.6)', () => {
    const dark = resolveColors('dark');
    expect(dark.accentFill).toBe(dark.platformAccent);
    expect(dark.accentText).toBe(dark.platformAccent);
  });

  it('throws on an unknown scheme, including names that exist on every object', () => {
    expect(() => resolveColors('sepia' as Scheme)).toThrow(/Unknown colour scheme/);
    expect(() => resolveColors('toString' as Scheme)).toThrow();
    expect(() => resolveColors(undefined as unknown as Scheme)).toThrow();
    expect(() => resolveTheme('sepia' as Scheme)).toThrow();
  });
});

describe('same reference every time (the weakest supported phone, owner decision 2026-11-28)', () => {
  it('resolveColors returns the identical frozen object for a scheme', () => {
    for (const scheme of SCHEMES) {
      expect(resolveColors(scheme)).toBe(resolveColors(scheme));
      expect(Object.isFrozen(resolveColors(scheme))).toBe(true);
      expect(Object.isFrozen(resolveColors(scheme).status)).toBe(true);
      expect(Object.isFrozen(resolveColors(scheme).status.success)).toBe(true);
    }
    expect(resolveColors('dark')).not.toBe(resolveColors('light'));
  });

  it('resolveTheme returns the identical frozen object, with colors pointing at the shared colours', () => {
    for (const scheme of SCHEMES) {
      expect(resolveTheme(scheme)).toBe(resolveTheme(scheme));
      expect(Object.isFrozen(resolveTheme(scheme))).toBe(true);
      expect(resolveTheme(scheme).colors).toBe(resolveColors(scheme));
    }
  });

  // Story 32.4 changed these two: useTheme() now reads the scheme from the
  // provider (a hook, callable only while rendering), so the behaviour is
  // pinned by source and by the lookup it delegates to.
  it('use-theme.ts only looks up a precomputed theme for the scheme in force (no per-render work)', () => {
    const source = readFileSync(
      fileURLToPath(new URL('../hooks/use-theme.ts', import.meta.url)),
      'utf8',
    );
    const body = /export function useTheme\(\)[^{]*\{([\s\S]*?)\n\}/.exec(source)?.[1] ?? '';
    expect(body.trim()).toBe('return resolveTheme(useScheme(), useHighContrast());');
  });
});

describe('legacy keys: the eight keys 47 screens read', () => {
  // The eight names of Colors before Story 32.2; each is now an alias of a token.
  const LEGACY_KEYS = ['text', 'background', 'backgroundElement', 'backgroundSelected', 'textSecondary', 'surface', 'surfaceElevated', 'border'] as const;

  it('exposes exactly the eight legacy keys beside colors', () => {
    expect(Object.keys(resolveTheme('dark')).sort()).toEqual(
      [...LEGACY_KEYS, 'colors', 'highContrast'].sort(),
    );
  });

  it('aliases each legacy key to its role', () => {
    const t = resolveTheme('dark');
    const c = resolveColors('dark');
    expect(t.text).toBe(c.textPrimary);
    expect(t.textSecondary).toBe(c.textSecondary);
    expect(t.background).toBe(c.background);
    expect(t.surface).toBe(c.surface);
    expect(t.surfaceElevated).toBe(c.surfaceRaised);
    expect(t.backgroundElement).toBe(c.surfaceRaised);
    expect(t.backgroundSelected).toBe(c.accentMuted);
    expect(t.border).toBe(c.border);
  });

  it('dark: every legacy key equals its current token, and none holds a value of its own', () => {
    const t = resolveTheme('dark');
    expect(Object.fromEntries(LEGACY_KEYS.map((key) => [key, t[key]]))).toEqual({
      text: colorTokens['text-primary-dark'],
      background: colorTokens['background-dark'],
      backgroundElement: colorTokens['surface-raised-dark'],
      backgroundSelected: colorTokens['accent-muted-dark'],
      textSecondary: colorTokens['text-secondary-dark'],
      surface: colorTokens['surface-dark'],
      surfaceElevated: colorTokens['surface-raised-dark'],
      border: colorTokens['border-dark'],
    });
    // The two off-palette greys the DESIGN migration table retired stay retired.
    expect(t.backgroundElement).toBe('#232428');
    expect(t.backgroundSelected).toBe('#332A1C');
  });

  it('legacyColors is a pure alias map over resolved colours', () => {
    expect(legacyColors(resolveColors('light')).text).toBe(resolveColors('light').textPrimary);
  });
});

describe('constants/theme.ts and constants/brand.ts derive from the tokens', () => {
  it('Colors holds the legacy keys per scheme, light is the real light set', async () => {
    vi.doMock('react-native', () => ({ Platform: { select: (o: Record<string, unknown>) => o.default } }));
    const { Colors } = await import('@/constants/theme');
    expect(Colors.dark).toEqual(legacyColors(resolveColors('dark')));
    expect(Colors.light).toEqual(legacyColors(resolveColors('light')));
    expect(Colors.light.background).toBe('#FAFAF7');
    vi.doUnmock('react-native');
  });

  it('Brand takes primary and accent from brand-navy and platform-accent', async () => {
    const { Brand } = await import('@/constants/brand');
    expect(Brand.primary).toBe(colorTokens['brand-navy']);
    expect(Brand.accent).toBe(colorTokens['platform-accent']);
  });

  it('theme.ts no longer carries the starter header comment or any hex literal', () => {
    const source = readFileSync(
      fileURLToPath(new URL('../constants/theme.ts', import.meta.url)),
      'utf8',
    );
    expect(source).not.toContain('Nativewind');
    expect(source).not.toContain('Below are the colors');
    expect(source).not.toMatch(/'#[0-9A-Fa-f]{3,8}'/);
  });
});
