import { createInstance } from 'i18next';
import { describe, expect, it } from 'vitest';

import en from '@/locales/en.json';
import fr from '@/locales/fr.json';

import { bookedHero, classesHeroFor, dayHeaderTitle, dayHero, nextBooked, type ClassesHeroT } from './classesHero';

// Ladder cards (2026-12-06): the pure rules of the Classes hero card, with the real catalogues. Instants are built from local parts, so no case depends on the machine's time zone.

function makeT(lng: 'en' | 'fr'): ClassesHeroT {
  const i18n = createInstance();
  void i18n.init({ lng, fallbackLng: 'en', resources: { en: { translation: en }, fr: { translation: fr } }, interpolation: { escapeValue: false }, initAsync: false });
  return (key, options) => i18n.t(key, options) as string;
}

const at = (month: number, day: number, hour = 18) => new Date(2026, month - 1, day, hour, 0).toISOString();
const TODAY = '2026-12-06';

describe('dayHeaderTitle', () => {
  it('names today and tomorrow in words before the short date, and any other day by weekday and date', () => {
    const t = makeT('en');
    expect(dayHeaderTitle('2026-12-06', TODAY, 'en', t)).toBe('Today, 6 Dec');
    expect(dayHeaderTitle('2026-12-07', TODAY, 'en', t)).toBe('Tomorrow, 7 Dec');
    expect(dayHeaderTitle('2026-12-09', TODAY, 'en', t)).toMatch(/Wed.*9 Dec/);
    expect(dayHeaderTitle('2026-12-06', TODAY, 'fr', makeT('fr'))).toMatch(/^Aujourd'hui, 6 déc/);
  });
});

describe('nextBooked', () => {
  const rows = [
    { id: 'late', scheduledAt: at(12, 9), booked: true },
    { id: 'early', scheduledAt: at(12, 7), booked: true },
    { id: 'free', scheduledAt: at(12, 6), booked: false },
  ];

  it('is the earliest booked row, whatever the order of the rows, and does not change the input', () => {
    const copy = [...rows];
    expect(nextBooked(rows, (row) => row.booked)?.id).toBe('early');
    expect(rows).toEqual(copy);
  });

  it('is null when nothing is booked or there are no rows', () => {
    expect(nextBooked(rows, () => false)).toBeNull();
    expect(nextBooked([], () => true)).toBeNull();
  });
});

describe('the hero views', () => {
  it('a booked class is tagged "Your next class", titled by its name, with its day and time under it', () => {
    const view = bookedHero({ className: 'Yoga Flow', scheduledAt: at(12, 7, 18) }, TODAY, 'en', makeT('en'));
    expect(view.tag).toBe('Your next class');
    expect(view.title).toBe('Yoga Flow');
    expect(view.subtitle).toMatch(/^Tomorrow, 7 Dec · 6:00\sPM$/);
    expect(view.spoken).toBe(`Your next class, Yoga Flow, ${view.subtitle}`);
  });

  it('with no booking the card is the day header and its class count, including zero', () => {
    const t = makeT('en');
    expect(dayHero('2026-12-06', TODAY, 3, 'en', t)).toMatchObject({ tag: null, title: 'Today, 6 Dec', subtitle: '3 classes' });
    expect(dayHero('2026-12-06', TODAY, 1, 'en', t).subtitle).toBe('1 class');
    expect(dayHero('2026-12-06', TODAY, 0, 'en', t).subtitle).toBe('0 classes');
    expect(dayHero('2026-12-06', TODAY, 2, 'fr', makeT('fr')).subtitle).toBe('2 cours');
  });
});

describe('classesHeroFor (the choice both lists make)', () => {
  const row = (id: string, className: string, scheduledAt: string, booked = false, cancelled = false) => ({ id, className, scheduledAt, booked, cancelled });
  const rows = [
    row('a', 'Boxing', at(12, 6, 9)),
    row('b', 'Yoga', at(12, 7, 18), true),
    row('c', 'Mobility', at(12, 7, 19)),
    row('d', 'HIIT', at(12, 8, 7)),
  ];
  const base = { todayKey: TODAY, isBooked: (r: (typeof rows)[number]) => r.booked };

  it.each(['en', 'fr'] as const)('%s: a booked row wins over the day count', (language) => {
    const t = makeT(language);
    const hero = classesHeroFor({ ...base, rows, selectedDayKey: '2026-12-06', language, t });
    expect(hero?.tag).toBe(t('classes.hero.next'));
    expect(hero?.title).toBe('Yoga');
  });

  it.each(['en', 'fr'] as const)('%s: with no booking the count is the SELECTED day\'s rows, not all rows', (language) => {
    const t = makeT(language);
    const free = rows.map((r) => ({ ...r, booked: false }));
    const day7 = classesHeroFor({ ...base, rows: free, selectedDayKey: '2026-12-07', language, t });
    expect(day7?.subtitle).toBe(t('classes.hero.count', { count: 2 }));
    expect(day7?.title).toBe(dayHeaderTitle('2026-12-07', TODAY, language, t));
    expect(classesHeroFor({ ...base, rows: free, selectedDayKey: '2026-12-06', language, t })?.subtitle).toBe(t('classes.hero.count', { count: 1 }));
    // An empty schedule falls back to today with a zero count.
    expect(classesHeroFor({ ...base, rows: [], selectedDayKey: null, language, t })).toMatchObject({ title: dayHeaderTitle(TODAY, TODAY, language, t), subtitle: t('classes.hero.count', { count: 0 }) });
  });

  it.each(['en', 'fr'] as const)('%s: a cancelled booking is never "Your next class", and with no day to fall back to there is no card', (language) => {
    const t = makeT(language);
    const cancelledFirst = [row('x', 'Cancelled spin', at(12, 7, 8), true, true), row('y', 'Pilates', at(12, 9, 8), true)];
    const accept = (r: (typeof cancelledFirst)[number]) => r.booked && !r.cancelled;
    expect(classesHeroFor({ rows: cancelledFirst, isBooked: accept, selectedDayKey: undefined, todayKey: TODAY, language, t })?.title).toBe('Pilates');
    expect(classesHeroFor({ rows: [cancelledFirst[0]!], isBooked: accept, selectedDayKey: undefined, todayKey: TODAY, language, t })).toBeNull();
  });
});
