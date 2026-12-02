import { describe, expect, it } from 'vitest';

import type { ProgressEntryRow } from '@/services/progress';
import { deleteStateOf, entriesNewestFirst, photoBoxHeight, PHOTO_BOX_MAX_RATIO, photoViewerState, summarizeEntry, validLoggedAt } from './progressEntriesView';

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
