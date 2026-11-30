import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// Story 33.2: the mobile Vitest has no renderer, so the rule "a decimal field reads a comma" is pinned on the source (gates reach their consumers).
// Every file with a `keyboardType="decimal-pad"` field imports `decimalForSchema` and never turns field text into a number with a bare `Number(`; the Progress
// screen prints no measurement through `toFixed(` or a `} kg` / `} cm` template. `src/dev/` (the design check page, whose decimal field is a visual
// sample that saves nothing) is the one place excluded.

const SRC = fileURLToPath(new URL('..', import.meta.url));

function stripComments(code: string): string {
  return code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
}

function sourceFiles(dir: string): string[] {
  const found: string[] = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) found.push(...sourceFiles(path));
    else if (/\.(ts|tsx)$/.test(name) && !/\.test\.(ts|tsx)$/.test(name)) found.push(path);
  }
  return found;
}

function rel(path: string): string {
  return path.slice(SRC.length).split('\\').join('/').replace(/^\//, '');
}

const DECIMAL_FIELD = /keyboardType\s*=\s*["']decimal-pad["']/g;

const decimalFiles = sourceFiles(SRC)
  .filter((path) => !rel(path).startsWith('dev/'))
  .map((path) => ({ file: rel(path), code: stripComments(readFileSync(path, 'utf8')) }))
  .filter(({ code }) => /keyboardType\s*=\s*["']decimal-pad["']/.test(code));

describe('decimal fields read a comma (Story 33.2)', () => {
  it('finds the three decimal-pad fields in the two files that have them today', () => {
    expect(decimalFiles.map(({ file }) => file).sort()).toEqual(['app/onboarding/body-profile.tsx', 'components/LogEntrySheet.tsx']);
    const fields = decimalFiles.reduce((total, { code }) => total + (code.match(DECIMAL_FIELD) ?? []).length, 0);
    expect(fields).toBe(3);
  });

  it.each(decimalFiles.map(({ file, code }) => [file, code] as const))('%s imports decimalForSchema and has no bare Number( on field text', (_file, code) => {
    expect(code).toMatch(/import\s*\{[^}]*\bdecimalForSchema\b[^}]*\}\s*from\s*['"]@\/lib\/decimalInput['"]/);
    expect(code).toMatch(/\bdecimalForSchema\(/);
    expect(code).not.toMatch(/(?<![\w.])Number\s*\(/);
    expect(code).not.toMatch(/\bparseFloat\s*\(|\bparseInt\s*\(/);
  });

  it('Progress prints every measurement through lib/progressFormat, with the app language at every call: no toFixed, no kg or cm template', () => {
    const code = stripComments(readFileSync(join(SRC, 'app/progress/index.tsx'), 'utf8'));
    expect(code).toMatch(/import\s*\{[^}]*\bformatDelta\b[^}]*\bformatMeasurement\b[^}]*\}\s*from\s*['"]@\/lib\/progressFormat['"]/);
    expect(code).not.toContain('toFixed(');
    expect(code).not.toMatch(/\}\s*kg/);
    expect(code).not.toMatch(/\}\s*cm/);
    // The language is the last argument of every call (progressFormat.test.ts proves what each language prints; this proves the screen passes one).
    const calls = [...code.matchAll(/\bformat(?:Delta|Measurement)\(([^()]*(?:\([^()]*\)[^()]*)*)\)/g)];
    expect(calls.length).toBeGreaterThanOrEqual(5);
    for (const call of calls) expect(call[1], call[0]).toMatch(/,\s*i18n\.language\s*$/);
  });

  it('Progress entries and the photo detail screen show no measurement value, so they need no conversion', () => {
    for (const file of ['app/progress/entries.tsx', 'app/progress/photo/[id].tsx']) {
      // No try/catch: a renamed file must fail this test, not pass it by being skipped.
      const code = stripComments(readFileSync(join(SRC, file), 'utf8'));
      expect(code).not.toMatch(/toFixed\(|\}\s*(?:kg|cm)\b/);
    }
  });
});
