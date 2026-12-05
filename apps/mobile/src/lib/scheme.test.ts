import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { colorTokens } from '@/constants/tokens';
import { buildNavigationThemes, navigationColors, statusBarStyleFor } from '@/lib/navTheme';
import { SHARE_BACKGROUND } from '@/lib/shareImage';
import { resolveColors, resolveDeviceScheme } from '@/lib/themeResolve';

// Story 32.4 AC 1 and 4: the scheme reaches every component, and fixed-dark
// surfaces ignore it. The suite has no component renderer, so the provider
// wiring is pinned by source.

const read = (rel: string) => readFileSync(fileURLToPath(new URL(`../${rel}`, import.meta.url)), 'utf8');

describe('scheme resolution (until Story 32.5 the scheme is the device)', () => {
  it('light and dark pass through, anything else is dark', () => {
    expect(resolveDeviceScheme('light')).toBe('light');
    expect(resolveDeviceScheme('dark')).toBe('dark');
    expect(resolveDeviceScheme('unspecified')).toBe('dark');
    expect(resolveDeviceScheme(null)).toBe('dark');
    expect(resolveDeviceScheme(undefined)).toBe('dark');
  });
});

describe('navigation theme from tokens', () => {
  const fonts = { regular: { fontFamily: 'x', fontWeight: '400' as const } };
  const themes = buildNavigationThemes(fonts);

  it('is built from the resolved colours in both themes', () => {
    for (const scheme of ['dark', 'light'] as const) {
      const c = resolveColors(scheme);
      expect(themes[scheme].dark).toBe(scheme === 'dark');
      expect(themes[scheme].colors).toEqual({
        primary: c.accentFill,
        background: c.background,
        card: c.surface,
        text: c.textPrimary,
        border: c.border,
        notification: c.inverseSurface,
      });
      expect(themes[scheme].fonts).toBe(fonts);
      expect(navigationColors(c).background).toBe(c.background);
    }
    expect(themes.light.colors.background).toBe(colorTokens['background-light']);
  });

  it('is frozen and the same object each time', () => {
    expect(Object.isFrozen(themes.dark)).toBe(true);
    expect(themes.dark).toBe(themes.dark);
  });

  it('the status bar is light on dark and dark on light', () => {
    expect(statusBarStyleFor('dark')).toBe('light');
    expect(statusBarStyleFor('light')).toBe('dark');
  });
});

describe('provider wiring', () => {
  const layout = read('app/_layout.tsx');
  const context = read('lib/theme-context.tsx');

  it('the root layout wraps the app in the scheme provider above RootNavigator and no longer forces DarkTheme', () => {
    expect(layout.indexOf('<SchemeProvider>')).toBeGreaterThan(0);
    expect(layout.indexOf('<SchemeProvider>')).toBeLessThan(layout.indexOf('<RootNavigator />'));
    expect(layout).not.toContain('value={DarkTheme}');
    expect(layout).toContain('value={NAVIGATION_THEMES[scheme]}');
    expect(layout).toContain('<StatusBar style={statusBarStyleFor(scheme)} />');
    expect(layout).not.toContain('<StatusBar style="light" />');
  });

  it('the native root view colour follows the theme background', () => {
    expect(layout).toContain('SystemUI.setBackgroundColorAsync(background)');
    expect(layout).toMatch(/\[background\]/);
  });

  it('the provider hands out one frozen value per scheme (no per-render allocation)', () => {
    expect(context).toContain('valueFor(scheme, highContrast)');
    expect(read('lib/schemeValue.ts')).toContain('Object.freeze');
    expect(context).not.toMatch(/useMemo\(|useState\(/);
    // Story 32.5: the scheme is the stored choice resolved against the device (was the device alone in 32.4).
    expect(context).toContain('resolveScheme(preference, useColorScheme())');
    expect(context).toContain('export function ThemeScope');
  });

  it('useTheme reads the scheme in force, so a ThemeScope reaches it', () => {
    expect(read('hooks/use-theme.ts')).toContain('resolveTheme(useScheme(), useHighContrast())');
  });

  it('Check In keeps a light status bar while it is focused, in both themes (UX-DR16)', () => {
    const checkin = read('app/(tabs)/checkin.tsx');
    expect(checkin.match(/<StatusBar style="light" \/>/g)).toHaveLength(1);
    expect(checkin).toContain('{scanner.isFocused ? <StatusBar style="light" /> : null}');
  });
});

describe('fixed-dark and invariant surfaces (AC 4)', () => {
  it('SHARE_BACKGROUND is the background-dark token', () => {
    expect(SHARE_BACKGROUND).toBe(colorTokens['background-dark']);
    expect(SHARE_BACKGROUND).toBe('#0B0B0D');
  });

  it('the share image is composed inside a dark ThemeScope', () => {
    const host = read('components/ShareImageHost.tsx');
    const open = host.indexOf('<ThemeScope scheme="dark" ignoreHighContrast>');
    const comp = host.indexOf('<ShareImageComposition');
    const close = host.indexOf('</ThemeScope>');
    expect(open).toBeGreaterThan(0);
    expect(comp).toBeGreaterThan(open);
    expect(close).toBeGreaterThan(comp);
  });

  it('app.json: splash is background-dark, the Android adaptive icon is brand-navy', () => {
    const app = JSON.parse(readFileSync(fileURLToPath(new URL('../../app.json', import.meta.url)), 'utf8'));
    const splash = (app.expo.plugins as unknown[]).find(
      (p): p is [string, { backgroundColor: string }] => Array.isArray(p) && p[0] === 'expo-splash-screen',
    );
    expect(splash?.[1].backgroundColor).toBe(colorTokens['background-dark']);
    expect(app.expo.android.adaptiveIcon.backgroundColor).toBe(colorTokens['brand-navy']);
  });
});
