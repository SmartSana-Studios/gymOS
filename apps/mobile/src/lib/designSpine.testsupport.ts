// Test support (not bundled by the app; only *.test.ts import it). Reads the
// DESIGN.md frontmatter so a test can compare a token file with the design
// spine key by key. The frontmatter is flat YAML at two levels (`block:` then
// two-space `key: value` lines), so a line parser is enough and no YAML
// dependency is added to the app.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const DESIGN_MD = fileURLToPath(
  new URL(
    '../../../../_bmad-output/planning-artifacts/ux-designs/ux-gym_os-2026-11-28/DESIGN.md',
    import.meta.url,
  ),
);

function unquote(value: string): string {
  const trimmed = value.trim();
  const quote = trimmed[0];
  if ((quote === "'" || quote === '"') && trimmed.endsWith(quote) && trimmed.length >= 2) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

/** The entries of one top-level frontmatter block (`colors`, `rounded`,
 * `spacing`, `elevation`), as raw strings with quotes removed. Comment lines
 * and nested keys deeper than two spaces are skipped. */
export function designSpineBlock(block: string): Record<string, string> {
  const lines = readFileSync(DESIGN_MD, 'utf8').split('\n');
  const end = lines.indexOf('---', 1);
  if (lines[0] !== '---' || end < 0) throw new Error('DESIGN.md frontmatter not found');

  const entries: Record<string, string> = {};
  let inside = false;
  for (const line of lines.slice(1, end)) {
    if (/^\S/.test(line)) {
      inside = line === `${block}:`;
      continue;
    }
    if (!inside) continue;
    const match = /^ {2}'?([A-Za-z0-9-]+)'?: (.*)$/.exec(line);
    if (match) entries[match[1]] = unquote(match[2]);
  }
  return entries;
}

/** `'12px'` to `12`. */
export function px(value: string): number {
  const match = /^(\d+(?:\.\d+)?)px$/.exec(value);
  if (!match) throw new Error(`Not a px value: ${value}`);
  return Number(match[1]);
}
