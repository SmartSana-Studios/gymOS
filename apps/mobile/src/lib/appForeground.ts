/**
 * Story 34.5 (Epic 32 closure items 3 and 4): when the app "returns to the foreground". A change event to `active` from `background` or `inactive` is a
 * return; `active` to `active`, a first event with no earlier state that is already `active`, and any change to a state that is not `active` are not. Pure, so
 * the gym logo (a failed address is tried again) and the gym accent provider (a failed branding read is fetched again) share one rule and one test.
 */
export function isForegroundReturn(previous: string | null | undefined, next: string): boolean {
  return next === 'active' && (previous === 'background' || previous === 'inactive');
}
