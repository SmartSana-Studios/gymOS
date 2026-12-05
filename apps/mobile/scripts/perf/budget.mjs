// Story 32.1: the pure parts of the bundle measurement (NFR-032). No file system, no process: measure-bundle.mjs reads the export and hands plain data in,
// src/lib/perfBudget.test.ts pins the rules. Sizes are decimal bytes everywhere (1.5 MB = 1,500,000).

/** Lower-case extension without the dot; '' becomes 'none'. */
export function normalizeExt(ext) {
  const e = String(ext ?? '').replace(/^\./, '').toLowerCase();
  return e === '' ? 'none' : e;
}

/** Sum `[{ ext, bytes }]` by extension. Keys come back sorted so the output is stable. */
export function sumByExtension(items) {
  const sums = {};
  for (const { ext, bytes } of items) {
    const key = normalizeExt(ext);
    sums[key] = (sums[key] ?? 0) + bytes;
  }
  return Object.fromEntries(Object.entries(sums).sort(([a], [b]) => a.localeCompare(b)));
}

/** Font file names (`Foo.ttf`) from the text `expo export` prints, deduplicated and sorted. */
export function extractFontNames(exportOutput) {
  const names = new Set();
  for (const match of String(exportOutput).matchAll(/([^/\\\s]+\.(?:ttf|otf))\s*\(/gi)) names.add(match[1]);
  return [...names].sort((a, b) => a.localeCompare(b));
}

/**
 * The `bundle` block of baseline.json.
 * @param {{ jsFiles: { bytes: number }[], assets: { ext: string, bytes: number }[], fonts?: string[] }} input
 */
export function buildBundleBlock({ jsFiles, assets, fonts = [] }) {
  const byExtension = sumByExtension(assets);
  const assetTotal = Object.values(byExtension).reduce((a, b) => a + b, 0);
  return {
    jsBytes: jsFiles.reduce((a, f) => a + f.bytes, 0),
    assetBytes: { total: assetTotal, byExtension },
    assetCount: assets.length,
    fonts: [...fonts],
  };
}

/** JS bytes plus asset bytes: what the check compares. It is not the installed size, which the owner reads on a device. */
export function totalBytes(bundle) {
  return bundle.jsBytes + bundle.assetBytes.total;
}

/**
 * Story 38.6 adds up the planned deltas. Only entries with `summable: true` count; an entry with `summable: false` is a breakdown of the entry named in
 * `breakdownOf` and never counts, or the same bytes would be added twice (Epic 32 review: the 32.7 swap was listed three times).
 * Returns the total of the measured summable entries, how many are still to be measured, and what is wrong with the list (an empty array when it is sound).
 */
export function sumPlannedDeltas(entries) {
  const problems = [];
  const ids = new Map();
  for (const entry of entries) {
    if (typeof entry.id !== 'string' || entry.id === '') problems.push(`an entry for story ${entry.story} has no id`);
    else if (ids.has(entry.id)) problems.push(`duplicate id ${entry.id}`);
    else ids.set(entry.id, entry);
    if (typeof entry.summable !== 'boolean') problems.push(`${entry.id}: summable must be true or false`);
  }
  let total = 0;
  let measured = 0;
  let pending = 0;
  for (const entry of entries) {
    if (entry.summable === false) {
      const parent = ids.get(entry.breakdownOf);
      if (!parent) problems.push(`${entry.id}: breakdownOf must name an entry`);
      else if (parent.summable !== true) problems.push(`${entry.id}: breakdownOf must name a summable entry`);
      continue;
    }
    if (entry.summable !== true) continue;
    if (typeof entry.measuredDelta === 'number') {
      total += entry.measuredDelta;
      measured += 1;
    } else pending += 1;
  }
  return { total, measured, pending, problems };
}

/**
 * Compare a fresh bundle block with the recorded one.
 * Fails when the total grew by MORE than the budget; growth of exactly the budget passes.
 * `largestGrowth` names the component that grew most (JS or one asset extension), or null when nothing grew.
 */
export function compareToBaseline(fresh, baseline, maxGrowthBytes) {
  const growthBytes = totalBytes(fresh) - totalBytes(baseline);
  const parts = new Map([['js', fresh.jsBytes - baseline.jsBytes]]);
  const exts = new Set([...Object.keys(fresh.assetBytes.byExtension), ...Object.keys(baseline.assetBytes.byExtension)]);
  for (const ext of exts) {
    parts.set(`assets.${ext}`, (fresh.assetBytes.byExtension[ext] ?? 0) - (baseline.assetBytes.byExtension[ext] ?? 0));
  }
  let largestGrowth = null;
  for (const [name, bytes] of parts) {
    if (bytes > 0 && (largestGrowth === null || bytes > largestGrowth.bytes)) largestGrowth = { name, bytes };
  }
  return { ok: growthBytes <= maxGrowthBytes, growthBytes, maxGrowthBytes, largestGrowth };
}

/**
 * Story 38.6 (carried from the Epic 32 review): the dev-only design check page (src/dev/DesignCheck.tsx) must not reach a release build. The import test
 * proves the source; this proves the exported Hermes bundle. The sentinel is a string only that file holds (it draws it on the page), so finding its bytes
 * in the bundle means the page was bundled. The control is a string every release bundle holds (the theme preference key): if it is not found, the search
 * itself cannot read this bundle and the check fails instead of passing on nothing. Both are ASCII, which Hermes stores byte for byte.
 */
export const DESIGN_CHECK_SENTINEL = 'gymos-dev-only-design-check-page';
export const BUNDLE_SEARCH_CONTROL = 'gymos.themePreference';

/** `bytes` is the exported JavaScript (Hermes) bundle as a Buffer. */
export function checkDevPageAbsent(bytes) {
  const searchable = bytes.includes(BUNDLE_SEARCH_CONTROL);
  const found = bytes.includes(DESIGN_CHECK_SENTINEL);
  return { ok: searchable && !found, searchable, found };
}

export function formatDevPageVerdict(verdict) {
  if (!verdict.searchable) {
    return `FAIL: the control string "${BUNDLE_SEARCH_CONTROL}" is not in the exported bundle, so the search for the design check page proves nothing.`;
  }
  return verdict.found
    ? `FAIL: the dev-only design check page is in the release bundle ("${DESIGN_CHECK_SENTINEL}", src/dev/DesignCheck.tsx).`
    : 'PASS: the dev-only design check page is not in the release bundle.';
}

const nf = (n) => n.toLocaleString('en-US');

export function formatBundleBlock(bundle) {
  const lines = [
    `JS bundle:      ${nf(bundle.jsBytes)} B`,
    `Assets:         ${nf(bundle.assetBytes.total)} B in ${bundle.assetCount} files`,
    ...Object.entries(bundle.assetBytes.byExtension).map(([ext, bytes]) => `  .${ext}`.padEnd(16) + `${nf(bytes)} B`),
    `JS + assets:    ${nf(totalBytes(bundle))} B`,
  ];
  if (bundle.fonts.length > 0) lines.push(`Fonts (${bundle.fonts.length}):`, ...bundle.fonts.map((f) => `  ${f}`));
  return lines.join('\n');
}

export function formatVerdict(verdict) {
  const sign = verdict.growthBytes >= 0 ? '+' : '-';
  const head = `${verdict.ok ? 'PASS' : 'FAIL'}: JS + assets changed by ${sign}${nf(Math.abs(verdict.growthBytes))} B against the allowed +${nf(verdict.maxGrowthBytes)} B.`;
  return verdict.largestGrowth ? `${head} Largest growth: ${verdict.largestGrowth.name} +${nf(verdict.largestGrowth.bytes)} B.` : head;
}
