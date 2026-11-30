/** The version a member sees: the first two segments of the product version ("1.9.0" -> "1.9"), or "" when it cannot
 * be read (no label is shown; the agreement test in appVersion.test.ts fails the gate instead). Pure. Story 33.3. */
export function shortVersion(full: string | null | undefined): string {
  const match = /^(\d+)\.(\d+)(?:[.+-].*)?$/.exec((full ?? '').trim());
  return match ? `${match[1]}.${match[2]}` : '';
}
