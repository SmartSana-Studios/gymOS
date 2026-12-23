/**
 * Story 40.2: the fixed values of "stopped coming", for the page's wording. The rule itself is applied by the database
 * (private.gym_absences); absence-rule.test.ts fails if the two differ.
 */
export const ABSENCE_RULE = { days: 14, guestVisits: 2, windowDays: 90 } as const;
