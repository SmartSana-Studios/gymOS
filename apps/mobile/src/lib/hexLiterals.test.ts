import { readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { Linter } from 'eslint';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

import { HEX_PATTERN, RGB_PATTERN, selectors } from '../../eslint/hex-rule.js';

// Story 32.2 (FR-252, UX-DR11): no hard-coded colour outside
// src/constants/tokens.ts. `eslint/hex-rule.js` fails the lint on a literal;
// `eslint/hex-allowlist.json` lists the files that still carry one. This test
// is the ratchet: a file outside the list with a literal fails, and so does a
// list entry with no literal left, so the list can only shrink (Story 38.3
// drives it to empty).

const MOBILE_ROOT = fileURLToPath(new URL('../..', import.meta.url));
const SRC = `${MOBILE_ROOT}/src`;
const TOKEN_FILE = 'src/constants/tokens.ts';

const allowlist: { files: string[] } = JSON.parse(
  readFileSync(`${MOBILE_ROOT}/eslint/hex-allowlist.json`, 'utf8'),
);

function sourceFiles(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const path = `${dir}/${name}`;
    if (statSync(path).isDirectory()) sourceFiles(path, out);
    else if (/\.(ts|tsx|js|jsx)$/.test(name)) out.push(path);
  }
  return out;
}

/** The files the lint rule applies to, relative to apps/mobile: src/** except
 * test files and the token file (the same set as eslint.config.js). */
const linted = sourceFiles(SRC)
  .map((path) => path.slice(MOBILE_ROOT.length + 1))
  .filter((rel) => !/\.test\.tsx?$/.test(rel) && rel !== TOKEN_FILE)
  .sort();

/** Number of string and template literals holding a hex colour or an rgb()
 * call, matched with the same patterns the lint selectors use. */
function literalCount(rel: string): number {
  const source = readFileSync(`${MOBILE_ROOT}/${rel}`, 'utf8');
  const tsx = rel.endsWith('x');
  const file = ts.createSourceFile(rel, source, ts.ScriptTarget.Latest, true, tsx ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  let count = 0;
  const visit = (node: ts.Node) => {
    let text: string | undefined;
    if (ts.isStringLiteral(node)) text = node.text;
    else if (
      ts.isNoSubstitutionTemplateLiteral(node) ||
      ts.isTemplateHead(node) ||
      ts.isTemplateMiddle(node) ||
      ts.isTemplateTail(node)
    ) {
      text = node.rawText ?? node.text;
    }
    if (text !== undefined && (HEX_PATTERN.test(text) || RGB_PATTERN.test(text))) count += 1;
    ts.forEachChild(node, visit);
  };
  visit(file);
  return count;
}

describe('hex-literal ratchet', () => {
  const counts = new Map(linted.map((rel) => [rel, literalCount(rel)] as const));

  it('scans a real set of files', () => {
    expect(linted.length).toBeGreaterThan(100);
    expect(linted).not.toContain(TOKEN_FILE);
  });

  it('no file outside the allowlist has a hex or rgba() literal', () => {
    const offenders = linted.filter((rel) => (counts.get(rel) ?? 0) > 0 && !allowlist.files.includes(rel));
    expect(offenders, 'use a token from src/constants/tokens.ts; do not extend the allowlist').toEqual([]);
  });

  it('every allowlist entry exists, is linted, and still has a literal (the list only shrinks)', () => {
    const stale = allowlist.files.filter((rel) => (counts.get(rel) ?? 0) === 0);
    expect(stale, 'delete these entries from eslint/hex-allowlist.json').toEqual([]);
  });

  it('the allowlist is sorted, has no duplicates, and never names a test file or the token file', () => {
    expect(allowlist.files).toEqual([...new Set(allowlist.files)].sort());
    expect(allowlist.files.filter((f) => /\.test\.tsx?$/.test(f) || f === TOKEN_FILE)).toEqual([]);
  });
});

describe('the rule itself fails on a hard-coded colour', () => {
  const linter = new Linter();
  const config = [
    {
      files: ['**/*.js'],
      languageOptions: { ecmaVersion: 2022 as const, sourceType: 'module' as const },
      rules: { 'no-restricted-syntax': ['error', ...selectors] as ['error', ...typeof selectors] },
    },
  ];
  const report = (code: string) => linter.verify(code, config, 'snippet.js').map((m) => m.message);

  it('is built from exactly two selectors', () => {
    expect(selectors).toHaveLength(2);
    for (const { message } of selectors) expect(message).toContain('src/constants/tokens.ts');
  });

  it('reports a hex colour and an rgba() colour', () => {
    expect(report("const c = '#FF00AA';")).toHaveLength(1);
    expect(report("const c = 'rgba(0,0,0,0.5)';")).toHaveLength(1);
  });

  it('reports 3, 4, 6 and 8 digit hex, rgb(), and template literals', () => {
    for (const code of [
      "const c = '#fff';",
      "const c = '#ffff';",
      "const c = '#ffffff';",
      "const c = '#ffffff80';",
      "const c = 'RGB(1,2,3)';",
      'const c = `border #ff00aa`;',
      'const c = `${x}#ff00aa`;',
    ]) {
      expect(report(code), code).toHaveLength(1);
    }
  });

  it('accepts a token reference and a "#" inside ordinary text', () => {
    for (const code of [
      'const c = theme.colors.background;',
      "const c = 'C# and F#';",
      "const c = 'issue #12 is open';",
      "const c = '#hashtag';",
      "const c = '&#123;';",
      "const c = '#12345';",
      "const c = 'argb(1)';",
    ]) {
      expect(report(code), code).toEqual([]);
    }
  });

  it('the pattern exports match what the selectors match', () => {
    expect(HEX_PATTERN.test('#FF00AA')).toBe(true);
    expect(HEX_PATTERN.test('#hashtag')).toBe(false);
    expect(RGB_PATTERN.test('rgba(0,0,0,0.5)')).toBe(true);
    expect(RGB_PATTERN.test('argb(1)')).toBe(false);
  });
});

// A source-reading check that the rule is wired into the config (the lint run
// itself is the real proof; this catches the wiring being deleted).
describe('eslint.config.js wiring', () => {
  it('applies the rule to src, exempts tests and the token file, and turns it off for the allowlist', () => {
    const source = readFileSync(`${MOBILE_ROOT}/eslint.config.js`, 'utf8');
    expect(source).toContain('hex-rule');
    expect(source).toContain('hex-allowlist.json');
    expect(source).toContain('src/**/*.test.{ts,tsx}');
    expect(source).toContain('src/constants/tokens.ts');
  });
});
