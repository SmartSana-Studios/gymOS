import { describe, expect, it, vi } from 'vitest';

import {
  invalidEntryFields,
  LOG_ENTRY_FIELD_ORDER,
  LOG_ENTRY_MEASUREMENT_FIELDS,
  LOG_ENTRY_NUMERIC_FIELDS,
  LOG_ENTRY_PHOTO_ERROR_KEYS,
  measurementColumns,
  photoActionsStack,
  photoErrorOf,
  type LogEntryText,
} from '@/lib/logEntryForm';
import en from '@/locales/en.json';
import fr from '@/locales/fr.json';

// `lib/a11y.ts` (the 1.3 threshold) imports react-native: the suite has no renderer, so it is mocked, as in largeFontLayout.test.ts.
vi.mock('react-native', () => ({ AccessibilityInfo: {}, Platform: { OS: 'ios' } }));

const EMPTY: LogEntryText = { weightKg: '', waistCm: '', chestCm: '', hipsCm: '', armsCm: '', thighsCm: '', note: '' };
const text = (over: Partial<LogEntryText>): LogEntryText => ({ ...EMPTY, ...over });

describe('the field order', () => {
  it('is Weight, then Waist, Chest, Hips, Arms, Thighs, then the note', () => {
    expect([...LOG_ENTRY_NUMERIC_FIELDS]).toEqual(['weightKg', 'waistCm', 'chestCm', 'hipsCm', 'armsCm', 'thighsCm']);
    expect([...LOG_ENTRY_MEASUREMENT_FIELDS]).toEqual(['waistCm', 'chestCm', 'hipsCm', 'armsCm', 'thighsCm']);
    expect([...LOG_ENTRY_FIELD_ORDER]).toEqual([...LOG_ENTRY_NUMERIC_FIELDS, 'note']);
  });
});

describe('measurementColumns (UX-DR84)', () => {
  it('is two columns above 360 points and up to and including 130% font scale', () => {
    expect(measurementColumns(361, 1)).toBe(2);
    expect(measurementColumns(412, 1.3)).toBe(2);
    expect(measurementColumns(390, 0.85)).toBe(2);
  });
  it('is one column at 360 points or less', () => {
    for (const width of [290, 320, 360]) expect(measurementColumns(width, 1)).toBe(1);
  });
  it('is one column above 130% font scale, whatever the width', () => {
    for (const scale of [1.31, 1.5, 2, 3.1]) expect(measurementColumns(430, scale)).toBe(1);
  });
});

describe('invalidEntryFields', () => {
  it('finds nothing in an empty entry or in valid values, a comma included', () => {
    expect(invalidEntryFields(EMPTY)).toEqual([]);
    expect(invalidEntryFields(text({ weightKg: '72.5', waistCm: '80,5', note: 'Felt good' }))).toEqual([]);
    expect(invalidEntryFields(text({ weightKg: '500', waistCm: '300', chestCm: '300', hipsCm: '300', armsCm: '150', thighsCm: '150' }))).toEqual([]);
  });

  it('refuses text that is not a number, zero and values above the schema range, field by field', () => {
    expect(invalidEntryFields(text({ weightKg: 'abc' }))).toEqual(['weightKg']);
    expect(invalidEntryFields(text({ weightKg: '0' }))).toEqual(['weightKg']);
    expect(invalidEntryFields(text({ weightKg: '501' }))).toEqual(['weightKg']);
    expect(invalidEntryFields(text({ waistCm: '301' }))).toEqual(['waistCm']);
    expect(invalidEntryFields(text({ armsCm: '151' }))).toEqual(['armsCm']);
    expect(invalidEntryFields(text({ thighsCm: '1.234,5' }))).toEqual(['thighsCm']);
    expect(invalidEntryFields(text({ hipsCm: '-5' }))).toEqual(['hipsCm']);
  });

  it('returns every refused field in the order the sheet draws them, so focus can go to the first', () => {
    expect(invalidEntryFields(text({ thighsCm: 'x', weightKg: 'x', chestCm: '999' }))).toEqual(['weightKg', 'chestCm', 'thighsCm']);
  });

  it('refuses a note longer than 1000 characters (trimmed) and accepts one of exactly 1000', () => {
    expect(invalidEntryFields(text({ note: 'a'.repeat(1001) }))).toEqual(['note']);
    expect(invalidEntryFields(text({ note: `  ${'a'.repeat(1000)}  ` }))).toEqual([]);
  });

  it('does not treat an empty entry as an invalid field (the sheet keeps Save disabled for that)', () => {
    expect(invalidEntryFields(text({ note: '   ' }))).toEqual([]);
  });
});

describe('the photo field', () => {
  it('reads a picker failure as one of the three problems; anything unknown is an upload failure, as it always was', () => {
    expect(photoErrorOf('permission_denied')).toBe('permission_denied');
    expect(photoErrorOf('too_large')).toBe('too_large');
    expect(photoErrorOf('read_failed')).toBe('upload_failed');
    expect(photoErrorOf('anything else')).toBe('upload_failed');
  });

  it('each problem keeps its existing key, which exists in English and French', () => {
    const lookup = (catalogue: unknown, key: string) => key.split('.').reduce<unknown>((node, part) => (node as Record<string, unknown> | undefined)?.[part], catalogue);
    for (const key of Object.values(LOG_ENTRY_PHOTO_ERROR_KEYS)) {
      expect(typeof lookup(en, key), key).toBe('string');
      expect(typeof lookup(fr, key), key).toBe('string');
    }
  });

  it('the Change and Remove actions drop under the thumbnail above 130% only', () => {
    expect(photoActionsStack(1.3)).toBe(false);
    expect(photoActionsStack(1.31)).toBe(true);
    expect(photoActionsStack(2)).toBe(true);
  });
});

describe('the sheet copy exists in both languages (Story 36.3)', () => {
  it('has the new keys in English and French, with the spec wording in English', () => {
    expect(en.progress.logEntry.saved).toBe('Entry saved');
    expect(en.progress.logEntry.saveHelper).toBe('Add at least one value or a photo');
    expect(en.progress.logEntry.title).toBe('Log progress');
    for (const key of ['saved', 'saveHelper', 'photoLabel', 'photoAdded'] as const) expect(fr.progress.logEntry[key].length).toBeGreaterThan(0);
  });
});
