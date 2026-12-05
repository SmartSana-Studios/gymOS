import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// Story 32.7: the mobile Vitest has no renderer, so what a render test would pin on `Icon` is pinned on its source, and the swap is pinned on the tree:
// no Material Icons left anywhere, nothing drawn from a package root, no literal colour.

const SRC = fileURLToPath(new URL('../../', import.meta.url));

function strip(code: string): string {
  return code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
}

function read(relative: string): string {
  return strip(readFileSync(join(SRC, relative), 'utf8'));
}

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (/\.(ts|tsx)$/.test(entry) && !/\.test\.ts$/.test(entry)) out.push(full);
  }
  return out;
}

describe('Icon (components/ui/Icon.tsx)', () => {
  const icon = read('components/ui/Icon.tsx');

  it('is memoised, and draws one Svg and one Path from module constants', () => {
    expect(icon).toMatch(/export const Icon = memo\(IconBase\)/);
    expect(icon).toContain("from 'react-native-svg'");
    expect(icon).toContain('ICON_PATHS[name][weight]');
    expect(icon).toContain('iconFill(scheme, color, tint, highContrast)');
    expect(icon.match(/<Path /g)).toHaveLength(1);
  });

  it('builds no path string and allocates no array or object per render', () => {
    const body = icon.slice(icon.indexOf('function IconBase'));
    expect(body).not.toMatch(/\.map\(|\.join\(|\.replace\(|`[^`]*\$\{|new Array|useMemo|\bstyle=/);
    expect(icon).toMatch(/const HIDDEN = Object\.freeze\(/);
  });

  it('is hidden from assistive technology unless it has a label, and a label makes it an image', () => {
    expect(icon).toContain("accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants'");
    expect(icon).toMatch(/const a11y = accessibilityLabel \? undefined : HIDDEN/);
    expect(icon).toMatch(/accessibilityRole=\{accessibilityLabel \? 'image' : undefined\}/);
    expect(icon).toContain('accessibilityLabel={accessibilityLabel}');
  });

  it('defaults to Regular, medium, text-primary, and handles no reading direction', () => {
    expect(icon).toContain("size = 'md', weight = 'regular', color = 'text-primary'");
    expect(icon).not.toMatch(/I18nManager|isRTL|scaleX|transform/);
  });

  it('has no literal colour and no package-root or font import', () => {
    expect(icon).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(/);
    expect(icon).not.toMatch(/phosphor-react-native|@phosphor-icons|expo-font|vector-icons/);
  });
});

describe('the swap', () => {
  const files = walk(SRC);

  it('finds the source tree (guards the scan below)', () => {
    expect(files.length).toBeGreaterThan(100);
  });

  it('no file under src imports or names Material Icons', () => {
    const offenders = files.filter((file) => /material-icons|MaterialIcons|@react-native-vector-icons/i.test(readFileSync(file, 'utf8')));
    expect(offenders).toEqual([]);
  });

  it('no file imports the Phosphor package root or an icon package at runtime', () => {
    const offenders = files.filter((file) => /from ['"](phosphor-react-native|@phosphor-icons\/[a-z]+)['"]/.test(readFileSync(file, 'utf8')));
    expect(offenders).toEqual([]);
  });

  it('the app package no longer depends on the Material Icons package and keeps Phosphor core as a dev dependency only', () => {
    const pkg = readFileSync(join(SRC, '..', 'package.json'), 'utf8');
    expect(pkg).not.toContain('material-icons');
    expect(pkg).not.toContain('phosphor-react-native');
    const dependencies = pkg.slice(pkg.indexOf('"dependencies"'), pkg.indexOf('"devDependencies"'));
    expect(dependencies).not.toContain('@phosphor-icons/core');
    expect(pkg.slice(pkg.indexOf('"devDependencies"'))).toContain('"@phosphor-icons/core": "2.1.1"');
  });

  it('the tab bar is left for Story 34.1, and the Check In text glyphs became Phosphor icons in Story 34.8', () => {
    expect(read('components/app-tabs.tsx')).toContain('NativeTabs.Trigger.Icon');
    for (const file of ['CheckInOverlay', 'CheckInHeader', 'CheckInPermissionFace', 'ScannerViewfinder']) {
      expect(read(`components/checkin/${file}.tsx`), file).not.toMatch(/[✓⚠✕🔒]/u);
    }
  });
});
