import { createInstance } from 'i18next';
import { describe, expect, it } from 'vitest';

import en from '@/locales/en.json';
import fr from '@/locales/fr.json';

import type { ProgressEntryRow } from '@/services/progress';
import { deleteStateOf, entriesByMonth, entriesHero, entriesNewestFirst, photoBoxHeight, PHOTO_BOX_MAX_RATIO, photoViewerState, summarizeEntry, validLoggedAt } from './progressEntriesView';

function entry(partial: Partial<ProgressEntryRow> & { id: string }): ProgressEntryRow {
  return { weightKg: null, waistCm: null, chestCm: null, hipsCm: null, armsCm: null, thighsCm: null, note: null, loggedAt: '2026-11-10T08:00:00.000Z', ...partial };
}

/** A translator that returns the key, so the test reads which field names were chosen and in which order. */
const t = (key: string) => key.replace('progress.entries.', '');

describe('summarizeEntry (field names only, never a value)', () => {
  it('names each recorded field in the fixed order', () => {
    const all = entry({ id: 'a', weightKg: 80, waistCm: 90, chestCm: 100, hipsCm: 95, armsCm: 35, thighsCm: 60, note: 'felt good' });
    expect(summarizeEntry(all, t)).toBe('fieldWeight, fieldWaist, fieldChest, fieldHips, fieldArms, fieldThighs, fieldNote');
  });

  it('names only the fields that were recorded', () => {
    expect(summarizeEntry(entry({ id: 'a', weightKg: 80 }), t)).toBe('fieldWeight');
    expect(summarizeEntry(entry({ id: 'a', armsCm: 35, note: 'x' }), t)).toBe('fieldArms, fieldNote');
  });

  it('says "No details" for an entry with nothing recorded', () => {
    expect(summarizeEntry(entry({ id: 'a' }), t)).toBe('fieldNone');
  });

  it('a zero is a recorded value (the test is "not null", as before)', () => {
    expect(summarizeEntry(entry({ id: 'a', weightKg: 0 }), t)).toBe('fieldWeight');
  });

  it('never prints a value', () => {
    expect(summarizeEntry(entry({ id: 'a', weightKg: 81.5, note: 'secret note' }), t)).not.toMatch(/81|secret/);
  });
});

describe('entriesNewestFirst', () => {
  it('reverses the ascending list the service returns and leaves the input alone', () => {
    const ascending = [entry({ id: 'old' }), entry({ id: 'mid' }), entry({ id: 'new' })];
    const copy = [...ascending];
    expect(entriesNewestFirst(ascending).map((row) => row.id)).toEqual(['new', 'mid', 'old']);
    expect(ascending).toEqual(copy);
  });

  it('an empty list stays empty', () => {
    expect(entriesNewestFirst([])).toEqual([]);
  });
});

describe('deleteStateOf (Delete is off offline or while another delete runs)', () => {
  it('is enabled online with nothing running', () => {
    expect(deleteStateOf({ isConnected: true, deletingId: null, rowId: 'a' })).toBe('enabled');
  });

  it('shows the row that is deleting as deleting', () => {
    expect(deleteStateOf({ isConnected: true, deletingId: 'a', rowId: 'a' })).toBe('deleting');
  });

  it('disables every other row while one deletes', () => {
    expect(deleteStateOf({ isConnected: true, deletingId: 'a', rowId: 'b' })).toBe('disabled');
  });

  it('disables every row offline', () => {
    expect(deleteStateOf({ isConnected: false, deletingId: null, rowId: 'a' })).toBe('disabled');
  });

  it('a delete that was running when the phone went offline still shows its spinner', () => {
    expect(deleteStateOf({ isConnected: false, deletingId: 'a', rowId: 'a' })).toBe('deleting');
    expect(deleteStateOf({ isConnected: false, deletingId: 'a', rowId: 'b' })).toBe('disabled');
  });
});

describe('photoBoxHeight (at most 60% of the window)', () => {
  it('is 60% of the window height, rounded', () => {
    expect(PHOTO_BOX_MAX_RATIO).toBe(0.6);
    expect(photoBoxHeight(800)).toBe(480);
    expect(photoBoxHeight(667)).toBe(400);
    expect(photoBoxHeight(851)).toBe(511);
  });

  it('never exceeds the bound and is never negative', () => {
    for (const height of [0, 1, 320, 640, 932, 1366]) {
      expect(photoBoxHeight(height)).toBeLessThanOrEqual(height * PHOTO_BOX_MAX_RATIO + 0.5);
      expect(photoBoxHeight(height)).toBeGreaterThanOrEqual(0);
    }
    expect(photoBoxHeight(-10)).toBe(0);
    expect(photoBoxHeight(Number.NaN)).toBe(0);
  });
});

describe('photoViewerState (the three states the screen always had)', () => {
  it('is loading while the address is being asked for, whatever the address says', () => {
    expect(photoViewerState(true, null)).toBe('loading');
    expect(photoViewerState(true, 'https://signed')).toBe('loading');
  });

  it('is ready with an address once loading ended', () => {
    expect(photoViewerState(false, 'https://signed')).toBe('ready');
  });

  it('is failed with no address once loading ended', () => {
    expect(photoViewerState(false, null)).toBe('failed');
    expect(photoViewerState(false, '')).toBe('failed');
  });
});

describe('validLoggedAt (the optional date param)', () => {
  it('gives back a parseable date string', () => {
    expect(validLoggedAt('2026-11-10T08:00:00.000Z')).toBe('2026-11-10T08:00:00.000Z');
    expect(validLoggedAt('2026-11-10')).toBe('2026-11-10');
  });

  it('gives null for a missing, empty or unparseable value', () => {
    expect(validLoggedAt(undefined)).toBeNull();
    expect(validLoggedAt('')).toBeNull();
    expect(validLoggedAt('not a date')).toBeNull();
  });
});

// Ladder look (2026-12-06): the hero card of the entries list, with the real catalogues.
function heroT(lng: 'en' | 'fr') {
  const i18n = createInstance();
  void i18n.init({ lng, fallbackLng: 'en', resources: { en: { translation: en }, fr: { translation: fr } }, interpolation: { escapeValue: false }, initAsync: false });
  return (key: string, options?: Record<string, unknown>) => i18n.t(key, options) as string;
}

describe('entriesHero (the entry count and the span of dates)', () => {
  // The service lists oldest first; the span reads the first and the last.
  const rows = [{ loggedAt: '2026-11-03T08:00:00.000Z' }, { loggedAt: '2026-11-10T08:00:00.000Z' }, { loggedAt: '2026-11-24T08:00:00.000Z' }];

  it('counts the entries and joins the first and the last date, in English and in French', () => {
    const hero = entriesHero(rows, 'en', heroT('en'));
    expect(hero.count).toBe(3);
    expect(hero.line).toBe('3 entries, newest first');
    expect(hero.range).toMatch(/^3 Nov.* – .*24 Nov/);
    expect(hero.spoken).toBe(`${hero.line}. ${hero.range}`);
    const heroFr = entriesHero(rows, 'fr', heroT('fr'));
    expect(heroFr.line).toBe('3 entrées, les plus récentes d\'abord');
    expect(heroFr.range).toMatch(/^3 .* – 24 /);
  });

  it('one entry, or several on the same day, shows the one date with no dash', () => {
    const single = entriesHero([rows[0]], 'en', heroT('en'));
    expect(single.line).toBe('1 entry, newest first');
    expect(single.range).not.toContain('–');
    const sameDay = entriesHero([{ loggedAt: '2026-11-03T08:00:00.000Z' }, { loggedAt: '2026-11-03T18:00:00.000Z' }], 'en', heroT('en'));
    expect(sameDay.range).not.toContain('–');
  });

  it('no entry has no span', () => {
    const hero = entriesHero([], 'en', heroT('en'));
    expect(hero.count).toBe(0);
    expect(hero.range).toBeNull();
    expect(hero.spoken).toBe(hero.line);
  });

  it('takes the earliest and the latest date whatever the order the entries come in', () => {
    const newestFirst = [...rows].reverse();
    expect(entriesHero(newestFirst, 'en', heroT('en')).range).toBe(entriesHero(rows, 'en', heroT('en')).range);
    const shuffled = [rows[1], rows[2], rows[0]];
    expect(entriesHero(shuffled, 'fr', heroT('fr')).range).toBe(entriesHero(rows, 'fr', heroT('fr')).range);
  });

  it('ignores an unreadable date, and with none readable has no span and keeps the sentence', () => {
    const one = entriesHero([{ loggedAt: 'not a date' }, { loggedAt: '2026-11-03T08:00:00.000Z' }], 'en', heroT('en'));
    expect(one.range).not.toBeNull();
    expect(one.range).not.toContain('–');
    const none = entriesHero([{ loggedAt: 'not a date' }], 'en', heroT('en'));
    expect(none.range).toBeNull();
    expect(none.spoken).toBe(none.line);
  });
});

describe('entriesByMonth (one card per month, newest first)', () => {
  const entries = [
    { id: 'c', loggedAt: '2026-12-03T08:00:00.000Z' },
    { id: 'b', loggedAt: '2026-11-16T08:00:00.000Z' },
    { id: 'a', loggedAt: '2026-11-02T08:00:00.000Z' },
  ];
  const rows = entries.map((entry) => ({ id: entry.id }));

  it('groups two months in order, keyed by the month key, each as one list item', () => {
    const months = entriesByMonth(entries, rows, 'en');
    expect(months.map((month) => month.key)).toEqual(['2026-12', '2026-11']);
    expect(months.map((month) => month.title)).toEqual(['December 2026', 'November 2026']);
    expect(months[0].data[0].map((row) => row.id)).toEqual(['c']);
    expect(months[1].data[0].map((row) => row.id)).toEqual(['b', 'a']);
  });

  it('keeps a month\'s key when its first row is deleted', () => {
    const afterDelete = entriesByMonth(entries.filter((entry) => entry.id !== 'b'), rows.filter((row) => row.id !== 'b'), 'en');
    expect(afterDelete.map((month) => month.key)).toEqual(['2026-12', '2026-11']);
  });

  it('writes the month titles in French', () => {
    expect(entriesByMonth(entries, rows, 'fr').map((month) => month.title)).toEqual(['décembre 2026', 'novembre 2026']);
  });

  it('a row whose date cannot be read, or that has no entry, joins the month before it', () => {
    const odd = [...entries.slice(0, 2), { id: 'x', loggedAt: 'not a date' }];
    const withOdd = entriesByMonth(odd, [...rows.slice(0, 2), { id: 'x' }, { id: 'ghost' }], 'en');
    expect(withOdd.map((month) => month.key)).toEqual(['2026-12', '2026-11']);
    expect(withOdd[1].data[0].map((row) => row.id)).toEqual(['b', 'x', 'ghost']);
  });

  it('a row with no readable date at the start of the list gets an untitled section; an empty list has none', () => {
    const first = entriesByMonth([{ id: 'x', loggedAt: 'not a date' }], [{ id: 'x' }], 'en');
    expect(first).toHaveLength(1);
    expect(first[0].title).toBe('');
    expect(entriesByMonth([], [], 'en')).toEqual([]);
  });
});
