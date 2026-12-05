import { formatDecimal } from '@/lib/localeFormat';

/**
 * How the Progress screen writes a measurement and a delta (Story 33.2): the language's decimal separator, a plain space, the Latin unit. They live here,
 * not in the screen file, so a test can show that French gets a comma and English a dot (Epic 33 review: the screen could pass the wrong language to
 * every one of them and no test would notice). A value that is not a number gives an empty string, never a bare unit.
 */

/** "72.4 kg" / "72,4 kg"; "86 cm" in both. */
export function formatMeasurement(value: number, unit: string, language: string): string {
  const text = formatDecimal(value, language);
  return text === '' ? '' : `${text} ${unit}`;
}

/** "+1.5 kg" / "+1,5 kg": one fraction digit, a plus on a gain, no sign on zero. */
export function formatDelta(delta: number, unit: string, language: string): string {
  const text = formatDecimal(delta, language, { fractionDigits: 1, signed: true });
  return text === '' ? '' : `${text} ${unit}`;
}
