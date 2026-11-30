/**
 * Story 33.2: a decimal field reads "72.5" and "72,5" alike, so a French keyboard (comma on the decimal pad) saves what it shows.
 *
 * The three decimal-pad fields (height and starting weight in Body profile, the six measurements of the Log entry sheet) used to hand the typed text to
 * `Number(...)`. `Number("72,5")` is `NaN`, so the schema rejected it. This file reads the text instead and hands the same kind of value to the same,
 * unchanged schema: `null` for an empty field, a number, or `NaN` for text that is not a decimal (which the schema rejects with its usual error).
 *
 * Accepted: optional surrounding space, an optional leading "+" (`Number` accepted it), digits, and at most one "." or "," followed by more digits. A
 * lone separator (".", ",") or a sign alone is not a number. Refused on purpose: "1.234,5" and "7,2,5" (two separators: a thousands separator is never
 * guessed), "-5" (a decimal pad has no minus; the schema rejected it anyway), and the exponent and hex forms `Number` took ("1e3", "0x1f"), which a decimal
 * pad cannot type and which fail the schema ranges anyway.
 */

export type DecimalInput = { kind: 'empty' } | { kind: 'number'; value: number } | { kind: 'invalid' };

const DECIMAL_TEXT = /^\+?(\d*)(?:[.,](\d*))?$/;

/** Reads typed text: empty (nothing to log), a number, or invalid. Never throws. */
export function parseDecimalInput(text: string): DecimalInput {
  const trimmed = text.trim();
  if (trimmed === '') return { kind: 'empty' };
  const match = DECIMAL_TEXT.exec(trimmed);
  if (!match) return { kind: 'invalid' };
  const whole = match[1] ?? '';
  const fraction = match[2] ?? '';
  if (whole === '' && fraction === '') return { kind: 'invalid' };
  const value = Number(`${whole === '' ? '0' : whole}.${fraction === '' ? '0' : fraction}`);
  return Number.isFinite(value) ? { kind: 'number', value } : { kind: 'invalid' };
}

/**
 * What a screen hands to its schema: `null` when the field is empty (the field is not logged), the number, or `NaN` when the text is not a decimal
 * (exactly what `Number("abc")` gave, so the schema's existing error text shows).
 */
export function decimalForSchema(text: string): number | null {
  const parsed = parseDecimalInput(text);
  if (parsed.kind === 'empty') return null;
  return parsed.kind === 'number' ? parsed.value : Number.NaN;
}
