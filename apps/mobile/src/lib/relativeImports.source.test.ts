import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

// Epic 32 closure (2026-11-30): the first review-fix commit moved the design check page from src/app/dev to src/dev and left its
// `require('../../../assets/images/icon.png')` one level too deep. `tsc` does not resolve asset requires and a release export leaves the page out, so
// every check was green while the development bundle (Expo Go, a development build) failed to build at all. Every relative import and require in src must
// resolve to a file.

const SRC = fileURLToPath(new URL('..', import.meta.url));
const EXTENSIONS = ['', '.ts', '.tsx', '.js', '.jsx', '.json', '.mjs'];

function sourceFiles(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) sourceFiles(full, out);
    else if (/\.(ts|tsx|js|jsx)$/.test(name) && !/\.(test|d)\.(ts|tsx)$/.test(name) && !name.endsWith('.d.ts')) out.push(full);
  }
  return out;
}

function resolves(from: string, specifier: string): boolean {
  // Resolved as a URL against the importing file (the repo's Node typings have no path.resolve).
  const base = fileURLToPath(new URL(specifier, `file://${from}`));
  for (const ext of EXTENSIONS) if (existsSync(base + ext) && !statSync(base + ext).isDirectory()) return true;
  // A platform-specific file (animated-icon.ios.tsx) or a folder with an index counts.
  for (const platform of ['.ios', '.android', '.native', '.web']) for (const ext of ['.ts', '.tsx', '.js']) if (existsSync(base + platform + ext)) return true;
  return existsSync(base) && statSync(base).isDirectory() && ['index.ts', 'index.tsx', 'index.js'].some((index) => existsSync(join(base, index)));
}

describe('relative imports and requires resolve', () => {
  it('every `from "./x"`, `import("./x")` and `require("./x")` in src points at a file that exists', () => {
    const missing: string[] = [];
    for (const file of sourceFiles(SRC)) {
      const text = readFileSync(file, 'utf8');
      for (const match of text.matchAll(/(?:from\s+|import\s*\(\s*|require\s*\(\s*)['"](\.{1,2}\/[^'"]+)['"]/g)) {
        if (!resolves(file, match[1])) missing.push(`${file.slice(SRC.length)} -> ${match[1]}`);
      }
    }
    expect(missing).toEqual([]);
  });
});
