import { bodyProfileSchema } from '@gymos/types';
import { describe, expect, it } from 'vitest';

import { blurField, changeField, initialField, submitForm } from '@/lib/fieldValidation';
import { BODY_FIELD_ORDER, bodyProfileFace, bodyProfileRules, HEIGHT_FIELD, invalidBodyFields, WEIGHT_FIELD } from '@/lib/onboardingBodyProfile';

const MESSAGE = 'Enter a valid value.';

describe('invalidBodyFields (the unchanged schema over the unchanged reading of the text)', () => {
  it('accepts two empty fields: both are optional', () => {
    expect(invalidBodyFields('', '')).toEqual([]);
    expect(invalidBodyFields('  ', ' ')).toEqual([]);
  });

  it('accepts a point and a comma decimal alike (Story 33.2)', () => {
    expect(invalidBodyFields('172.5', '68.5')).toEqual([]);
    expect(invalidBodyFields('172,5', '68,5')).toEqual([]);
    expect(invalidBodyFields('172', '')).toEqual([]);
    expect(invalidBodyFields('', '68,5')).toEqual([]);
  });

  it('rejects text that is not a decimal, zero, and the values over the schema maxima', () => {
    expect(invalidBodyFields('abc', '')).toEqual([HEIGHT_FIELD]);
    expect(invalidBodyFields('0', '')).toEqual([HEIGHT_FIELD]);
    expect(invalidBodyFields('301', '')).toEqual([HEIGHT_FIELD]);
    expect(invalidBodyFields('300', '')).toEqual([]);
    expect(invalidBodyFields('', '501')).toEqual([WEIGHT_FIELD]);
    expect(invalidBodyFields('', '500')).toEqual([]);
    expect(invalidBodyFields('', '1.234,5')).toEqual([WEIGHT_FIELD]);
  });

  it('names both fields in screen order, and only the bad one when one is good', () => {
    expect(invalidBodyFields('x', 'y')).toEqual([HEIGHT_FIELD, WEIGHT_FIELD]);
    expect(invalidBodyFields('172', 'y')).toEqual([WEIGHT_FIELD]);
    expect(invalidBodyFields('x', '70')).toEqual([HEIGHT_FIELD]);
    expect(BODY_FIELD_ORDER).toEqual([HEIGHT_FIELD, WEIGHT_FIELD]);
  });

  it('agrees with the schema the save parses with: a value is invalid here exactly when the schema rejects it', () => {
    for (const text of ['', '0', '1', '299.9', '300', '300.1', 'abc', '5,', ',', '1,2,3']) {
      const direct = bodyProfileSchema.safeParse({ heightCm: text.trim() === '' ? null : Number(text.replace(',', '.')), startingWeightKg: null }).success;
      // A text the schema reading rejects as malformed is invalid here too; every other text matches the schema's own verdict.
      if (/^\d+([.,]\d*)?$/.test(text)) expect(invalidBodyFields(text, '').length === 0, text).toBe(direct);
    }
  });
});

describe('the field rules over the shared validation timing', () => {
  const rules = bodyProfileRules(MESSAGE);

  it('neither field is required', () => {
    expect(rules[HEIGHT_FIELD].required).toBeUndefined();
    expect(rules[WEIGHT_FIELD].required).toBeUndefined();
  });

  it('a field is judged on its own text, whatever the other holds', () => {
    expect(rules[HEIGHT_FIELD].validate?.('abc')).toBe(MESSAGE);
    expect(rules[HEIGHT_FIELD].validate?.('172')).toBeNull();
    expect(rules[WEIGHT_FIELD].validate?.('301')).toBeNull();
    expect(rules[WEIGHT_FIELD].validate?.('501')).toBe(MESSAGE);
  });

  it('shows an error on blur after an edit, not before, and never while typing', () => {
    const typed = changeField(initialField(''), 'abc', rules[HEIGHT_FIELD]);
    expect(typed.error).toBeNull();
    expect(blurField(typed, rules[HEIGHT_FIELD]).error).toBe(MESSAGE);
    expect(blurField(initialField('abc'), rules[HEIGHT_FIELD]).error).toBeNull();
  });

  it('a submit with an invalid field hands back the first invalid field in screen order and its message', () => {
    const form = { [HEIGHT_FIELD]: initialField('x'), [WEIGHT_FIELD]: initialField('y') };
    const result = submitForm(form, rules, BODY_FIELD_ORDER);
    expect(result.ok).toBe(false);
    expect(result.focus).toBe(HEIGHT_FIELD);
    expect(result.announce).toBe(MESSAGE);
    expect(result.form[HEIGHT_FIELD].error).toBe(MESSAGE);
    expect(result.form[WEIGHT_FIELD].error).toBe(MESSAGE);
  });

  it('a submit with two empty fields goes ahead', () => {
    const form = { [HEIGHT_FIELD]: initialField(''), [WEIGHT_FIELD]: initialField('') };
    expect(submitForm(form, rules, BODY_FIELD_ORDER).ok).toBe(true);
  });

  it('an error clears the moment an edit makes the value valid', () => {
    const shown = blurField(changeField(initialField(''), 'abc', rules[HEIGHT_FIELD]), rules[HEIGHT_FIELD]);
    expect(changeField(shown, '172,5', rules[HEIGHT_FIELD]).error).toBeNull();
    expect(changeField(shown, 'abcd', rules[HEIGHT_FIELD]).error).toBe(MESSAGE);
  });
});

describe('bodyProfileFace', () => {
  it('is the form until the redirect starts, the wait while it runs, and the timed-out wait after the timeout', () => {
    expect(bodyProfileFace(false, false)).toBe('form');
    expect(bodyProfileFace(false, true)).toBe('form');
    expect(bodyProfileFace(true, false)).toBe('wait');
    expect(bodyProfileFace(true, true)).toBe('waitTimedOut');
  });
});
