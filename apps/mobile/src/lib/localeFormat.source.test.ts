import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// Story 33.1 (UX-DR171, UX-DR172): the mobile Vitest has no renderer, so the formatting rules are pinned on the source. No file under `src` builds a date or
// number string by hand outside `lib/localeFormat.ts`, except `lib/sessionState.ts` (an `en-CA` call that builds an ISO date key, never shown) and the
// calls the table below lists: each belongs to the screen story that rewrites that screen and converts it to a pattern of `localeFormat.ts`. The
// ceilings only go down; Story 38.4 requires the table to be empty.

const SRC = fileURLToPath(new URL('..', import.meta.url));

function stripComments(code: string): string {
  return code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
}

function sourceFiles(dir: string): string[] {
  const found: string[] = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) found.push(...sourceFiles(path));
    else if (/\.(ts|tsx)$/.test(name) && !/\.test\.(ts|tsx)$/.test(name)) found.push(path);
  }
  return found;
}

function rel(path: string): string {
  return path.slice(SRC.length).split('\\').join('/').replace(/^\//, '');
}

const RAW_CALL = /\.toLocale(?:Date|Time)?String\s*\(|Intl\.(?:DateTimeFormat|NumberFormat)\s*\(/g;
const FIRST_DAY_READ = /\b(?:weekInfo|getWeekInfo|firstDay)\b/;

/** The raw calls left in place, per file, with the story that converts each one. */
const CEILINGS: Record<string, { calls: number; story: string }> = {
  'lib/weeklyGoalSheet.ts': { calls: 1, story: '35.8' },
  'lib/homeView.ts': { calls: 1, story: '34.4 (the hero\'s "expires" date, formatDateOnly; 34.3 moved three here, 34.6 converted the other two)' },
  'app/onboarding/plan.tsx': { calls: 1, story: '37.7' },
};

const ALLOWED_WHOLE_FILES = new Set(['lib/localeFormat.ts', 'lib/sessionState.ts']);

const files = sourceFiles(SRC);

describe('no raw date or number call outside the formatting module', () => {
  it('the table holds exactly the three calls the stories leave', () => {
    expect(Object.values(CEILINGS).reduce((sum, entry) => sum + entry.calls, 0)).toBe(3);
  });

  it('every file is within its ceiling, and a file not in the table has none', () => {
    const over: string[] = [];
    for (const path of files) {
      const name = rel(path);
      if (ALLOWED_WHOLE_FILES.has(name)) continue;
      const count = (stripComments(readFileSync(path, 'utf8')).match(RAW_CALL) ?? []).length;
      const ceiling = CEILINGS[name]?.calls ?? 0;
      if (count > ceiling) over.push(`${name}: ${count} raw call(s), ceiling ${ceiling}`);
    }
    expect(over).toEqual([]);
  });

  it('a ceiling is tight: the table lists only files that still hold the calls (ceilings go down, never up)', () => {
    const stale: string[] = [];
    for (const [name, entry] of Object.entries(CEILINGS)) {
      const count = (stripComments(readFileSync(join(SRC, name), 'utf8')).match(RAW_CALL) ?? []).length;
      if (count !== entry.calls) stale.push(`${name}: ${count} raw call(s), table says ${entry.calls}`);
    }
    expect(stale).toEqual([]);
  });

  it('sessionState keeps its single en-CA ISO date key and localeFormat holds the only other constructions', () => {
    const session = stripComments(readFileSync(join(SRC, 'lib/sessionState.ts'), 'utf8'));
    expect(session.match(RAW_CALL)).toHaveLength(1);
    expect(session).toContain("'en-CA'");
    const module = stripComments(readFileSync(join(SRC, 'lib/localeFormat.ts'), 'utf8'));
    expect(module.match(RAW_CALL)).toHaveLength(2);
  });

  // Story 36.12: the notifications screen's own converted call moved to the Story 33.1 patterns (`formatRelativeDay` and `formatTime`, through `lib/notificationsView.ts`), so it no
  // longer holds `formatWithLocale`; four converted calls remain, in three files (RewardsCard has two).
  it('the four converted calls, in three files (RewardsCard has two), route through formatWithLocale', () => {
    let calls = 0;
    for (const name of ['components/RewardsCard.tsx', 'lib/clockTime.ts', 'lib/checkinView.ts']) {
      const code = stripComments(readFileSync(join(SRC, name), 'utf8'));
      expect(code, name).toContain('formatWithLocale(');
      expect(code.match(RAW_CALL), name).toBeNull();
      calls += code.match(/formatWithLocale\(/g)?.length ?? 0;
    }
    expect(calls).toBeGreaterThanOrEqual(4);
  });

  it('the notifications screen formats its days and times through formatRelativeDay and formatTime and holds no raw call', () => {
    for (const name of ['app/notifications.tsx', 'lib/notificationsView.ts']) {
      const code = stripComments(readFileSync(join(SRC, name), 'utf8'));
      expect(code.match(RAW_CALL), name).toBeNull();
      expect(code, name).not.toContain('formatWithLocale(');
    }
    const view = stripComments(readFileSync(join(SRC, 'lib/notificationsView.ts'), 'utf8'));
    expect(view).toContain('formatRelativeDay(');
    expect(view).toContain('formatTime(');
  });

  // Story 36.7: the workout plan's own converted call moved to the Story 33.1 pattern (`formatShortDate`, through `lib/workoutPlanView.ts`), so it no longer holds
  // `formatWithLocale`; it and the pure file that formats its dates still hold no raw call.
  it('the workout plan formats its dates through formatShortDate and holds no raw call', () => {
    for (const name of ['app/workout-plan.tsx', 'lib/workoutPlanView.ts']) {
      const code = stripComments(readFileSync(join(SRC, name), 'utf8'));
      expect(code.match(RAW_CALL), name).toBeNull();
    }
    expect(stripComments(readFileSync(join(SRC, 'lib/workoutPlanView.ts'), 'utf8'))).toContain('formatShortDate(');
  });
});

// Story 36.8: the plan and the receipt moved their dates to the Story 33.1 patterns (`formatShortDate`, `formatTime`, through `lib/planDetailsView.ts` and
// `lib/paymentReceiptView.ts`), so the table above lost their two raw calls; they and the pure files that format their dates hold none.
describe('the plan and the receipt hold no raw date call (Story 36.8)', () => {
  it('neither screen nor either view file has a raw date or number call, and the two views use the formatters', () => {
    for (const name of ['app/plan.tsx', 'app/(tabs)/history/payment/[id].tsx', 'lib/planDetailsView.ts', 'lib/paymentReceiptView.ts']) {
      const code = stripComments(readFileSync(join(SRC, name), 'utf8'));
      expect(code.match(RAW_CALL), name).toBeNull();
      expect(code, name).not.toContain('formatWithLocale(');
    }
    expect(stripComments(readFileSync(join(SRC, 'lib/planDetailsView.ts'), 'utf8'))).toContain('formatShortDate(');
    expect(stripComments(readFileSync(join(SRC, 'lib/paymentReceiptView.ts'), 'utf8'))).toContain('formatTime(');
  });
});

// Story 36.9: History moved its dates to the Story 33.1 patterns (`formatShortDate`, `formatTime`, `formatMonthYear`, through `lib/historyView.ts`), so the table above lost its two raw
// calls (three are left: Story 35.8, 34.x and 37.7); the screen and the pure file hold none.
describe('History holds no raw date call (Story 36.9)', () => {
  it('neither the screen nor the view file has a raw date or number call, and the view uses the formatters', () => {
    for (const name of ['app/(tabs)/history/index.tsx', 'lib/historyView.ts']) {
      const code = stripComments(readFileSync(join(SRC, name), 'utf8'));
      expect(code.match(RAW_CALL), name).toBeNull();
      expect(code, name).not.toContain('formatWithLocale(');
    }
    const view = stripComments(readFileSync(join(SRC, 'lib/historyView.ts'), 'utf8'));
    for (const formatter of ['formatShortDate(', 'formatTime(', 'formatMonthYear(', 'formatFcfa(']) expect(view).toContain(formatter);
  });
});

describe('the week starts on Monday and no file asks the platform otherwise', () => {
  it('no file under src reads a locale first day of the week', () => {
    const readers = files.filter((path) => FIRST_DAY_READ.test(stripComments(readFileSync(path, 'utf8')))).map(rel);
    expect(readers).toEqual([]);
  });
});

describe('weeklyRing.source.test.ts still pins the calendar code', () => {
  it('calendarGrid has exactly one timeZone UTC and the pin is still in the test', () => {
    const grid = stripComments(readFileSync(join(SRC, 'lib/calendarGrid.ts'), 'utf8'));
    expect(grid.match(/timeZone:/g)).toHaveLength(1);
    const pin = readFileSync(join(SRC, 'lib/weeklyRing.source.test.ts'), 'utf8');
    expect(pin).toContain("expect(grid.match(/timeZone:/g)).toHaveLength(1)");
  });
});

describe('the spoken module has no second amount formatter', () => {
  it('lib/spoken.ts imports the digits from localeFormat and builds none itself', () => {
    const spoken = stripComments(readFileSync(join(SRC, 'lib/spoken.ts'), 'utf8'));
    expect(spoken).toContain("from '@/lib/localeFormat'");
    expect(spoken).toContain('formatAmountDigits(');
    expect(spoken).not.toContain('groupAmountDigits');
  });
});
