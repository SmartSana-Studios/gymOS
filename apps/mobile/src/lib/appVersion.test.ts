import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeAll, describe, expect, it } from 'vitest';

import { shortVersion } from '@/lib/appVersion';

const MOBILE = fileURLToPath(new URL('../..', import.meta.url));
const ROOT = join(MOBILE, '..', '..');
const APPS = join(ROOT, 'apps');
const readJson = (path: string) => JSON.parse(readFileSync(path, 'utf8')) as Record<string, unknown>;

describe('shortVersion', () => {
  it.each([
    ['1.9.0', '1.9'],
    ['1.9', '1.9'],
    ['10.12.3', '10.12'],
    ['', ''],
    ['abc', ''],
    ['1', ''],
    [undefined, ''],
    [null, ''],
  ])('%j -> %j', (input, expected) => {
    expect(shortVersion(input)).toBe(expected);
  });
});

describe('one product version (Story 33.3)', () => {
  const rootVersion = readJson(join(ROOT, 'package.json')).version as string;
  let configVersion = '';
  beforeAll(async () => {
    const configPath = join(MOBILE, 'app.config.js');
    const loaded = (await import(/* @vite-ignore */ configPath)) as { default: { version: string } };
    configVersion = loaded.default.version;
  });

  it('the root package.json holds 1.9.1 and the store version is 1.9.1 (1.9 is already live in the stores)', () => {
    expect(rootVersion).toBe('1.9.1');
    expect(configVersion).toBe('1.9.1');
  });

  it('app.config.js version is the root version, whole; members still see it shortened to 1.9', () => {
    expect(configVersion).toBe(rootVersion);
    expect(shortVersion(configVersion)).toBe('1.9');
  });

  it('the mobile package version equals the root version (bump apps/mobile/package.json by hand when the root changes)', () => {
    expect(readJson(join(MOBILE, 'package.json')).version).toBe(rootVersion);
  });

  it('app.json carries no version, so app.config.js is the only source', () => {
    const expo = readJson(join(MOBILE, 'app.json')).expo as Record<string, unknown>;
    expect(expo).not.toHaveProperty('version');
  });

  it('build numbers stay with EAS: eas.json autoIncrement is on and no config sets one', () => {
    expect(readFileSync(join(MOBILE, 'eas.json'), 'utf8')).toContain('"autoIncrement": true');
    const config = readFileSync(join(MOBILE, 'app.config.js'), 'utf8');
    expect(config).not.toMatch(/buildNumber|versionCode/);
  });
});

describe('every app reads the one source, or is on the public list', () => {
  const READS = ['mobile', 'dashboard', 'super-admin'];
  const PUBLIC_NO_LABEL = ['landing'];
  const apps = readdirSync(APPS).filter((name) => statSync(join(APPS, name)).isDirectory());

  it('lists every app, so a fourth app must be added to one list', () => {
    expect([...apps].sort()).toEqual([...READS, ...PUBLIC_NO_LABEL].sort());
  });

  it.each(['dashboard', 'super-admin'])('%s next.config.ts reads the root version through lib/app-version', (app) => {
    const config = readFileSync(join(APPS, app, 'next.config.ts'), 'utf8');
    expect(config).toMatch(/NEXT_PUBLIC_APP_VERSION:\s*appVersion\(\)/);
    const lib = readFileSync(join(APPS, app, 'lib', 'app-version.ts'), 'utf8');
    expect(lib).toContain('"package.json"');
    expect(lib).toMatch(/join\(appDir, "\.\.", "\.\.", "package\.json"\)/);
  });

  it('mobile app.config.js stops the build when the root version cannot be read, instead of shipping an empty store version', () => {
    expect(readFileSync(join(MOBILE, 'app.config.js'), 'utf8')).toMatch(/if \(!version\) throw new Error\(/);
  });

  it('mobile app.config.js reads the root package.json', () => {
    expect(readFileSync(join(MOBILE, 'app.config.js'), 'utf8')).toContain("require('../../package.json')");
  });

  it('landing shows no label and never reads the variable', () => {
    const offenders: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        if (name === 'node_modules' || name === '.next') continue;
        const path = join(dir, name);
        if (statSync(path).isDirectory()) walk(path);
        else if (/\.(ts|tsx|js|jsx|mjs)$/.test(name) && /NEXT_PUBLIC_APP_VERSION|VersionLabel|app-version/.test(readFileSync(path, 'utf8'))) {
          offenders.push(path);
        }
      }
    };
    const landing = join(APPS, 'landing');
    expect(existsSync(landing)).toBe(true);
    walk(landing);
    expect(offenders).toEqual([]);
  });
});
