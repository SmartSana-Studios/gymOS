import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import ts from 'typescript';
import { describe, expect, it } from 'vitest';

import { createAccentResolver, type AccentCompute } from '@/lib/accent';

// Story 38.6 (UX-DR190, SM-C2): the per-screen performance guards that a source read can show and that earlier stories built. This test does NOT measure speed
// and passing it says nothing about how fast a screen is: that is the owner's measurement on the reference phone (perf/README.md).
//
// Not pinned, because the code does not have it (findings in docs/decisions.md, Story 38.6): "one shared skeleton opacity value per screen" (the code has one
// per SkeletonGroup, and some screens draw more than one group at once) and a "24 h branding cache" (the branding is cached in memory for the app session).

const APP = fileURLToPath(new URL('../..', import.meta.url)).replace(/[\\/]$/, '');
const SRC = join(APP, 'src');

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, out);
    else out.push(path);
  }
  return out;
}

/** Every source file under src except tests, as a path under src. */
const SOURCE_FILES = walk(SRC)
  .map((path) => path.slice(SRC.length + 1))
  .filter((rel) => /\.tsx?$/.test(rel) && !/\.test\.tsx?$/.test(rel))
  .sort();

/** A file's code without its comments, read with the TypeScript parser so a comment can neither satisfy a pin nor hide code from it. */
function code(rel: string): string {
  const text = readFileSync(join(SRC, rel), 'utf8');
  const file = ts.createSourceFile(rel, text, ts.ScriptTarget.Latest, true, rel.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  return ts.createPrinter({ removeComments: true }).printFile(file);
}

const CODE = new Map(SOURCE_FILES.map((rel) => [rel, code(rel)]));
const of = (rel: string) => {
  const found = CODE.get(rel);
  if (found === undefined) throw new Error(`no source file ${rel}`);
  return found;
};
const filesWith = (pattern: RegExp) => SOURCE_FILES.filter((rel) => pattern.test(of(rel)));
const count = (text: string, pattern: RegExp) => [...text.matchAll(pattern)].length;

describe('tab icons are small template images, not a font', () => {
  const manifest = JSON.parse(readFileSync(join(APP, 'package.json'), 'utf8')) as { dependencies: Record<string, string>; devDependencies: Record<string, string> };

  it('package.json has no @react-native-vector-icons dependency, and no other icon font package', () => {
    const names = [...Object.keys(manifest.dependencies), ...Object.keys(manifest.devDependencies)];
    expect(names.filter((name) => name.startsWith('@react-native-vector-icons/') || name === '@expo/vector-icons' || name === 'react-native-vector-icons')).toEqual([]);
    expect(filesWith(/from ['"](?:@react-native-vector-icons\/|@expo\/vector-icons|react-native-vector-icons)/)).toEqual([]);
  });

  const TABS = ['house', 'scan', 'calendar-blank', 'flame', 'user'];
  const IMAGES = TABS.flatMap((tab) => [tab, `${tab}-fill`]);
  const DIR = join(APP, 'assets', 'images', 'tabIcons');

  /** Width and height from a PNG's IHDR chunk. */
  function pngSize(path: string): [number, number] {
    const bytes = readFileSync(path);
    expect(bytes.subarray(12, 16).toString('latin1')).toBe('IHDR');
    return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
  }

  it('the five template pairs exist at 1x, 2x and 3x of 24 pt, and the folder holds nothing else', () => {
    const expected = IMAGES.flatMap((name) => [`${name}.png`, `${name}@2x.png`, `${name}@3x.png`]).sort();
    expect(readdirSync(DIR).sort()).toEqual(expected);
    for (const name of IMAGES) {
      for (const [suffix, pixels] of [['', 24], ['@2x', 48], ['@3x', 72]] as const) {
        const path = join(DIR, `${name}${suffix}.png`);
        expect(existsSync(path), path).toBe(true);
        expect(pngSize(path), path).toEqual([pixels, pixels]);
      }
    }
  });

  it('the native tab bar draws each tab from its pair, in template rendering, with no font or vector icon', () => {
    const tabs = of('components/app-tabs.tsx');
    expect(count(tabs, /<NativeTabs\.Trigger\.Icon\b/g)).toBe(TABS.length);
    expect(count(tabs, /renderingMode="template"/g)).toBe(TABS.length);
    for (const tab of TABS) {
      expect(tabs).toMatch(new RegExp(`default: require\\(['"]@/assets/images/tabIcons/${tab}\\.png['"]\\),\\s*selected: require\\(['"]@/assets/images/tabIcons/${tab}-fill\\.png['"]\\)`));
    }
    expect(tabs).not.toMatch(/VectorIcon|\bsf=|\bmd=|\bfontFamily\b/);
  });
});

describe('the gym accent is adjusted through the cached branding path', () => {
  it('only lib/accent.ts names the adjusting maths, so no component or hook can run it', () => {
    expect(filesWith(/\badjustAccent\b/)).toEqual(['lib/accent.ts']);
    expect(of('lib/accent.ts')).toMatch(/export const resolveAccent = createAccentResolver\(\);/);
  });

  it('the memoised resolver is called only from the accent hook, the Button override, the share image style and the dev page', () => {
    expect(filesWith(/\bresolveAccent\(/)).toEqual(['components/ui/Button.tsx', 'dev/DesignCheck.tsx', 'hooks/use-gym-accent-color.tsx', 'lib/shareImageStyle.ts']);
    expect(filesWith(/\bcreateAccentResolver\(/)).toEqual(['lib/accent.ts']);
  });

  it('no screen or component passes Button an accent of its own, so its override branch never runs in the shipped app', () => {
    expect(SOURCE_FILES.filter((rel) => (rel.startsWith('app/') || rel.startsWith('components/')) && /\baccentColor=/.test(of(rel)))).toEqual([]);
    expect(of('components/ui/Button.tsx')).toMatch(/accentColor === undefined \? gymAccent : resolveAccent\(accentColor, scheme\)/);
  });

  it('useAccent reads the branding context, and the context is fed from the one keyed branding cache', () => {
    const hook = of('hooks/use-gym-accent-color.tsx');
    expect(hook).toMatch(/return resolveAccent\(useContext\(GymBrandingContext\)\.hex, useScheme\(\)\);/);
    expect(hook).toMatch(/^const gymAccentCache = createGymAccentCache\(fetchGymBranding\);$/m);
    expect(filesWith(/\bcreateGymAccentCache\(/)).toEqual(['hooks/use-gym-accent-color.tsx', 'lib/gymAccentCache.ts']);
  });

  it('the resolver runs the maths once per gym colour per theme, however often it is asked', () => {
    const seen: string[] = [];
    const resolve = createAccentResolver((hex, scheme) => {
      seen.push(`${hex} ${scheme}`);
      const fill = '#000000';
      return { fill, text: fill, onAccent: fill } as ReturnType<AccentCompute>;
    });
    const gym = '#3355AA';
    for (let render = 0; render < 20; render += 1) {
      resolve(gym, 'dark');
      resolve(gym, 'light');
    }
    expect(seen).toHaveLength(2);
    expect(resolve(gym, 'dark')).toBe(resolve(gym, 'dark'));
  });
});

describe('the skeleton pulse is one shared native-driver value per group', () => {
  const skeleton = of('components/ui/Skeleton.tsx');

  it('the group owns the only animated value and the only timing, on the native driver, and it is finite', () => {
    expect(count(skeleton, /new Animated\.Value\(/g)).toBe(1);
    expect(count(skeleton, /Animated\.timing\(/g)).toBe(1);
    expect(count(skeleton, /useNativeDriver: true/g)).toBe(1);
    expect(skeleton).not.toMatch(/useNativeDriver: false|Animated\.loop|setInterval|requestAnimationFrame/);
    const block = skeleton.slice(skeleton.indexOf('function SkeletonBase'));
    expect(block).toContain('useContext(SkeletonContext)');
    expect(block).not.toMatch(/Animated\.Value|Animated\.timing|\.interpolate\(/);
  });

  it('no screen skeleton animates on its own: each draws the shared blocks', () => {
    const skeletons = SOURCE_FILES.filter((rel) => /Skeleton\.tsx$/.test(rel) && rel !== 'components/ui/Skeleton.tsx');
    expect(skeletons.length).toBeGreaterThanOrEqual(10);
    for (const rel of skeletons) {
      expect(of(rel), rel).toMatch(/from ['"]@\/components\/ui\/Skeleton['"]/);
      expect(of(rel), rel).not.toMatch(/\bAnimated\b|react-native-reanimated/);
    }
  });
});

describe('the count-up runs once per first appearance, on one numeral text node', () => {
  const hook = of('hooks/use-count-up.ts');

  it('the hook remembers the run it played and drives the text on the UI thread, with no React state per frame', () => {
    expect(hook).toMatch(/const playedFor = useRef<string \| number \| null>\(null\);/);
    expect(hook).toMatch(/countUpStep\(playedFor\.current, runKey, reduceMotion\)/);
    expect(hook).toMatch(/if \(step\.action === ['"]skip['"]\)\s*return;/);
    expect(hook).toMatch(/useAnimatedProps\(/);
    expect(hook).not.toMatch(/useState|setInterval|setTimeout|requestAnimationFrame|runOnJS/);
  });

  it('only the shared numeral and the dev page use the hook, and the numeral is one animated text node', () => {
    expect(filesWith(/\buseCountUp\(/)).toEqual(['components/CountUpNumeral.tsx', 'dev/DesignCheck.tsx', 'hooks/use-count-up.ts']);
    expect(count(of('components/CountUpNumeral.tsx'), /<AnimatedCountInput\b/g)).toBe(1);
  });

  it('the shipped app counts up in six places, none of which passes a key that would replay it', () => {
    const users = filesWith(/<CountUpNumeral\b/);
    expect(users).toEqual([
      'app/celebration/[milestoneId].tsx',
      'components/StreakHero.tsx',
      'components/history/HistoryHero.tsx',
      'components/home/HomeHero.tsx',
      'components/notifications/NotificationsHero.tsx',
      'components/progress/ProgressEntriesHero.tsx',
    ]);
    for (const rel of users) {
      for (const element of of(rel).match(/<CountUpNumeral\b[^>]*>/g) ?? []) expect(element, rel).not.toContain('runKey');
    }
  });
});
