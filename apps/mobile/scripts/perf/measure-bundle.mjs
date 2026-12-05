#!/usr/bin/env node
// Story 32.1: measures what a machine can read about the member app's weight (NFR-032): the Android JS bundle and the bundled assets by file type.
// Usage (from the repo root): pnpm --filter @gymos/mobile run perf:bundle [-- --out <file>] [-- --check]
//   --out <file>  also write the `bundle` block as JSON
//   --check       compare with perf/baseline.json; exit 1 when JS + assets grew by more than budget.installedBytesOverBaselineMax,
//                 or when the dev-only design check page is in the exported Hermes bundle
// It runs `expo export --platform android` into a temporary directory outside the repo (one to three minutes) and deletes it afterwards. The installed size
// and the screen times are device numbers: see perf/README.md.

import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  buildBundleBlock,
  checkDevPageAbsent,
  compareToBaseline,
  extractFontNames,
  formatBundleBlock,
  formatDevPageVerdict,
  formatVerdict,
} from './budget.mjs';

const appDir = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const baselinePath = join(appDir, 'perf', 'baseline.json');

function parseArgs(argv) {
  const args = { check: false, out: null };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--check') args.check = true;
    else if (argv[i] === '--out') {
      // The next word must be a path: `--out --check` used to write a file named `--check` and skip the check.
      const value = argv[i + 1];
      if (!value || value.startsWith('--')) {
        console.error('--out needs a file path');
        process.exit(2);
      }
      args.out = value;
      i++;
    }
    else if (argv[i] === '--') continue;
    else {
      console.error(`Unknown argument: ${argv[i]}`);
      process.exit(2);
    }
  }
  return args;
}

function exportAndroid(outDir) {
  const result = spawnSync('npx', ['expo', 'export', '--platform', 'android', '--output-dir', outDir], {
    cwd: appDir,
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
    env: { ...process.env, CI: '1' },
  });
  if (result.error || result.status !== 0) {
    process.stderr.write(`${result.stdout ?? ''}${result.stderr ?? ''}`);
    // Thrown, not process.exit: the caller's `finally` must still remove the temporary export directory.
    throw new Error(`expo export failed (${result.error ? result.error.message : `exit ${result.status}, signal ${result.signal}`}).`);
  }
  return `${result.stdout ?? ''}\n${result.stderr ?? ''}`;
}

function readExport(outDir, exportOutput) {
  const metadata = JSON.parse(readFileSync(join(outDir, 'metadata.json'), 'utf8')).fileMetadata?.android;
  if (!metadata?.bundle) throw new Error('metadata.json has no android bundle; the export layout changed');
  const size = (rel) => statSync(join(outDir, rel)).size;
  const bundle = buildBundleBlock({
    jsFiles: [{ bytes: size(metadata.bundle) }],
    assets: metadata.assets.map((a) => ({ ext: a.ext, bytes: size(a.path) })),
    fonts: extractFontNames(exportOutput),
  });
  // Read now: the export directory is deleted before the checks print.
  return { bundle, devPage: checkDevPageAbsent(readFileSync(join(outDir, metadata.bundle))) };
}

const args = parseArgs(process.argv.slice(2));
const tmp = mkdtempSync(join(tmpdir(), 'gymos-perf-bundle-'));
let bundle;
let devPage;
try {
  const outDir = join(tmp, 'export');
  mkdirSync(outDir);
  console.error('Exporting the Android bundle (one to three minutes)...');
  ({ bundle, devPage } = readExport(outDir, exportAndroid(outDir)));
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
} finally {
  rmSync(tmp, { recursive: true, force: true });
}

if (!bundle) process.exit(1);
console.log(formatBundleBlock(bundle));
if (args.out) {
  writeFileSync(resolve(args.out), `${JSON.stringify(bundle, null, 2)}\n`);
  console.log(`\nWrote ${resolve(args.out)}`);
}

if (args.check) {
  const baseline = JSON.parse(readFileSync(baselinePath, 'utf8'));
  const verdict = compareToBaseline(bundle, baseline.bundle, baseline.budget.installedBytesOverBaselineMax);
  console.log(`\n${formatVerdict(verdict)}`);
  console.log(formatDevPageVerdict(devPage));
  process.exit(verdict.ok && devPage.ok ? 0 : 1);
}
