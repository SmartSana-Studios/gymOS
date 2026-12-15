import { createInstance } from 'i18next';
import { describe, expect, it } from 'vitest';

import en from '@/locales/en.json';
import fr from '@/locales/fr.json';

import { completedLine, exerciseSpokenLabel, formatOrdinal, markButtonState, ORDINAL_SEPARATOR, planSummary, workoutHero, type WorkoutT } from './workoutPlanView';

// Story 36.7: the pure rules of the Workout plan screen, with the real English and French catalogues (the same way `leaderboardOwnRank.test.ts` builds its `t`).

function makeT(lng: 'en' | 'fr'): WorkoutT {
  const i18n = createInstance();
  void i18n.init({ lng, fallbackLng: 'en', resources: { en: { translation: en }, fr: { translation: fr } }, interpolation: { escapeValue: false }, initAsync: false });
  return (key, options) => i18n.t(key, options) as string;
}

const LANGS = ['en', 'fr'] as const;

describe('formatOrdinal (the exercise number, through the locale formatter)', () => {
  it('writes 1, 2 and 12 as Western digits with the language separator, in English and French', () => {
    for (const lang of LANGS) {
      expect(formatOrdinal(1, lang)).toBe('1.');
      expect(formatOrdinal(2, lang)).toBe('2.');
      expect(formatOrdinal(12, lang)).toBe('12.');
    }
  });

  it('never groups digits (a plan of a thousand exercises is "1000.", not "1,000.")', () => {
    expect(formatOrdinal(1000, 'en')).toBe('1000.');
    expect(formatOrdinal(1000, 'fr')).toBe('1000.');
  });

  it('reads the separator from the table, so changing a row changes the output and the screen holds none', () => {
    expect(ORDINAL_SEPARATOR.en).toBe('.');
    expect(ORDINAL_SEPARATOR.fr).toBe('.');
    expect(formatOrdinal(3, 'ar')).toBe('3.');
  });

  it('gives an empty string for a value that is not a number, and drops a fraction', () => {
    expect(formatOrdinal(Number.NaN, 'en')).toBe('');
    expect(formatOrdinal(Number.POSITIVE_INFINITY, 'fr')).toBe('');
    expect(formatOrdinal(2.9, 'en')).toBe('2.');
  });
});

describe('planSummary (the one line under the plan name)', () => {
  it('is the singular for 1 and the plural for 2 and 12, in English', () => {
    const t = makeT('en');
    expect(planSummary(1, t)).toBe('1 exercise');
    expect(planSummary(2, t)).toBe('2 exercises');
    expect(planSummary(12, t)).toBe('12 exercises');
  });

  it('is the singular for 1 and the plural for 2 and 12, in French', () => {
    const t = makeT('fr');
    expect(planSummary(1, t)).toBe('1 exercice');
    expect(planSummary(2, t)).toBe('2 exercices');
    expect(planSummary(12, t)).toBe('12 exercices');
  });

  it('says there is no exercise instead of a 0 numeral', () => {
    for (const lang of LANGS) {
      const text = planSummary(0, makeT(lang));
      expect(text).not.toMatch(/\b0\b/);
      expect(text).toBe(lang === 'en' ? en.workoutPlan.screen.noExercises : fr.workoutPlan.screen.noExercises);
    }
  });
});

describe('completedLine (the "completed N times, last date" line)', () => {
  it('is null with no completion', () => {
    expect(completedLine({ completions: [] }, 'en', makeT('en'))).toBeNull();
  });

  it('carries the count and the date of the newest completion (the first one), in both languages', () => {
    // A past year, so the pattern always carries the year and the test does not depend on the clock.
  const completions = ['2020-03-12T09:30:00.000Z', '2020-03-05T09:30:00.000Z', '2020-02-26T09:30:00.000Z'];
    expect(completedLine({ completions }, 'en', makeT('en'))).toBe('Completed 3×, last 12 Mar 2020');
    expect(completedLine({ completions }, 'fr', makeT('fr'))).toBe('Terminé 3 fois, dernière fois le 12 mars 2020');
  });

  it('uses the same plural-free count for one completion', () => {
    expect(completedLine({ completions: ['2020-03-12T09:30:00.000Z'] }, 'en', makeT('en'))).toBe('Completed 1×, last 12 Mar 2020');
  });
});

describe('exerciseSpokenLabel (one element for the text of a row)', () => {
  const full = { ordinal: '3.', name: 'Back squat', setsReps: '4 sets × 8 reps', note: 'Note: "Slow down"', completed: 'Completed 2×, last 12 Mar' };

  it('reads the ordinal and the name, the sets and reps, the note, then the completions, in that order', () => {
    expect(exerciseSpokenLabel(full)).toBe('3. Back squat. 4 sets × 8 reps. Note: "Slow down". Completed 2×, last 12 Mar');
  });

  it('drops the parts that are absent', () => {
    expect(exerciseSpokenLabel({ ...full, note: null, completed: null })).toBe('3. Back squat. 4 sets × 8 reps');
    expect(exerciseSpokenLabel({ ...full, ordinal: '', note: null })).toBe('Back squat. 4 sets × 8 reps. Completed 2×, last 12 Mar');
  });
});

describe('markButtonState (which Mark complete buttons may be pressed)', () => {
  it('is enabled on every row when nothing runs', () => {
    expect(markButtonState({ markingAll: false, markingExerciseId: null, rowId: 'a' })).toBe('enabled');
  });

  it('is loading on the row that marks and disabled on the others', () => {
    expect(markButtonState({ markingAll: false, markingExerciseId: 'a', rowId: 'a' })).toBe('loading');
    expect(markButtonState({ markingAll: false, markingExerciseId: 'a', rowId: 'b' })).toBe('disabled');
  });

  it('is disabled on every row while marking all (the rows do not spin, the Mark all button does)', () => {
    expect(markButtonState({ markingAll: true, markingExerciseId: null, rowId: 'a' })).toBe('disabled');
    expect(markButtonState({ markingAll: true, markingExerciseId: null, rowId: 'b' })).toBe('disabled');
  });
});

// Ladder look (2026-12-06): the hero card of the Workout plan.
describe('workoutHero (the plan name, "done of total" and the sentence)', () => {
  // Owner decision 2026-12-15: `done` is today's, on the phone's own calendar day. Built from local date parts, so the suite gives the same answer in every time zone.
  const now = new Date(2026, 10, 11, 12, 0, 0);
  const at = (day: number, hour: number) => new Date(2026, 10, day, hour, 0, 0).toISOString();
  const done = { completions: [at(11, 8)] };
  const twice = { completions: [at(11, 9), at(11, 8), at(10, 20)] };
  const yesterday = { completions: [at(10, 20), at(9, 8)] };
  const open = { completions: [] as string[] };

  it('counts an exercise once however many times it was completed today, and reads the total from the plan', () => {
    for (const lang of LANGS) {
      const hero = workoutHero('Leg day', [done, twice, open, open], lang, makeT(lang), now);
      expect(hero.done).toBe(2);
      expect(hero.total).toBe(4);
      expect(hero.showNumeral).toBe(true);
      expect(hero.numeral).toBe('2/4');
    }
  });

  it('speaks the name and the progress in English and in French, singular for one exercise', () => {
    expect(workoutHero('Leg day', [done, open, open], 'en', makeT('en'), now).spoken).toBe('Leg day. 1 of 3 exercises done');
    expect(workoutHero('Leg day', [done], 'en', makeT('en'), now).spoken).toBe('Leg day. 1 of 1 exercise done');
    expect(workoutHero('Jambes', [done, open], 'fr', makeT('fr'), now).spoken).toBe('Jambes. 1 sur 2 exercices terminés');
    expect(workoutHero('Jambes', [done], 'fr', makeT('fr'), now).spoken).toBe('Jambes. 1 sur 1 exercice terminé');
  });

  it('a plan the member did yesterday is open again today: the numeral goes back to 0 and the all-time count stays on the row', () => {
    const hero = workoutHero('Leg day', [yesterday, yesterday, open], 'en', makeT('en'), now);
    expect(hero.done).toBe(0);
    expect(hero.numeral).toBe('0/3');
    expect(completedLine(yesterday, 'en', makeT('en'))).toContain('2');
  });

  it('a completion that is not a date is not today', () => {
    expect(workoutHero('Leg day', [{ completions: ['not a date'] }, done], 'en', makeT('en'), now).done).toBe(1);
  });

  it('puts the existing summary line in the tag', () => {
    expect(workoutHero('Leg day', [open, open], 'en', makeT('en')).tag).toBe('2 exercises');
    expect(workoutHero('Jambes', [open, open], 'fr', makeT('fr')).tag).toBe('2 exercices');
  });

  it('a plan with no exercise has no numeral and speaks the name and the empty line', () => {
    const hero = workoutHero('Leg day', [], 'en', makeT('en'));
    expect(hero.showNumeral).toBe(false);
    expect(hero.numeral).toBe('');
    expect(hero.tag).toBe('No exercises in this plan yet');
    expect(hero.spoken).toBe('Leg day. No exercises in this plan yet');
  });
});
