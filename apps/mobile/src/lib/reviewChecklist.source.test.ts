import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// Epic 38, Story 38.1 (FR-269, UX-DR193 to UX-DR198): this test proves that the owner review checklist is COMPLETE AND WELL FORMED. It does not prove that any
// screen passes: whether a screen looks like a different screen with different text, and is legible in bright sun, is proven only by the owner's eye on a device.
// It reads `_bmad-output/implementation-artifacts/epic-38-owner-review-checklist.md` and asserts: 31 distinct route ids in information-architecture order with MA-22
// absent as a row, every route's file path exists under `apps/mobile/src/app` (and every screen file there is a row), four walk sections with 31 rows each, every
// Result cell empty or pass, fail or deferred, every Round cell empty or 1 to 3, the extra checks, the deferred and verified-in-code table, the carried rows, the
// open-decision table with its decision column empty, the failing-routes table, the build id field, and that every device-check id a walk points at resolves.

const CHECKLIST = fileURLToPath(new URL('../../../../_bmad-output/implementation-artifacts/epic-38-owner-review-checklist.md', import.meta.url));
const DEFERRED_WORK = fileURLToPath(new URL('../../../../_bmad-output/implementation-artifacts/deferred-work.md', import.meta.url));
const APP_DIR = fileURLToPath(new URL('../app', import.meta.url));

/** The 31 route screens in EXPERIENCE.md "Information Architecture" order (MA-22 is reserved, has no route and is not a row). */
export const IA_ORDER = [
  'MA-01', 'MA-02', 'MA-03', 'MA-04', 'MA-05', 'MA-06', 'MA-07', 'MA-08', 'MA-27',
  'MA-32', 'MA-31',
  'MA-09', 'MA-10', 'MA-16', 'MA-24', 'MA-12',
  'MA-11', 'MA-14', 'MA-13', 'MA-30', 'MA-17', 'MA-25', 'MA-23', 'MA-26', 'MA-18', 'MA-19', 'MA-21', 'MA-20', 'MA-15', 'MA-28', 'MA-29',
] as const;

export const RESULTS = ['', 'pass', 'fail', 'deferred'];
export const ROUNDS = ['', '1', '2', '3'];

export function readText(path: string): string {
  return readFileSync(path, 'utf8');
}

/** The text of the `## ` section whose heading starts with `prefix`, up to the next `## ` heading. */
export function section(text: string, prefix: string): string {
  const lines = text.split('\n');
  const start = lines.findIndex((line) => line.startsWith(`## ${prefix}`));
  if (start < 0) return '';
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((line) => line.startsWith('## '));
  return rest.slice(0, end < 0 ? rest.length : end).join('\n');
}

/** The text of the `### ` subsection whose heading starts with `prefix`, up to the next `##` or `###` heading. */
export function subsection(text: string, prefix: string): string {
  const lines = text.split('\n');
  const start = lines.findIndex((line) => line.startsWith(`### ${prefix}`));
  if (start < 0) return '';
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((line) => /^#{2,3} /.test(line));
  return rest.slice(0, end < 0 ? rest.length : end).join('\n');
}

/** The data rows of the first markdown table in `block` (header and separator dropped), each as trimmed cells. */
export function tableRows(block: string): string[][] {
  const rows = block
    .split('\n')
    .filter((line) => line.trimStart().startsWith('|'))
    .map((line) => {
      const cells = line.trim().split('|').map((cell) => cell.trim());
      return cells.slice(1, cells.length - 1);
    });
  return rows.slice(2);
}

export function tableHeader(block: string): string[] {
  const line = block.split('\n').find((candidate) => candidate.trimStart().startsWith('|')) ?? '';
  const cells = line.trim().split('|').map((cell) => cell.trim());
  return cells.slice(1, cells.length - 1);
}

function unquote(cell: string): string {
  return cell.replace(/^`|`$/g, '');
}

/** Every screen file under apps/mobile/src/app, relative to it, without layouts and the dev-only design check page. */
function screenFiles(dir = APP_DIR, base = ''): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const rel = base ? `${base}/${name}` : name;
    if (statSync(join(dir, name)).isDirectory()) {
      if (rel === 'dev') continue;
      out.push(...screenFiles(join(dir, name), rel));
    } else if (name.endsWith('.tsx') && !name.startsWith('_layout')) {
      out.push(rel);
    }
  }
  return out.sort();
}

const text = readText(CHECKLIST);
const routeRows = tableRows(section(text, 'Routes'));
const WALKS = [
  { prefix: 'Walk 1: Light, English', theme: 'Light', lang: 'English' },
  { prefix: 'Walk 2: Light, French', theme: 'Light', lang: 'French' },
  { prefix: 'Walk 3: Dark, English', theme: 'Dark', lang: 'English' },
  { prefix: 'Walk 4: Dark, French', theme: 'Dark', lang: 'French' },
];

describe('review checklist: the route table (Story 38.1)', () => {
  it('has exactly 31 distinct route rows in information-architecture order', () => {
    const ids = routeRows.map((row) => row[1]);
    expect(ids).toEqual([...IA_ORDER]);
    expect(new Set(ids).size).toBe(31);
    expect(new Set(routeRows.map((row) => unquote(row[2]))).size).toBe(31);
  });

  it('has the columns number, id, route, file and reached from', () => {
    expect(tableHeader(section(text, 'Routes'))).toEqual(['#', 'ID', 'Route', 'File', 'Reached from']);
    expect(routeRows.map((row) => row[0])).toEqual(Array.from({ length: 31 }, (_, i) => String(i + 1)));
    for (const row of routeRows) {
      expect(unquote(row[2]).startsWith('/'), row[1]).toBe(true);
      expect(row[4].length, row[1]).toBeGreaterThan(0);
    }
  });

  it('names a file under apps/mobile/src/app that exists for every route', () => {
    for (const row of routeRows) {
      const file = unquote(row[3]);
      expect(existsSync(join(APP_DIR, file)), `${row[1]} ${file}`).toBe(true);
    }
  });

  it('covers every screen file of the app exactly once (the 31 screens, layouts and the dev page aside)', () => {
    const named = routeRows.map((row) => unquote(row[3])).sort();
    expect(new Set(named).size).toBe(31);
    expect(named).toEqual(screenFiles());
  });

  it('keeps MA-22 out of every table and mentions it once, as reserved with no route', () => {
    for (const walk of WALKS) {
      expect(tableRows(section(text, walk.prefix)).map((row) => row[0])).not.toContain('MA-22');
    }
    expect(routeRows.map((row) => row[1])).not.toContain('MA-22');
    expect(text.match(/MA-22/g)?.length).toBe(1);
    expect(text).toMatch(/MA-22 is reserved, has no route, is not built and is not reviewed/);
  });
});

describe('review checklist: the four walks (Story 38.1)', () => {
  it('has the four walk sections, each with the 31 routes in IA order and the same route paths', () => {
    expect(text.match(/^## Walk \d: /gm)?.length).toBe(4);
    for (const walk of WALKS) {
      const block = section(text, walk.prefix);
      expect(block.length, walk.prefix).toBeGreaterThan(0);
      expect(tableHeader(block)).toEqual(['ID', 'Route', 'Look for', 'Result', 'Round', 'Note']);
      const rows = tableRows(block.split('### ')[0]);
      expect(rows.map((row) => row[0]), walk.prefix).toEqual([...IA_ORDER]);
      expect(rows.map((row) => unquote(row[1])), walk.prefix).toEqual(routeRows.map((row) => unquote(row[2])));
    }
  });

  it('ships every Result cell empty or one of pass, fail, deferred and every Round cell empty or 1 to 3', () => {
    for (const walk of WALKS) {
      for (const row of tableRows(section(text, walk.prefix).split('### ')[0])) {
        expect(RESULTS, `${walk.prefix} ${row[0]} Result "${row[3]}"`).toContain(row[3]);
        expect(ROUNDS, `${walk.prefix} ${row[0]} Round "${row[4]}"`).toContain(row[4]);
      }
    }
  });

  it('says in each walk what to set once (theme and language) and has no row for a walk that is not there', () => {
    for (const walk of WALKS) {
      const block = section(text, walk.prefix);
      expect(block).toContain(`Appearance to **${walk.theme}**`);
      expect(block).toContain(`Language to **${walk.lang}**`);
    }
  });

  it('points every walk row at device checks that exist', () => {
    const ids = new Set(deviceCheckRows().map((row) => row[0]));
    for (const walk of WALKS) {
      for (const row of tableRows(section(text, walk.prefix).split('### ')[0])) {
        for (const id of row[2].match(/\b(?:DW|DD|DX)-\d\d\b/g) ?? []) {
          expect(ids.has(id), `${walk.prefix} ${row[0]} points at ${id}`).toBe(true);
        }
      }
    }
  });
});

describe('review checklist: extra checks per walk (Flow 23 step 4, UX-DR197)', () => {
  for (const walk of WALKS) {
    it(`has the extra checks table of ${walk.prefix}`, () => {
      const block = subsection(text, `Extra checks, ${walk.prefix.split(':')[0]}`);
      expect(tableHeader(block)).toEqual(['Check', 'Result', 'Note']);
      const rows = tableRows(block);
      const all = rows.map((row) => row[0]).join('\n');
      for (const row of rows) {
        expect(RESULTS, row[0]).toContain(row[1]);
      }
      expect(all).toContain('#FFF3B0');
      expect(all).toContain('#12122E');
      expect(all).toContain(`in ${walk.theme}`);
      expect(all).toMatch(/Bright-sun/);
      expect(all).toMatch(/AX2/);
      expect(all).toMatch(/Display size largest/);
      expect(all).toMatch(/280 dp/);
      expect(all).toMatch(/Reduce Motion/);
      expect(all).toMatch(/Increase Contrast/);
      for (const screen of ['Home', 'Check In', 'Classes', 'Streak', 'Profile', 'Renew', 'Pay for session', 'MA-03']) {
        expect(all, screen).toContain(screen);
      }
    });
  }

  it('carries the VoiceOver and TalkBack passes of Check In and of the OTP field in the Light English and Light French walks', () => {
    for (const walk of WALKS.filter((candidate) => candidate.theme === 'Light')) {
      const all = tableRows(subsection(text, `Extra checks, ${walk.prefix.split(':')[0]}`)).map((row) => row[0]).join('\n');
      expect(all).toMatch(/VoiceOver pass of Check In/);
      expect(all).toMatch(/TalkBack pass of Check In/);
      expect(all).toMatch(/VoiceOver on the OTP field/);
      expect(all).toMatch(/TalkBack on the OTP field/);
      expect(all).toContain('Verification code, 6 digits');
    }
  });

  it('adds the decimal comma and the long French strings to the French walks only', () => {
    for (const walk of WALKS) {
      const all = tableRows(subsection(text, `Extra checks, ${walk.prefix.split(':')[0]}`)).map((row) => row[0]).join('\n');
      if (walk.lang === 'French') {
        expect(all).toMatch(/Decimal comma/);
        expect(all).toMatch(/Longer French strings wrap/);
      } else {
        expect(all).not.toMatch(/Decimal comma/);
      }
    }
  });
});

describe('review checklist: the rules and the header (UX-DR195, FR-269)', () => {
  it('states the fail rule, the three-round limit and what blocks acceptance', () => {
    const head = text.split('## Routes')[0];
    expect(head).toMatch(/still reads as the same pattern as another screen/);
    expect(head).toMatch(/breaks parity or contrast/);
    expect(head).toMatch(/reworked, not argued/);
    expect(head).toMatch(/at most three times/);
    expect(head).toMatch(/returns to design/);
    expect(head).toMatch(/blocks acceptance/);
  });

  it('says the test proves the checklist is complete and well formed, not that any screen passes', () => {
    const head = text.split('## Routes')[0];
    expect(head).toMatch(/proves this checklist is complete and well formed/);
    expect(head).toMatch(/does not prove that any screen passes/);
    const source = readText(fileURLToPath(import.meta.url));
    expect(source).toMatch(/proves that the owner review checklist is COMPLETE AND WELL FORMED/);
    expect(source).toMatch(/does not prove that any screen passes/);
  });

  it('has the build id field, empty for the owner', () => {
    expect(text).toMatch(/^- \*\*Build id:\*\* \(/m);
  });
});

describe('review checklist: deferred and verified in code', () => {
  const rows = tableRows(section(text, 'Deferred and verified in code'));

  it('lists the four payment states as deferred and reviewed against the Payments text only', () => {
    for (const name of ['Payment unknown', 'Retry blocked', 'Fallback to another method', 'Differentiated failure reasons']) {
      const row = rows.find((candidate) => candidate[0].startsWith(name));
      expect(row, name).toBeDefined();
      expect(row?.[4]).toBe('deferred: follow-up, reviewed against the Payments section text only');
    }
  });

  it('lists the four unverified existing behaviours with a recorded status and a way to review each', () => {
    for (const name of ['Session-expired redirect', 'Offline cold launch', 'Neutral suspended wording on MA-10', 'Neutral suspended wording on MA-16', 'Neutral suspended wording on MA-26', 'Neutral suspended wording on MA-17 and MA-30', 'MA-29 offline banner']) {
      const row = rows.find((candidate) => candidate[0].startsWith(name));
      expect(row, name).toBeDefined();
      expect(row?.[2].length, name).toBeGreaterThan(40);
      expect(row?.[3].length, name).toBeGreaterThan(0);
      expect(row?.[4].length, name).toBeGreaterThan(0);
    }
  });

  it('ships the Result cells empty', () => {
    for (const row of rows) expect(RESULTS, row[0]).toContain(row[5]);
  });
});

describe('review checklist: the carried Epic 32 and Epic 33 rows', () => {
  it('has the Epic 32 phone-pass rows that need the real app', () => {
    const rows = tableRows(subsection(text, 'Epic 32 phone-pass rows'));
    expect(rows.map((row) => row[0])).toEqual(['A11', 'A12', 'D1', 'D2', 'D3', 'D4', 'E3', 'E5c', 'E5d']);
    for (const row of rows) expect(RESULTS, row[0]).toContain(row[3]);
  });

  it('has the Epic 33 real-app rows: decimals, signs, date and time patterns, version labels', () => {
    const rows = tableRows(subsection(text, 'Epic 33 real-app rows'));
    expect(rows.map((row) => row[0])).toEqual(['H1', 'H2', 'H3', 'H4']);
    const all = rows.map((row) => row[1]).join('\n');
    expect(all).toContain('72,5');
    expect(all).toContain('+1,5 kg');
    expect(all).toMatch(/minus sign/);
    expect(all).toMatch(/French 24-hour time/);
    expect(all).toContain('v1.9');
    for (const row of rows) expect(RESULTS, row[0]).toContain(row[3]);
  });
});

function deviceCheckRows(): string[][] {
  const block = section(text, 'Device checks by route');
  const groups = block.split('\n### ').slice(1);
  return groups.flatMap((group) => tableRows(group.split('\n').slice(1).join('\n')));
}

describe('review checklist: the consolidated device checks', () => {
  const rows = deviceCheckRows();

  it('has unique ids, a kind, text and a source on every row, and empty Result cells', () => {
    const ids = rows.map((row) => row[0]);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length).toBeGreaterThanOrEqual(100);
    for (const row of rows) {
      expect(row[0], row[0]).toMatch(/^(?:DW|DD|DX)-\d\d$/);
      expect(['CHECK', 'FR', 'CALL', 'GAP'], row[0]).toContain(row[1]);
      expect(row[2].length, row[0]).toBeGreaterThan(30);
      expect(row[3].length, row[0]).toBeGreaterThan(0);
      expect(RESULTS, row[0]).toContain(row[4]);
    }
  });

  it('carries every deferred-work entry numbered DW-01 to DW-78 (DW-08 and DW-09 are the carried rows)', () => {
    const ids = new Set(rows.map((row) => row[0]));
    for (let n = 1; n <= 78; n += 1) {
      const id = `DW-${String(n).padStart(2, '0')}`;
      if (id === 'DW-08' || id === 'DW-09') {
        expect(text, id).toContain(`; ${id} |`);
      } else {
        expect(ids.has(id), id).toBe(true);
      }
    }
  });

  it('is marked as moved on every carried entry of deferred-work.md', () => {
    const deferred = readText(DEFERRED_WORK);
    for (let n = 1; n <= 78; n += 1) {
      const id = `DW-${String(n).padStart(2, '0')}`;
      expect(deferred, id).toContain(`owner review checklist, row ${id}`);
    }
  });

  it('has every French native-read row pointing at a consolidated row or a carried id', () => {
    const french = tableRows(section(text, 'French native read list'));
    expect(french.length).toBeGreaterThanOrEqual(20);
    const ids = new Set(rows.map((row) => row[0]));
    for (const row of french) {
      for (const id of row[2].match(/\b(?:DW|DD|DX)-\d\d\b/g) ?? []) {
        expect(ids.has(id), `${row[0]} points at ${id}`).toBe(true);
      }
      expect(RESULTS, row[0]).toContain(row[3]);
    }
  });
});

describe('review checklist: the open decisions and the failing routes', () => {
  const part = (name: string) => tableRows(subsection(text, name));

  it('names the nine spine decisions of UX-DR198 with the decision column empty', () => {
    const rows = part('Part A');
    expect(rows.length).toBe(9);
    const all = rows.map((row) => row[1]).join('\n');
    for (const needle of ['Action-required violet', '`headline` (32)', 'FR-253', '14 sp floor', 'selected-tab', 'iOS 26', 'Calendar cells under 44', 'Portrait only', 'WCAG 1.3.4', 'celebration with no card', 'stock images', 'FR-266', 'See the front desk']) {
      expect(all, needle).toContain(needle);
    }
    for (const row of rows) {
      expect(row[4], row[0]).toBe('');
      expect(row[5], row[0]).toBe('');
    }
  });

  it('adds the Apple duplicate-app risk, the French native read and the owner-confirm items, decision column empty', () => {
    const rows = part('Part B');
    const all = rows.map((row) => row[1]).join('\n');
    for (const needle of ['Apple duplicate-app risk', 'Rollout thresholds', 'French native read', 'Log out action on the plan step', 'History segment order', 'Staff rows on the leaderboard']) {
      expect(all, needle).toContain(needle);
    }
    for (const row of rows) {
      expect(row[4], row[0]).toBe('');
      expect(row[5], row[0]).toBe('');
    }
  });

  it('ends with the failing routes table: route, theme, language, round, what failed', () => {
    const block = section(text, 'Failing routes');
    expect(tableHeader(block)).toEqual(['Route', 'Theme', 'Language', 'Round', 'What failed']);
    expect(text.trimEnd().endsWith('|')).toBe(true);
    expect(text.lastIndexOf('## Failing routes')).toBeGreaterThan(text.lastIndexOf('## Open decisions'));
    for (const row of tableRows(block)) expect(row.every((cell) => cell === ''), 'the failing routes table ships empty').toBe(true);
  });

  it('lists the hard states and the build', () => {
    const rows = tableRows(section(text, 'Hard states and how to reach them'));
    expect(rows.length).toBeGreaterThanOrEqual(14);
    expect(text).toContain('scripts/epic18-qa/seed.mjs');
    expect(text).toContain('scripts/epic19-qa/state.mjs');
    expect(text).toContain('scripts/epic30-31-qa/state.mjs --list');
    expect(text).toContain('123456');
  });
});
