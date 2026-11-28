import { describe, expect, it } from 'vitest';

import {
  blurField,
  changeField,
  initialField,
  initialForm,
  isEmpty,
  submitForm,
  submitState,
  type FieldRule,
  type FormRules,
} from './fieldValidation';

// Story 32.9 AC 3 (UX-DR51): the validation timing rule as a pure state machine. Each case below is a row of the spec's I/O matrix.

const digits: FieldRule = { required: true, validate: (v) => (/^\d{9}$/.test(v) ? null : 'Enter nine digits.'), requiredMessage: 'Enter your number.' };
const name: FieldRule = { required: true, validate: (v) => (v.length > 5 ? 'Too long.' : null) };

describe('typing without blur', () => {
  it('never creates an error, however invalid the value is', () => {
    let field = initialField();
    for (const text of ['1', '12', '12x', '12x4']) {
      field = changeField(field, text, digits);
      expect(field.error).toBeNull();
    }
    expect(field.edited).toBe(true);
    expect(field.value).toBe('12x4');
  });
});

describe('blur', () => {
  it('without an edit leaves the field alone, even when its value would be invalid', () => {
    const field = initialField('abc');
    expect(blurField(field, digits)).toBe(field);
    expect(blurField(field, digits).error).toBeNull();
  });

  it('after an edit validates and shows the rule message', () => {
    const field = blurField(changeField(initialField(), '12', digits), digits);
    expect(field.error).toBe('Enter nine digits.');
  });

  it('after an edit with a valid value shows nothing', () => {
    expect(blurField(changeField(initialField(), '123456789', digits), digits).error).toBeNull();
  });

  it('an emptied required field shows no error line (the disabled button covers it)', () => {
    const field = blurField(changeField(changeField(initialField(), '1', digits), '', digits), digits);
    expect(field.error).toBeNull();
    expect(isEmpty(field.value)).toBe(true);
  });

  it('a field with no rule never errors', () => {
    expect(blurField(changeField(initialField(), 'anything'), undefined).error).toBeNull();
  });
});

describe('the error stays until an edit makes the value valid', () => {
  const shown = blurField(changeField(initialField(), '12', digits), digits);

  it('more typing that is still invalid leaves the same message in place', () => {
    const next = changeField(shown, '123', digits);
    expect(next.error).toBe('Enter nine digits.');
    expect(changeField(next, '12a', digits).error).toBe('Enter nine digits.');
  });

  it('an edit that makes it valid clears the error at once, without a blur', () => {
    expect(changeField(shown, '123456789', digits).error).toBeNull();
  });

  it('blurring again without a further edit keeps the error', () => {
    expect(blurField(shown, digits).error).toBe('Enter nine digits.');
  });

  it('clearing the value while an error shows clears it (empty is the disabled button\'s business)', () => {
    expect(changeField(shown, '', digits).error).toBeNull();
  });
});

describe('submit', () => {
  const rules: FormRules = { phone: digits, name };
  const form = initialForm({ phone: '12', name: 'Alexandra' });

  it('validates every field at once and returns the first invalid one in order, with its message to announce', () => {
    const result = submitForm(form, rules, ['phone', 'name']);
    expect(result.ok).toBe(false);
    expect(result.form.phone.error).toBe('Enter nine digits.');
    expect(result.form.name.error).toBe('Too long.');
    expect(result.focus).toBe('phone');
    expect(result.announce).toBe('Enter nine digits.');
  });

  it('follows the order it is given, not the object order', () => {
    const result = submitForm(form, rules, ['name', 'phone']);
    expect(result.focus).toBe('name');
    expect(result.announce).toBe('Too long.');
  });

  it('with one invalid field returns that one', () => {
    const result = submitForm(initialForm({ phone: '123456789', name: 'Alexandra' }), rules, ['phone', 'name']);
    expect(result.focus).toBe('name');
    expect(result.form.phone.error).toBeNull();
  });

  it('passes when every field is valid', () => {
    const result = submitForm(initialForm({ phone: '123456789', name: 'Alex' }), rules);
    expect(result).toMatchObject({ ok: true, focus: null, announce: null });
  });

  it('an empty required field that still reaches submit is invalid and carries its safety-net message', () => {
    const result = submitForm(initialForm({ phone: '', name: 'Alex' }), rules, ['phone', 'name']);
    expect(result.ok).toBe(false);
    expect(result.focus).toBe('phone');
    expect(result.announce).toBe('Enter your number.');
  });

  it('an invalid field is fixed by an edit and the next submit goes through', () => {
    const first = submitForm(form, rules, ['phone', 'name']);
    const fixed = {
      ...first.form,
      phone: changeField(first.form.phone, '123456789', digits),
      name: changeField(first.form.name, 'Alex', name),
    };
    expect(fixed.phone.error).toBeNull();
    expect(submitForm(fixed, rules, ['phone', 'name']).ok).toBe(true);
  });
});

describe('the submit button (UX-DR51)', () => {
  const rules: FormRules = { phone: digits };

  it('is disabled only while a required field is empty, with no helper line', () => {
    expect(submitState(initialForm({ phone: '' }), rules)).toEqual({ disabled: true, helper: null });
    expect(submitState(initialForm({ phone: '   ' }), rules).disabled).toBe(true);
  });

  it('is enabled once a value has been entered, even an invalid one (the tap then validates)', () => {
    expect(submitState(initialForm({ phone: '12' }), rules)).toEqual({ disabled: false, helper: null });
  });

  it('is enabled when no field is required', () => {
    expect(submitState(initialForm({ note: '' }), { note: {} }).disabled).toBe(false);
  });
});

describe('the "at least one value" rule with a persistent helper line', () => {
  const rules: FormRules = { weight: {}, waist: {}, note: {} };
  const atLeastOne = (otherPresent = false) => ({ fields: ['weight', 'waist', 'note'], helper: 'Add at least one value or a photo', otherPresent });

  it('is disabled with the helper while nothing is present', () => {
    expect(submitState(initialForm({ weight: '', waist: '', note: '' }), rules, atLeastOne())).toEqual({ disabled: true, helper: 'Add at least one value or a photo' });
  });

  it('is enabled with no helper once any one field has a value', () => {
    expect(submitState(initialForm({ weight: '', waist: '81', note: '' }), rules, atLeastOne())).toEqual({ disabled: false, helper: null });
  });

  it('is enabled by something outside the fields, such as a photo', () => {
    expect(submitState(initialForm({ weight: '', waist: '', note: '' }), rules, atLeastOne(true)).disabled).toBe(false);
  });

  it('a field with only whitespace does not count', () => {
    expect(submitState(initialForm({ weight: '  ', waist: '', note: '' }), rules, atLeastOne()).disabled).toBe(true);
  });
});
