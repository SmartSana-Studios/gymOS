import { describe, expect, it } from 'vitest';

import { decimalForSchema, parseDecimalInput } from './decimalInput';

// Story 33.2: one parser for the three decimal-pad consumers (Body profile height and weight, the Log entry sheet's six measurements).

describe('parseDecimalInput', () => {
  it.each([
    ['72.5', 72.5],
    ['72,5', 72.5],
    ['72', 72],
    ['.5', 0.5],
    [',5', 0.5],
    ['5,', 5],
    ['5.', 5],
    [' 72,5 ', 72.5],
    ['\t72.5\n', 72.5],
    ['0', 0],
    ['0,0', 0],
    ['600', 600],
    ['007', 7],
    ['72,50', 72.5],
  ])('reads %j as the number %s', (text, value) => {
    expect(parseDecimalInput(text)).toEqual({ kind: 'number', value });
    expect(decimalForSchema(text)).toBe(value);
  });

  it.each(['', '   ', '\n'])('reads %j as empty: the field is not logged', (text) => {
    expect(parseDecimalInput(text)).toEqual({ kind: 'empty' });
    expect(decimalForSchema(text)).toBeNull();
  });

  it.each(['7,2,5', '1.234,5', '1,234.5', '7.2.5', '7..5', '7,,5', 'abc', '-5', ',', '.', '7 2', '7,5kg', '+', '+.', ',,', '--5', '٧٢'])(
    'reads %j as invalid and hands NaN to the schema, as Number("abc") did',
    (text) => {
      expect(parseDecimalInput(text)).toEqual({ kind: 'invalid' });
      expect(decimalForSchema(text)).toBeNaN();
    },
  );

  it('an absurdly long digit string that overflows to Infinity is invalid, never an infinite number', () => {
    expect(parseDecimalInput('9'.repeat(400))).toEqual({ kind: 'invalid' });
  });
});

describe('English parity with Number(text)', () => {
  // Every string that parsed to a finite number before (Number(text), text not empty) and still does, with the same number.
  const PARSED_BEFORE = ['72.5', '72', '72.', '.5', ' 72.5 ', '0', '0.0', '600', '007', '+5', '5.50', '300', '0.1', '99999.9999', '1.', '12'];
  it.each(PARSED_BEFORE)('%j parses to the same number as before', (text) => {
    const before = Number(text);
    expect(Number.isFinite(before)).toBe(true);
    expect(decimalForSchema(text)).toBe(before);
  });

  // Text that was invalid stays invalid (NaN), and a comma form equals its dot form.
  it.each(['abc', '7.2.5', '7 2', '.', '', '1,5x', 'NaN'])('%j', (text) => {
    if (text.trim() === '') return expect(decimalForSchema(text)).toBeNull();
    expect(Number.isNaN(Number(text))).toBe(true);
    expect(decimalForSchema(text)).toBeNaN();
  });

  it('the comma form of every plain decimal equals its dot form', () => {
    for (const dot of ['72.5', '0.5', '5.', '.5', '300.25', '1.0']) {
      expect(decimalForSchema(dot.replace('.', ','))).toBe(decimalForSchema(dot));
    }
  });

  // The documented differences: none of these can be typed on a decimal pad, and the schema ranges rejected all of them before (a negative or an
  // exponent value is out of range or invalid) except the signed zero case, which also fails `.positive()`.
  it.each(['1e3', '0x1f', '-5', 'Infinity', '1_000'])('%j was accepted or rejected by the schema before and is NaN now', (text) => {
    expect(decimalForSchema(text)).toBeNaN();
  });
});
