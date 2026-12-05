import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

// Story 32.12 (FR-255, UX-DR36, UX-DR187): the Expo starter files, the web fonts and the four starter images are gone and stay gone. The mobile suite has no
// component renderer, so this reads the tree: the removed files must not exist, no source or config may name them, and what the later epics still need is
// pinned in `UNTIL_EPIC_34` so Story 38.3's final search knows what must be gone by then.

const APP = fileURLToPath(new URL('../..', import.meta.url));
const read = (rel: string) => readFileSync(join(APP, rel), 'utf8');

/** Files the story deleted, relative to apps/mobile. */
const REMOVED_FILES = [
  'src/components/ui/StatTile.tsx',
  'src/components/ui/collapsible.tsx',
  'src/components/hint-row.tsx',
  'src/components/external-link.tsx',
  'src/components/web-badge.tsx',
  'src/components/animated-icon.web.tsx',
  'src/components/animated-icon.module.css',
  'src/global.css',
  'src/css.d.ts',
  'scripts/reset-project.js',
  'assets/images/expo-logo.png',
  'assets/images/logo-glow.png',
  'assets/images/expo-badge.png',
  'assets/images/expo-badge-white.png',
  'src/components/animated-icon.tsx',
  'assets/images/tabIcons/home.png',
  'assets/images/tabIcons/home@2x.png',
  'assets/images/tabIcons/home@3x.png',
  'assets/images/tabIcons/explore.png',
  'assets/images/tabIcons/explore@2x.png',
  'assets/images/tabIcons/explore@3x.png',
] as const;

/** Names that must not appear in any source, script, config or the README. `perf/baseline.json` is history (the planned-delta record) and is not scanned. */
const REMOVED_NAMES: readonly (readonly [string, RegExp])[] = [
  ['StatTile', /StatTile/],
  ['collapsible', /collapsible/i],
  ['hint-row', /hint-row|HintRow/],
  ['external-link', /external-link|ExternalLink/],
  ['web-badge', /web-badge|WebBadge/],
  ['AnimatedIcon', /AnimatedIcon/],
  ['AnimatedSplashOverlay', /AnimatedSplashOverlay/],
  ['animated-icon', /animated-icon/],
  ['animated-icon.module.css', /animated-icon\.(web|module)/],
  ['reset-project', /reset-project/],
  ['Fonts.', /(?<![A-Za-z])Fonts\./],
  ['Fonts import', /import\s*\{[^}]*\bFonts\b[^}]*\}\s*from\s*'@\/constants\/theme'/],
  ['global.css', /global\.css/],
  ['css.d.ts', /css\.d\.ts/],
  ['expo-logo', /expo-logo/],
  ['logo-glow', /logo-glow/],
  ['expo-badge', /expo-badge/],
  ['starter explore icon', /explore\.png/],
  ['starter home icon', /tabIcons\/home/],
];

/** What the starter set still touches and a later story removes. Story 34.2 deleted the starter launch animation (`animated-icon.tsx`); `splash-icon.png` stays because it is now the re-exported GymOS mark the launch draws. */
const UNTIL_EPIC_34 = ['assets/images/splash-icon.png', 'src/components/app-tabs.web.tsx'] as const;

const THIS_FILE = 'src/lib/starterLeftovers.test.ts';
/** Story 38.3: `hexAndDeadCode.source.test.ts` lists the same removed names to assert them gone, so it is not scanned either. */
const NAMING_TESTS = new Set([THIS_FILE, 'src/lib/hexAndDeadCode.source.test.ts']);
const SKIP_DIRS = new Set(['node_modules', '.expo', 'dist', 'ios', 'android', '.turbo', 'playwright-report']);

/** Every file under apps/mobile as a path relative to it, forward slashes. */
function walk(rel = '', out: string[] = []): string[] {
  for (const name of readdirSync(join(APP, rel))) {
    if (SKIP_DIRS.has(name)) continue;
    const next = rel === '' ? name : `${rel}/${name}`;
    if (statSync(join(APP, next)).isDirectory()) walk(next, out);
    else out.push(next);
  }
  return out;
}

const TEXT_FILE = /\.(ts|tsx|js|jsx|mjs|cjs|json|md|css)$/;
const ALL_FILES = walk();
/** Everything under apps/mobile that is text, except this test, the perf record and the lockfile-like data. */
const SCANNED = ALL_FILES.filter(
  (rel) => TEXT_FILE.test(rel) && !NAMING_TESTS.has(rel) && rel !== 'perf/baseline.json' && !rel.startsWith('assets/'),
);

describe('the starter files are gone (AC 1 to 3)', () => {
  it.each(REMOVED_FILES)('%s does not exist', (rel) => {
    expect(existsSync(join(APP, rel)), rel).toBe(false);
  });

  it('no stylesheet is left in the app', () => {
    expect(ALL_FILES.filter((rel) => rel.endsWith('.css'))).toEqual([]);
  });

  it('the package has no reset-project script', () => {
    expect(JSON.parse(read('package.json')).scripts['reset-project']).toBeUndefined();
  });
});

describe('nothing names what was removed (AC 4)', () => {
  it('scans the source, scripts and config', () => {
    expect(SCANNED.length).toBeGreaterThan(100);
    expect(SCANNED).toContain('src/constants/theme.ts');
    expect(SCANNED).toContain('package.json');
    expect(SCANNED).toContain('README.md');
  });

  it.each(REMOVED_NAMES)('%s appears nowhere', (_label, pattern) => {
    const hits = SCANNED.filter((rel) => pattern.test(read(rel)));
    expect(hits).toEqual([]);
  });
});

describe('the starter theme code is trimmed (AC 2)', () => {
  it('theme.ts exports no Fonts map and imports no stylesheet, and keeps the layout constants', () => {
    const theme = read('src/constants/theme.ts');
    expect(theme).not.toMatch(/export const Fonts\b/);
    expect(theme).not.toMatch(/^import\s+'[^']*\.css'/m);
    for (const name of ['Colors', 'Spacing', 'BottomTabInset', 'MaxContentWidth']) {
      expect(theme, name).toMatch(new RegExp(`export const ${name}\\b`));
    }
  });

  it('ThemedText has no code type; ThemedView stays', () => {
    const text = read('src/components/themed-text.tsx');
    expect(text).not.toMatch(/'code'|styles\.code|Fonts/);
    expect(existsSync(join(APP, 'src/components/themed-view.tsx'))).toBe(true);
  });
});

describe('until Epic 34: still here on purpose (AC 3)', () => {
  it.each(UNTIL_EPIC_34)('%s stays until its story removes it', (rel) => {
    expect(existsSync(join(APP, rel)), rel).toBe(true);
  });

  it('the layout mounts the launch overlay, not the starter animation (Story 34.2)', () => {
    expect(read('src/app/_layout.tsx')).toContain("import { LaunchOverlay } from '@/components/LaunchOverlay'");
    expect(existsSync(join(APP, 'src/components/LaunchOverlay.tsx'))).toBe(true);
  });

  it('the tab bar draws the ten Phosphor icons and no starter icon or symbol (Story 34.1)', () => {
    const source = read('src/components/app-tabs.tsx');
    for (const name of ['house', 'scan', 'calendar-blank', 'flame', 'user']) {
      for (const file of [name, `${name}-fill`]) {
        expect(source, file).toContain(`tabIcons/${file}.png`);
        for (const suffix of ['', '@2x', '@3x']) expect(existsSync(join(APP, `assets/images/tabIcons/${file}${suffix}.png`)), file + suffix).toBe(true);
      }
    }
    expect(source).not.toMatch(/\bsf=|\bmd=/);
  });
});
