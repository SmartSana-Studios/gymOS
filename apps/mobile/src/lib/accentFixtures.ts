/**
 * The ten gym colours the accent adjustment is proven on (Story 32.6 AC 2;
 * `.working/accent_test.py` in the UX folder). The design check page shows
 * each of them in both themes; `accent.test.ts` pins the expected hex for
 * every one. Held as numbers so no colour literal sits outside the token file
 * (these are test inputs, not theme colours): `0xE0971F` is the gym colour
 * `E0971F`.
 */
export const ACCENT_FIXTURES: readonly { readonly name: string; readonly rgb: number }[] = [
  { name: 'platform gold', rgb: 0xe0971f },
  { name: 'very pale yellow', rgb: 0xfff3b0 },
  { name: 'very dark navy', rgb: 0x12122e },
  { name: 'near black', rgb: 0x050505 },
  { name: 'pure white', rgb: 0xffffff },
  { name: 'mid green', rgb: 0x2e8b57 },
  { name: 'royal blue', rgb: 0x1e40af },
  { name: 'hot pink', rgb: 0xff2d87 },
  { name: 'grey', rgb: 0x808080 },
  { name: 'red', rgb: 0xd32f2f },
];

/** `0xE0971F` as the hex string the app reads (`#` and six upper-case digits). */
export function fixtureHex(rgb: number): string {
  return `#${rgb.toString(16).toUpperCase().padStart(6, '0')}`;
}
