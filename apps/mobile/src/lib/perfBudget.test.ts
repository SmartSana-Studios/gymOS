import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import * as budget from '../../scripts/perf/budget.mjs';

// Story 32.1: the pure parts of the bundle measurement. The export itself (expo export) is exercised by `pnpm run perf:bundle`, not here.

type Bundle = {
  jsBytes: number;
  assetBytes: { total: number; byExtension: Record<string, number> };
  assetCount: number;
  fonts: string[];
};
type Verdict = { ok: boolean; growthBytes: number; maxGrowthBytes: number; largestGrowth: { name: string; bytes: number } | null };

const { sumByExtension, extractFontNames, buildBundleBlock, totalBytes, compareToBaseline, formatVerdict } = budget as {
  sumByExtension: (items: { ext: string; bytes: number }[]) => Record<string, number>;
  extractFontNames: (text: string) => string[];
  buildBundleBlock: (input: { jsFiles: { bytes: number }[]; assets: { ext: string; bytes: number }[]; fonts?: string[] }) => Bundle;
  totalBytes: (bundle: Bundle) => number;
  compareToBaseline: (fresh: Bundle, baseline: Bundle, max: number) => Verdict;
  formatVerdict: (verdict: Verdict) => string;
};

const BUDGET = 1_500_000;

const baseline = buildBundleBlock({
  jsFiles: [{ bytes: 9_000_000 }],
  assets: [
    { ext: 'png', bytes: 400_000 },
    { ext: 'ttf', bytes: 1_000_000 },
  ],
  fonts: ['A.ttf'],
});

/** The baseline with `extra` more bytes in one asset type. */
function grownBy(extra: number, ext = 'png'): Bundle {
  return buildBundleBlock({
    jsFiles: [{ bytes: 9_000_000 }],
    assets: [
      { ext: 'png', bytes: 400_000 + (ext === 'png' ? extra : 0) },
      { ext: 'ttf', bytes: 1_000_000 + (ext === 'ttf' ? extra : 0) },
    ],
    fonts: ['A.ttf'],
  });
}

// Epic 32 review: the planned deltas Story 38.6 adds up must not count one change twice.
describe('sumPlannedDeltas', () => {
  const entry = (over: Record<string, unknown>) => ({ id: 'a', story: '32.7', summable: true, measuredDelta: -100, ...over });

  it('adds only the summable entries and counts the unmeasured ones as pending', () => {
    const result = budget.sumPlannedDeltas([
      entry({ id: 'swap', measuredDelta: -388935 }),
      entry({ id: 'font', summable: false, breakdownOf: 'swap', measuredDelta: -356840 }),
      entry({ id: 'later', measuredDelta: null }),
      entry({ id: 'starter', measuredDelta: -336829 }),
    ]);
    expect(result).toEqual({ total: -725764, measured: 2, pending: 1, problems: [] });
  });

  it('reports a breakdown row with no parent, a parent that is itself a breakdown, a duplicate id and a missing flag', () => {
    expect(budget.sumPlannedDeltas([entry({ id: 'x', summable: false, breakdownOf: 'nowhere' })]).problems).toEqual(['x: breakdownOf must name an entry']);
    expect(
      budget.sumPlannedDeltas([entry({ id: 'p', summable: false, breakdownOf: 'q' }), entry({ id: 'q', summable: false, breakdownOf: 'p' })]).problems,
    ).toEqual(['p: breakdownOf must name a summable entry', 'q: breakdownOf must name a summable entry']);
    expect(budget.sumPlannedDeltas([entry({ id: 'd' }), entry({ id: 'd' })]).problems).toEqual(['duplicate id d']);
    expect(budget.sumPlannedDeltas([entry({ id: 'm', summable: undefined })]).problems).toEqual(['m: summable must be true or false']);
  });

  it('the recorded baseline.json is sound, nothing is left to measure and each change is counted once', () => {
    const baseline = JSON.parse(readFileSync(fileURLToPath(new URL('../../perf/baseline.json', import.meta.url)), 'utf8'));
    const result = budget.sumPlannedDeltas(baseline.plannedDeltas);
    expect(result.problems).toEqual([]);
    // 32.7 swap -388,935; 32.12 starter images -336,829; the review fix (design check page out of release) -170,755;
    // 38.3 unused dependencies (expo-symbols font and JS blocked from the bundle) -1,198,957.
    // Story 38.6 measured the rest: 34.1 tab icons +17,656, 34.2 splash +18,342, light-theme asset files 0.
    expect(result.total).toBe(-2059478);
    expect(result.measured).toBe(7);
    expect(result.pending).toBe(0);
    expect(baseline.plannedDeltas.filter((e: { measuredDelta: unknown }) => typeof e.measuredDelta !== 'number')).toEqual([]);
  });
});

describe('sumByExtension', () => {
  it('sums by extension, ignores case and a leading dot, sorts the keys', () => {
    expect(
      sumByExtension([
        { ext: 'png', bytes: 10 },
        { ext: '.PNG', bytes: 5 },
        { ext: 'ttf', bytes: 7 },
        { ext: '', bytes: 1 },
      ]),
    ).toEqual({ none: 1, png: 15, ttf: 7 });
    expect(Object.keys(sumByExtension([{ ext: 'ttf', bytes: 1 }, { ext: 'png', bytes: 1 }]))).toEqual(['png', 'ttf']);
  });

  it('is empty for no files', () => {
    expect(sumByExtension([])).toEqual({});
  });
});

describe('buildBundleBlock', () => {
  it('totals the JS and the assets', () => {
    expect(baseline.jsBytes).toBe(9_000_000);
    expect(baseline.assetBytes).toEqual({ total: 1_400_000, byExtension: { png: 400_000, ttf: 1_000_000 } });
    expect(baseline.assetCount).toBe(2);
    expect(totalBytes(baseline)).toBe(10_400_000);
  });
});

describe('extractFontNames', () => {
  it('reads font file names out of the export listing', () => {
    const text = [
      '../../node_modules/.pnpm/x/node_modules/@expo-google-fonts/barlow/600SemiBold/Barlow_600SemiBold.ttf (103KB)',
      '../../node_modules/.pnpm/y/node_modules/@expo-google-fonts/example/Example.ttf (357KB)',
      '../../node_modules/.pnpm/x/node_modules/@expo-google-fonts/barlow/600SemiBold/Barlow_600SemiBold.ttf (103KB)',
      'assets/images/splash-icon.png (332KB)',
    ].join('\n');
    expect(extractFontNames(text)).toEqual(['Barlow_600SemiBold.ttf', 'Example.ttf']);
  });
});

describe('compareToBaseline', () => {
  it('passes when nothing changed', () => {
    const verdict = compareToBaseline(baseline, baseline, BUDGET);
    expect(verdict).toMatchObject({ ok: true, growthBytes: 0, largestGrowth: null });
  });

  it('passes known-good input: growth of exactly the budget', () => {
    const verdict = compareToBaseline(grownBy(BUDGET), baseline, BUDGET);
    expect(verdict.growthBytes).toBe(BUDGET);
    expect(verdict.ok).toBe(true);
  });

  it('fails known-bad input: growth of the budget plus one byte', () => {
    const verdict = compareToBaseline(grownBy(BUDGET + 1), baseline, BUDGET);
    expect(verdict.growthBytes).toBe(BUDGET + 1);
    expect(verdict.ok).toBe(false);
  });

  it('passes when the bundle shrank', () => {
    const verdict = compareToBaseline(grownBy(-356_840, 'ttf'), baseline, BUDGET);
    expect(verdict).toMatchObject({ ok: true, growthBytes: -356_840, largestGrowth: null });
  });

  it('names the component that grew most', () => {
    const fresh = buildBundleBlock({
      jsFiles: [{ bytes: 9_100_000 }],
      assets: [
        { ext: 'png', bytes: 400_000 },
        { ext: 'ttf', bytes: 1_000_000 },
      ],
    });
    const verdict = compareToBaseline(fresh, baseline, BUDGET);
    expect(verdict.largestGrowth).toEqual({ name: 'js', bytes: 100_000 });
    const withSvg = buildBundleBlock({
      jsFiles: [{ bytes: 9_000_000 }],
      assets: [
        { ext: 'png', bytes: 400_000 },
        { ext: 'ttf', bytes: 1_000_000 },
        { ext: 'svg', bytes: 250_000 },
      ],
    });
    expect(compareToBaseline(withSvg, baseline, BUDGET).largestGrowth).toEqual({ name: 'assets.svg', bytes: 250_000 });
  });

  it('counts an extension that is new or gone', () => {
    const gone = buildBundleBlock({ jsFiles: [{ bytes: 9_000_000 }], assets: [{ ext: 'png', bytes: 400_000 }] });
    expect(compareToBaseline(gone, baseline, BUDGET).growthBytes).toBe(-1_000_000);
  });
});

describe('formatVerdict', () => {
  it('says PASS or FAIL and names the largest growth', () => {
    expect(formatVerdict(compareToBaseline(grownBy(BUDGET + 1), baseline, BUDGET))).toBe(
      'FAIL: JS + assets changed by +1,500,001 B against the allowed +1,500,000 B. Largest growth: assets.png +1,500,001 B.',
    );
    expect(formatVerdict(compareToBaseline(baseline, baseline, BUDGET))).toBe('PASS: JS + assets changed by +0 B against the allowed +1,500,000 B.');
  });
});

// Story 38.6 (carried from the Epic 32 review): the release bundle must not hold the dev-only design check page. The export is exercised by
// `pnpm run perf:bundle -- --check`; the rule that judges its bytes is pinned here.
describe('the design check page in an exported bundle', () => {
  // The app has no Node types (test-node-shims.d.ts), so the one Node class these cases need is typed here.
  type Bytes = { includes(text: string): boolean };
  const NodeBuffer = (globalThis as unknown as { Buffer: { from(input: string | number[]): Bytes; concat(parts: Bytes[]): Bytes } }).Buffer;
  const { DESIGN_CHECK_SENTINEL, BUNDLE_SEARCH_CONTROL, checkDevPageAbsent, formatDevPageVerdict } = budget as {
    DESIGN_CHECK_SENTINEL: string;
    BUNDLE_SEARCH_CONTROL: string;
    checkDevPageAbsent: (bytes: Bytes) => { ok: boolean; searchable: boolean; found: boolean };
    formatDevPageVerdict: (verdict: { ok: boolean; searchable: boolean; found: boolean }) => string;
  };
  /** Bytes around the strings, as a Hermes bundle stores them: no separators it can rely on. */
  const bundleWith = (...strings: string[]) => NodeBuffer.concat([NodeBuffer.from([0xc6, 0x1f, 0xbc, 0x03, 0x00]), ...strings.map((s) => NodeBuffer.from(s)), NodeBuffer.from([0x00, 0xff])]);

  it('passes a bundle that holds the control and not the sentinel', () => {
    const verdict = checkDevPageAbsent(bundleWith('other', BUNDLE_SEARCH_CONTROL));
    expect(verdict).toEqual({ ok: true, searchable: true, found: false });
    expect(formatDevPageVerdict(verdict)).toMatch(/^PASS: /);
  });

  it('fails a bundle that holds the sentinel, even packed against other strings', () => {
    const verdict = checkDevPageAbsent(bundleWith(BUNDLE_SEARCH_CONTROL, 'abc', DESIGN_CHECK_SENTINEL, 'def'));
    expect(verdict).toEqual({ ok: false, searchable: true, found: true });
    expect(formatDevPageVerdict(verdict)).toMatch(/^FAIL: the dev-only design check page is in the release bundle/);
  });

  it('fails, rather than passing on nothing, when the control string is not found', () => {
    const verdict = checkDevPageAbsent(bundleWith('other'));
    expect(verdict).toEqual({ ok: false, searchable: false, found: false });
    expect(formatDevPageVerdict(verdict)).toMatch(/proves nothing/);
  });

  const src = fileURLToPath(new URL('..', import.meta.url));
  const files = (dir: string, out: string[] = []): string[] => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) files(full, out);
      else if (!/\.test\.tsx?$/.test(name)) out.push(full);
    }
    return out;
  };

  it('the sentinel is in the design check page and in no other source file, and the page draws it', () => {
    const holders = files(src).filter((file) => readFileSync(file, 'utf8').includes(DESIGN_CHECK_SENTINEL)).map((file) => file.slice(src.length).replace(/^\//, ''));
    expect(holders).toEqual(['dev/DesignCheck.tsx']);
    const page = readFileSync(join(src, 'dev/DesignCheck.tsx'), 'utf8');
    expect(page).toContain(`export const RELEASE_SENTINEL = '${DESIGN_CHECK_SENTINEL}';`);
    expect(page).toMatch(/<Text[^>]*>\s*\{RELEASE_SENTINEL\}\s*<\/Text>/);
  });

  it('the control string is a real key of the shipped app', () => {
    expect(readFileSync(join(src, 'lib/themePreference.ts'), 'utf8')).toContain(`'${BUNDLE_SEARCH_CONTROL}'`);
  });

  it('--check fails on the page as well as on the size', () => {
    const script = readFileSync(fileURLToPath(new URL('../../scripts/perf/measure-bundle.mjs', import.meta.url)), 'utf8');
    expect(script).toContain('checkDevPageAbsent(readFileSync(join(outDir, metadata.bundle)))');
    expect(script).toContain('process.exit(verdict.ok && devPage.ok ? 0 : 1);');
  });
});
