import { dayHeaderParts, dayKeyOf } from '@/lib/classDayStrip';
import { formatShortDate, formatTime, formatWeekdayShortDate } from '@/lib/localeFormat';

/**
 * The pure view logic of the Classes hero card (Ladder look, 2026-12-06): which class the card names and which words it carries. The card names the member's next booked class
 * (its name, with the day and time under it) and, with no booking, the selected day's header and how many classes it has. Nothing here reads React, a theme, the network or a
 * service; every date goes through `lib/localeFormat.ts` and every day comes from `lib/classDayStrip.ts`.
 */

export type ClassesHeroT = (key: string, options?: Record<string, unknown>) => string;

/** "Today, 28 Nov", "Tomorrow, 29 Nov" or "Mon 30 Nov": the header of one day of classes (the words `ClassesDayHeader` shows above a day's rows). */
export function dayHeaderTitle(dayKey: string, todayKey: string, language: string, t: ClassesHeroT): string {
  const { relative } = dayHeaderParts(dayKey, todayKey);
  if (relative === null) return formatWeekdayShortDate(dayKey, language);
  return t('classes.dayHeader', { day: relative === 'today' ? t('common.dateToday') : t('common.dateTomorrow'), date: formatShortDate(dayKey, language) });
}

/** The earliest of the rows the caller says are booked, or null. The input is never changed. */
export function nextBooked<T extends { readonly scheduledAt: string }>(rows: readonly T[], isBooked: (row: T) => boolean): T | null {
  let best: T | null = null;
  for (const row of rows) {
    if (!isBooked(row)) continue;
    if (best === null || new Date(row.scheduledAt).getTime() < new Date(best.scheduledAt).getTime()) best = row;
  }
  return best;
}

export interface ClassesHeroView {
  /** The small tag at the top of the card; null when there is none. */
  tag: string | null;
  /** The card's title: a class name, or a day's header. */
  title: string;
  /** The line under the title: when the class is, or how many classes the day has. */
  subtitle: string;
  /** The whole card as one sentence for a screen reader. */
  spoken: string;
}

/** A booked class: the tag "Your next class", the class name, and "Today, 28 Nov · 6:00 PM" under it. */
export function bookedHero(booking: { readonly className: string; readonly scheduledAt: string }, todayKey: string, language: string, t: ClassesHeroT): ClassesHeroView {
  const tag = t('classes.hero.next');
  const subtitle = t('classes.hero.when', { day: dayHeaderTitle(dayKeyOf(booking.scheduledAt), todayKey, language, t), time: formatTime(booking.scheduledAt, language) });
  return { tag, title: booking.className, subtitle, spoken: `${tag}, ${booking.className}, ${subtitle}` };
}

/** No booking: the day's header and its class count ("3 classes", "0 classes"). */
export function dayHero(dayKey: string, todayKey: string, sessionCount: number, language: string, t: ClassesHeroT): ClassesHeroView {
  const title = dayHeaderTitle(dayKey, todayKey, language, t);
  const subtitle = t('classes.hero.count', { count: sessionCount });
  return { tag: null, title, subtitle, spoken: `${title}, ${subtitle}` };
}

/**
 * The one choice both Classes lists make: a booked row wins (the earliest one the caller's `isBooked` accepts, so a cancelled booking is never "Your next class"); with none,
 * the card is the SELECTED day's header and the count of that day's rows only (`selectedDayKey` null means today, for an empty schedule). Pass `selectedDayKey: undefined` where
 * there is no day to fall back to (My bookings): the result is then null and the list draws no card.
 */
export function classesHeroFor<T extends { readonly scheduledAt: string; readonly className: string }>(input: {
  rows: readonly T[];
  isBooked: (row: T) => boolean;
  selectedDayKey: string | null | undefined;
  todayKey: string;
  language: string;
  t: ClassesHeroT;
}): ClassesHeroView | null {
  const { rows, isBooked, selectedDayKey, todayKey, language, t } = input;
  const booked = nextBooked(rows, isBooked);
  if (booked) return bookedHero(booked, todayKey, language, t);
  if (selectedDayKey === undefined) return null;
  const day = selectedDayKey ?? todayKey;
  return dayHero(day, todayKey, rows.filter((row) => dayKeyOf(row.scheduledAt) === day).length, language, t);
}
