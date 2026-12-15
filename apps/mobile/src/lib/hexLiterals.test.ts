import { readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { Linter } from 'eslint';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

import { COMPOSITE_KEY_PATTERN, NAMED_COLOURS, HEX_NUMBER_PATTERN, HEX_PATTERN, NAMED_PATTERN, NAMED_WORD_PATTERN, PLATFORM_COLOR_PATTERN, RGB_PATTERN, selectors, selectorsForFixtures } from '../../eslint/hex-rule.js';

// Story 32.2 (FR-252, UX-DR11): no hard-coded colour outside
// src/constants/tokens.ts. `eslint/hex-rule.js` fails the lint on a literal;
// `eslint/hex-allowlist.json` lists the files that still carry one. This test
// is the ratchet: a file outside the list with a literal fails, and so does a
// list entry whose count of literals is not the real one, so the list can only
// shrink. Story 38.3 emptied it and widened what counts as a colour literal: a
// named colour, hsl() and the other colour functions, a 0x colour number and
// PlatformColor, besides a hex string and rgb(). The list holds counts of
// literals per file, not just file names.

const MOBILE_ROOT = fileURLToPath(new URL('../..', import.meta.url));
const SRC = `${MOBILE_ROOT}/src`;
const TOKEN_FILE = 'src/constants/tokens.ts';

const allowlist: { files: string[]; counts: Record<string, number> } = JSON.parse(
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

/** The one file that may hold 0x colour numbers and the names "grey" and "red": the ten accent test inputs, which `accent.test.ts` pins (see eslint.config.js). */
const FIXTURE_FILE = 'src/lib/accentFixtures.ts';

/** Number of literals that are a colour: string and template literals holding a hex colour, a colour function or a named colour, numbers written as 0x colours,
 * and PlatformColor / DynamicColorIOS names, matched with the same patterns the lint selectors use (the fixtures file is held to the selectors it is held to). */
function literalCount(rel: string, source = readFileSync(`${MOBILE_ROOT}/${rel}`, 'utf8')): number {
  const tsx = rel.endsWith('x');
  const file = ts.createSourceFile(rel, source, ts.ScriptTarget.Latest, true, tsx ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  let count = 0;
  const visit = (node: ts.Node) => {
    let text: string | undefined;
    if (ts.isNumericLiteral(node) && HEX_NUMBER_PATTERN.test(node.getText(file)) && rel !== FIXTURE_FILE) count += 1;
    if (ts.isIdentifier(node) && PLATFORM_COLOR_PATTERN.test(node.text)) count += 1;
    else if (ts.isStringLiteral(node) && NAMED_PATTERN.test(node.text) && rel !== FIXTURE_FILE) count += 1;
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
    // A named colour inside a composite style value (a whole-string name is already counted above).
    const owner = ts.isTemplateHead(node) ? node.parent.parent : ts.isTemplateMiddle(node) || ts.isTemplateTail(node) ? node.parent.parent.parent : node.parent;
    if (text !== undefined && rel !== FIXTURE_FILE && !NAMED_PATTERN.test(text) && NAMED_WORD_PATTERN.test(text) && ts.isPropertyAssignment(owner) && COMPOSITE_KEY_PATTERN.test(owner.name.getText(file))) count += 1;
    ts.forEachChild(node, visit);
  };
  visit(file);
  return count;
}

const literalCountOf = (code: string, rel = 'src/lib/probe.ts') => literalCount(rel, code);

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

  it('the allowlist counts literals: each entry has a count and it is the real number (it can only go down)', () => {
    expect(Object.keys(allowlist.counts).sort()).toEqual([...allowlist.files].sort());
    const wrong = allowlist.files.filter((rel) => allowlist.counts[rel] !== counts.get(rel));
    expect(wrong, 'set each count in eslint/hex-allowlist.json to the real number of literals, lower than before').toEqual([]);
  });

  it('the counter counts literals, not files, and every form', () => {
    expect(literalCountOf("const a = '#FF00AA'; const b = '#fff'; const c = 'ok';")).toBe(2);
    expect(literalCountOf("const a = 'rgba(0,0,0,1)'; const b = 'hsl(1 2% 3%)';")).toBe(2);
    expect(literalCountOf("const a = 'white'; const b = 'transparent'; const c = 'Peru';")).toBe(1);
    expect(literalCountOf("const a = 0xE0971F; const b = 0xff;")).toBe(1);
    expect(literalCountOf("import { PlatformColor } from 'react-native'; const a = PlatformColor('x');")).toBe(2);
    expect(literalCountOf("const s = { boxShadow: '0 2px 4px black', filter: `drop-shadow(0 0 2px red)`, note: 'the black belt' };")).toBe(2);
    expect(literalCountOf("const s = { boxShadow: `${x}px 2px navy`, textShadow: `0 0 ${y}px gold` };")).toBe(2);
    expect(literalCountOf("import * as ReactNative from 'react-native'; const a = ReactNative.PlatformColor('x');")).toBe(1);
    expect(literalCountOf("const a = 0xE0971F; const b = 'red';", FIXTURE_FILE)).toBe(0);
    expect(literalCountOf("const a = '#FF00AA';", FIXTURE_FILE)).toBe(1);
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

  it('is built from exactly five selectors (hex, colour functions, named colours, the native colour API, 0x numbers)', () => {
    expect(selectors).toHaveLength(5);
    expect(selectorsForFixtures).toHaveLength(3);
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

  it('reports hsl() and the other colour functions, named colours, 0x numbers and PlatformColor (Story 38.3)', () => {
    for (const code of [
      "const c = 'hsl(10 20% 30%)';",
      "const c = 'HSLA(10, 20%, 30%, 1)';",
      "const c = 'oklch(0.5 0.1 200)';",
      "const c = 'white';",
      "const c = 'rebeccapurple';",
      'const c = `red`;',
      'const c = 0xE0971F;',
      'const c = 0xFF00AA80;',
      "const c = PlatformColor('label');",
      "const c = DynamicColorIOS({ light: 'x', dark: 'y' });",
      "import { PlatformColor } from 'react-native';",
    ]) {
      expect(report(code).length, code).toBeGreaterThan(0);
    }
  });

  it('reports a named colour inside a composite style value and a colour read through a namespace (Epic 38 review)', () => {
    for (const code of [
      "const s = { boxShadow: '0 2px 4px black' };",
      "const s = { textShadow: '1px 1px navy, 0 0 2px transparent' };",
      "const s = { filter: 'drop-shadow(0 0 2px red)' };",
      "const s = { experimental_backgroundImage: 'linear-gradient(white, transparent)' };",
      "const s = { border: '1px solid gold' };",
      'const s = { boxShadow: `${x}px 2px black` };',
      "const c = ReactNative.PlatformColor('label');",
      "const c = ReactNative['DynamicColorIOS']({});",
      'const f = ReactNative.PlatformColor;',
    ]) {
      expect(report(code), code).toHaveLength(1);
    }
    for (const code of [
      "const s = { boxShadow: '0 2px 4px transparent' };",
      "const s = { title: 'the black belt' };",
      "const s = { filter: 'status=eq.flagged' };",
      'const s = { boxShadow: look.boxShadow };',
      'const c = theme.colors.background;',
    ]) {
      expect(report(code), code).toEqual([]);
    }
  });

  it('lets the fixtures file keep its 0x numbers and its names "grey" and "red", and nothing else', () => {
    const fixtures = [
      {
        files: ['**/*.js'],
        languageOptions: { ecmaVersion: 2022 as const, sourceType: 'module' as const },
        rules: { 'no-restricted-syntax': ['error', ...selectorsForFixtures] as ['error', ...typeof selectorsForFixtures] },
      },
    ];
    const reportFixtures = (code: string) => linter.verify(code, fixtures, 'snippet.js').length;
    expect(reportFixtures("const f = { name: 'red', rgb: 0xd32f2f };")).toBe(0);
    expect(reportFixtures("const c = '#FF00AA';")).toBe(1);
    expect(reportFixtures("const c = 'rgba(0,0,0,1)';")).toBe(1);
    expect(reportFixtures("const c = PlatformColor('x');")).toBe(1);
  });

  it('accepts transparent, a country name, a word that contains a colour name and a short 0x number', () => {
    for (const code of ["const c = 'transparent';", "const c = 'Peru';", "const c = 'tan lines';", "const c = 'greyhound';", 'const c = 0xff;', 'const c = 0x1F600;']) {
      expect(report(code), code).toEqual([]);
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
    expect(NAMED_PATTERN.test('white')).toBe(true);
    expect(NAMED_PATTERN.test('transparent')).toBe(false);
    expect(HEX_NUMBER_PATTERN.test('0xE0971F')).toBe(true);
    expect(HEX_NUMBER_PATTERN.test('0xff')).toBe(false);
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

describe('the named-colour list is the whole CSS keyword set (38 review, 2026-12-15)', () => {
  it('holds 148 distinct lower-case names, the CSS colour keywords, and not transparent', () => {
    expect(NAMED_COLOURS).toHaveLength(148);
    expect(new Set(NAMED_COLOURS).size).toBe(148);
    for (const name of NAMED_COLOURS) expect(name).toMatch(/^[a-z]+$/);
    expect(NAMED_COLOURS).not.toContain('transparent');
    for (const sample of ['black', 'white', 'rebeccapurple', 'mediumvioletred', 'darkslategrey', 'lightgoldenrodyellow', 'whitesmoke', 'yellowgreen']) expect(NAMED_COLOURS).toContain(sample);
  });
});
