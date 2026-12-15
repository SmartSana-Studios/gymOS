import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { ESLint } from 'eslint';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

import { selectors, selectorsForFixtures } from '../../eslint/hex-rule.js';

// Story 38.3 (FR-252, FR-255, NFR-032, UX-DR11, UX-DR36): the sweep to zero stays at zero. The lint rule (`eslint/hex-rule.js`) is the first line; this test is the
// second and does not trust it: it reads every source file with its own patterns, so a change to the rule, a disable comment or a refilled allowlist cannot let a
// colour literal through, and it checks that the dead code and starter leftovers the sweep removed stay removed and that no image under `assets/images` is an orphan.
//
// The native colours of `app.json` (splash `backgroundColor` = `background-dark`, Android adaptive icon `backgroundColor` = `brand-navy`) are pinned by
// `scheme.test.ts` ("app.json: splash is background-dark, the Android adaptive icon is brand-navy"), so they are not asserted again here.

const APP = fileURLToPath(new URL('../..', import.meta.url)).replace(/[\\/]$/, '');
const SRC = join(APP, 'src');
const read = (rel: string) => readFileSync(join(APP, rel), 'utf8');

const TOKEN_FILE = 'src/constants/tokens.ts';
/** The ten accent test inputs are written as 0x numbers and two are named "grey" and "red" (test inputs, not theme colours; `accent.test.ts` pins the names). The one file
 * allowed those two forms; every other form is still checked in it. */
const FIXTURE_FILE = 'src/lib/accentFixtures.ts';

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, out);
    else out.push(path);
  }
  return out;
}

const SOURCE_FILES = walk(SRC)
  .map((path) => path.slice(APP.length + 1))
  .filter((rel) => /\.tsx?$/.test(rel) && !/\.test\.tsx?$/.test(rel) && rel !== TOKEN_FILE)
  .sort();

// Patterns of this test, written out here on purpose (not imported from the rule).
const HEX = /(?:^|[^&])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![0-9a-zA-Z_])/;
const COLOUR_FUNCTION = /\b(?:rgb|rgba|hsl|hsla|hwb|lab|lch|oklab|oklch)\(/i;
/** The names a developer is likely to type; the rule itself knows the whole CSS list (hexLiterals.test.ts pins it) (the lint run below proves it on a sample). */
const NAMED = /^(?:black|white|red|green|blue|yellow|orange|purple|pink|gray|grey|gold|navy|teal|tan|silver|maroon|lime|aqua|cyan|magenta|brown|indigo|violet|coral|salmon|crimson)$/;
const COLOUR_NUMBER = /^0[xX][0-9a-fA-F_]{6,}$/;
const NATIVE_COLOUR_API = /^(?:PlatformColor|DynamicColorIOS)$/;

/** What is wrong in one source text, as short labels. Reads string and template literals, numbers and identifiers (not comments). */
function colourProblems(source: string, file: string): string[] {
  const kind = file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, kind);
  const found: string[] = [];
  const visit = (node: ts.Node) => {
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node)) {
      const text = ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) ? node.text : (node.rawText ?? node.text);
      if (HEX.test(text)) found.push(`hex colour ${JSON.stringify(text)}`);
      if (COLOUR_FUNCTION.test(text)) found.push(`colour function ${JSON.stringify(text)}`);
      if ((ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) && NAMED.test(text) && file !== FIXTURE_FILE) found.push(`named colour ${JSON.stringify(text)}`);
    } else if (ts.isNumericLiteral(node) && COLOUR_NUMBER.test(node.getText(tree)) && file !== FIXTURE_FILE) {
      found.push(`colour number ${node.getText(tree)}`);
    } else if (ts.isIdentifier(node) && NATIVE_COLOUR_API.test(node.text)) {
      found.push(`${node.text} (a colour read from the OS)`);
    }
    ts.forEachChild(node, visit);
  };
  visit(tree);
  return found;
}

/** An `eslint-disable` comment that names the colour rule (`no-restricted-syntax`) or disables every rule. */
function disablesColourRule(source: string): boolean {
  return (
    /eslint-disable(?:-next-line|-line)?[^\n]*\bno-restricted-syntax\b/.test(source) ||
    /eslint-disable(?:-next-line|-line)?[ \t]*(?:\*\/|\r?\n|$)/.test(source)
  );
}

describe('no colour literal outside the token file (AC 1, AC 2)', () => {
  // Parsed once while the suite is collected: several hundred files, slow on a loaded machine, and not a thing a per-test timeout should judge.
  const PROBLEMS = SOURCE_FILES.flatMap((rel) => colourProblems(read(rel), rel).map((p) => `${rel}: ${p}`));
  const DISABLERS = SOURCE_FILES.filter((rel) => disablesColourRule(read(rel)));

  it('scans a real set of files', () => {
    expect(SOURCE_FILES.length).toBeGreaterThan(300);
    expect(SOURCE_FILES).not.toContain(TOKEN_FILE);
    expect(SOURCE_FILES).toContain(FIXTURE_FILE);
  });

  it('no source file holds a hex colour, a colour function, a named colour, a colour number or a native colour API', () => {
    expect(PROBLEMS, 'use a token from src/constants/tokens.ts; never add a colour here').toEqual([]);
  });

  it('no source file switches the rule off with a comment', () => {
    expect(DISABLERS).toEqual([]);
  });

  it('the one file that may hold 0x numbers is the accent fixtures, and it is held to every other form', () => {
    const source = read(FIXTURE_FILE);
    expect(source).toMatch(/rgb: 0x[0-9a-f]{6}/);
    expect(source).toContain("name: 'red'");
    expect(colourProblems(source, FIXTURE_FILE)).toEqual([]);
    expect(colourProblems(`${source}\nexport const c = '#FF00AA';`, FIXTURE_FILE)).toHaveLength(1);
  });

  it('the checks themselves fail on each form', () => {
    const bad: [string, string][] = [
      ["const c = '#FF00AA';", 'hex colour'],
      ["const c = '#f0a';", 'hex colour'],
      ["const c = '#ff00aa80';", 'hex colour'],
      ["const c = `border #ff00aa`;", 'hex colour'],
      ["const c = 'rgba(0, 0, 0, 0.5)';", 'colour function'],
      ["const c = 'hsl(10 20% 30%)';", 'colour function'],
      ["const c = 'oklch(0.5 0.1 200)';", 'colour function'],
      ["const c = 'white';", 'named colour'],
      ['const c = `navy`;', 'named colour'],
      ['const c = 0xE0971F;', 'colour number'],
      ["const c = PlatformColor('label');", 'PlatformColor'],
      ["import { DynamicColorIOS } from 'react-native';", 'DynamicColorIOS'],
    ];
    for (const [code, label] of bad) {
      const problems = colourProblems(code, 'src/x.ts');
      expect(problems.length, code).toBe(1);
      expect(problems[0], code).toContain(label);
    }
    for (const code of [
      "const c = 'transparent';",
      "const c = 'C# and F#';",
      "const c = '#hashtag';",
      "const c = '&#123;';",
      "const c = 'Peru';",
      "const c = 'tan lines';",
      'const c = theme.colors.background;',
      'const n = 0xff;',
      '// color: "#fff" and white',
    ]) {
      expect(colourProblems(code, 'src/x.ts'), code).toEqual([]);
    }
    expect(disablesColourRule('// eslint-disable-next-line no-restricted-syntax\nconst c = 1;')).toBe(true);
    expect(disablesColourRule('/* eslint-disable no-restricted-syntax, no-console */')).toBe(true);
    expect(disablesColourRule('/* eslint-disable */\nconst c = 1;')).toBe(true);
    expect(disablesColourRule('const c = 1; // eslint-disable-line')).toBe(true);
    expect(disablesColourRule('// eslint-disable-next-line react-hooks/exhaustive-deps\nconst c = 1;')).toBe(false);
  });
});

describe('the rule is on, with an empty list (AC 1)', () => {
  const allowlist = JSON.parse(read('eslint/hex-allowlist.json')) as { files: string[]; counts: Record<string, number> };

  it('the allowlist holds no file and no count, and stays empty', () => {
    expect(allowlist.files).toEqual([]);
    expect(allowlist.counts).toEqual({});
  });

  it('the real config turns the rule on for a screen and a library file, as an error, with every selector', async () => {
    const eslint = new ESLint({ cwd: APP });
    for (const rel of ['src/app/(tabs)/index.tsx', 'src/lib/homeView.ts', 'src/components/ui/Button.tsx', 'src/dev/DesignCheck.tsx', 'src/hooks/use-theme.ts']) {
      const config = await eslint.calculateConfigForFile(join(APP, rel));
      const setting = config.rules?.['no-restricted-syntax'] as unknown[] | undefined;
      expect(setting?.[0], rel).toBe(2);
      expect(setting?.slice(1), rel).toEqual(selectors);
    }
    const fixtures = (await eslint.calculateConfigForFile(join(APP, FIXTURE_FILE))).rules?.['no-restricted-syntax'] as unknown[];
    expect(fixtures[0]).toBe(2);
    expect(fixtures.slice(1)).toEqual(selectorsForFixtures);
  }, 120_000);

  it('the real config reports each form in a source file and lets the token file and a test file alone', async () => {
    const eslint = new ESLint({ cwd: APP });
    const lint = async (code: string, rel: string) =>
      (await eslint.lintText(code, { filePath: join(APP, rel) }))[0].messages.filter((m) => m.ruleId === 'no-restricted-syntax').length;
    const samples = [
      "export const c = '#FF00AA';",
      "export const c = 'rgba(0,0,0,0.5)';",
      "export const c = 'hsl(10 20% 30%)';",
      "export const c = 'white';",
      "export const c = 'rebeccapurple';",
      'export const c = 0xE0971F;',
      "import { PlatformColor } from 'react-native';\nexport const c = PlatformColor('label');",
      "export const s = { boxShadow: '0 2px 4px black' };",
      "import * as ReactNative from 'react-native';\nexport const c = ReactNative.PlatformColor('label');",
    ];
    for (const code of samples) expect(await lint(code, 'src/lib/probe.ts'), code).toBeGreaterThan(0);
    expect(await lint("export const c = 'transparent';", 'src/lib/probe.ts')).toBe(0);
    expect(await lint("export const c = '#FF00AA';", TOKEN_FILE)).toBe(0);
    expect(await lint("export const c = '#FF00AA';", 'src/lib/probe.test.ts')).toBe(0);
    // The fixtures file keeps its numbers and nothing else.
    expect(await lint("export const c = { name: 'red', rgb: 0xE0971F };", FIXTURE_FILE)).toBe(0);
    expect(await lint("export const c = '#FF00AA';", FIXTURE_FILE)).toBeGreaterThan(0);
  }, 120_000);
});

describe('the dead code and the starter leftovers are gone (AC 3)', () => {
  /** Deleted by 32.12 (the starter files and images), 34.1 (the starter tab icons), 34.2 (the starter launch animation) and 38.3 (the two components nothing imported). Kept
   * here as one list so the final search of this story is a test. `starterLeftovers.test.ts` (32.12) pins the same starter set from its own side. */
  const REMOVED_FILES = [
    'src/components/ui/StatTile.tsx',
    'src/components/ui/collapsible.tsx',
    'src/components/hint-row.tsx',
    'src/components/external-link.tsx',
    'src/components/web-badge.tsx',
    'src/components/animated-icon.web.tsx',
    'src/components/animated-icon.module.css',
    'src/components/animated-icon.tsx',
    'src/global.css',
    'src/css.d.ts',
    'scripts/reset-project.js',
    'assets/images/expo-logo.png',
    'assets/images/logo-glow.png',
    'assets/images/expo-badge.png',
    'assets/images/expo-badge-white.png',
    'assets/images/tabIcons/explore.png',
    'assets/images/tabIcons/explore@2x.png',
    'assets/images/tabIcons/explore@3x.png',
    'assets/images/tabIcons/home.png',
    'assets/images/tabIcons/home@2x.png',
    'assets/images/tabIcons/home@3x.png',
    'src/components/ui/ListItem.tsx',
    'src/components/ui/Badge.tsx',
  ] as const;

  const REMOVED_NAMES: readonly (readonly [string, RegExp])[] = [
    ['StatTile', /StatTile/],
    ['collapsible', /collapsible/i],
    ['hint-row', /hint-row|HintRow/],
    ['external-link', /external-link|ExternalLink/],
    ['web-badge', /web-badge|WebBadge/],
    ['animated-icon', /animated-icon|AnimatedIcon|AnimatedSplashOverlay/],
    ['starter Fonts map', /(?<![A-Za-z])Fonts\.|import\s*\{[^}]*\bFonts\b[^}]*\}\s*from\s*'@\/constants\/theme'/],
    ['global.css', /global\.css/],
    ['reset-project', /reset-project/],
    ['starter images', /expo-logo|logo-glow|expo-badge/],
    ['starter tab icons', /explore\.png|tabIcons\/home/],
    ['ListItem', /\bListItem\b/],
    ['ui/Badge', /components\/ui\/Badge\b/],
  ];

  const SKIP_DIRS = new Set(['node_modules', '.expo', 'dist', 'ios', 'android', '.turbo', 'playwright-report', 'assets']);
  function allFiles(rel = '', out: string[] = []): string[] {
    for (const name of readdirSync(join(APP, rel))) {
      if (SKIP_DIRS.has(name)) continue;
      const next = rel === '' ? name : `${rel}/${name}`;
      if (statSync(join(APP, next)).isDirectory()) allFiles(next, out);
      else out.push(next);
    }
    return out;
  }
  const THIS_FILES = new Set(['src/lib/hexAndDeadCode.source.test.ts', 'src/lib/starterLeftovers.test.ts']);
  /** Source, scripts and config the names must not appear in. Tests are left out (they assert absence, by name), and `perf/baseline.json` is the history of what was removed. */
  const SCANNED = allFiles().filter(
    (rel) => /\.(ts|tsx|js|jsx|mjs|cjs|json|md)$/.test(rel) && !/\.test\.tsx?$/.test(rel) && !THIS_FILES.has(rel) && rel !== 'perf/baseline.json' && !rel.startsWith('perf/'),
  );

  it.each(REMOVED_FILES)('%s does not exist', (rel) => {
    expect(existsSync(join(APP, rel)), rel).toBe(false);
  });

  it('scans the source, scripts and config', () => {
    expect(SCANNED.length).toBeGreaterThan(300);
    expect(SCANNED).toContain('package.json');
    expect(SCANNED).toContain('README.md');
    expect(SCANNED).toContain('src/constants/theme.ts');
  });

  it.each(REMOVED_NAMES)('%s is named nowhere in source, scripts or config', (_label, pattern) => {
    expect(SCANNED.filter((rel) => pattern.test(read(rel)))).toEqual([]);
  });

  it('what stays on purpose, with its reason: ThemedText and ThemedView (Home, Streak, Calendar, Classes and the web tab bar still use them)', () => {
    expect(existsSync(join(APP, 'src/components/themed-text.tsx'))).toBe(true);
    expect(existsSync(join(APP, 'src/components/themed-view.tsx'))).toBe(true);
    const users = SOURCE_FILES.filter((rel) => /components\/themed-(text|view)['"]/.test(read(rel)) || /from '\.\/themed-(text|view)'/.test(read(rel)));
    expect(users.length, 'when this reaches 0, delete both files').toBeGreaterThan(0);
  });

  it('every source file is reachable from a route (no unimported component is left)', () => {
    const importPattern = /(?:from\s+|import\s*\(\s*|require\s*\(\s*|import\s+)['"]([^'"]+)['"]/g;
    const resolveImport = (from: string, spec: string): string | null => {
      let base: string;
      if (spec.startsWith('@/')) base = join(SRC, spec.slice(2));
      else if (spec.startsWith('.')) base = join(APP, from, '..', spec);
      else return null;
      for (const candidate of [base, `${base}.ts`, `${base}.tsx`, `${base}.web.tsx`, `${base}.web.ts`, join(base, 'index.ts'), join(base, 'index.tsx')]) {
        if (existsSync(candidate) && !statSync(candidate).isDirectory()) return candidate.slice(APP.length + 1);
      }
      return null;
    };
    const importsOf = (rel: string): string[] => {
      const out: string[] = [];
      for (const match of read(rel).matchAll(importPattern)) {
        const target = resolveImport(rel, match[1]);
        if (!target) continue;
        out.push(target);
        const stem = target.replace(/\.tsx?$/, '');
        for (const ext of ['.web.tsx', '.web.ts']) if (existsSync(join(APP, `${stem}${ext}`))) out.push(`${stem}${ext}`);
      }
      return out;
    };
    const reached = new Set(SOURCE_FILES.filter((rel) => rel.startsWith('src/app/')));
    const queue = [...reached];
    while (queue.length > 0) {
      for (const next of importsOf(queue.pop() as string)) {
        if (!reached.has(next) && next !== TOKEN_FILE) {
          reached.add(next);
          queue.push(next);
        }
      }
    }
    // Imported by tests only, on purpose: the platform brand tokens and the two Epic 36 design-spine helpers; the declaration shim for the node test runner.
    const TEST_ONLY = new Set(['src/constants/brand.ts', 'src/lib/designSpine.testsupport.ts', 'src/lib/designSpineTypography.testsupport.ts', 'src/lib/test-node-shims.d.ts']);
    expect(SOURCE_FILES.filter((rel) => !reached.has(rel) && !TEST_ONLY.has(rel))).toEqual([]);
  });
});

describe('no orphan image (AC 3)', () => {
  const IMAGE = /\.(png|jpe?g|gif|webp|svg)$/i;
  const images = walk(join(APP, 'assets/images'))
    .map((path) => path.slice(APP.length + 1))
    .filter((rel) => IMAGE.test(rel))
    .sort();
  const refs = new Set<string>();
  const REF = /assets\/images\/([A-Za-z0-9_@./-]+\.(?:png|jpe?g|gif|webp|svg))/gi;
  for (const text of [read('app.json'), ...walk(SRC).filter((p) => /\.tsx?$/.test(p) && !/\.test\.tsx?$/.test(p)).map((p) => readFileSync(p, 'utf8'))]) {
    for (const match of text.matchAll(REF)) refs.add(match[1]);
  }
  /** `house@2x.png` and `house@3x.png` are loaded by the platform when `house.png` is required. */
  const keyOf = (rel: string) => rel.slice('assets/images/'.length).replace(/@[23]x(?=\.)/, '');

  it('scans a real set of images', () => {
    expect(images.length).toBeGreaterThan(30);
    expect(refs.size).toBeGreaterThan(10);
  });

  const orphansOf = (files: readonly string[]) => files.filter((rel) => !refs.has(keyOf(rel)));

  it('every file under assets/images is named by app.json, a require or an import', () => {
    expect(orphansOf(images)).toEqual([]);
  });

  it('every image of the iOS icon bundle is named by its icon.json', () => {
    const bundle = JSON.parse(read('assets/expo.icon/icon.json')) as unknown;
    const text = JSON.stringify(bundle);
    const assets = walk(join(APP, 'assets/expo.icon/Assets')).map((path) => path.split('/').pop() as string);
    expect(assets.length).toBeGreaterThan(0);
    expect(assets.filter((name) => !text.includes(name))).toEqual([]);
  });

  it('the check fails on an orphan (the same filter reports a stray copy and keeps the @2x of a used file)', () => {
    const stray = 'assets/images/tabIcons/house-stray.png';
    expect(orphansOf([...images, stray])).toEqual([stray]);
    expect(orphansOf(['assets/images/tabIcons/house@2x.png', `${stray.slice(0, -4)}@3x.png`])).toEqual([`${stray.slice(0, -4)}@3x.png`]);
  });
});

describe('the apps/mobile README is no longer the starter text', () => {
  it('names the app, the gates and the colour rule, and none of the starter lines', () => {
    const readme = read('README.md');
    expect(readme).toContain('GymOS member app');
    expect(readme).toContain('src/constants/tokens.ts');
    expect(readme).not.toMatch(/Welcome to your Expo app|create-expo-app|npm run reset-project/);
  });
});


describe('the dependencies are all used (AC 4)', () => {
  const pkg = JSON.parse(read('package.json')) as { dependencies: Record<string, string>; devDependencies: Record<string, string> };
  const declared = [...Object.keys(pkg.dependencies), ...Object.keys(pkg.devDependencies)].sort();

  /** Removed from package.json by Story 38.3 (and by 32.7 for the vector icons): no import and no plugin in this app. */
  const REMOVED_DEPENDENCIES = ['expo-symbols', '@expo/ui', 'react-native-gesture-handler', '@react-native-vector-icons/material-icons'] as const;
  /** The three of them that pnpm still installs next to expo-router (optional peers of the router; gesture handler is also a required peer of the router's
   * react-native-drawer-layout, so it stays natively linked: see below); metro.config.js blocks them so their JavaScript is not bundled. */
  const METRO_BLOCKED = ['expo-symbols', '@expo/ui', 'react-native-gesture-handler'] as const;

  /** Declared, imported by no file under src and named by no config, and kept on purpose: the reason is written next to the name. */
  const KEPT_WITHOUT_REFERENCE: Record<string, string> = {
    'expo-application': 'posthog-react-native reads it when present (an optional peer: app version and build on every event); expo-notifications also depends on it',
    'expo-dev-client': 'the development build of the owner review (eas.json development profile, developmentClient); its config plugin is applied by the package itself',
    'expo-linking': 'a required peer of expo-router',
    'react-native-screens': 'a dependency and peer of expo-router (the native stack)',
    'react-native-worklets': 'a required peer of react-native-reanimated 4',
    'react-native-web': 'the developer-only web target (expo start --web); see the 38.3 decision in docs/decisions.md',
    'react-dom': 'the same web target: react-native-web needs it',
    '@sentry/cli': 'sourcemap upload of the Sentry plugin at build time',
    '@types/react': 'the types of react for tsc',
    '@phosphor-icons/core': 'authoring time: scripts/icons/generate-icons.mjs reads its SVG files from node_modules and regenerates src/constants/iconPaths.ts',
    typescript: 'tsc (the typecheck script) and the source tests that read the source with it',
  };

  const referenceFiles = [
    ...walk(SRC).map((p) => p.slice(APP.length + 1)).filter((rel) => /\.tsx?$/.test(rel) && !/\.test\.tsx?$/.test(rel)),
    'app.json',
    'app.config.js',
    'metro.config.js',
    'eslint.config.js',
    'vitest.config.mjs',
    'tsconfig.json',
    ...walk(join(APP, 'scripts')).map((p) => p.slice(APP.length + 1)),
  ];
  const referenceText = referenceFiles.map(read).join('\n');
  const referenced = (name: string) => new RegExp(`['"]${name.replace(/[/.@]/g, '\\$&')}(?:/[^'"]*)?['"]`).test(referenceText);

  it('every declared dependency is imported or named by a config, or is on the kept list with its reason', () => {
    const unexplained = declared.filter((name) => !referenced(name) && !(name in KEPT_WITHOUT_REFERENCE) && !name.startsWith('@gymos/'));
    expect(unexplained, 'remove it with pnpm, or add it to KEPT_WITHOUT_REFERENCE with the reason').toEqual([]);
  });

  it('the kept list holds no stale entry: each is declared and still has no reference', () => {
    for (const name of Object.keys(KEPT_WITHOUT_REFERENCE)) {
      expect(declared, name).toContain(name);
      expect(referenced(name), `${name} is now referenced: take it off the kept list`).toBe(false);
    }
  });

  it('the removed dependencies stay out of package.json, and the router-peer ones stay blocked in Metro', () => {
    for (const name of REMOVED_DEPENDENCIES) expect(declared, name).not.toContain(name);
    // The block list of the config Metro really loads: the file's comments name the packages too, so reading its text proves nothing.
    const config = createRequire(import.meta.url)(join(APP, 'metro.config.js')) as { resolver: { blockList: RegExp | RegExp[] } };
    const blockList = [config.resolver.blockList].flat();
    const blocked = (path: string) => blockList.some((pattern) => pattern.test(path));
    for (const name of METRO_BLOCKED) {
      const folder = name.replace('/', '+');
      expect(blocked(`/repo/node_modules/.pnpm/${folder}@1.0.0/node_modules/${name}/lib/index.js`), name).toBe(true);
      expect(blocked(`C:\\repo\\node_modules\\${name.replace('/', '\\')}\\index.js`), `${name} (Windows separators)`).toBe(true);
    }
    for (const kept of ['expo-router/build/index.js', 'expo-glass-effect/build/index.js', 'react-native-reanimated/lib/module/index.js', 'react-native-drawer-layout/lib/module/index.js', '@expo/ui-helpers/index.js', 'expo-symbols-extra/index.js']) {
      expect(blocked(`/repo/node_modules/${kept}`), kept).toBe(false);
    }
  }, 120_000);

  it('gesture handler, no longer declared but still installed and natively linked, stays on the version the Expo SDK expects', () => {
    // react-native-drawer-layout (a dependency of expo-router) requires it as a peer, so pnpm installs it and React Native autolinking compiles it into both apps.
    // Nothing in package.json pins it any more, so the lockfile is checked against the SDK's own table.
    const lock = readFileSync(join(APP, '../../pnpm-lock.yaml'), 'utf8');
    const installed = [...new Set([...lock.matchAll(/^ {2}react-native-gesture-handler@(\d+\.\d+\.\d+)[(:]/gm)].map((match) => match[1]))];
    const expected = (createRequire(join(APP, 'package.json'))('expo/bundledNativeModules.json') as Record<string, string>)['react-native-gesture-handler'];
    expect(expected).toMatch(/^~\d+\.\d+\.\d+$/);
    expect(installed).toHaveLength(1);
    const [major, minor, patch] = installed[0].split('.').map(Number);
    const [wantMajor, wantMinor, wantPatch] = expected.slice(1).split('.').map(Number);
    expect([major, minor], `installed ${installed[0]}, the SDK expects ${expected}: declare it in package.json at that version`).toEqual([wantMajor, wantMinor]);
    expect(patch).toBeGreaterThanOrEqual(wantPatch);
  });

  it('every config plugin of app.json names a declared package', () => {
    const app = JSON.parse(read('app.json')) as { expo: { plugins: (string | [string, unknown])[] } };
    const names = app.expo.plugins.map((plugin) => (Array.isArray(plugin) ? plugin[0] : plugin));
    expect(names.length).toBeGreaterThan(8);
    expect(names.filter((name) => !declared.includes(name))).toEqual([]);
  });

  it('the kept expo-dev-client has its build profile', () => {
    expect(read('eas.json')).toMatch(/"developmentClient":\s*true/);
  });
});
