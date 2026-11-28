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
