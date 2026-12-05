import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { createAccentResolver, adjustAccent, resolveAccent, type AccentColors } from './accent';
import { ACCENT_FIXTURES, fixtureHex } from './accentFixtures';
import { contrastRatio } from './color-contrast';
import { TAB_BAR_ROLES, resolveTabBarStyle, tabBarColor, type TabBarPlatform } from './tabBarStyle';
import { resolveColors, type Scheme } from './themeResolve';

// Story 34.1 (NFR-031, UX-DR62): the bar's colours hold their contrast floors for the platform accent and the ten fixture gym colours, in both themes, on both
// platforms: label on the bar 4.5:1, icon and indicator 3:1, Android icon on the indicator 4.5:1. A failure names the colour.

const SCHEMES: readonly Scheme[] = ['dark', 'light'];
const PLATFORMS: readonly TabBarPlatform[] = ['ios', 'android'];
const CASES: readonly { readonly name: string; readonly hex: string | null }[] = [
  { name: 'platform accent', hex: null },
  { name: 'malformed colour', hex: 'not-a-colour' },
  ...ACCENT_FIXTURES.map((f) => ({ name: f.name, hex: fixtureHex(f.rgb) })),
];

type Check = readonly [string, string, string, number];

/** Every (name, foreground, background, floor) pair the bar draws. */
function checks(style: ReturnType<typeof resolveTabBarStyle>, platform: TabBarPlatform): Check[] {
  const bar = style.backgroundColor;
  const out: Check[] = [
    ['unselected label', style.labelStyle.default.color, bar, 4.5],
    ['selected label', style.labelStyle.selected.color, bar, 4.5],
    ['unselected icon', style.iconColor.default, bar, 3],
  ];
  if (platform === 'ios') out.push(['iOS selected icon', style.iconColor.selected, bar, 3]);
  else {
    out.push(['Android indicator', style.indicatorColor ?? '', bar, 3]);
    out.push(['Android selected icon on indicator', style.iconColor.selected, style.indicatorColor ?? '', 4.5]);
  }
  return out;
}

function failures(style: ReturnType<typeof resolveTabBarStyle>, platform: TabBarPlatform): string[] {
  return checks(style, platform)
    .filter(([, fg, bg, floor]) => contrastRatio(fg, bg) < floor)
    .map(([name, fg, bg, floor]) => `${name} ${fg} on ${bg} is ${contrastRatio(fg, bg).toFixed(2)}, floor ${floor}`);
}

describe('contrast of the tab bar', () => {
  for (const platform of PLATFORMS) {
    for (const scheme of SCHEMES) {
      it.each(CASES)(`$name, ${scheme}, ${platform}`, ({ hex }) => {
        const style = resolveTabBarStyle(resolveColors(scheme), resolveAccent(hex, scheme), platform);
        expect(failures(style, platform)).toEqual([]);
      });
    }
  }

  it('can fail: a deliberately bad accent is caught and named', () => {
    const bad: AccentColors = { fill: '#FFFFFF', text: '#FFFFFF', onAccent: '#FFFFFF', muted: '#FFFFFF' };
    const light = resolveColors('light');
    expect(failures(resolveTabBarStyle(light, bad, 'ios'), 'ios').join('\n')).toMatch(/selected label #FFFFFF on #[0-9A-F]{6} is/);
    const android = failures(resolveTabBarStyle(light, bad, 'android'), 'android').join('\n');
    expect(android).toMatch(/Android indicator/);
    expect(android).toMatch(/Android selected icon on indicator/);
  });

  it('can fail on an unadjusted accent: the raw very pale yellow on the light bar', () => {
    const raw = createAccentResolver((hex) => ({ fill: hex ?? '#FFF3B0', text: hex ?? '#FFF3B0', onAccent: '#000000' }));
    const style = resolveTabBarStyle(resolveColors('light'), raw('#FFF3B0', 'light'), 'ios');
    expect(failures(style, 'ios').length).toBeGreaterThan(0);
    // and the real adjustment of the same colour passes
    const adjusted = createAccentResolver(adjustAccent)('#FFF3B0', 'light');
    expect(failures(resolveTabBarStyle(resolveColors('light'), adjusted, 'ios'), 'ios')).toEqual([]);
  });
});

describe('what the bar draws', () => {
  const colors = resolveColors('dark');
  const accent = resolveAccent('#2E8B57', 'dark');

  it('is opaque: surface, and no blur on iOS', () => {
    for (const platform of PLATFORMS) {
      expect(resolveTabBarStyle(colors, accent, platform).backgroundColor).toBe(colors.surface);
    }
    expect(resolveTabBarStyle(colors, accent, 'ios').blurEffect).toBe('none');
  });

  it('iOS: selected icon accent-fill, selected label accent-text, no indicator', () => {
    const style = resolveTabBarStyle(colors, accent, 'ios');
    expect(style.iconColor).toEqual({ default: colors.textSecondary, selected: accent.fill });
    expect(style.labelStyle.selected.color).toBe(accent.text);
    expect(style.labelStyle.default.color).toBe(colors.textSecondary);
    expect(style.indicatorColor).toBeUndefined();
    expect(style.labelVisibilityMode).toBeUndefined();
  });

  it('Android: indicator accent-fill, selected icon on-accent, selected label accent-text, all labels shown', () => {
    const style = resolveTabBarStyle(colors, accent, 'android');
    expect(style.indicatorColor).toBe(accent.fill);
    expect(style.iconColor).toEqual({ default: colors.textSecondary, selected: accent.onAccent });
    expect(style.labelStyle.selected.color).toBe(accent.text);
    expect(style.labelVisibilityMode).toBe('labeled');
    expect(style.blurEffect).toBeUndefined();
  });

  it('labels use the tab-label style (12 pt, weight 500) and carry no case transform', () => {
    const { default: base, selected } = resolveTabBarStyle(colors, accent, 'ios').labelStyle;
    expect(base).toMatchObject({ fontSize: 12, fontWeight: '500' });
    expect(selected).toMatchObject({ fontSize: 12, fontWeight: '500' });
    expect(Object.keys(base)).not.toContain('textTransform');
  });

  it('a missing or malformed gym colour gives the platform accent', () => {
    for (const scheme of SCHEMES) {
      const platform = resolveAccent(null, scheme);
      expect(resolveAccent('not-a-colour', scheme)).toBe(platform);
      expect(resolveTabBarStyle(resolveColors(scheme), resolveAccent(undefined, scheme), 'android').indicatorColor).toBe(platform.fill);
    }
  });
});

describe('roles the bar cannot take', () => {
  const style = resolveTabBarStyle(resolveColors('light'), resolveAccent(null, 'light'), 'android');

  it.each(['badge', 'badge-text', 'selected-badge', 'dot', 'badgeBackgroundColor', 'badgeTextColor', ''])('%s gives nothing', (role) => {
    expect(tabBarColor(style, role)).toBeUndefined();
  });

  it('the supported roles all resolve on Android and none is a badge', () => {
    for (const role of TAB_BAR_ROLES) expect(tabBarColor(style, role), role).toMatch(/^#[0-9A-F]{6}$/i);
    expect(TAB_BAR_ROLES.filter((r) => /badge|dot/i.test(r))).toEqual([]);
  });

  it('the resolved props carry no badge key on either platform', () => {
    for (const platform of PLATFORMS) {
      const keys = Object.keys(resolveTabBarStyle(resolveColors('dark'), resolveAccent(null, 'dark'), platform));
      expect(keys.filter((k) => /badge/i.test(k))).toEqual([]);
    }
  });

  it('iOS has no indicator role', () => {
    expect(tabBarColor(resolveTabBarStyle(resolveColors('dark'), resolveAccent(null, 'dark'), 'ios'), 'indicator')).toBeUndefined();
  });
});

describe('the bar component (source)', () => {
  const read = (rel: string) => readFileSync(fileURLToPath(new URL(`../${rel}`, import.meta.url)), 'utf8');
  const bar = read('components/app-tabs.tsx');

  it('declares five triggers in order, each with Regular and Fill template icons and an accessibility label', () => {
    const names = [...bar.matchAll(/<NativeTabs\.Trigger name="(\w+)" accessibilityLabel=\{(\w+)\}>/g)].map((m) => m[1]);
    expect(names).toEqual(['index', 'checkin', 'classes', 'streak', 'profile']);
    expect(bar.match(/renderingMode="template"/g)).toHaveLength(5);
    expect(bar.match(/default: require\('@\/assets\/images\/tabIcons\/[\w-]+\.png'\)/g)).toHaveLength(5);
    expect(bar.match(/selected: require\('@\/assets\/images\/tabIcons\/[\w-]+-fill\.png'\)/g)).toHaveLength(5);
  });

  it('has no colour literal, no symbol icon, no badge, no blur prop, no key that would remount the navigator', () => {
    expect(bar).not.toMatch(/#[0-9A-Fa-f]{3,8}\b|rgba?\(/);
    expect(bar).not.toMatch(/\bsf=|\bmd=|Badge|minimizeBehavior|blurEffect/);
    expect(bar).not.toMatch(/<NativeTabs\s[^>]*\bkey=/);
    expect(bar).toContain('resolveTabBarStyle(');
  });

  it('the web bar takes its labels from the catalogues too', () => {
    const web = read('components/app-tabs.web.tsx');
    for (const key of ['tabs.home', 'tabs.checkIn', 'tabs.classes', 'tabs.profile']) expect(web).toContain(`t('${key}')`);
    expect(web).not.toMatch(/<TabButton>(Home|Check In|Classes|Profile)</);
  });
});
