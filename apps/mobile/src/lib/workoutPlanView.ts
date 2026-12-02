import { formatNumberWithLocale, formatShortDate, intlLocale } from '@/lib/localeFormat';
import type { WorkoutPlanExerciseRow } from '@/services/workoutPlan';

/**
 * The pure view logic of the Workout plan screen (Story 36.7): the small rules the screen used to hold inline (the ordinal, the completion line, which Mark buttons may be
 * pressed) and the ones the redesign adds (the summary line, the spoken label of a row), so a test can pin them. Nothing here reads React, a theme, a service or the
 * network; the dates and the digits go through `lib/localeFormat.ts`.
 */

export type WorkoutT = (key: string, options?: Record<string, unknown>) => string;

/** The mark that follows an exercise's number ("1."). One row per language, so the screen never writes a separator of its own (EXPERIENCE MA-26: the ordinal uses a localised
 * separator through the formatter, not a hard-coded ". "). English and French both use a full stop today; a later language changes one line here. */
export const ORDINAL_SEPARATOR: Readonly<Record<string, string>> = Object.freeze({ en: '.', fr: '.' });
const DEFAULT_ORDINAL_SEPARATOR = '.';

/** "1." / "12.": the exercise's `orderIndex` as Western digits (no grouping) and the language's separator. A value that is not a finite number gives an empty string. */
export function formatOrdinal(orderIndex: number, language: string): string {
  if (!Number.isFinite(orderIndex)) return '';
  const digits = formatNumberWithLocale(Math.trunc(orderIndex), intlLocale(language), { useGrouping: false });
  return `${digits}${ORDINAL_SEPARATOR[language] ?? DEFAULT_ORDINAL_SEPARATOR}`;
}

/** The one summary line under the plan name: "6 exercises" (an i18next plural with the count as a parameter), or "No exercises in this plan yet" for none, never "0 exercises". */
export function planSummary(count: number, t: WorkoutT): string {
  return count > 0 ? t('workoutPlan.screen.summary', { count }) : t('workoutPlan.screen.noExercises');
}

/** "Completed 3×, last 12 Oct": the completion line of a row, null when the exercise has no completion. `completions` is newest first, so the first one is the last time. */
export function completedLine(exercise: Pick<WorkoutPlanExerciseRow, 'completions'>, language: string, t: WorkoutT): string | null {
  if (exercise.completions.length === 0) return null;
  return t('workoutPlan.screen.completedCount', { count: exercise.completions.length, date: formatShortDate(exercise.completions[0], language) });
}

export interface SpokenParts {
  /** The formatted ordinal ("3."). */
  ordinal: string;
  name: string;
  setsReps: string;
  note: string | null;
  completed: string | null;
}

/** What a screen reader says for the text of a row, as ONE element: the ordinal and the name, the sets and reps, the note and the completion line, in that order, each present
 * part, joined by one separator (the button that follows is a separate element). */
export function exerciseSpokenLabel(parts: SpokenParts): string {
  const first = [parts.ordinal, parts.name].filter((part) => part !== '').join(' ');
  return [first, parts.setsReps, parts.note ?? '', parts.completed ?? ''].filter((part) => part !== '').join('. ');
}

export type MarkButtonState = 'enabled' | 'disabled' | 'loading';

/** What a row's "Mark complete" button looks like: `loading` (its spinner) on the row that is marking, `disabled` on every other row while marking all or while another row
 * marks (the two conditions the old `Button` props had, now one rule), else `enabled`. */
export function markButtonState({ markingAll, markingExerciseId, rowId }: { markingAll: boolean; markingExerciseId: string | null; rowId: string }): MarkButtonState {
  if (markingExerciseId === rowId) return 'loading';
  if (markingAll || markingExerciseId !== null) return 'disabled';
  return 'enabled';
}
