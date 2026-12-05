import { describe, expect, it } from 'vitest';

import {
  addDays,
  dayHeaderParts,
  dayKeyOf,
  groupByDay,
  jumpTarget,
  sectionAtTop,
  stripCells,
  todayKeyOf,
  weekOf,
  type DayGroup,
} from '@/lib/classDayStrip';

// Story 35.2: every instant is built from LOCAL components, so the cases mean the same in any time zone the test machine is in.
const at = (year: number, month: number, day: number, hour = 9, minute = 0) => new Date(year, month - 1, day, hour, minute);
const iso = (date: Date) => date.toISOString();

interface Row {
  readonly id: string;
  readonly scheduledAt: string;
}
const row = (id: string, date: Date): Row => ({ id, scheduledAt: iso(date) });

/** What must hold of any grouping: each row once, in exactly one group, the groups' rows in server order, and every row under its own day. */
function groupingProblems(groups: readonly DayGroup<Row>[], rows: readonly Row[]): string[] {
  const problems: string[] = [];
  const seen = groups.flatMap((group) => group.rows.map((r) => r.id));
  if (seen.length !== rows.length) problems.push(`row count ${seen.length} is not ${rows.length}`);
  for (const r of rows) {
    const homes = groups.filter((group) => group.rows.some((member) => member.id === r.id));
    if (homes.length !== 1) problems.push(`${r.id} is in ${homes.length} groups`);
    else if (homes[0].dayKey !== dayKeyOf(r.scheduledAt)) problems.push(`${r.id} is under ${homes[0].dayKey}`);
  }
  const order = (ids: readonly string[]) => rows.map((r) => r.id).filter((id) => ids.includes(id));
  for (const group of groups) {
    const ids = group.rows.map((member) => member.id);
    if (JSON.stringify(ids) !== JSON.stringify(order(ids))) problems.push(`${group.dayKey} is out of server order`);
  }
  return problems;
}

describe('dayKeyOf', () => {
  it('is the phone-local calendar day, padded', () => {
    expect(dayKeyOf(at(2026, 3, 4, 0, 5))).toBe('2026-03-04');
    expect(dayKeyOf(at(2026, 3, 4, 23, 59))).toBe('2026-03-04');
    expect(dayKeyOf(iso(at(2026, 11, 28, 23, 30)))).toBe('2026-11-28');
    expect(dayKeyOf(at(2026, 11, 28, 12).getTime())).toBe('2026-11-28');
  });

  it('is empty for an instant that is not a date', () => {
    expect(dayKeyOf('not a date')).toBe('');
    expect(dayKeyOf(Number.NaN)).toBe('');
  });
});

describe('todayKeyOf', () => {
  it('is the day key of the instant it is given, and of the clock when it is given none', () => {
    expect(todayKeyOf(at(2026, 12, 31, 23, 59))).toBe('2026-12-31');
    expect(todayKeyOf(at(2027, 1, 1, 0, 0).getTime())).toBe('2027-01-01');
    expect(todayKeyOf()).toBe(dayKeyOf(new Date()));
  });
});

describe('addDays', () => {
  it('crosses a month end and a year end, forwards and backwards', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-01-01', -1)).toBe('2026-12-31');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2026-11-28', 0)).toBe('2026-11-28');
  });

  it('is empty for a key that is not a day', () => {
    expect(addDays('', 1)).toBe('');
    expect(addDays('28/11/2026', 1)).toBe('');
  });
});

describe('groupByDay (the grouping invariant)', () => {
  const rows = [
    row('a', at(2026, 12, 30, 9)),
    row('b', at(2026, 12, 30, 18)),
    row('c', at(2026, 12, 31, 23, 30)),
    row('d', at(2027, 1, 1, 0, 15)),
    row('e', at(2027, 1, 8, 7)),
  ];

  it('three headers across two weeks, rows in server order, each row once', () => {
    const three = [rows[0], rows[1], rows[2], rows[4]];
    const groups = groupByDay(three);
    expect(groups.map((g) => g.dayKey)).toEqual(['2026-12-30', '2026-12-31', '2027-01-08']);
    expect(groups.map((g) => g.rows.map((r) => r.id))).toEqual([['a', 'b'], ['c'], ['e']]);
    expect(groupingProblems(groups, three)).toEqual([]);
  });

  it('a late class stays on its own evening and one just after midnight is on the next day, across the year end', () => {
    const groups = groupByDay(rows);
    expect(groups.map((g) => g.dayKey)).toEqual(['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-08']);
    expect(groupingProblems(groups, rows)).toEqual([]);
  });

  it('keeps the server order inside a day, even when it is not by time', () => {
    const odd = [row('late', at(2026, 11, 28, 18)), row('early', at(2026, 11, 28, 7)), row('next', at(2026, 11, 29, 7))];
    const groups = groupByDay(odd);
    expect(groups[0].rows.map((r) => r.id)).toEqual(['late', 'early']);
    expect(groupingProblems(groups, odd)).toEqual([]);
  });

  it('gathers a day that comes back later in the list under one header', () => {
    const split = [row('x', at(2026, 11, 28, 7)), row('y', at(2026, 11, 29, 7)), row('z', at(2026, 11, 28, 20))];
    const groups = groupByDay(split);
    expect(groups.map((g) => g.dayKey)).toEqual(['2026-11-28', '2026-11-29']);
    expect(groupingProblems(groups, split)).toEqual([]);
  });

  it('is empty for no rows and keeps a row with no date rather than dropping it', () => {
    expect(groupByDay([])).toEqual([]);
    const broken = [row('ok', at(2026, 11, 28)), { id: 'bad', scheduledAt: 'nope' }];
    const groups = groupByDay(broken);
    expect(groups.map((g) => g.dayKey)).toEqual(['2026-11-28', '']);
    expect(groupingProblems(groups, broken)).toEqual([]);
  });

  it('the invariant check can fail (negative control): it names a dropped row, a duplicated row and a wrong day', () => {
    const real = groupByDay(rows);
    const dropped = real.map((g, i) => (i === 0 ? { ...g, rows: g.rows.slice(1) } : g));
    expect(groupingProblems(dropped, rows).length).toBeGreaterThan(0);
    const duplicated = real.map((g, i) => (i === 1 ? { ...g, rows: [...g.rows, rows[0]] } : g));
    expect(groupingProblems(duplicated, rows).length).toBeGreaterThan(0);
    const wrongDay = real.map((g, i) => (i === 0 ? { ...g, dayKey: '2026-12-29' } : g));
    expect(groupingProblems(wrongDay, rows).length).toBeGreaterThan(0);
    const reordered = real.map((g, i) => (i === 0 ? { ...g, rows: [...g.rows].reverse() } : g));
    expect(groupingProblems(reordered, rows).length).toBeGreaterThan(0);
  });
});

describe('weekOf', () => {
  it('runs Monday to Sunday for any day in it', () => {
    const expected = ['2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27', '2026-11-28', '2026-11-29'];
    for (const day of expected) expect(weekOf(day)).toEqual(expected);
    expect(dayKeyOf(at(2026, 11, 23))).toBe(weekOf('2026-11-29')[0]);
  });

  it('a Sunday belongs to the week that ends on it, and a Monday starts the next', () => {
    expect(weekOf('2026-11-29')[6]).toBe('2026-11-29');
    expect(weekOf('2026-11-30')[0]).toBe('2026-11-30');
  });

  it('crosses a month end and a year end', () => {
    expect(weekOf('2026-12-31')).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03']);
    expect(weekOf('2026-03-01')[0]).toBe('2026-02-23');
    expect(weekOf('2026-03-01')[6]).toBe('2026-03-01');
  });

  it('is empty for a key that is not a day', () => {
    expect(weekOf('')).toEqual([]);
    expect(weekOf('soon')).toEqual([]);
  });
});

describe('stripCells', () => {
  const week = weekOf('2026-11-25');

  it('marks sessions, today, selected and past from the keys', () => {
    const cells = stripCells(week, ['2026-11-25', '2026-11-28'], '2026-11-25', '2026-11-28');
    expect(cells.map((c) => c.dayKey)).toEqual(week);
    expect(cells.map((c) => c.dayOfMonth)).toEqual([23, 24, 25, 26, 27, 28, 29]);
    expect(cells.map((c) => c.hasSessions)).toEqual([false, false, true, false, false, true, false]);
    expect(cells.map((c) => c.isToday)).toEqual([false, false, true, false, false, false, false]);
    expect(cells.map((c) => c.isSelected)).toEqual([false, false, false, false, false, true, false]);
    expect(cells.map((c) => c.isPast)).toEqual([true, true, false, false, false, false, false]);
  });

  it('shows no today, past or selected mark for a week away from them, across the year end', () => {
    const cells = stripCells(weekOf('2027-01-01'), [], '2026-11-25', '2026-11-25');
    expect(cells.some((c) => c.isToday || c.isSelected || c.isPast)).toBe(false);
    expect(cells.map((c) => c.dayOfMonth)).toEqual([28, 29, 30, 31, 1, 2, 3]);
  });

  it('a past week is all past', () => {
    expect(stripCells(week, [], '2026-12-30', '2026-12-30').every((c) => c.isPast)).toBe(true);
  });
});

describe('jumpTarget', () => {
  const groups = [{ dayKey: '2026-11-25' }, { dayKey: '2026-11-28' }, { dayKey: '2026-12-02' }];

  it('goes to the cell\'s own group when it has one', () => {
    expect(jumpTarget('2026-11-25', groups)).toBe(0);
    expect(jumpTarget('2026-12-02', groups)).toBe(2);
  });

  it('goes to the next day with classes when the cell has none, across a month end', () => {
    expect(jumpTarget('2026-11-26', groups)).toBe(1);
    expect(jumpTarget('2026-11-29', groups)).toBe(2);
    expect(jumpTarget('2026-11-01', groups)).toBe(0);
  });

  it('does nothing (null) when no later day has classes, or there are no groups', () => {
    expect(jumpTarget('2026-12-03', groups)).toBeNull();
    expect(jumpTarget('2027-01-01', groups)).toBeNull();
    expect(jumpTarget('2026-11-25', [])).toBeNull();
  });

  it('picks the earliest later day even when the groups are not in day order', () => {
    expect(jumpTarget('2026-11-26', [{ dayKey: '2026-12-02' }, { dayKey: '2026-11-28' }])).toBe(1);
  });
});

describe('sectionAtTop', () => {
  it('is the smallest section index on screen', () => {
    expect(sectionAtTop([2, 3, 3, 4])).toBe(2);
    expect(sectionAtTop([4, 2, 3])).toBe(2);
    expect(sectionAtTop([0])).toBe(0);
  });

  it('is null when nothing is on screen, and ignores anything that is not an index', () => {
    expect(sectionAtTop([])).toBeNull();
    expect(sectionAtTop([Number.NaN, -1, 1.5])).toBeNull();
    expect(sectionAtTop([Number.NaN, 3])).toBe(3);
  });
});

describe('dayHeaderParts', () => {
  it('names today and tomorrow, and nothing else', () => {
    expect(dayHeaderParts('2026-11-28', '2026-11-28')).toEqual({ relative: 'today' });
    expect(dayHeaderParts('2026-11-29', '2026-11-28')).toEqual({ relative: 'tomorrow' });
    expect(dayHeaderParts('2026-11-30', '2026-11-28')).toEqual({ relative: null });
    expect(dayHeaderParts('2026-11-27', '2026-11-28')).toEqual({ relative: null });
  });

  it('tomorrow crosses a month end and a year end', () => {
    expect(dayHeaderParts('2026-12-01', '2026-11-30')).toEqual({ relative: 'tomorrow' });
    expect(dayHeaderParts('2027-01-01', '2026-12-31')).toEqual({ relative: 'tomorrow' });
  });

  it('names nothing for an empty key', () => {
    expect(dayHeaderParts('', '2026-11-28')).toEqual({ relative: null });
    expect(dayHeaderParts('2026-11-28', '')).toEqual({ relative: null });
  });
});
