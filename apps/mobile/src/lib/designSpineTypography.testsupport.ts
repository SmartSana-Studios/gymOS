// Test support (not bundled by the app; only *.test.ts import it). Reads the
// nested `typography:` block of the DESIGN.md frontmatter (style -> key ->
// value, four-space keys) and the Typography section prose, so a test can
// compare the type scale with the design spine. Separate from
// designSpine.testsupport.ts (Story 32.2), whose parser handles only the flat
// two-level blocks.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const DESIGN_MD = fileURLToPath(
  new URL(
    '../../../../_bmad-output/planning-artifacts/ux-designs/ux-gym_os-2026-11-28/DESIGN.md',
    import.meta.url,
  ),
);

export function designSpineSource(): string {
  return readFileSync(DESIGN_MD, 'utf8');
}

function unquote(value: string): string {
  const trimmed = value.trim();
  const quote = trimmed[0];
  if ((quote === "'" || quote === '"') && trimmed.endsWith(quote) && trimmed.length >= 2) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

/** Style name to its raw key/value strings, for the Latin set only: the
 * Arabic `-ar` styles are deferred (owner decision 2026-11-28) and skipped. */
export function designSpineTypography(): Record<string, Record<string, string>> {
  const lines = designSpineSource().split('\n');
  const end = lines.indexOf('---', 1);
  if (lines[0] !== '---' || end < 0) throw new Error('DESIGN.md frontmatter not found');

  const styles: Record<string, Record<string, string>> = {};
  let inside = false;
  let current: string | null = null;
  for (const line of lines.slice(1, end)) {
    if (/^\S/.test(line)) {
      inside = line === 'typography:';
      current = null;
      continue;
    }
    if (!inside) continue;
    const head = /^ {2}([A-Za-z0-9-]+):\s*$/.exec(line);
    if (head) {
      current = head[1].endsWith('-ar') ? null : head[1];
      if (current) styles[current] = {};
      continue;
    }
    const field = /^ {4}([A-Za-z]+): (.*)$/.exec(line);
    if (field && current) styles[current][field[1]] = unquote(field[2]);
  }
  return styles;
}
