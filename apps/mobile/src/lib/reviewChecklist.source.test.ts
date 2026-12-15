import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import en from '@/locales/en.json';
import fr from '@/locales/fr.json';

// Epic 38, Story 38.1 (FR-269, UX-DR193 to UX-DR198): this test proves that the owner review checklist is COMPLETE AND WELL FORMED. It does not prove that any
// screen passes: whether a screen looks like a different screen with different text, and is legible in bright sun, is proven only by the owner's eye on a device.
// It reads `_bmad-output/implementation-artifacts/epic-38-owner-review-checklist.md` and asserts: 31 distinct route ids in information-architecture order with MA-22
// absent as a row, every route's file path exists under `apps/mobile/src/app` (and every screen file there is a row), four walk sections with 31 rows each, every
// Result cell empty or pass, fail or deferred, every Round cell empty or 1 to 3, the extra checks, the deferred and verified-in-code table, the carried rows, the
// open-decision tables, the failing-routes table, the build id field, and that every device-check id a walk points at resolves. Every field the owner is asked to
// fill is accepted empty or filled in the shape the checklist asks for, so filling the file in keeps this suite green; anything of another shape fails.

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

/** Route files that are a second way in to a screen already listed, not screens of their own: `body-profile.tsx` is MA-27 from Profile. */
const SECOND_ROUTES = ['body-profile.tsx'];

/** Every screen file under apps/mobile/src/app, relative to it, without layouts, second routes to a screen and the dev-only design check page. */
function screenFiles(dir = APP_DIR, base = ''): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const rel = base ? `${base}/${name}` : name;
    if (statSync(join(dir, name)).isDirectory()) {
      if (rel === 'dev') continue;
      out.push(...screenFiles(join(dir, name), rel));
    } else if (name.endsWith('.tsx') && !name.startsWith('_layout') && !SECOND_ROUTES.includes(rel)) {
      out.push(rel);
    }
  }
  return out.sort();
}

// ---- the owner's fields: empty, or filled in the shape the checklist asks for

export const BUILD_FIELDS = ['Build id', 'Build date', 'Phone (model, OS version, RAM)', 'Weakest phone (for Story 38.6)', 'Font and display settings used for the font-scale rows', 'Local stack and kit seed used', 'Reviewer'];
export const BUILD_ID_PLACEHOLDER = '(EAS build id and number of the review build, or the git commit it was built from)';

/** Each header field is there once; the build id is untouched, empty, or holds an EAS build id or a git commit hash. */
export function buildFieldProblems(doc: string): string[] {
  const lines = section(doc, 'Build and device').split('\n');
  const problems: string[] = [];
  for (const name of BUILD_FIELDS) {
    const found = lines.filter((line) => line.startsWith(`- **${name}:**`));
    if (found.length !== 1) problems.push(`${name}: ${found.length} lines`);
    else if (name === 'Build id') {
      const value = found[0].slice(`- **${name}:**`.length).trim();
      if (value !== '' && value !== BUILD_ID_PLACEHOLDER && !/\b[0-9a-f]{7,40}\b/.test(value)) problems.push(`Build id "${value}" holds no EAS build id and no git commit`);
    }
  }
  return problems;
}

/** A real calendar day written YYYY-MM-DD. */
export function isDay(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

/** Rows of an open-decision table (#, Decision, Where, Source, Decision, Date): six cells; a date is a day and stands beside a decision. */
export function decisionProblems(rows: string[][]): string[] {
  return rows.flatMap((row) => {
    if (row.length !== 6) return [`${row[0]}: ${row.length} cells`];
    const [id, , , , decision, date] = row;
    if (date === '') return [];
    if (!isDay(date)) return [`${id}: date "${date}" is not a day written YYYY-MM-DD`];
    return decision === '' ? [`${id}: a date without a decision`] : [];
  });
}

/** Rows of the failing-routes table: all five cells empty, or a known route (id, path or both), Light or Dark, English or French, round 1 to 3 and what failed. */
export function failingRouteProblems(rows: string[][], routes: readonly (readonly [id: string, path: string])[]): string[] {
  const names = new Set(routes.flatMap(([id, path]) => [id, path, `${id} ${path}`]));
  return rows.flatMap((row, index) => {
    const at = `row ${index + 1}`;
    if (row.length !== 5) return [`${at}: ${row.length} cells`];
    if (row.every((cell) => cell === '')) return [];
    const [route, theme, language, round, what] = row;
    const problems: string[] = [];
    if (!names.has(route.split('`').join(''))) problems.push(`${at}: unknown route "${route}"`);
    if (theme !== 'Light' && theme !== 'Dark') problems.push(`${at}: theme "${theme}"`);
    if (language !== 'English' && language !== 'French') problems.push(`${at}: language "${language}"`);
    if (round === '' || !ROUNDS.includes(round)) problems.push(`${at}: round "${round}"`);
    if (what === '') problems.push(`${at}: nothing under "What failed"`);
    return problems;
  });
}

/** Table rows whose cell count differs from their header's: what a `|` typed inside a cell, or a lost one, looks like. */
export function raggedRows(doc: string): string[] {
  const problems: string[] = [];
  let width = 0;
  doc.split('\n').forEach((line, index) => {
    if (!line.startsWith('|')) {
      width = 0;
      return;
    }
    const cells = line.trim().split(/(?<!\\)\|/).length; // `\|` is a pipe written inside a cell
    if (width === 0) width = cells;
    else if (cells !== width || !line.trimEnd().endsWith('|')) problems.push(`line ${index + 1}`);
  });
  return problems;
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
      const checks = tableRows(subsection(text, `Extra checks, ${walk.prefix.split(':')[0]}`)).map((row) => row[0]);
      const all = checks.join('\n');
      expect(all).toMatch(/VoiceOver pass of Check In/);
      expect(all).toMatch(/TalkBack pass of Check In/);
      expect(all).toMatch(/VoiceOver on the OTP field/);
      expect(all).toMatch(/TalkBack on the OTP field/);
      // The words the reader is told to listen for are the ones the app speaks in that walk's language, read from its catalogue.
      const spoken = walk.lang === 'French' ? fr : en;
      const checkIn = checks.find((check) => check.startsWith('VoiceOver pass of Check In')) as string;
      for (const phrase of [spoken.checkin.announce.scanning, spoken.checkin.announce.moveCloser, spoken.checkin.announce.checkedInNoTime]) {
        expect(checkIn, `${walk.lang}: ${phrase}`).toContain(`'${phrase}'`);
      }
      const otp = checks.find((check) => check.startsWith('VoiceOver on the OTP field')) as string;
      expect(otp, walk.lang).toContain(`'${spoken.onboarding.otp.codeLabel.replace('{{count}}', '6')}'`);
      if (walk.lang === 'French') {
        for (const english of [en.checkin.announce.scanning, en.checkin.announce.moveCloser, en.checkin.announce.checkedInNoTime, 'Verification code']) {
          expect(all, `French walk still asks to hear "${english}"`).not.toContain(`'${english}`);
        }
      }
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

  it('has the build and device fields once each, the build id empty or holding an EAS build id or a commit', () => {
    expect(buildFieldProblems(text)).toEqual([]);
  });

  it('keeps every table row as wide as its header', () => {
    expect(raggedRows(text)).toEqual([]);
  });
});

describe('review checklist: filling the fields in stays green, other shapes fail (positive controls)', () => {
  const header = (buildId: string) => ['## Build and device', '', ...BUILD_FIELDS.map((name) => `- **${name}:** ${name === 'Build id' ? buildId : ''}`)].join('\n');

  it('the build id', () => {
    for (const ok of ['', BUILD_ID_PLACEHOLDER, '1c8de34b-2c94-44c4-820e-8abd63363c30, build 25', 'built from commit ff71b94e']) expect(buildFieldProblems(header(ok)), ok).toEqual([]);
    for (const bad of ['done', 'build 25', 'the new one']) expect(buildFieldProblems(header(bad)), bad).toHaveLength(1);
    expect(buildFieldProblems(header('').replace('- **Reviewer:** ', ''))).toEqual(['Reviewer: 0 lines']);
  });

  it('the open decisions', () => {
    const row = (decision: string, date: string) => ['A1', 'text', 'where', 'source', decision, date];
    for (const ok of [row('', ''), row('keep', ''), row('keep: the violet stays', '2026-12-10')]) expect(decisionProblems([ok]), ok.join('|')).toEqual([]);
    for (const bad of [row('keep', '10/12/2026'), row('keep', '2026-13-01'), row('keep', '2026-02-30'), row('keep', 'yes'), row('', '2026-12-10'), ['A1', 'text', 'where', 'source', 'a', 'b', '']]) {
      expect(decisionProblems([bad]), bad.join('|')).toHaveLength(1);
    }
  });

  it('the failing routes', () => {
    const routes = [['MA-10', '/checkin']] as const;
    for (const ok of [['', '', '', '', ''], ['MA-10', 'Light', 'French', '1', 'ring cut'], ['`/checkin`', 'Dark', 'English', '3', 'returns to design'], ['MA-10 `/checkin`', 'Dark', 'French', '2', 'x']]) {
      expect(failingRouteProblems([ok], routes), ok.join('|')).toEqual([]);
    }
    for (const bad of [['MA-99', 'Light', 'French', '1', 'x'], ['MA-10', 'light', 'French', '1', 'x'], ['MA-10', 'Light', 'FR', '1', 'x'], ['MA-10', 'Light', 'French', '4', 'x'], ['MA-10', 'Light', 'French', '', 'x'], ['MA-10', 'Light', 'French', '1', ''], ['', '', '', '', 'x only'], ['MA-10', 'Light']]) {
      expect(failingRouteProblems([bad], routes).length, bad.join('|')).toBeGreaterThan(0);
    }
  });

  it('a pipe typed inside a cell', () => {
    expect(raggedRows('| a | b |\n|---|---|\n| 1 | 2 |')).toEqual([]);
    expect(raggedRows('| a | b |\n|---|---|\n| x\\|y | 2 |')).toEqual([]);
    expect(raggedRows('| a | b |\n|---|---|\n| 1 | 2 | 3 |')).toEqual(['line 3']);
    expect(raggedRows('| a | b |\n|---|---|\n| 1 | 2')).toEqual(['line 3']);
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

  it('lists the unverified existing behaviours (seven rows) with a recorded status and a way to review each', () => {
    for (const name of ['Session-expired redirect', 'Offline cold launch', 'Neutral suspended wording on MA-10', 'Neutral suspended wording on MA-16', 'Neutral suspended wording on MA-26', 'Neutral suspended wording on MA-17 and MA-30', 'MA-29 offline banner']) {
      const row = rows.find((candidate) => candidate[0].startsWith(name));
      expect(row, name).toBeDefined();
      expect(row?.[2].length, name).toBeGreaterThan(40);
      expect(row?.[3].length, name).toBeGreaterThan(0);
      expect(row?.[4].length, name).toBeGreaterThan(0);
    }
  });

  it('holds every Result cell empty or pass, fail or deferred', () => {
    for (const row of rows) expect(RESULTS, row[0]).toContain(row[5]);
  });

  it('reaches the neutral suspended wording with the in-place suspension, which the kit has', () => {
    for (const name of ['MA-10', 'MA-16', 'MA-26', 'MA-17 and MA-30']) {
      expect(rows.find((candidate) => candidate[0] === `Neutral suspended wording on ${name}`)?.[4], name).toContain('suspend-in-place');
    }
    const kit = (file: string) => readText(fileURLToPath(new URL(`../../../../scripts/epic38-qa/${file}`, import.meta.url)));
    expect(kit('states.mjs')).toContain('case "suspend-in-place"');
    expect(kit('README.md')).toContain('## Suspended wording inside the app');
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

  it('has unique ids, a kind, text and a source on every row, and every Result cell empty or pass, fail or deferred', () => {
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

  it('names the nine spine decisions of UX-DR198, each decision and date empty or well formed', () => {
    const rows = part('Part A');
    expect(rows.length).toBe(9);
    const all = rows.map((row) => row[1]).join('\n');
    for (const needle of ['Action-required violet', '`headline` (32)', 'FR-253', '14 sp floor', 'selected-tab', 'iOS 26', 'Calendar cells under 44', 'Portrait only', 'WCAG 1.3.4', 'celebration with no card', 'stock images', 'FR-266', 'See the front desk']) {
      expect(all, needle).toContain(needle);
    }
    expect(decisionProblems(rows)).toEqual([]);
  });

  it('adds the Apple duplicate-app risk, the French native read and the owner-confirm items, each decision and date empty or well formed', () => {
    const rows = part('Part B');
    const all = rows.map((row) => row[1]).join('\n');
    for (const needle of ['Apple duplicate-app risk', 'Rollout thresholds', 'French native read', 'Log out action on the plan step', 'History segment order', 'Staff rows on the leaderboard']) {
      expect(all, needle).toContain(needle);
    }
    expect(decisionProblems(rows)).toEqual([]);
  });

  it('ends with the failing routes table: route, theme, language, round, what failed', () => {
    const block = section(text, 'Failing routes');
    expect(tableHeader(block)).toEqual(['Route', 'Theme', 'Language', 'Round', 'What failed']);
    expect(text.trimEnd().endsWith('|')).toBe(true);
    expect(text.lastIndexOf('## Failing routes')).toBeGreaterThan(text.lastIndexOf('## Open decisions'));
    expect(tableRows(block).length).toBeGreaterThan(0);
    expect(failingRouteProblems(tableRows(block), routeRows.map((row) => [row[1], unquote(row[2])] as const))).toEqual([]);
  });

  it('lists the hard states and the build', () => {
    const rows = tableRows(section(text, 'Hard states and how to reach them'));
    expect(rows.length).toBeGreaterThanOrEqual(14);
    expect(text).toContain('scripts/epic18-qa/seed.mjs');
    expect(text).toContain('scripts/epic19-qa/state.mjs');
    expect(text).toContain('scripts/epic30-31-qa/state.mjs --list');
    expect(text).toContain('scripts/epic19-qa/start-edge-functions.sh');
    expect(text).toContain('scripts/epic18-qa/reset.sql');
    expect(text).toContain('.env.development.local');
    expect(text).toContain('123456');
  });
});
